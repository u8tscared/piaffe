/*
 * Espace admin · Base France : toutes les structures équestres de France et leur e-mail public, pour la prospection.
 * Rien ne part d'ici : on relève, on trie, on exporte. L'envoi se décide à part, avec l'accord de Marceau.
 *   GET  /admin/api/annuaire                 état de la collecte et chiffres (par région, par source)
 *   POST /admin/api/annuaire/lancer          {confirm: true}  prépare la grille FFE et les tuiles OpenStreetMap (une seule fois)
 *   POST /admin/api/annuaire/avancer         {quoi?: auto|crawl}  une étape (aussi lancée chaque minute par le cron)
 *   GET  /admin/api/annuaire/lignes          ?tout=1&apres=<id>  lignes par 1000 (l'appli en fait le CSV)
 *   POST /admin/api/annuaire/relire          {statut: erreur|aucun, confirm: true}  remet ces sites à lire
 *   POST /admin/api/annuaire/nettoyer        {confirm: true}  repasse les filtres sur les adresses gardées
 *   POST /admin/api/annuaire/optout          {email, reason?}  désinscription : plus jamais exportée
 * Étapes, dans l'ordre : 1) annuaire FFE par cercles (resserrés là où il y a plus de 150 clubs),
 * 2) OpenStreetMap par tuiles de 1°, 3) fusion des deux (même site, ou même endroit à 400 m près),
 * 4) lecture du site de chaque club (accueil, puis contact et mentions légales), robots.txt respecté.
 */
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { all, one, run } from "../lib/db";
import { bad, body } from "../lib/http";
import { nowIso } from "../lib/ids";
import { adminLog, needConfirm } from "./access";
import {
  contactLinks, extractEmails, ffeGrid, hostOf, plausibleEmail, nameSimilarity, normalizeSite, osmTiles, robotsAllows, robotsRules, scoreEmail,
} from "./annuaire-extract";

type Env = AppEnv["Bindings"];
const app = new Hono<AppEnv>();

export const UA = "Mozilla/5.0 (compatible; StablBot/1.0; +https://stablapp.fr)";
const FFE_API = "https://www.ffe.com/api/locator/";
// Serveurs publics Overpass (OpenStreetMap), essayés tour à tour : ils saturent souvent.
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const FFE_PER_STEP = 2, SITES_PER_STEP = 1, PAGE_MAX = 150_000, TIMEOUT = 8000;
const FFE_CAP = 150; // l'annuaire plafonne à 152 réponses : au-delà de 150, on resserre la grille

/* ---------- Réseau ---------- */

async function getText(url: string, max = PAGE_MAX, accept = "text/html,application/xhtml+xml,*/*;q=0.5"): Promise<{ ok: boolean; status: number; url: string; text: string; type: string }> {
  const r = await fetch(url, { headers: { "user-agent": UA, accept, "accept-language": "fr-FR,fr;q=0.9" }, redirect: "follow", signal: AbortSignal.timeout(TIMEOUT) });
  const type = r.headers.get("content-type") || "";
  if (!r.body) return { ok: r.ok, status: r.status, url: r.url || url, text: "", type };
  const reader = r.body.getReader();
  const chunks: Uint8Array[] = [];
  let n = 0;
  while (n < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    n += value.length;
  }
  reader.cancel().catch(() => {});
  const buf = new Uint8Array(Math.min(n, max));
  let o = 0;
  for (const c of chunks) { const k = Math.min(c.length, buf.length - o); buf.set(c.subarray(0, k), o); o += k; if (o >= buf.length) break; }
  return { ok: r.ok, status: r.status, url: r.url || url, text: new TextDecoder("utf-8").decode(buf), type };
}

/* ---------- 1. Annuaire FFE ---------- */

const title = (s: string) => s.toLowerCase().replace(/(^|[\s'’\-(])([a-zà-ÿ])/g, (_m, a, b) => a + b.toUpperCase()).replace(/\b(De|Du|Des|La|Le|Les|Et|En|D'|L')\b/g, (w) => w.toLowerCase()).replace(/^./, (c) => c.toUpperCase());

/** Combien des fiches renvoyées ne sont pas encore dans la base (une seule requête groupée). */
async function countNew(env: Env, list: any[]): Promise<number> {
  const ids = list.filter((x) => x && x.numpublic).map((x) => "ffe" + x.numpublic);
  if (!ids.length) return 0;
  let known = 0;
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const r = await one<{ n: number }>(env.DB, `SELECT COUNT(*) AS n FROM annuaire WHERE id IN (${part.map(() => "?").join(",")})`, ...part);
    known += r?.n || 0;
  }
  return ids.length - known;
}

async function ffePoint(env: Env, p: { id: number; lat: number; lng: number; size: number }) {
  const r = await fetch(`${FFE_API}${p.lat}/${p.lng}`, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("FFE " + r.status);
  const j = (await r.json()) as Record<string, any> | any[];
  const list: any[] = Array.isArray(j) ? j : Object.values(j || {});
  const stmts: D1PreparedStatement[] = [];
  for (const x of list) {
    if (!x || !x.numpublic || !x.name) continue;
    const site = normalizeSite(x.www);
    const labels = Array.isArray(x.labels) ? x.labels.map((l: any) => l.libelle).filter(Boolean).join("|") : "";
    const email = typeof x.email === "string" && !/^https?:/i.test(x.email) && /@/.test(x.email) ? x.email.toLowerCase() : null;
    stmts.push(env.DB.prepare(`INSERT OR IGNORE INTO annuaire (id, origin, name, ffe_number, ffe_status, labels, address, postcode, city, dep, region, lat, lng, phone, phone2, website, site_host, ffe_contact_url,
        email, email_source, email_origin, crawl_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
      "ffe" + x.numpublic, "ffe", title(String(x.name)), String(x.numpublic), x.statut || null, labels || null,
      [x.rue_1, x.rue_2].filter(Boolean).map((s: string) => title(s)).join(", ") || null, x.cpostal || null, x.ville ? title(String(x.ville)) : null, x.dep || null, x.cre?.name ? title(String(x.cre.name)) : null,
      x.lat ? +x.lat : null, x.long ? +x.long : null, x.tel1 || null, x.tel2 && x.tel2 !== x.tel1 ? x.tel2 : null,
      site.url, site.url ? hostOf(site.url) : null, typeof x.email === "string" && /^https?:/i.test(x.email) ? x.email : null,
      email, email ? "Annuaire FFE (ffe.com/trouver-un-club)" : null, email ? "ffe" : null,
      site.url ? (site.social ? "reseau_social" : /\.ffe\.com$/.test(hostOf(site.url) || "") ? "site_ffe" : "todo") : "sans_site"));
  }
  // Plafond atteint avant de couvrir la case : on la coupe en 4 (sinon les 152 réponses couvrent déjà toute la case).
  const far = Math.max(0, ...list.map((x) => Math.hypot((+x.lat - p.lat) * 111, (+x.long - p.lng) * 111 * Math.cos(p.lat * Math.PI / 180))).filter(Number.isFinite));
  const halfDiag = p.size * 111 * 0.9;
  // On n'a que le nombre de fiches nouvelles après coup : un point qui n'apporte presque rien ne se recoupe plus.
  const fresh = p.size >= 0.3 ? 99 : await countNew(env, list);
  if (list.length >= FFE_CAP && far < halfDiag && p.size > 0.04 && fresh >= 5) {
    const h = p.size / 4;
    for (const [a, b] of [[-h, -h], [-h, h], [h, -h], [h, h]])
      stmts.push(env.DB.prepare("INSERT INTO annuaire_points (kind, lat, lng, size) VALUES ('ffe',?,?,?)").bind(+(p.lat + a).toFixed(5), +(p.lng + b * 1.4).toFixed(5), p.size / 2));
  }
  stmts.push(env.DB.prepare("UPDATE annuaire_points SET status = 'ok', found = ?, done_at = ? WHERE id = ?").bind(list.length, nowIso(), p.id));
  await env.DB.batch(stmts);
  return list.length;
}

/* ---------- 2. OpenStreetMap ---------- */

/** Serveur saturé : on réessaiera plus tard, sans compter d'échec. */
class Busy extends Error {}

async function osmTile(env: Env, p: { id: number; lat: number; lng: number; size: number }) {
  const bb = `${p.lat},${p.lng},${p.lat + p.size},${p.lng + p.size}`;
  const q = `[out:json][timeout:50];(nwr["leisure"="horse_riding"][~"^(contact:)?(email|website)$"~"."](${bb});nwr["sport"="equestrian"][~"^(contact:)?(email|website)$"~"."](${bb}););out center tags;`;
  const server = OVERPASS[Math.floor(Date.now() / 60e3) % OVERPASS.length];
  const r = await fetch(server, { method: "POST", headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(60000) });
  if (r.status === 429 || r.status >= 500) throw new Busy("Overpass occupé (" + r.status + ")");
  if (!r.ok) throw new Error("Overpass " + r.status);
  const txt = await r.text();
  // un serveur en panne répond parfois 200 avec un message d'erreur en XML
  if (!txt.trimStart().startsWith("{")) throw new Busy("Overpass indisponible");
  const j = JSON.parse(txt) as { elements?: any[] };
  const stmts: D1PreparedStatement[] = [];
  for (const e of j.elements || []) {
    const t = e.tags || {};
    const email = String(t.email || t["contact:email"] || "").split(/[;,\s]/)[0].toLowerCase().trim() || null;
    const site = normalizeSite(t.website || t["contact:website"] || t.url);
    const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
    if (!email && !site.url) continue;
    stmts.push(env.DB.prepare("INSERT OR IGNORE INTO annuaire_osm (id, name, lat, lng, email, website, site_host, phone, city, postcode) VALUES (?,?,?,?,?,?,?,?,?,?)").bind(
      e.type[0] + e.id, t.name || null, lat ?? null, lng ?? null, email && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email) ? email : null,
      site.url, site.url && !site.social ? hostOf(site.url) : null, t.phone || t["contact:phone"] || null, t["addr:city"] || null, t["addr:postcode"] || null));
  }
  stmts.push(env.DB.prepare("UPDATE annuaire_points SET status = 'ok', found = ?, done_at = ? WHERE id = ?").bind(stmts.length, nowIso(), p.id));
  await env.DB.batch(stmts);
  return stmts.length - 1;
}

/* ---------- 3. Fusion FFE + OpenStreetMap ---------- */

async function merge(env: Env) {
  const db = env.DB;
  // a) même site web
  await run(db, `UPDATE annuaire_osm SET merged_into = (SELECT a.id FROM annuaire a WHERE a.site_host = annuaire_osm.site_host AND a.origin = 'ffe' LIMIT 1)
    WHERE merged_into IS NULL AND site_host IS NOT NULL`);
  // b) même endroit (≈ 400 m) : on vérifie le nom en JavaScript quand il y en a un
  const rest = await all<any>(db, "SELECT id, name, lat, lng FROM annuaire_osm WHERE merged_into IS NULL AND lat IS NOT NULL LIMIT 300");
  if (rest.length) {
    // une seule requête groupée pour tous les voisins (limite de 50 requêtes par appel du palier gratuit)
    const near = await db.batch(rest.map((o) => db.prepare("SELECT id, name, lat, lng FROM annuaire WHERE origin = 'ffe' AND lat BETWEEN ? AND ? AND lng BETWEEN ? AND ?")
      .bind(o.lat - 0.0036, o.lat + 0.0036, o.lng - 0.0052, o.lng + 0.0052)));
    const upd = rest.map((o, i) => {
      const c = (near[i].results || []) as any[];
      const best = c.map((x) => ({ x, s: o.name ? nameSimilarity(o.name, x.name) : 0.5, d: Math.hypot(x.lat - o.lat, (x.lng - o.lng) * 0.7) }))
        .filter((k) => k.s >= 0.5 || (k.d < 0.0012 && c.length === 1)).sort((a, b) => b.s - a.s || a.d - b.d)[0];
      return db.prepare("UPDATE annuaire_osm SET merged_into = ? WHERE id = ?").bind(best ? best.x.id : "-", o.id);
    });
    await db.batch(upd);
  }
  if (rest.length === 300) return { done: false };
  // c) on complète les fiches FFE : e-mail OpenStreetMap si on n'en a pas, site si l'annuaire n'en donne pas
  await run(db, `UPDATE annuaire SET website = (SELECT o.website FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.website IS NOT NULL AND o.site_host IS NOT NULL LIMIT 1),
      site_host = (SELECT o.site_host FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.site_host IS NOT NULL LIMIT 1), crawl_status = 'todo'
    WHERE website IS NULL AND EXISTS (SELECT 1 FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.site_host IS NOT NULL)`);
  await run(db, `UPDATE annuaire SET email = (SELECT o.email FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.email IS NOT NULL LIMIT 1),
      email_source = 'OpenStreetMap (© contributeurs OSM, ODbL) · ' || (SELECT o.id FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.email IS NOT NULL LIMIT 1), email_origin = 'osm'
    WHERE email IS NULL AND EXISTS (SELECT 1 FROM annuaire_osm o WHERE o.merged_into = annuaire.id AND o.email IS NOT NULL)`);
  // d) les fiches OpenStreetMap sans équivalent FFE deviennent des structures à part (écuries de pension, centres non affiliés…)
  await run(db, `INSERT OR IGNORE INTO annuaire (id, origin, name, postcode, city, lat, lng, phone, website, site_host, email, email_source, email_origin, crawl_status)
    SELECT 'osm' || o.id, 'osm', COALESCE(o.name, 'Structure équestre'), o.postcode, o.city, o.lat, o.lng, o.phone, o.website, o.site_host, o.email,
      CASE WHEN o.email IS NOT NULL THEN 'OpenStreetMap (© contributeurs OSM, ODbL) · ' || o.id END, CASE WHEN o.email IS NOT NULL THEN 'osm' END,
      CASE WHEN o.site_host IS NOT NULL THEN 'todo' WHEN o.website IS NOT NULL THEN 'reseau_social' ELSE 'sans_site' END
    FROM annuaire_osm o WHERE o.merged_into = '-'`);
  await run(db, "UPDATE annuaire_points SET status = 'ok', done_at = ? WHERE kind = 'fusion'", nowIso());
  return { done: true };
}

/* ---------- 4. Site web du club ---------- */

export async function crawlSite(website: string): Promise<{ status: string; note?: string; email?: string; source?: string; others?: string[] }> {
  let home: Awaited<ReturnType<typeof getText>>;
  const url = website;
  let origin: string;
  try { origin = new URL(url).origin; } catch { return { status: "erreur", note: "adresse invalide" }; }
  // robots.txt
  let rules = { allow: [] as string[], disallow: [] as string[] };
  try {
    const rb = await getText(origin + "/robots.txt", 60_000, "text/plain,*/*");
    if (rb.ok && !/html/i.test(rb.type)) rules = robotsRules(rb.text);
  } catch { /* pas de robots.txt lisible : tout est permis */ }
  const path = (u: string) => { try { const x = new URL(u); return x.pathname + x.search; } catch { return "/"; } };
  if (!robotsAllows(rules, path(url))) return { status: "robots", note: "robots.txt interdit la lecture" };
  // certificat invalide (525/526 vus par Cloudflare) ou https absent : on retente en http
  const plain = url.startsWith("https://") ? "http://" + url.slice(8) : null;
  try { home = await getText(url); } catch (e) {
    if (!plain) return { status: "erreur", note: String((e as Error).message || e).slice(0, 80) };
    try { home = await getText(plain); } catch { return { status: "erreur", note: String((e as Error).message || e).slice(0, 80) }; }
  }
  if (!home.ok && plain && [525, 526, 530].includes(home.status)) { try { home = await getText(plain); } catch { /* on garde la première réponse */ } }
  if (!home.ok) return { status: "erreur", note: "HTTP " + home.status };
  const host = hostOf(home.url);
  const found = new Map<string, { s: number; src: string }>();
  const add = (html: string, src: string, contact: boolean) => {
    for (const e of extractEmails(html)) {
      const s = scoreEmail(e, host, contact);
      const cur = found.get(e);
      if (!cur || s > cur.s) found.set(e, { s, src });
    }
  };
  add(home.text, home.url, false);
  const bestNow = Math.max(-9, ...[...found.values()].map((v) => v.s));
  if (bestNow < 5) {
    let links = contactLinks(home.text, home.url);
    // site sans liens lisibles (menu en JavaScript) : on essaie les adresses habituelles
    if (!links.length) { try { const o = new URL(home.url).origin; links = [o + "/contact", o + "/mentions-legales"]; } catch { /* rien */ } }
    for (const link of links) {
      if (!robotsAllows(rules, path(link))) continue;
      try { const p = await getText(link); if (p.ok) add(p.text, p.url, true); } catch { /* page suivante */ }
    }
  }
  const sorted = [...found.entries()].sort((a, b) => b[1].s - a[1].s);
  if (!sorted.length || sorted[0][1].s < 0) return { status: "aucun", note: "aucune adresse sur l'accueil ni les pages contact" };
  return { status: "ok", email: sorted[0][0], source: sorted[0][1].src, others: sorted.slice(1, 6).map((x) => x[0]) };
}

async function crawlStep(env: Env, n = SITES_PER_STEP) {
  const db = env.DB, now = nowIso();
  const rows = await all<{ id: string; website: string; email: string | null; email_origin: string | null }>(db,
    `UPDATE annuaire SET crawl_status = 'en_cours', crawl_at = ? WHERE id IN (SELECT id FROM annuaire WHERE crawl_status = 'todo' LIMIT ?) RETURNING id, website, email, email_origin`, now, n);
  const res = await Promise.all(rows.map(async (r) => {
    try { return { r, x: await crawlSite(r.website) }; } catch (e) { return { r, x: { status: "erreur", note: String((e as Error).message || e).slice(0, 80) } as Awaited<ReturnType<typeof crawlSite>> }; }
  }));
  const stmts = res.map(({ r, x }) => {
    if (x.status === "ok" && x.email) {
      // L'adresse du site passe devant celle d'OpenStreetMap ; on garde l'autre dans « autres adresses ».
      const others = [...new Set([...(x.others || []), ...(r.email && r.email !== x.email ? [r.email] : [])])].slice(0, 6).join("|") || null;
      return db.prepare("UPDATE annuaire SET email = ?, email_source = ?, email_origin = 'site', emails_other = ?, crawl_status = 'ok', crawl_note = NULL, crawl_at = ? WHERE id = ?")
        .bind(x.email, x.source, others, nowIso(), r.id);
    }
    return db.prepare("UPDATE annuaire SET crawl_status = ?, crawl_note = ?, crawl_at = ? WHERE id = ?").bind(x.status, x.note || null, nowIso(), r.id);
  });
  if (stmts.length) await db.batch(stmts);
  return { sites: rows.length, emails: res.filter((k) => k.x.status === "ok").length };
}

/* ---------- Une étape ---------- */

export async function step(env: Env, quoi: "auto" | "crawl" = "auto") {
  const db = env.DB;
  if (quoi === "auto") {
    // fiches restées « en cours » (étape coupée) : on les reprend
    // (une page trop lourde pour le palier gratuit coupe l'étape : 2e échec = on la laisse de côté)
    await run(db, `UPDATE annuaire SET crawl_status = CASE WHEN crawl_note = 'relance' THEN 'erreur' ELSE 'todo' END,
      crawl_note = CASE WHEN crawl_note = 'relance' THEN 'page trop lourde ou trop lente' ELSE 'relance' END
      WHERE crawl_status = 'en_cours' AND crawl_at < ?`, new Date(Date.now() - 4 * 60e3).toISOString());
    const pts = await all<any>(db, "SELECT id, lat, lng, size FROM annuaire_points WHERE kind = 'ffe' AND status = 'todo' ORDER BY id LIMIT ?", FFE_PER_STEP);
    if (pts.length) {
      const r = await Promise.allSettled(pts.map((p) => ffePoint(env, p)));
      const errs = r.map((x, i) => (x.status === "rejected" ? { p: pts[i], e: String(x.reason?.message || x.reason).slice(0, 120) } : null)).filter(Boolean) as { p: any; e: string }[];
      for (const x of errs) await run(db, "UPDATE annuaire_points SET status = CASE WHEN COALESCE(found, 0) <= -2 THEN 'erreur' ELSE 'todo' END, found = COALESCE(found, 0) - 1, note = ? WHERE id = ?", x.e, x.p.id);
      return { etape: "ffe", points: pts.length, erreurs: errs.map((x) => x.e) };
    }
    const tile = await one<any>(db, "SELECT id, lat, lng, size, found FROM annuaire_points WHERE kind = 'osm' AND status = 'todo' ORDER BY id LIMIT 1");
    if (tile) {
      try { return { etape: "osm", fiches: await osmTile(env, tile) }; } catch (e) {
        if (e instanceof Busy) return { etape: "osm", attente: true, erreurs: [String(e.message)] };
        await run(db, "UPDATE annuaire_points SET status = CASE WHEN COALESCE(found, 0) <= -3 THEN 'erreur' ELSE 'todo' END, found = COALESCE(found, 0) - 1, note = ? WHERE id = ?", String((e as Error).message).slice(0, 120), tile.id);
        return { etape: "osm", erreurs: [String((e as Error).message)] };
      }
    }
    const fusion = await one(db, "SELECT id FROM annuaire_points WHERE kind = 'fusion' AND status = 'todo'");
    if (fusion) return { etape: "fusion", ...(await merge(env)) };
  }
  const c = await crawlStep(env);
  return { etape: c.sites ? "sites" : "fini", ...c };
}

/** Cron de chaque minute : une étape tant que la collecte est lancée et pas finie. */
export async function cron(env: Env): Promise<void> {
  const st = await one<{ n: number }>(env.DB, "SELECT COUNT(*) AS n FROM annuaire_points").catch(() => null);
  if (!st || !st.n) return;
  const pending = await one(env.DB, "SELECT 1 AS x FROM annuaire_points WHERE status = 'todo' UNION ALL SELECT 1 FROM annuaire WHERE crawl_status IN ('todo','en_cours') LIMIT 1");
  if (pending) await step(env, "auto");
}

/* ---------- Routes ---------- */

app.get("/admin/api/annuaire", async (c) => {
  const db = c.env.DB;
  const pts = await all<any>(db, "SELECT kind, status, COUNT(*) AS n FROM annuaire_points GROUP BY kind, status");
  const t = await one<any>(db, `SELECT COUNT(*) AS total, SUM(origin = 'ffe') AS ffe, SUM(origin = 'osm') AS osm, SUM(website IS NOT NULL) AS avec_site,
      SUM(email IS NOT NULL) AS avec_email, SUM(email_origin = 'site') AS email_site, SUM(email_origin = 'osm') AS email_osm, SUM(email_origin = 'ffe') AS email_ffe,
      SUM(crawl_status = 'todo') AS a_lire, SUM(crawl_status = 'en_cours') AS en_cours, SUM(crawl_status = 'ok') AS lus_ok, SUM(crawl_status = 'aucun') AS lus_sans,
      SUM(crawl_status = 'robots') AS robots, SUM(crawl_status = 'erreur') AS erreurs, SUM(crawl_status = 'sans_site') AS sans_site, SUM(crawl_status = 'reseau_social') AS reseau_social, SUM(crawl_status = 'site_ffe') AS site_ffe,
      COUNT(DISTINCT email) AS emails_uniques FROM annuaire`);
  const regions = await all<any>(db, `SELECT COALESCE(region, 'Hors annuaire FFE') AS region, COUNT(*) AS total, SUM(email IS NOT NULL) AS avec_email FROM annuaire GROUP BY 1 ORDER BY total DESC`);
  const optout = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM annuaire_optout");
  const notes = await all<any>(db, "SELECT substr(crawl_note, 1, 40) AS note, COUNT(*) AS n FROM annuaire WHERE crawl_status IN ('erreur','aucun','robots') GROUP BY 1 ORDER BY n DESC LIMIT 12");
  return c.json({ points: pts, totals: t, regions, optout: optout?.n || 0, notes });
});

app.post("/admin/api/annuaire/lancer", async (c) => {
  const b = await body<{ confirm?: unknown }>(c);
  needConfirm(b);
  const db = c.env.DB;
  const ex = await one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM annuaire_points");
  if (ex && ex.n) return c.json({ ok: true, deja: true });
  const stmts: D1PreparedStatement[] = [];
  for (const p of ffeGrid()) stmts.push(db.prepare("INSERT INTO annuaire_points (kind, lat, lng, size) VALUES ('ffe',?,?,?)").bind(p.lat, p.lng, p.size));
  for (const p of osmTiles()) stmts.push(db.prepare("INSERT INTO annuaire_points (kind, lat, lng, size) VALUES ('osm',?,?,?)").bind(p.lat, p.lng, p.size));
  stmts.push(db.prepare("INSERT INTO annuaire_points (kind, lat, lng, size) VALUES ('fusion',0,0,0)"));
  for (let i = 0; i < stmts.length; i += 400) await db.batch(stmts.slice(i, i + 400));
  await adminLog(c, "annuaire.lancer", { data: { points: stmts.length } });
  return c.json({ ok: true, points: stmts.length });
});

app.post("/admin/api/annuaire/avancer", async (c) => {
  const b = await body<{ quoi?: unknown }>(c).catch(() => ({} as { quoi?: unknown }));
  return c.json(await step(c.env, b.quoi === "crawl" ? "crawl" : "auto"));
});

/** Relire des sites déjà lus (après une amélioration de la lecture) : {statut: erreur|aucun, confirm: true}. */
app.post("/admin/api/annuaire/relire", async (c) => {
  const b = await body<{ statut?: unknown; confirm?: unknown }>(c);
  needConfirm(b);
  const st = b.statut === "aucun" ? "aucun" : "erreur";
  await run(c.env.DB, "UPDATE annuaire SET crawl_status = 'site_ffe', crawl_note = NULL WHERE crawl_status IN ('todo','erreur','en_cours') AND site_host LIKE '%.ffe.com'");
  // les tuiles OpenStreetMap en échec sont reprises aussi
  await run(c.env.DB, "UPDATE annuaire_points SET status = 'todo', found = NULL WHERE kind = 'osm' AND status = 'erreur'");
  const r = await run(c.env.DB, "UPDATE annuaire SET crawl_status = 'todo', crawl_note = NULL WHERE crawl_status = ?", st);
  await adminLog(c, "annuaire.relire", { data: { statut: st, n: r.meta.changes } });
  return c.json({ ok: true, n: r.meta.changes });
});

/** Repasse les filtres sur les adresses déjà gardées (adresses d'agences web, exemples) : {confirm: true}. */
app.post("/admin/api/annuaire/nettoyer", async (c) => {
  needConfirm(await body<{ confirm?: unknown }>(c));
  const db = c.env.DB;
  const rows = await all<{ id: string; email: string; emails_other: string | null }>(db, "SELECT id, email, emails_other FROM annuaire WHERE email IS NOT NULL");
  const upd: D1PreparedStatement[] = [];
  for (const r of rows) {
    const others = (r.emails_other || "").split("|").filter(Boolean);
    const okOthers = others.filter(plausibleEmail);
    if (plausibleEmail(r.email) && okOthers.length === others.length) continue;
    const main = plausibleEmail(r.email) ? r.email : okOthers.shift() || null;
    upd.push(db.prepare("UPDATE annuaire SET email = ?, emails_other = ?, email_source = CASE WHEN ? IS NULL THEN NULL ELSE email_source END, email_origin = CASE WHEN ? IS NULL THEN NULL ELSE email_origin END, crawl_status = CASE WHEN ? IS NULL AND crawl_status = 'ok' THEN 'aucun' ELSE crawl_status END WHERE id = ?")
      .bind(main, okOthers.filter((x) => x !== main).join("|") || null, main, main, main, r.id));
  }
  for (let i = 0; i < upd.length; i += 200) await db.batch(upd.slice(i, i + 200));
  await adminLog(c, "annuaire.nettoyer", { data: { corriges: upd.length } });
  return c.json({ ok: true, corriges: upd.length });
});

app.post("/admin/api/annuaire/optout", async (c) => {
  const b = await body<{ email?: unknown; reason?: unknown }>(c);
  const email = String(b.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw bad("invalid_email", "Adresse e-mail invalide.", { field: "email" });
  await run(c.env.DB, "INSERT OR IGNORE INTO annuaire_optout (email, reason) VALUES (?, ?)", email, String(b.reason || "").slice(0, 200) || null);
  await adminLog(c, "annuaire.optout", { data: { email } });
  return c.json({ ok: true });
});

/** Lignes de la base, par pages (l'appli assemble le CSV : pas de gros calcul côté Worker). */
app.get("/admin/api/annuaire/lignes", async (c) => {
  const tout = c.req.query("tout") === "1";
  const apres = c.req.query("apres") || "";
  const rows = await all<any>(c.env.DB, `SELECT id, origin, name, ffe_status, address, postcode, city, dep, region, phone, phone2, website, email, email_source, email_origin, emails_other,
      ffe_number, labels, ffe_contact_url, crawl_status, crawl_note, lat, lng FROM annuaire
    WHERE id > ? AND ${tout ? "1" : "email IS NOT NULL"} AND (email IS NULL OR email NOT IN (SELECT email FROM annuaire_optout)) ORDER BY id LIMIT 1000`, apres);
  if (!apres) await adminLog(c, "annuaire.export", { data: { tout } });
  return c.json({ rows, suite: rows.length === 1000 ? rows[rows.length - 1].id : null });
});

export default app;
