import { Hono } from "hono";
import type { AppEnv } from "../env";
import { requireRole, requireUser } from "../lib/auth";
import { ApiError, bad, body, forbidden } from "../lib/http";
import { audit, rateLimit, run } from "../lib/db";
import { nowIso } from "../lib/ids";
import { sanitize } from "./plan";
import { complete, loadClub, saveOnboarding, saveSettings, tasksWithState } from "./store";
import { searchCompanies } from "./siret";
import { fetchImage, findLogos } from "./sitelogo";
import { validSiren } from "../invoicing/settings";
import { csrf } from "../auth/csrf";

/*
 * Onboarding et réglages d'affichage du club (lot E).
 *   GET    /api/onboarding                 état (tout membre) ; réponses et tâches pour le gérant
 *   PUT    /api/onboarding                 {answers, step} enregistre l'avancement (gérant)
 *   POST   /api/onboarding/complete        {answers?} configure le club (gérant), idempotent
 *   GET    /api/onboarding/siret?q=        recherche d'entreprise (gérant connecté), limitée
 *   GET    /api/onboarding/site-logos?site=  logos candidats trouvés sur le site du club (gérant connecté), limitée
 *   GET    /api/onboarding/site-logos/image?u=  relais d'une image candidate (affichage et conversion en PNG)
 *   POST   /api/onboarding/tasks/:id       {done?, dismissed?} coche une étape de démarrage
 *   PUT    /api/onboarding/modules         {modulesOff:{gerant:[…],…}} écrans masqués pour tout le club
 *   PATCH  /api/onboarding/club            fiche du club (nom, adresse, SIRET… et forme d'affichage)
 *   POST   /api/onboarding/sandbox         marque le club courant comme club d'exemple (titulaire)
 *   POST   /api/onboarding/reset           {confirm:"EFFACER"} efface les données d'un club d'exemple
 */
const app = new Hono<AppEnv>();
app.use("/api/onboarding", csrf);
app.use("/api/onboarding/*", csrf);
const manager = requireRole("owner", "manager");
const ROLES_VIEW = ["gerant", "employe", "adherent", "coach", "comptable"];
const ID_RE = /^[a-zA-Z0-9_-]{1,40}$/;

function needClub(c: any) {
  const club = c.get("club");
  if (!club || !c.get("membership")) throw new ApiError(403, "no_club", "Choisissez d'abord un club.");
  return club as { id: string };
}

app.get("/api/onboarding", requireUser, async (c) => {
  const club = needClub(c);
  const m = c.get("membership")!;
  const cur = await loadClub(c.env.DB, club.id);
  if (!cur) throw new ApiError(404, "not_found", "Club introuvable.");
  const isManager = m.role === "owner" || m.role === "manager";
  const out: Record<string, unknown> = {
    completed: !!cur.onb.completed_at, completed_at: cur.onb.completed_at || null,
    sandbox: !!cur.settings.sandbox, modulesOff: cur.settings.modulesOff || {}, features: cur.settings.features || {},
    templates: cur.settings.templates || null, careRules: cur.settings.careRules || [], kind: cur.row.kind, vat_regime: cur.row.vat_regime,
  };
  if (isManager) {
    out.answers = cur.onb.answers || {};
    out.step = cur.onb.step || null;
    out.tasks = await tasksWithState(c.env.DB, club.id, cur.onb.tasks || []);
  }
  return c.json(out);
});

app.put("/api/onboarding", manager, async (c) => {
  const club = needClub(c);
  const b = await body<{ answers?: unknown; step?: unknown }>(c);
  const cur = (await loadClub(c.env.DB, club.id))!;
  const answers = { ...cur.onb.answers, ...sanitize(b.answers) };
  const step = typeof b.step === "string" && b.step.length <= 40 ? b.step : cur.onb.step;
  await saveOnboarding(c.env.DB, club.id, { ...cur.onb, answers, step, started_at: cur.onb.started_at || nowIso() });
  return c.json({ ok: true, answers, step });
});

app.post("/api/onboarding/complete", manager, async (c) => {
  const club = needClub(c);
  const b = await body<{ answers?: unknown }>(c).catch(() => ({} as { answers?: unknown }));
  const u = c.get("user")!;
  const r = await complete(c.env.DB, club.id, { id: u.id, first: u.first, last: u.last, email: u.email }, b.answers);
  const tasks = await tasksWithState(c.env.DB, club.id, r.plan.tasks);
  return c.json({ ok: true, person_ref: r.person_ref, modulesOff: r.plan.modulesOff, features: r.plan.features, club_ui: r.plan.club_ui, templates: r.plan.templates, tasks,
    created: { forfaits: r.plan.forfaits.length, pensionPlans: r.plan.pensionPlans.length, templates: r.plan.templates.length, careRules: r.plan.careRules.length } });
});

app.get("/api/onboarding/siret", requireUser, async (c) => {
  const q = (c.req.query("q") || "").trim();
  if (q.length < 3) throw bad("query_too_short", "Saisissez au moins trois caractères, ou un SIRET.");
  const u = c.get("user")!;
  const ip = c.req.header("cf-connecting-ip") || "local";
  if (!(await rateLimit(c.env.DB, "siret:u:" + u.id, 30, 600)) || !(await rateLimit(c.env.DB, "siret:ip:" + ip, 60, 600)))
    throw new ApiError(429, "rate_limited", "Trop de recherches d'un coup. Réessayez dans quelques minutes.");
  try {
    return c.json({ results: await searchCompanies(c.env.DB, q) });
  } catch (e) {
    const m = String((e as Error).message || "");
    if (m === "busy") throw new ApiError(503, "upstream_busy", "Le service de recherche des entreprises est très sollicité. Réessayez dans un instant ou saisissez les informations à la main.");
    throw new ApiError(502, "upstream_error", "La recherche des entreprises est indisponible pour le moment. Saisissez les informations à la main.");
  }
});

app.get("/api/onboarding/site-logos", requireUser, async (c) => {
  const site = (c.req.query("site") || "").trim();
  if (site.length < 4) throw bad("missing_site", "Saisissez l'adresse de votre site, par exemple ecurie-du-moulin.fr.");
  const u = c.get("user")!;
  const ip = c.req.header("cf-connecting-ip") || "local";
  if (!(await rateLimit(c.env.DB, "slogo:u:" + u.id, 20, 600)) || !(await rateLimit(c.env.DB, "slogo:ip:" + ip, 40, 600)))
    throw new ApiError(429, "rate_limited", "Trop de recherches d'un coup. Réessayez dans quelques minutes.");
  try {
    return c.json(await findLogos(site));
  } catch (e) {
    const m = String((e as Error).message || "");
    if (m === "bad_url") throw bad("invalid_site", "Cette adresse ne ressemble pas à un site internet. Exemple : ecurie-du-moulin.fr");
    throw new ApiError(422, "site_unreachable", "Nous n'arrivons pas à ouvrir ce site. Vérifiez l'adresse, ou ajoutez votre logo depuis votre ordinateur.");
  }
});

app.get("/api/onboarding/site-logos/image", requireUser, async (c) => {
  const url = c.req.query("u") || "";
  const u = c.get("user")!;
  if (!(await rateLimit(c.env.DB, "slogoimg:u:" + u.id, 200, 600))) throw new ApiError(429, "rate_limited", "Trop d'images d'un coup. Réessayez dans quelques minutes.");
  let img: { bytes: Uint8Array; type: string };
  try { img = await fetchImage(url); } catch { throw new ApiError(404, "image_unavailable", "Image introuvable."); }
  return new Response(img.bytes, { headers: {
    "content-type": img.type, "cache-control": "private, max-age=600", "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox", "content-disposition": "inline",
  } });
});

app.post("/api/onboarding/tasks/:id", manager, async (c) => {
  const club = needClub(c);
  const id = c.req.param("id");
  if (!ID_RE.test(id)) throw bad("invalid_task", "Étape inconnue.");
  const b = await body<{ done?: unknown; dismissed?: unknown }>(c).catch(() => ({} as Record<string, unknown>));
  const done = b.done === undefined ? true : !!b.done, dismissed = !!b.dismissed, now = nowIso();
  await run(c.env.DB, `INSERT INTO onboarding_tasks (club_id, task_id, done_at, dismissed_at) VALUES (?,?,?,?)
    ON CONFLICT(club_id, task_id) DO UPDATE SET done_at = excluded.done_at, dismissed_at = excluded.dismissed_at`, club.id, id, done ? now : null, dismissed ? now : null);
  return c.json({ ok: true, id, done, dismissed });
});

app.put("/api/onboarding/modules", manager, async (c) => {
  const club = needClub(c);
  const b = await body<{ modulesOff?: unknown }>(c);
  if (!b.modulesOff || typeof b.modulesOff !== "object") throw bad("missing_field", "Le champ « modulesOff » est obligatoire.");
  const off: Record<string, string[]> = {};
  for (const [role, list] of Object.entries(b.modulesOff as Record<string, unknown>)) {
    if (!ROLES_VIEW.includes(role) || !Array.isArray(list)) continue;
    off[role] = [...new Set(list.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, 80);
  }
  const cur = (await loadClub(c.env.DB, club.id))!;
  cur.settings.modulesOff = { ...(cur.settings.modulesOff || {}), ...off };
  await saveSettings(c.env.DB, club.id, cur.settings);
  return c.json({ ok: true, modulesOff: cur.settings.modulesOff });
});

/* Colonnes légales du club (utilisées par les factures et les e-mails). La fiche d'affichage complète
   (pistes, prés, boxes…) est l'objet « club » du magasin records, synchronisé par l'appli web. */
app.patch("/api/onboarding/club", manager, async (c) => {
  const club = needClub(c);
  const b = await body<Record<string, unknown>>(c);
  const cur = (await loadClub(c.env.DB, club.id))!;
  const t = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = t(b.name, 120) || cur.row.name;
  const siret = t(b.siret, 40).replace(/\D/g, "");
  if (b.siret && siret.length !== 14) throw bad("invalid_field", "Le SIRET doit compter 14 chiffres.", { field: "siret" });
  // SIREN seul (9 chiffres) : suffit pour la facture électronique quand le SIRET n'est pas sous la main.
  const sirenIn = t(b.siren, 20).replace(/\D/g, "");
  if (b.siren && (sirenIn.length !== 9 || !validSiren(sirenIn))) throw bad("invalid_field", "Le SIREN doit compter 9 chiffres (il figure sur votre avis de situation Insee ou votre Kbis).", { field: "siren" });
  const vatNum = t(b.vat_number, 20).replace(/\s/g, "").toUpperCase();
  if (b.vat_number && !/^FR[0-9A-Z]{2}\d{9}$/.test(vatNum)) throw bad("invalid_field", "Le numéro de TVA intracommunautaire commence par FR suivi de 11 caractères.", { field: "vat_number" });
  const email = t(b.email, 200).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw bad("invalid_field", "L'adresse e-mail du club n'est pas valide.", { field: "email" });
  const vat = typeof b.vat_regime === "string" && ["normal", "franchise", "association_exoneree"].includes(b.vat_regime) ? b.vat_regime : cur.row.vat_regime;
  let address = cur.row.address;
  if (b.address && typeof b.address === "object") {
    const a = b.address as Record<string, unknown>;
    address = JSON.stringify({ line1: t(a.line1, 160), line2: t(a.line2, 160), zip: t(a.zip, 12), city: t(a.city, 80), country: t(a.country, 2) || "FR" });
  }
  // Un SIREN saisi seul qui ne correspond plus au SIRET enregistré efface ce SIRET (sinon les factures porteraient les deux).
  await run(c.env.DB, `UPDATE clubs SET name = ?, siret = CASE WHEN ? IS NOT NULL THEN ? WHEN ? IS NOT NULL AND substr(COALESCE(siret, ''), 1, 9) != ? THEN NULL ELSE siret END,
      siren = COALESCE(?, siren), email = COALESCE(?, email), phone = COALESCE(?, phone), ffe_number = COALESCE(?, ffe_number), vat_number = COALESCE(?, vat_number), vat_regime = ?, address = ?, updated_at = ? WHERE id = ?`,
    name, siret || null, siret || null, sirenIn || null, sirenIn || null, siret ? siret.slice(0, 9) : sirenIn || null, email || null, t(b.phone, 30) || null, t(b.ffe, 40) || null, vatNum || null, vat, address, nowIso(), club.id);
  // Réglages › Notifications : e-mails automatiques du club (lus par mail/reminders.ts).
  let mail: Record<string, unknown> | undefined;
  if (b.mail && typeof b.mail === "object") {
    const m = b.mail as Record<string, unknown>;
    const fresh = (await loadClub(c.env.DB, club.id))!;
    const next: Record<string, unknown> = { ...(fresh.settings.mail || {}) };
    for (const k of ["lesson_reminder", "care_reminder"]) if (typeof m[k] === "boolean") next[k] = m[k];
    mail = next;
    fresh.settings.mail = next;
    await saveSettings(c.env.DB, club.id, fresh.settings);
  }
  await audit(c.env.DB, { club_id: club.id, user_id: c.get("user")!.id, action: "club.update", target: club.id, data: mail ? { mail } : undefined });
  return c.json({ ok: true, name, vat_regime: vat, ...(mail ? { mail } : {}) });
});

/* Logo du club (Réglages › Identité) : PNG ou JPEG, 1 Mo au plus. Il est repris sur les factures PDF
   (pdf-lib n'intègre que PNG et JPEG) et dans les e-mails (/api/mail/logo/:clubId). */
const LOGO_MAX = 1_000_000;
function logoType(b: Uint8Array): "png" | "jpg" | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  return null;
}
app.post("/api/onboarding/logo", manager, async (c) => {
  const club = needClub(c);
  let form: FormData;
  try { form = await c.req.formData(); } catch { throw bad("invalid_form", "Envoyez le logo dans un formulaire (multipart)."); }
  const f = form.get("file") as unknown as File | null;
  if (!f || typeof f === "string" || typeof (f as File).arrayBuffer !== "function") throw bad("missing_file", "Choisissez une image pour le logo.");
  if (f.size > LOGO_MAX) throw new ApiError(413, "too_large", "Le logo dépasse 1 Mo : choisissez une image plus légère.");
  const bytes = new Uint8Array(await f.arrayBuffer());
  const type = logoType(bytes);
  if (!type) throw bad("invalid_type", "Le logo doit être une image PNG ou JPEG.");
  const old = await c.env.DB.prepare("SELECT logo_key FROM clubs WHERE id = ?").bind(club.id).first<{ logo_key: string | null }>();
  const key = `clubs/${club.id}/logo-${Date.now().toString(36)}.${type}`;
  await c.env.FILES.put(key, bytes, { httpMetadata: { contentType: type === "png" ? "image/png" : "image/jpeg" }, customMetadata: { club: club.id } });
  await run(c.env.DB, "UPDATE clubs SET logo_key = ?, updated_at = ? WHERE id = ?", key, nowIso(), club.id);
  if (old?.logo_key && old.logo_key !== key) await c.env.FILES.delete(old.logo_key).catch(() => {});
  await audit(c.env.DB, { club_id: club.id, user_id: c.get("user")!.id, action: "club.logo", target: club.id });
  return c.json({ ok: true, logo_key: key, url: `/api/mail/logo/${club.id}?v=${Date.now().toString(36)}` }, 201);
});
app.delete("/api/onboarding/logo", manager, async (c) => {
  const club = needClub(c);
  const old = await c.env.DB.prepare("SELECT logo_key FROM clubs WHERE id = ?").bind(club.id).first<{ logo_key: string | null }>();
  if (old?.logo_key) await c.env.FILES.delete(old.logo_key).catch(() => {});
  await run(c.env.DB, "UPDATE clubs SET logo_key = NULL, updated_at = ? WHERE id = ?", nowIso(), club.id);
  await audit(c.env.DB, { club_id: club.id, user_id: c.get("user")!.id, action: "club.logo.delete", target: club.id });
  return c.json({ ok: true });
});

app.post("/api/onboarding/sandbox", requireRole("owner"), async (c) => {
  const club = needClub(c);
  const cur = (await loadClub(c.env.DB, club.id))!;
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM records WHERE club_id = ? AND deleted = 0").bind(club.id).first<{ n: number }>();
  if (n && n.n > 0 && !cur.settings.sandbox) throw new ApiError(409, "club_not_empty", "Ce club contient déjà des données : les exemples sont chargés dans un club séparé.");
  cur.settings.sandbox = true;
  cur.settings.modulesOff = cur.settings.modulesOff || { gerant: [] };
  await saveSettings(c.env.DB, club.id, cur.settings);
  await saveOnboarding(c.env.DB, club.id, { ...cur.onb, answers: cur.onb.answers || {}, completed_at: cur.onb.completed_at || nowIso(), step: "sandbox", sandbox: true });
  await audit(c.env.DB, { club_id: club.id, user_id: c.get("user")!.id, action: "onboarding.sandbox", target: club.id });
  return c.json({ ok: true, sandbox: true });
});

app.post("/api/onboarding/reset", requireRole("owner"), async (c) => {
  const club = needClub(c);
  const b = await body<{ confirm?: unknown }>(c);
  if (b.confirm !== "EFFACER") throw bad("confirm_required", "Pour confirmer, envoyez « EFFACER ».");
  const cur = (await loadClub(c.env.DB, club.id))!;
  if (!cur.settings.sandbox) throw forbidden("Seul un club d'exemple peut être effacé d'un coup. Pour un vrai club, contactez le support.");
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM records WHERE club_id = ?").bind(club.id),
    c.env.DB.prepare("DELETE FROM onboarding_tasks WHERE club_id = ?").bind(club.id),
  ]);
  delete cur.settings.sandbox; delete cur.settings.club_ui; delete cur.settings.modulesOff;
  await saveSettings(c.env.DB, club.id, cur.settings);
  await saveOnboarding(c.env.DB, club.id, { answers: {} });
  await audit(c.env.DB, { club_id: club.id, user_id: c.get("user")!.id, action: "onboarding.reset", target: club.id });
  return c.json({ ok: true });
});

export default app;
/** Tâche planifiée facultative du lot (appelée par le cron du Worker) : purge du cache de recherche. */
export async function cron(env: AppEnv["Bindings"], expr: string): Promise<void> {
  if (expr !== "0 6 * * *") return;
  await run(env.DB, "DELETE FROM siret_cache WHERE at < ?", new Date(Date.now() - 7 * 864e5).toISOString());
}
