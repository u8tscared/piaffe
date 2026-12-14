/*
 * Espace admin · envoi de la prospection aux structures de la Base France.
 * Rien ne part tant que Marceau n'a pas cliqué « Lancer » (confirm: true) ; « Pause » arrête tout de suite.
 *   GET   /admin/api/envois                    campagne, compteurs, quota du jour, aperçu du prochain mail, prochains destinataires
 *   PATCH /admin/api/envois                    {subject?, body?, relance_subject?, relance_body?, from_name?, from_address?, reply_to?}
 *   POST  /admin/api/envois/preparer           {confirm: true}  remplit la file (adresses éligibles, dans l'ordre d'envoi)
 *   POST  /admin/api/envois/essai              {}  envoie le prochain mail de la file à l'admin connecté (rien ne change dans la file)
 *   POST  /admin/api/envois/lancer             {confirm: true}  |  POST /admin/api/envois/pause
 *   POST  /admin/api/envois/repondu            {email}  la structure a répondu : pas de relance
 * Public : GET/POST /api/prospection/stop?e=&t=  désinscription (lien signé, en-tête List-Unsubscribe en un clic).
 * Règles : du mardi au jeudi, 9 h – 11 h (Paris), 2 mails par minute au plus, chauffe 15 → 30 → 50 → 80 par jour,
 * texte simple, aucun pixel ni lien suivi, une seule relance 7 jours après, pause automatique si rebonds > 3 % ou 2 plaintes.
 */
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { all, one, run } from "../lib/db";
import { bad, body } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { b64url, b64urlDecode, hmacSha256, safeEqual } from "../lib/crypto";
import { toParis, parisOffsetMin } from "../mail/fmt";
import { deliver } from "../mail/providers";
import { adminLog, needConfirm } from "./access";
import { hostOf } from "./annuaire-extract";

type Env = AppEnv["Bindings"];
const app = new Hono<AppEnv>();
export const publicStop = new Hono<AppEnv>();

const DEFAULTS = {
  from_name: "Marceau de Stabl",
  from_address: "marceau@go.stablapp.fr",
  reply_to: "marceau@stablapp.fr",
  subject: "Un logiciel pour {nom} ?",
  body: "Bonjour,\n\nJe m'appelle Marceau. Avec Manon, nous avons créé Stabl, un logiciel de gestion pensé pour les écuries et les centres équestres : planning des reprises, pensions, facturation et un espace cavalier sur téléphone.\n\nSeriez-vous intéressé par une démo de 20 minutes ? Si oui, répondez simplement à ce mail avec l'adresse et le moment qui vous arrangent.\n\nBelle journée,\nMarceau Ruis\nStabl · stablapp.fr",
  relance_subject: "Re: Un logiciel pour {nom} ?",
  relance_body: "Bonjour,\n\nJe me permets de vous relancer : une démo de Stabl vous intéresserait-elle ? Vingt minutes suffisent, au moment qui vous arrange.\n\nBelle journée,\nMarceau Ruis\nStabl · stablapp.fr",
};
const PER_MINUTE = 2, WINDOW = { days: [2, 3, 4], from: 9, to: 11 }, RELANCE_DAYS = 7;
export function dailyCap(startedAt: string | null, now = new Date()): number {
  if (!startedAt) return 15;
  const d = Math.floor((now.getTime() - Date.parse(startedAt)) / 864e5);
  return d < 7 ? 15 : d < 14 ? 30 : d < 21 ? 50 : 80; // 80 : laisse de la place aux mails des clubs (Resend gratuit = 100 par jour)
}
export function inWindow(now = new Date()): boolean {
  const p = toParis(now);
  return WINDOW.days.includes(p.dow) && p.hh >= WINDOW.from && p.hh < WINDOW.to;
}
function parisDayStartUtc(now = new Date()): string {
  const p = toParis(now);
  const guess = new Date(Date.UTC(p.y, p.m - 1, p.d, 0, 0));
  return new Date(guess.getTime() - parisOffsetMin(guess) * 60000).toISOString();
}

async function campagne(db: D1Database) {
  let c = await one<any>(db, "SELECT * FROM prospection_campagne WHERE id = 'principale'");
  if (!c) {
    await run(db, "INSERT OR IGNORE INTO prospection_campagne (id, from_name, from_address, reply_to, subject, body, relance_subject, relance_body) VALUES ('principale',?,?,?,?,?,?,?)",
      DEFAULTS.from_name, DEFAULTS.from_address, DEFAULTS.reply_to, DEFAULTS.subject, DEFAULTS.body, DEFAULTS.relance_subject, DEFAULTS.relance_body);
    c = await one<any>(db, "SELECT * FROM prospection_campagne WHERE id = 'principale'");
  }
  return c;
}

/* ---------- Lien de désinscription signé ---------- */

async function stopToken(env: Env, email: string) { return b64url(await hmacSha256(env.SESSION_SECRET, "prospection-stop:" + email)).slice(0, 24); }
async function stopUrl(env: Env, email: string) {
  return `${(env.APP_URL || "").replace(/\/$/, "")}/api/prospection/stop?e=${b64url(new TextEncoder().encode(email))}&t=${await stopToken(env, email)}`;
}
async function readStop(env: Env, e: string, t: string): Promise<string | null> {
  try {
    const email = new TextDecoder().decode(b64urlDecode(e)).toLowerCase();
    return /@/.test(email) && safeEqual(t, await stopToken(env, email)) ? email : null;
  } catch { return null; }
}

/* ---------- Le mail ---------- */

const fill = (tpl: string, r: any) => tpl.replace(/\{nom\}/g, r.name || "votre structure").replace(/\{ville\}/g, r.city || "");
function origine(r: any): string {
  if (r.email_origin === "osm") return "sur OpenStreetMap (fiche publique de votre structure)";
  const h = hostOf(r.email_source || r.website);
  return h ? `sur le site ${h}` : "sur le site de votre structure";
}
export async function render(env: Env, c: any, r: any, etape: 1 | 2) {
  const stop = await stopUrl(env, r.email);
  const footer = `Vous recevez ce message parce que l'adresse ${r.email} est publiée ${origine(r)}. Stabl est un service de ${env.PLATFORM_LEGAL_NAME || "Marceau Ruis EI"}, SIREN ${(env.PLATFORM_SIREN || "934733122").replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}, ${env.PLATFORM_ADDRESS || ""}. Pour ne plus recevoir de message de notre part : ${stop} (ou répondez « stop »).`;
  const text = fill(etape === 1 ? c.body : c.relance_body, r) + "\n\n--\n" + footer;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = `<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">` +
    fill(etape === 1 ? c.body : c.relance_body, r).split(/\n{2,}/).map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("") +
    `<p style="margin:24px 0 0;font-size:12px;line-height:1.4;color:#777">${esc(footer).replace(esc(stop), `<a href="${esc(stop)}" style="color:#777">se désinscrire</a>`)}</p></body></html>`;
  return {
    subject: fill(etape === 1 ? c.subject : c.relance_subject, r), text, html, stop,
    headers: { "List-Unsubscribe": `<${stop}>, <mailto:${c.reply_to}?subject=stop>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

/* ---------- File d'envoi ---------- */

/** Remplit la file avec toutes les adresses éligibles (une lecture de la base, pas à chaque minute). */
async function prepare(db: D1Database) {
  const rows = await all<any>(db, `SELECT a.id, a.email, a.region, a.site_host, a.email_origin FROM annuaire a
    WHERE a.email IS NOT NULL
      AND a.email NOT IN (SELECT email FROM annuaire_optout)
      AND a.email NOT IN (SELECT email FROM email_suppressions)
      AND a.email NOT IN (SELECT lower(email) FROM prospects WHERE email IS NOT NULL)
      AND a.email NOT IN (SELECT lower(email) FROM users)
      AND a.email IN (SELECT email FROM annuaire WHERE email IS NOT NULL GROUP BY email HAVING COUNT(*) < 3)
      AND NOT EXISTS (SELECT 1 FROM prospection_envois e WHERE e.annuaire_id = a.id AND e.etape = 1)`);
  const seen = new Set<string>();
  const score = (r: any) => (r.region === "Auvergne-Rhone-Alpes" ? 0 : 10) + (r.email_origin === "site" && r.site_host && r.email.endsWith("@" + r.site_host) ? 0 : 1);
  rows.sort((a, b) => score(a) - score(b) || String(a.id).localeCompare(String(b.id)));
  const base = (await one<{ n: number }>(db, "SELECT COALESCE(MAX(rang), 0) AS n FROM prospection_envois"))?.n || 0;
  const stmts: D1PreparedStatement[] = [];
  let i = 0;
  for (const r of rows) {
    if (seen.has(r.email)) continue; // une adresse, un seul mail, même si deux fiches la partagent
    seen.add(r.email);
    stmts.push(db.prepare("INSERT OR IGNORE INTO prospection_envois (id, annuaire_id, email, etape, rang) VALUES (?,?,?,1,?)").bind(newId("pen"), r.id, r.email, base + ++i));
  }
  for (let k = 0; k < stmts.length; k += 300) await db.batch(stmts.slice(k, k + 300));
  return stmts.length;
}

async function blocked(db: D1Database, email: string) {
  return !!(await one(db, "SELECT 1 AS x FROM annuaire_optout WHERE email = ? UNION ALL SELECT 1 FROM email_suppressions WHERE email = ? LIMIT 1", email, email));
}

async function sendOne(env: Env, c: any, e: any) {
  const db = env.DB;
  const r = await one<any>(db, "SELECT id, name, city, email, email_origin, email_source, website FROM annuaire WHERE id = ?", e.annuaire_id);
  if (!r || !r.email || r.email !== e.email || (await blocked(db, e.email))) {
    await run(db, "UPDATE prospection_envois SET statut = 'ecarte', error = 'désinscrit, bloqué ou adresse changée' WHERE id = ?", e.id);
    return "ecarte";
  }
  if (e.etape === 2) {
    const first = await one<any>(db, "SELECT repondu_at FROM prospection_envois WHERE annuaire_id = ? AND etape = 1", e.annuaire_id);
    if (first?.repondu_at) { await run(db, "UPDATE prospection_envois SET statut = 'ecarte', error = 'a répondu' WHERE id = ?", e.id); return "ecarte"; }
  }
  const m = await render(env, c, r, e.etape);
  const res = await deliver(env, { id: e.id, fromName: c.from_name, fromAddress: c.from_address, to: e.email, replyTo: c.reply_to, subject: m.subject, html: m.html, text: m.text,
    headers: m.headers, attachments: [], tags: [{ name: "categorie", value: "prospection" }] });
  if (res.ok) { await run(db, "UPDATE prospection_envois SET statut = 'envoye', provider_id = ?, sent_at = ?, error = NULL WHERE id = ?", res.providerId, nowIso(), e.id); return "envoye"; }
  if (res.retry) { await run(db, "UPDATE prospection_envois SET error = ? WHERE id = ?", res.error.slice(0, 300), e.id); return "plus_tard"; }
  await run(db, "UPDATE prospection_envois SET statut = 'erreur', error = ? WHERE id = ?", res.error.slice(0, 300), e.id);
  // domaine non vérifié, clé refusée… : on met la campagne en pause plutôt que d'enchaîner les échecs
  if (/HTTP 40[13]/.test(res.error)) await run(db, "UPDATE prospection_campagne SET etat = 'pause', paused_reason = ? WHERE id = 'principale'", "Le fournisseur refuse l'envoi : " + res.error.slice(0, 160));
  return "erreur";
}

async function health(db: D1Database) {
  const s = await one<any>(db, `SELECT COUNT(*) AS sent, SUM(x.reason = 'hard_bounce') AS bounces, SUM(x.reason = 'complaint') AS complaints FROM prospection_envois e
    LEFT JOIN email_suppressions x ON x.email = e.email WHERE e.statut = 'envoye'`);
  const optouts = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM prospection_envois e JOIN annuaire_optout o ON o.email = e.email WHERE e.etape = 1 AND e.statut = 'envoye'");
  return { sent: s?.sent || 0, bounces: s?.bounces || 0, complaints: s?.complaints || 0, optouts: optouts?.n || 0 };
}

/** Cron de chaque minute. */
export async function cron(env: Env, now = new Date()): Promise<void> {
  const db = env.DB;
  const c = await one<any>(db, "SELECT * FROM prospection_campagne WHERE id = 'principale' AND etat = 'active'").catch(() => null);
  if (!c) return;
  const p = toParis(now);
  if (p.mm % 10 === 0) {
    const h = await health(db);
    if (h.complaints >= 2 || (h.sent >= 40 && h.bounces / h.sent > 0.03)) {
      await run(db, "UPDATE prospection_campagne SET etat = 'pause', paused_reason = ? WHERE id = 'principale'",
        `Pause automatique : ${h.bounces} adresses invalides et ${h.complaints} plaintes sur ${h.sent} envois.`);
      return;
    }
  }
  if (p.mm === 5) {
    // relances : 7 jours après le 1er mail, sans réponse ni désinscription
    await run(db, `INSERT OR IGNORE INTO prospection_envois (id, annuaire_id, email, etape, rang)
      SELECT 'pen_r' || substr(e.id, 5), e.annuaire_id, e.email, 2, e.rang FROM prospection_envois e
      WHERE e.etape = 1 AND e.statut = 'envoye' AND e.sent_at < ? AND e.repondu_at IS NULL LIMIT 200`, new Date(now.getTime() - RELANCE_DAYS * 864e5).toISOString());
  }
  if (!inWindow(now)) return;
  const today = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM prospection_envois WHERE etape IN (1, 2) AND sent_at >= ?", parisDayStartUtc(now));
  const left = dailyCap(c.started_at, now) - (today?.n || 0);
  if (left <= 0) return;
  // les relances passent avant les nouveaux
  const next = await all<any>(db, "SELECT * FROM prospection_envois WHERE statut = 'a_envoyer' ORDER BY etape DESC, rang LIMIT ?", Math.min(PER_MINUTE, left));
  for (const e of next) {
    const again = await one<any>(db, "SELECT etat FROM prospection_campagne WHERE id = 'principale'");
    if (again?.etat !== "active") return;
    await sendOne(env, c, e);
  }
}

/* ---------- Routes admin ---------- */

app.get("/admin/api/envois", async (c) => {
  const db = c.env.DB, camp = await campagne(db);
  const file = await all<any>(db, "SELECT statut, etape, COUNT(*) AS n FROM prospection_envois GROUP BY statut, etape");
  const today = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM prospection_envois WHERE etape IN (1, 2) AND sent_at >= ?", parisDayStartUtc());
  const replied = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM prospection_envois WHERE etape = 1 AND repondu_at IS NOT NULL");
  const prochains = await all<any>(db, `SELECT e.email, e.etape, a.name, a.city, a.region FROM prospection_envois e JOIN annuaire a ON a.id = e.annuaire_id
    WHERE e.statut = 'a_envoyer' ORDER BY e.etape DESC, e.rang LIMIT 15`);
  const erreurs = await all<any>(db, "SELECT email, error, etape FROM prospection_envois WHERE statut = 'erreur' ORDER BY rowid DESC LIMIT 10");
  let apercu = null;
  const first = await one<any>(db, `SELECT a.*, e.etape FROM prospection_envois e JOIN annuaire a ON a.id = e.annuaire_id WHERE e.statut = 'a_envoyer' ORDER BY e.etape DESC, e.rang LIMIT 1`);
  if (first) { const m = await render(c.env, camp, first, first.etape); apercu = { to: first.email, nom: first.name, subject: m.subject, text: m.text, html: m.html }; }
  return c.json({ campagne: camp, file, aujourdhui: today?.n || 0, plafond: dailyCap(camp.started_at), fenetre: "du mardi au jeudi, de 9 h à 11 h (Paris)", dans_la_fenetre: inWindow(),
    sante: await health(db), repondu: replied?.n || 0, prochains, erreurs, apercu, fournisseur: c.env.MAIL_PROVIDER });
});

app.patch("/admin/api/envois", async (c) => {
  const b = await body<Record<string, unknown>>(c);
  const db = c.env.DB, camp = await campagne(db);
  const keys = ["from_name", "from_address", "reply_to", "subject", "body", "relance_subject", "relance_body"] as const;
  const v: Record<string, string> = {};
  for (const k of keys) {
    const x = b[k] === undefined ? camp[k] : String(b[k] ?? "").trim();
    if (!x) throw bad("missing_field", "Ce champ ne peut pas être vide.", { field: k });
    if ((k === "from_address" || k === "reply_to") && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(x)) throw bad("invalid_email", "Adresse e-mail invalide.", { field: k });
    v[k] = x.slice(0, k.endsWith("body") ? 4000 : 200);
  }
  await run(db, `UPDATE prospection_campagne SET from_name = ?, from_address = ?, reply_to = ?, subject = ?, body = ?, relance_subject = ?, relance_body = ?, updated_at = ? WHERE id = 'principale'`,
    v.from_name, v.from_address, v.reply_to, v.subject, v.body, v.relance_subject, v.relance_body, nowIso());
  await adminLog(c, "envois.modifier", {});
  return c.json({ ok: true });
});

app.post("/admin/api/envois/preparer", async (c) => {
  needConfirm(await body<{ confirm?: unknown }>(c));
  await campagne(c.env.DB);
  const n = await prepare(c.env.DB);
  await adminLog(c, "envois.preparer", { data: { ajoutes: n } });
  return c.json({ ok: true, ajoutes: n });
});

app.post("/admin/api/envois/essai", async (c) => {
  const db = c.env.DB, camp = await campagne(db), me = c.get("user")!;
  const first = await one<any>(db, `SELECT a.*, e.etape FROM prospection_envois e JOIN annuaire a ON a.id = e.annuaire_id WHERE e.statut = 'a_envoyer' ORDER BY e.etape DESC, e.rang LIMIT 1`)
    || { name: "Écurie de démonstration", city: "Lyon", email: me.email, email_origin: "site", website: "https://exemple.fr", etape: 1 };
  const m = await render(c.env, camp, first, first.etape || 1);
  const res = await deliver(c.env, { id: newId("pes"), fromName: camp.from_name, fromAddress: camp.from_address, to: me.email, replyTo: camp.reply_to, subject: "[Essai] " + m.subject,
    html: m.html, text: m.text, headers: m.headers, attachments: [], tags: [{ name: "categorie", value: "prospection_essai" }] });
  await adminLog(c, "envois.essai", { data: { ok: res.ok } });
  if (!res.ok) return c.json({ ok: false, error: res.error }, 502);
  return c.json({ ok: true, to: me.email, pour: first.name });
});

app.post("/admin/api/envois/lancer", async (c) => {
  needConfirm(await body<{ confirm?: unknown }>(c));
  const db = c.env.DB;
  await campagne(db);
  const q = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM prospection_envois WHERE statut = 'a_envoyer'");
  if (!q?.n) throw bad("empty_queue", "La file est vide : préparez d'abord le lot.");
  await run(db, "UPDATE prospection_campagne SET etat = 'active', paused_reason = NULL, started_at = COALESCE(started_at, ?), updated_at = ? WHERE id = 'principale'", nowIso(), nowIso());
  await adminLog(c, "envois.lancer", { data: { file: q.n } });
  return c.json({ ok: true });
});

app.post("/admin/api/envois/pause", async (c) => {
  await run(c.env.DB, "UPDATE prospection_campagne SET etat = 'pause', paused_reason = 'Mise en pause depuis l''admin', updated_at = ? WHERE id = 'principale'", nowIso());
  await adminLog(c, "envois.pause", {});
  return c.json({ ok: true });
});

app.post("/admin/api/envois/repondu", async (c) => {
  const b = await body<{ email?: unknown }>(c);
  const email = String(b.email || "").trim().toLowerCase();
  const r = await run(c.env.DB, "UPDATE prospection_envois SET repondu_at = COALESCE(repondu_at, ?) WHERE email = ? AND etape = 1", nowIso(), email);
  await run(c.env.DB, "UPDATE prospection_envois SET statut = 'ecarte', error = 'a répondu' WHERE email = ? AND etape = 2 AND statut = 'a_envoyer'", email);
  if (!r.meta.changes) throw bad("not_found", "Aucun mail de prospection envoyé à cette adresse.");
  await adminLog(c, "envois.repondu", { data: { email } });
  return c.json({ ok: true });
});

/* ---------- Désinscription publique ---------- */

function page(title: string, text: string, form = "") {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;background:#f2f4f8;color:#0a1636;display:flex;min-height:100vh;align-items:center;justify-content:center}main{background:#fff;border-radius:16px;padding:32px;max-width:440px;margin:16px;box-shadow:0 4px 24px rgba(10,22,54,.08)}h1{font-size:22px;margin:0 0 12px}p{color:#59627c}button{background:#0a1636;color:#fff;border:0;border-radius:999px;padding:12px 24px;font-size:16px;font-weight:600;cursor:pointer}</style></head>
<body><main><h1>${title}</h1><p>${text}</p>${form}</main></body></html>`;
}
async function optout(env: Env, email: string, reason: string) {
  await run(env.DB, "INSERT OR IGNORE INTO annuaire_optout (email, reason) VALUES (?, ?)", email, reason);
  await run(env.DB, "UPDATE prospection_envois SET statut = 'ecarte', error = 'désinscrit' WHERE email = ? AND statut = 'a_envoyer'", email);
}
publicStop.get("/api/prospection/stop", async (c) => {
  const e = c.req.query("e") || "", t = c.req.query("t") || "";
  const email = await readStop(c.env, e, t);
  c.header("x-robots-tag", "noindex");
  if (!email) return c.html(page("Lien invalide", "Ce lien de désinscription n'est pas valide. Répondez « stop » au mail reçu et nous retirerons votre adresse."), 400);
  const safe = email.replace(/[<>&"]/g, "");
  return c.html(page("Ne plus recevoir nos messages", `Stabl n'écrira plus à ${safe}.`,
    `<form method="post" action="/api/prospection/stop?e=${encodeURIComponent(e)}&t=${encodeURIComponent(t)}"><button type="submit">Confirmer</button></form>`));
});
publicStop.post("/api/prospection/stop", async (c) => {
  const email = await readStop(c.env, c.req.query("e") || "", c.req.query("t") || "");
  if (!email) return c.html(page("Lien invalide", "Ce lien de désinscription n'est pas valide."), 400);
  await optout(c.env, email, "lien de désinscription");
  return c.html(page("C'est noté", "Votre adresse est retirée : vous ne recevrez plus de message de Stabl. Merci et belle journée."));
});

export default app;
