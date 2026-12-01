/*
 * Espace admin · prospection : centres équestres à démarcher (tournée de Lyon, relevée dans l'annuaire FFE).
 * Aucun e-mail ne part d'ici : on appelle, on note, on rappelle, on va sur place.
 *   GET    /admin/api/prospects?q=&statut=              liste (tous les champs), comptes par statut
 *   GET    /admin/api/prospects/:id                     fiche + journal
 *   POST   /admin/api/prospects                         {name, city?, email?, phone?, source?, notes?, ...}
 *   POST   /admin/api/prospects/import                  {csv, confirm: true}  (colonnes : nom, ville, e-mail, source, téléphone, notes)
 *   PATCH  /admin/api/prospects/:id                     {status?, notes?, callback_at?, visit_at?, contact_name?, ...}
 *   POST   /admin/api/prospects/:id/events              {kind: appel|visite|note, status?, text?, callback_at?, visit_at?}
 *   DELETE /admin/api/prospects/:id                     {confirm: true}
 * Les dates de rappel et de visite sont l'heure de Paris, au format « AAAA-MM-JJTHH:MM » (celui des champs datetime-local).
 */
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { all, one, run } from "../lib/db";
import { ApiError, bad, body, isEmail, notFound } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { adminLog, needConfirm } from "./access";
import { parseProspectsCsv, type ProspectIn } from "./metrics";

const app = new Hono<AppEnv>();
export const PROSPECT_STATUSES = ["a_appeler", "appele", "rappeler", "visite_prevue", "interesse", "pas_interesse", "client"] as const;
const EVENT_KINDS = ["appel", "visite", "note"] as const;
const FIELDS = "id, name, city, email, phone, phone2, website, address, postcode, contact_name, source, status, notes, club_id, last_contact_at, callback_at, visit_at, calls, lat, lng, km, sector, kind, ffe_number, ffe_status, labels, created_at, updated_at";
/** « 2026-12-03T14:30 » ou « 2026-12-03 » ; vide = pas de date. */
function localDate(v: unknown, field: string): string | null {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const m = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/.exec(s);
  if (!m || isNaN(Date.parse(m[1]))) throw bad("invalid_date", "Date invalide.", { field });
  return m[2] ? m[1] + "T" + m[2] : m[1];
}

const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

app.get("/admin/api/prospects", async (c) => {
  const q = clean(c.req.query("q"), 80).toLowerCase(), st = c.req.query("statut") || "";
  const like = "%" + q.replace(/[%_]/g, "") + "%";
  const digits = q.replace(/[^0-9]/g, "").length >= 4 ? q.replace(/[^0-9]/g, "") : "";
  const rows = await all<any>(c.env.DB, `SELECT ${FIELDS} FROM prospects
    WHERE (? = '' OR status = ?) AND (? = '' OR lower(name) LIKE ? OR lower(COALESCE(city,'')) LIKE ? OR lower(COALESCE(email,'')) LIKE ? OR lower(COALESCE(contact_name,'')) LIKE ? OR (? <> '' AND replace(COALESCE(phone,''),' ','') LIKE ?))
    ORDER BY COALESCE(km, 999), name LIMIT 1000`, st, st, q, like, like, like, like, digits, "%" + digits + "%");
  const counts = await all<{ status: string; n: number }>(c.env.DB, "SELECT status, COUNT(*) AS n FROM prospects GROUP BY status");
  return c.json({ prospects: rows, counts: Object.fromEntries(counts.map((x) => [x.status, x.n])) });
});

app.get("/admin/api/prospects/:id", async (c) => {
  const p = await one<any>(c.env.DB, `SELECT ${FIELDS} FROM prospects WHERE id = ?`, c.req.param("id"));
  if (!p) throw notFound("Prospect introuvable.");
  const events = await all<any>(c.env.DB, `SELECT e.id, e.at, e.kind, e.status, e.text, u.email AS by_email, u.first AS by_name FROM prospect_events e
    LEFT JOIN users u ON u.id = e.by_user WHERE e.prospect_id = ? ORDER BY e.at DESC LIMIT 200`, p.id);
  return c.json({ prospect: p, events });
});

async function insert(db: D1Database, p: ProspectIn, by: string | null) {
  const email = p.email || null;
  if (email) {
    const ex = await one(db, "SELECT id FROM prospects WHERE email = ?", email);
    if (ex) return { created: false, id: (ex as any).id as string };
  } else {
    const ex = await one(db, "SELECT id FROM prospects WHERE lower(name) = lower(?) AND lower(COALESCE(city,'')) = lower(?)", p.name, p.city || "");
    if (ex) return { created: false, id: (ex as any).id as string };
  }
  const id = newId("prs");
  const x = p as ProspectIn & { address?: string; website?: string; contact_name?: string };
  await run(db, "INSERT INTO prospects (id, name, city, email, phone, source, notes, address, website, contact_name, status, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,'a_appeler',?)",
    id, p.name, p.city || null, email, p.phone || null, p.source || null, p.notes || null, x.address || null, x.website || null, x.contact_name || null, by);
  return { created: true, id };
}

app.post("/admin/api/prospects", async (c) => {
  const b = await body<Record<string, unknown>>(c);
  const p: ProspectIn = { name: clean(b.name, 160), city: clean(b.city, 80), email: clean(b.email, 254).toLowerCase(), phone: clean(b.phone, 40), source: clean(b.source, 120), notes: clean(b.notes, 2000) };
  let website = clean(b.website, 300);
  if (website && !/^https?:\/\//i.test(website)) website = "https://" + website;
  Object.assign(p, { address: clean(b.address, 200), website, contact_name: clean(b.contact_name, 120) });
  if (!p.name) throw bad("missing_field", "Indiquez le nom du centre.", { field: "name" });
  if (p.email && !isEmail(p.email)) throw bad("invalid_email", "Cette adresse e-mail n'est pas valide.", { field: "email" });
  if (p.email && !p.source) throw bad("missing_field", "Indiquez d'où vient cette adresse (annuaire, salon, site du centre…).", { field: "source" });
  const r = await insert(c.env.DB, p, c.get("user")!.id);
  if (!r.created) throw new ApiError(409, "duplicate", "Ce centre est déjà dans la liste.");
  await adminLog(c, "prospect.create", { target: r.id, data: { name: p.name } });
  return c.json({ ok: true, id: r.id }, 201);
});

app.post("/admin/api/prospects/import", async (c) => {
  const b = await body<{ csv?: unknown; confirm?: unknown; source?: unknown }>(c);
  const csv = String(b.csv || "");
  if (!csv.trim()) throw bad("missing_field", "Collez ou déposez un fichier CSV.", { field: "csv" });
  if (csv.length > 2_000_000) throw bad("too_large", "Fichier trop gros : 2 Mo au maximum.");
  const parsed = parseProspectsCsv(csv);
  const fallbackSource = clean(b.source, 120);
  const rows = parsed.rows.map((r) => ({ ...r, source: r.source || fallbackSource }));
  const noSource = rows.filter((r) => r.email && !r.source).length;
  if (b.confirm !== true) return c.json({ preview: true, rows: rows.length, rejected: parsed.rejected.slice(0, 50), columns: parsed.columns, sample: rows.slice(0, 5), missing_source: noSource });
  needConfirm(b);
  if (noSource) throw bad("missing_source", `${noSource} ligne(s) ont un e-mail sans origine : ajoutez une colonne « source » ou indiquez l'origine du fichier.`);
  let created = 0, skipped = 0;
  for (const r of rows) { const x = await insert(c.env.DB, r, c.get("user")!.id); if (x.created) created++; else skipped++; }
  await adminLog(c, "prospect.import", { data: { created, skipped, rejected: parsed.rejected.length } });
  return c.json({ ok: true, created, skipped, rejected: parsed.rejected.slice(0, 50) });
});

app.patch("/admin/api/prospects/:id", async (c) => {
  const b = await body<Record<string, unknown>>(c);
  const p = await one<any>(c.env.DB, "SELECT * FROM prospects WHERE id = ?", c.req.param("id"));
  if (!p) throw notFound("Prospect introuvable.");
  const status = b.status === undefined ? p.status : String(b.status);
  if (!(PROSPECT_STATUSES as readonly string[]).includes(status)) throw bad("invalid_field", "Statut inconnu.", { field: "status", allowed: PROSPECT_STATUSES });
  const f = (k: string, max: number) => (b[k] === undefined ? p[k] : clean(b[k], max) || null);
  const email = b.email === undefined ? p.email : clean(b.email, 254).toLowerCase() || null;
  if (email && !isEmail(email)) throw bad("invalid_email", "Cette adresse e-mail n'est pas valide.", { field: "email" });
  const contacted = status !== p.status && status !== "a_appeler" ? nowIso() : p.last_contact_at;
  const callback = b.callback_at === undefined ? p.callback_at : localDate(b.callback_at, "callback_at");
  const visit = b.visit_at === undefined ? p.visit_at : localDate(b.visit_at, "visit_at");
  let website = f("website", 300);
  if (website && !/^https?:\/\//i.test(website)) website = "https://" + website;
  try {
    await run(c.env.DB, `UPDATE prospects SET name = ?, city = ?, email = ?, phone = ?, phone2 = ?, website = ?, address = ?, postcode = ?, contact_name = ?, source = ?, notes = ?,
      status = ?, last_contact_at = ?, callback_at = ?, visit_at = ?, updated_at = ? WHERE id = ?`,
      f("name", 160) || p.name, f("city", 80), email, f("phone", 40), f("phone2", 40), website, f("address", 200), f("postcode", 10), f("contact_name", 120), f("source", 120), f("notes", 4000),
      status, contacted, callback, visit, nowIso(), p.id);
  } catch (e) {
    if (String((e as Error).message).includes("UNIQUE")) throw new ApiError(409, "duplicate", "Un autre prospect a déjà cette adresse e-mail.");
    throw e;
  }
  if (status !== p.status) await run(c.env.DB, "INSERT INTO prospect_events (id, prospect_id, by_user, kind, status, text) VALUES (?,?,?,?,?,?)", newId("pev"), p.id, c.get("user")!.id, "note", status, null);
  await adminLog(c, "prospect.update", { target: p.id, data: { status: status !== p.status ? status : undefined } });
  return c.json({ ok: true, status });
});

/** Noter un appel, une visite ou une simple note : journal + statut + prochain rappel ou visite. */
app.post("/admin/api/prospects/:id/events", async (c) => {
  const b = await body<Record<string, unknown>>(c);
  const p = await one<any>(c.env.DB, "SELECT id, status, callback_at, visit_at FROM prospects WHERE id = ?", c.req.param("id"));
  if (!p) throw notFound("Prospect introuvable.");
  const kind = String(b.kind || "note");
  if (!(EVENT_KINDS as readonly string[]).includes(kind)) throw bad("invalid_field", "Type de note inconnu.", { field: "kind", allowed: EVENT_KINDS });
  const status = b.status === undefined || b.status === "" ? p.status : String(b.status);
  if (!(PROSPECT_STATUSES as readonly string[]).includes(status)) throw bad("invalid_field", "Statut inconnu.", { field: "status", allowed: PROSPECT_STATUSES });
  const text = clean(b.text, 4000) || null;
  if (kind === "note" && !text && status === p.status) throw bad("missing_field", "Écrivez une note.", { field: "text" });
  let callback = b.callback_at === undefined ? p.callback_at : localDate(b.callback_at, "callback_at");
  let visit = b.visit_at === undefined ? p.visit_at : localDate(b.visit_at, "visit_at");
  if (status === "rappeler" && !callback) throw bad("missing_field", "Indiquez quand rappeler.", { field: "callback_at" });
  if (status === "visite_prevue" && !visit) throw bad("missing_field", "Indiquez la date de la visite.", { field: "visit_at" });
  if (status !== "rappeler" && b.callback_at === undefined) callback = null; // le rappel prévu est fait
  if (kind === "visite" && b.visit_at === undefined && status !== "visite_prevue") visit = null; // la visite a eu lieu
  const at = nowIso(), id = newId("pev");
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO prospect_events (id, prospect_id, at, by_user, kind, status, text) VALUES (?,?,?,?,?,?,?)").bind(id, p.id, at, c.get("user")!.id, kind, status, text),
    c.env.DB.prepare(`UPDATE prospects SET status = ?, callback_at = ?, visit_at = ?, calls = calls + ?, last_contact_at = CASE WHEN ? = 'note' THEN last_contact_at ELSE ? END, updated_at = ? WHERE id = ?`)
      .bind(status, callback, visit, kind === "appel" ? 1 : 0, kind, at, at, p.id),
  ]);
  await adminLog(c, "prospect.event", { target: p.id, data: { kind, status: status !== p.status ? status : undefined } });
  return c.json({ ok: true, id, status, callback_at: callback, visit_at: visit }, 201);
});

app.delete("/admin/api/prospects/:id", async (c) => {
  const b = await body<{ confirm?: unknown }>(c);
  needConfirm(b);
  const p = await one<any>(c.env.DB, "SELECT id, name FROM prospects WHERE id = ?", c.req.param("id"));
  if (!p) throw notFound("Prospect introuvable.");
  await run(c.env.DB, "DELETE FROM prospects WHERE id = ?", p.id);
  await adminLog(c, "prospect.delete", { target: p.id, data: { name: p.name } });
  return c.json({ ok: true });
});

export default app;
