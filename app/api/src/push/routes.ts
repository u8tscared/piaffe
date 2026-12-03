/*
 * Notifications sur le téléphone et rappels programmés (« Rentrer Caramel au box · 16 h 30 »).
 *
 *   GET    /api/push/key                       {enabled, key} : clé publique VAPID pour s'abonner
 *   POST   /api/push/subscriptions             {endpoint, keys:{p256dh, auth}, ua?} : cet appareil reçoit les notifications
 *   DELETE /api/push/subscriptions             {endpoint} : cet appareil ne les reçoit plus
 *   GET    /api/push/subscriptions             mes appareils abonnés
 *   POST   /api/push/test                      envoie tout de suite « Les notifications sont activées » sur mes appareils
 *   POST   /api/reminders                      {title, body?, at, user?, url?, source?} → rappel programmé
 *   GET    /api/reminders?user=&status=&source=  rappels (gérant : tout le club ; sinon les siens)
 *   DELETE /api/reminders/:id                  annule un rappel en attente
 *   DELETE /api/reminders?source=t12[&user=]   annule les rappels en attente d'une fiche (tâche faite, supprimée…)
 *
 * Droits : session seulement (pas de clé d'API). Tout membre actif peut abonner son appareil. Rappels : un employé
 * ou un moniteur pour lui-même, un gérant pour toute personne de l'équipe (gérant, employé, moniteur) qui a un compte.
 * `user` accepte l'identifiant du compte (usr_…) ou celui de la fiche (s05, c01…), relié par l'invitation.
 *
 * Envoi : la tâche planifiée de chaque minute (« * * * * * ») envoie les rappels arrivés à échéance, au plus
 * PUSH_MAX_PER_RUN notifications par passage (le reste part la minute suivante). Un rappel en retard de plus de
 * 2 heures n'est plus envoyé (« expired »). Les abonnements que le service de push déclare morts (404, 410) sont supprimés.
 */
import { Hono, type Context } from "hono";
import type { AppEnv, Env, Role } from "../env";
import { all, audit, one, rateLimit, run } from "../lib/db";
import { ApiError, bad, body, forbidden, notFound, str, unauthorized } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { b64urlDecode } from "../lib/crypto";
import { buildPushRequest, vapidFromEnv, type Subscription } from "./webpush";
import { vapidFor } from "./vapid-store";

/** Appels sortants injectables (tests). */
let doFetch: (r: Request) => Promise<Response> = (r) => fetch(r);
export function setFetch(f: ((r: Request) => Promise<Response>) | null) { doFetch = f || ((r) => fetch(r)); }

export const CRON_EVERY_MINUTE = "* * * * *";
const MAX_SUBS_PER_USER = 10;
const MAX_PENDING_PER_CLUB = 5000;
const LATE_LIMIT_MS = 2 * 3600e3;      // au-delà, le rappel n'a plus de sens : on ne l'envoie pas
const MAX_AHEAD_MS = 400 * 864e5;
const STUCK_MS = 5 * 60e3;
const MAX_ATTEMPTS = 4;
const TEAM: Role[] = ["owner", "manager", "staff", "coach"];
const isManager = (r: Role) => r === "owner" || r === "manager";
const PUSH_HOST = /^https:\/\/[A-Za-z0-9.-]+(:\d+)?\//;

const app = new Hono<AppEnv>();

function ctx(c: Context<AppEnv>) {
  if (c.get("apiKey")) throw forbidden("Les notifications se gèrent depuis l'application, pas avec une clé d'API.");
  const u = c.get("user");
  if (!u) throw unauthorized();
  const m = c.get("membership"), club = c.get("club");
  if (!club || !m) throw new ApiError(403, "no_club", "Choisissez d'abord un club.");
  return { user: u, role: m.role, personRef: m.person_ref, clubId: club.id };
}

/* ---------- Abonnements ---------- */
app.get("/api/push/key", async (c) => {
  if (!c.get("user")) throw unauthorized();
  const v = await vapidFor(c.env);
  return c.json({ enabled: !!v, key: v ? v.publicKey : null });
});

app.get("/api/push/subscriptions", async (c) => {
  const w = ctx(c);
  const rows = await all<any>(c.env.DB, "SELECT id, ua, created_at, last_ok_at FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC", w.user.id);
  return c.json({ devices: rows });
});

app.post("/api/push/subscriptions", async (c) => {
  const w = ctx(c);
  if (!(await vapidFor(c.env))) throw new ApiError(409, "push_not_enabled", "Les notifications ne sont pas encore activées sur ce serveur.");
  const b = await body<any>(c);
  const endpoint = str(b.endpoint, "endpoint", { max: 1000 });
  if (!PUSH_HOST.test(endpoint)) throw bad("invalid_endpoint", "Adresse de notification invalide.");
  const keys = b.keys || {};
  const p256dh = str(keys.p256dh, "keys.p256dh", { max: 200 }), auth = str(keys.auth, "keys.auth", { max: 100 });
  let okKeys = false;
  try { okKeys = b64urlDecode(p256dh).length === 65 && b64urlDecode(p256dh)[0] === 4 && b64urlDecode(auth).length === 16; } catch { okKeys = false; }
  if (!okKeys) throw bad("invalid_keys", "Clés de notification invalides.");
  if (!(await rateLimit(c.env.DB, "push-sub:" + w.user.id, 30, 3600))) throw new ApiError(429, "rate_limited", "Trop d'essais. Réessayez dans une heure.");
  const ua = deviceLabel(typeof b.ua === "string" ? b.ua : c.req.header("user-agent") || "");
  const ex = await one<{ id: string }>(c.env.DB, "SELECT id FROM push_subscriptions WHERE endpoint = ?", endpoint);
  const id = ex?.id || newId("psh");
  if (ex) await run(c.env.DB, "UPDATE push_subscriptions SET user_id = ?, club_id = ?, p256dh = ?, auth = ?, ua = ?, fail_count = 0 WHERE id = ?", w.user.id, w.clubId, p256dh, auth, ua, id);
  else await run(c.env.DB, "INSERT INTO push_subscriptions (id, club_id, user_id, endpoint, p256dh, auth, ua, created_at) VALUES (?,?,?,?,?,?,?,?)", id, w.clubId, w.user.id, endpoint, p256dh, auth, ua, nowIso());
  /* au plus MAX_SUBS_PER_USER appareils : on retire les plus anciens */
  await run(c.env.DB, `DELETE FROM push_subscriptions WHERE user_id = ? AND id NOT IN
    (SELECT id FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`, w.user.id, w.user.id, MAX_SUBS_PER_USER);
  return c.json({ ok: true, id, ua }, ex ? 200 : 201);
});

app.delete("/api/push/subscriptions", async (c) => {
  const w = ctx(c);
  let endpoint = c.req.query("endpoint") || "";
  if (!endpoint) { try { const b = await c.req.json<any>(); endpoint = typeof b?.endpoint === "string" ? b.endpoint : ""; } catch { /* rien */ } }
  if (!endpoint) throw bad("missing_field", "Le champ « endpoint » est obligatoire.");
  const r = await run(c.env.DB, "DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?", endpoint, w.user.id);
  return c.json({ ok: true, removed: r.meta.changes || 0 });
});

app.post("/api/push/test", async (c) => {
  const w = ctx(c);
  const v = await vapidFor(c.env);
  if (!v) throw new ApiError(409, "push_not_enabled", "Les notifications ne sont pas encore activées sur ce serveur.");
  if (!(await rateLimit(c.env.DB, "push-test:" + w.user.id, 5, 600))) throw new ApiError(429, "rate_limited", "Trop d'essais. Réessayez dans quelques minutes.");
  const subs = await all<SubRow>(c.env.DB, "SELECT id, user_id, endpoint, p256dh, auth, fail_count FROM push_subscriptions WHERE user_id = ?", w.user.id);
  if (!subs.length) throw new ApiError(409, "no_device", "Aucun appareil n'est abonné. Activez d'abord les notifications sur ce téléphone.");
  const payload = { title: "Les notifications sont activées", body: "Vous recevrez ici vos rappels Stabl.", url: "/", tag: "stabl-test" };
  const res = await Promise.all(subs.map((s) => sendOne(c.env, v, s, payload, 600)));
  await applySubResults(c.env, res);
  return c.json({ ok: res.some((r) => r.ok), sent: res.filter((r) => r.ok).length, devices: subs.length });
});

/* ---------- Rappels ---------- */
/** Trouve le compte visé dans ce club : identifiant de compte (usr_…) ou de fiche (person_ref). */
async function resolveTarget(env: Env, clubId: string, ref: string) {
  return one<{ user_id: string; role: Role; person_ref: string | null; first: string | null; last: string | null }>(env.DB,
    `SELECT m.user_id, m.role, m.person_ref, u.first, u.last FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.club_id = ? AND m.status = 'active' AND (m.user_id = ? OR m.person_ref = ?) ORDER BY m.user_id = ? DESC LIMIT 1`, clubId, ref, ref, ref);
}

function parseAt(v: unknown): Date {
  if (typeof v !== "string" && typeof v !== "number") throw bad("missing_field", "Le champ « at » (date et heure du rappel) est obligatoire.", { field: "at" });
  const d = new Date(v);
  if (isNaN(d.getTime())) throw bad("invalid_field", "Date du rappel illisible.", { field: "at" });
  if (typeof v === "string" && !/(Z|[+-]\d\d:?\d\d)$/.test(v.trim())) throw bad("invalid_field", "La date du rappel doit préciser le fuseau (ex. 2026-12-01T15:30:00Z).", { field: "at" });
  const now = Date.now();
  if (d.getTime() < now - 5 * 60e3) throw bad("in_past", "Cette heure est déjà passée.", { field: "at" });
  if (d.getTime() > now + MAX_AHEAD_MS) throw bad("too_far", "Un rappel se programme au plus un an à l'avance.", { field: "at" });
  return d;
}

const SOURCE_ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;

app.post("/api/reminders", async (c) => {
  const w = ctx(c);
  if (!TEAM.includes(w.role)) throw forbidden("Les rappels sont réservés à l'équipe du club.");
  const b = await body<any>(c);
  const title = str(b.title, "title", { max: 120 });
  const text = str(b.body, "body", { max: 300, optional: true });
  const fire = parseAt(b.at);
  let url = str(b.url, "url", { max: 200, optional: true });
  if (url && !/^\/(?!\/)/.test(url)) throw bad("invalid_field", "L'écran à ouvrir doit être une adresse de l'appli (ex. /#emp-jour).", { field: "url" });
  const source = str(b.source, "source", { max: 64, optional: true });
  if (source && !SOURCE_ID.test(source)) throw bad("invalid_field", "Identifiant de fiche invalide.", { field: "source" });

  let targetId = w.user.id;
  const ref = typeof b.user === "string" ? b.user.trim() : "";
  if (ref && ref !== w.user.id && ref !== w.personRef) {
    if (!isManager(w.role)) throw forbidden("Vous pouvez programmer des rappels pour vous seulement. Demandez à un gérant.");
    const t = await resolveTarget(c.env, w.clubId, ref);
    if (!t) throw new ApiError(404, "no_account", "Cette personne n'a pas encore de compte Stabl. Invitez-la d'abord depuis l'équipe.");
    if (!TEAM.includes(t.role)) throw forbidden("Les rappels sont réservés à l'équipe du club.");
    targetId = t.user_id;
  }
  if (!(await rateLimit(c.env.DB, "reminders:" + w.user.id, 300, 3600))) throw new ApiError(429, "rate_limited", "Trop de rappels d'un coup. Réessayez dans une heure.");

  const fireIso = fire.toISOString();
  /* même fiche et même personne : on remplace le rappel en attente au lieu d'en créer un deuxième */
  if (source) {
    const ex = await one<{ id: string }>(c.env.DB, "SELECT id FROM reminders WHERE club_id = ? AND user_id = ? AND source_id = ? AND status = 'pending'", w.clubId, targetId, source);
    if (ex) {
      await run(c.env.DB, "UPDATE reminders SET title = ?, body = ?, url = ?, fire_at = ?, created_by = ? WHERE id = ?", title, text || null, url || null, fireIso, w.user.id, ex.id);
      return c.json({ reminder: await getReminder(c.env, w.clubId, ex.id), replaced: true });
    }
  }
  const pend = await one<{ n: number }>(c.env.DB, "SELECT COUNT(*) AS n FROM reminders WHERE club_id = ? AND status = 'pending'", w.clubId);
  if ((pend?.n || 0) >= MAX_PENDING_PER_CLUB) throw new ApiError(429, "too_many", "Trop de rappels en attente pour ce club.");
  const id = newId("rmd");
  await run(c.env.DB, `INSERT INTO reminders (id, club_id, user_id, created_by, title, body, url, fire_at, status, source_id, created_at)
    VALUES (?,?,?,?,?,?,?,?, 'pending', ?, ?)`, id, w.clubId, targetId, w.user.id, title, text || null, url || null, fireIso, source || null, nowIso());
  if (targetId !== w.user.id) await audit(c.env.DB, { club_id: w.clubId, user_id: w.user.id, action: "reminder.create", target: id, data: { for: targetId } });
  return c.json({ reminder: await getReminder(c.env, w.clubId, id) }, 201);
});

async function getReminder(env: Env, clubId: string, id: string) {
  return one<any>(env.DB, `SELECT r.id, r.user_id, r.title, r.body, r.url, r.fire_at AS at, r.status, r.source_id AS source, r.sent_at, r.created_by,
    TRIM(COALESCE(u.first,'') || ' ' || COALESCE(u.last,'')) AS user_name
    FROM reminders r JOIN users u ON u.id = r.user_id WHERE r.club_id = ? AND r.id = ?`, clubId, id);
}

app.get("/api/reminders", async (c) => {
  const w = ctx(c);
  if (!TEAM.includes(w.role)) throw forbidden("Les rappels sont réservés à l'équipe du club.");
  const where = ["r.club_id = ?"], args: unknown[] = [w.clubId];
  const userQ = c.req.query("user");
  if (!isManager(w.role)) { where.push("r.user_id = ?"); args.push(w.user.id); }
  else if (userQ) {
    const t = await resolveTarget(c.env, w.clubId, userQ);
    if (!t) return c.json({ reminders: [] });
    where.push("r.user_id = ?"); args.push(t.user_id);
  }
  const status = c.req.query("status") || "pending";
  if (status !== "all") { where.push("r.status = ?"); args.push(status); }
  const source = c.req.query("source");
  if (source) { where.push("r.source_id = ?"); args.push(source); }
  const rows = await all<any>(c.env.DB, `SELECT r.id, r.user_id, r.title, r.body, r.url, r.fire_at AS at, r.status, r.source_id AS source, r.sent_at, r.created_by,
    TRIM(COALESCE(u.first,'') || ' ' || COALESCE(u.last,'')) AS user_name
    FROM reminders r JOIN users u ON u.id = r.user_id WHERE ${where.join(" AND ")} ORDER BY r.fire_at ${status === "pending" ? "ASC" : "DESC"} LIMIT 500`, ...args);
  return c.json({ reminders: rows });
});

app.delete("/api/reminders/:id", async (c) => {
  const w = ctx(c);
  const r = await one<{ id: string; user_id: string; created_by: string | null; status: string }>(c.env.DB,
    "SELECT id, user_id, created_by, status FROM reminders WHERE club_id = ? AND id = ?", w.clubId, c.req.param("id"));
  if (!r) throw notFound("Ce rappel n'existe pas.");
  if (!isManager(w.role) && r.user_id !== w.user.id && r.created_by !== w.user.id) throw forbidden();
  if (r.status !== "pending") return c.json({ ok: true, status: r.status });
  await run(c.env.DB, "UPDATE reminders SET status = 'cancelled' WHERE id = ? AND status = 'pending'", r.id);
  return c.json({ ok: true, status: "cancelled" });
});

app.delete("/api/reminders", async (c) => {
  const w = ctx(c);
  if (!TEAM.includes(w.role)) throw forbidden("Les rappels sont réservés à l'équipe du club.");
  const source = c.req.query("source") || "";
  if (!source || !SOURCE_ID.test(source)) throw bad("missing_field", "Précisez la fiche (source) des rappels à annuler.");
  const where = ["club_id = ?", "source_id = ?", "status = 'pending'"], args: unknown[] = [w.clubId, source];
  if (!isManager(w.role)) { where.push("(user_id = ? OR created_by = ?)"); args.push(w.user.id, w.user.id); }
  else if (c.req.query("user")) {
    const t = await resolveTarget(c.env, w.clubId, c.req.query("user")!);
    if (!t) return c.json({ ok: true, cancelled: 0 });
    where.push("user_id = ?"); args.push(t.user_id);
  }
  const r = await run(c.env.DB, `UPDATE reminders SET status = 'cancelled' WHERE ${where.join(" AND ")}`, ...args);
  return c.json({ ok: true, cancelled: r.meta.changes || 0 });
});

/* ---------- Envoi ---------- */
interface SubRow { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; fail_count: number }
interface SendResult { sub: SubRow; ok: boolean; gone: boolean; retry: boolean; status: number }

async function sendOne(env: Env, v: ReturnType<typeof vapidFromEnv> & {}, sub: SubRow, payload: unknown, ttl: number): Promise<SendResult> {
  try {
    const req = await buildPushRequest(sub as Subscription, payload, v, { ttl, urgency: "high" });
    const r = await doFetch(req);
    try { await r.body?.cancel(); } catch { /* rien */ }
    const s = r.status;
    return { sub, ok: s >= 200 && s < 300, gone: s === 404 || s === 410, retry: s === 429 || s >= 500, status: s };
  } catch (e) {
    console.error("push: envoi impossible", (e as Error)?.message);
    return { sub, ok: false, gone: false, retry: true, status: 0 };
  }
}

/** Met à jour les abonnements après envoi : supprime les morts, compte les échecs (5 refus de suite : supprimé). */
async function applySubResults(env: Env, res: SendResult[]) {
  if (!res.length) return;
  const now = nowIso();
  const st: D1PreparedStatement[] = [];
  for (const r of res) {
    if (r.gone || (!r.ok && !r.retry && r.sub.fail_count + 1 >= 5)) st.push(env.DB.prepare("DELETE FROM push_subscriptions WHERE id = ?").bind(r.sub.id));
    else if (r.ok) st.push(env.DB.prepare("UPDATE push_subscriptions SET last_ok_at = ?, fail_count = 0 WHERE id = ?").bind(now, r.sub.id));
    else if (!r.retry) st.push(env.DB.prepare("UPDATE push_subscriptions SET fail_count = fail_count + 1 WHERE id = ?").bind(r.sub.id));
  }
  if (st.length) await env.DB.batch(st);
}

function maxPerRun(env: Env): number {
  const n = parseInt((env as any).PUSH_MAX_PER_RUN || "", 10);
  return n > 0 && n <= 500 ? n : 25;
}

/**
 * Envoie les rappels arrivés à échéance. Peu de requêtes à la base (limite de 50 par passage sur le palier
 * gratuit) : une lecture des rappels, une des abonnements, une réservation, un lot de mises à jour.
 */
export async function sendDueReminders(env: Env, now = Date.now()): Promise<{ sent: number; reminders: number; expired: number }> {
  const v = await vapidFor(env);
  const nowIsoS = new Date(now).toISOString();
  const db = env.DB;
  /* rattrapage : rappel resté « sending » (passage interrompu), rappels trop en retard */
  const [, exp] = await db.batch([
    db.prepare("UPDATE reminders SET status = 'pending' WHERE status = 'sending' AND fire_at <= ? AND attempts < ?").bind(new Date(now - STUCK_MS).toISOString(), MAX_ATTEMPTS),
    db.prepare("UPDATE reminders SET status = 'expired' WHERE status IN ('pending','sending') AND fire_at < ?").bind(new Date(now - LATE_LIMIT_MS).toISOString()),
  ]);
  const expired = exp.meta.changes || 0;
  if (!v) return { sent: 0, reminders: 0, expired };
  const budget = maxPerRun(env);
  const due = await all<{ id: string; club_id: string; user_id: string; title: string; body: string | null; url: string | null; fire_at: string; attempts: number; source_id: string | null }>(db,
    "SELECT id, club_id, user_id, title, body, url, fire_at, attempts, source_id FROM reminders WHERE status = 'pending' AND fire_at <= ? ORDER BY fire_at LIMIT ?", nowIsoS, budget);
  if (!due.length) return { sent: 0, reminders: 0, expired };
  const users = [...new Set(due.map((d) => d.user_id))];
  const subs = await all<SubRow>(db, `SELECT id, user_id, endpoint, p256dh, auth, fail_count FROM push_subscriptions WHERE user_id IN (${users.map(() => "?").join(",")})`, ...users);
  const byUser = new Map<string, SubRow[]>();
  for (const s of subs) { const l = byUser.get(s.user_id) || []; l.push(s); byUser.set(s.user_id, l); }

  /* on prend les rappels dans l'ordre tant que le budget d'envois le permet */
  const take: typeof due = [];
  let planned = 0;
  for (const d of due) {
    const n = (byUser.get(d.user_id) || []).length;
    if (take.length && planned + n > budget) break;
    take.push(d); planned += n;
  }
  /* réservation : un passage concurrent ne renverra pas le même rappel */
  const ids = take.map((d) => d.id);
  const claimed = await all<{ id: string }>(db, `UPDATE reminders SET status = 'sending', attempts = attempts + 1
    WHERE status = 'pending' AND id IN (${ids.map(() => "?").join(",")}) RETURNING id`, ...ids);
  const mine = new Set(claimed.map((r) => r.id));

  const jobs: Promise<{ rid: string; res: SendResult }>[] = [];
  const noDevice: string[] = [];
  for (const d of take) {
    if (!mine.has(d.id)) continue;
    const list = byUser.get(d.user_id) || [];
    if (!list.length) { noDevice.push(d.id); continue; }
    const deadline = Date.parse(d.fire_at) + LATE_LIMIT_MS;
    const ttl = Math.max(60, Math.floor((deadline - now) / 1000));
    const payload = { title: d.title, body: d.body || "", url: d.url || "/", tag: "rmd-" + (d.source_id || d.id), id: d.id, club: d.club_id, at: d.fire_at };
    for (const s of list) jobs.push(sendOne(env, v, s, payload, ttl).then((res) => ({ rid: d.id, res })));
  }
  const out = await Promise.all(jobs);
  await applySubResults(env, out.map((o) => o.res));

  const byRem = new Map<string, SendResult[]>();
  for (const o of out) { const l = byRem.get(o.rid) || []; l.push(o.res); byRem.set(o.rid, l); }
  const st: D1PreparedStatement[] = [];
  let sent = 0;
  for (const d of take) {
    if (!mine.has(d.id)) continue;
    if (noDevice.includes(d.id)) { st.push(db.prepare("UPDATE reminders SET status = 'no_device', error = ? WHERE id = ?").bind("Aucun appareil abonné", d.id)); continue; }
    const rs = byRem.get(d.id) || [];
    const okN = rs.filter((r) => r.ok).length;
    sent += okN;
    if (okN) st.push(db.prepare("UPDATE reminders SET status = 'sent', sent_at = ?, error = NULL WHERE id = ?").bind(nowIsoS, d.id));
    else if (rs.some((r) => r.retry) && d.attempts + 1 < MAX_ATTEMPTS) st.push(db.prepare("UPDATE reminders SET status = 'pending', error = ? WHERE id = ?").bind("Service de notification indisponible, nouvel essai", d.id));
    else if (rs.every((r) => r.gone)) st.push(db.prepare("UPDATE reminders SET status = 'no_device', error = ? WHERE id = ?").bind("Appareil désabonné", d.id));
    else st.push(db.prepare("UPDATE reminders SET status = 'failed', error = ? WHERE id = ?").bind("Refusé par le service de notification (" + rs.map((r) => r.status).join(", ") + ")", d.id));
  }
  if (st.length) await db.batch(st);
  return { sent, reminders: mine.size, expired };
}

export async function cron(env: Env, expr: string): Promise<void> {
  if (expr === "0 6 * * *") {
    await run(env.DB, "DELETE FROM reminders WHERE status <> 'pending' AND fire_at < ?", new Date(Date.now() - 30 * 864e5).toISOString());
    return;
  }
  await sendDueReminders(env);
}

/** « iPhone », « Android · Chrome », « Mac · Safari »… (jamais l'en-tête complet). */
export function deviceLabel(ua: string): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "Appareil";
  const br = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return br && !/iPhone|iPad/.test(os) ? os + " · " + br : os;
}

export default app;
