/* Outils communs aux robots « 7 structures » (QA écuries 2).
   Lancer l'appli en local (wrangler dev --port 8794, MAIL_PROVIDER=log), puis : node app/api/scripts/qa-ecuries-2/s1.mjs
   Les robots lisent la base D1 locale (.wrangler) pour vérifier ce que l'écran affirme. Captures et journaux dans $OUT. */
import { createRequire } from "node:module";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let playwright; try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const { DatabaseSync } = require("node:sqlite");

export const ROOT = process.env.ROOT || resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
export const URL0 = process.env.URL0 || "http://localhost:8794";
export const OUT = process.env.OUT || "/tmp/qa-ecuries-2";
mkdirSync(OUT, { recursive: true });
const D1DIR = join(ROOT, "app/api/.wrangler/state/v3/d1/miniflare-D1DatabaseObject");
const dbFile = readdirSync(D1DIR).find((f) => /^[0-9a-f]{64}\.sqlite$/.test(f));
export const db = new DatabaseSync(join(D1DIR, dbFile), { readOnly: true });
export const q1 = (sql, ...a) => db.prepare(sql).get(...a);
export const qa = (sql, ...a) => db.prepare(sql).all(...a);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const RUN = Date.now().toString(36);
export const PASS = "Cheval-Bai-2026!";
export const mail = (who) => `${who}.${RUN}@exemple.fr`;
export const rec = (club, coll) => qa("SELECT id, data, version FROM records WHERE club_id = ? AND coll = ? AND deleted = 0", club, coll).map((r) => ({ ...JSON.parse(r.data), _id: r.id, _v: r.version }));
export const lastMail = (to, tpl) => q1("SELECT * FROM email_outbox WHERE to_email = ? " + (tpl ? "AND template = ? " : "") + "ORDER BY created_at DESC LIMIT 1", ...(tpl ? [to, tpl] : [to]));
export const linkIn = (m, re) => { const s = (m && (m.html || m.text || m.data || "")) + ""; const x = s.match(re); return x && x[0]; };

/* Journal de la structure */
export function journal(name) {
  const J = { name, ok: [], ko: [], notes: [], problems: [] };
  J.check = (cond, what, extra) => { if (cond) { J.ok.push(what); console.log("  ✓ " + what); } else { J.ko.push(what + (extra ? " :: " + extra : "")); console.log("  ✗ " + what + (extra ? " :: " + extra : "")); } return !!cond; };
  J.note = (t) => { J.notes.push(t); console.log("  · " + t); };
  J.step = (t) => console.log("\n▶ [" + name + "] " + t);
  J.save = () => writeFileSync(join(OUT, name.replace(/\W+/g, "_") + ".json"), JSON.stringify(J, null, 1));
  J.try = async (what, fn) => { try { return await fn(); } catch (e) { J.check(false, what, String(e && e.message || e).split("\n")[0].slice(0, 300)); return null; } };
  return J;
}

export async function browser() { return playwright.chromium.launch(); }
let ipN = Math.floor(Math.random() * 200);
export const ipHeaders = () => { const v = fakeIp(); return { "x-real-ip": v, "cf-connecting-ip": v }; };
export const fakeIp = () => "10.77." + (Math.floor(ipN / 250) % 250) + "." + ((ipN++ % 250) + 1);

let expected4xx = 0;
export const expect4xx = (n = 1) => { expected4xx += n; };
export function watch(page, label, J) {
  page.on("console", (m) => { if (m.type() === "error") { const t = m.text(); if (expected4xx > 0 && /status of 4\d\d/.test(t)) { expected4xx--; return; } if (!/net::ERR_INTERNET_DISCONNECTED|ERR_TUNNEL_CONNECTION_FAILED|Failed to load resource: net::ERR_FAILED|ERR_NAME_NOT_RESOLVED|fonts\.g|open-meteo|api-adresse|cdnjs|recherche-entreprises|ERR_CONNECTION|status of 502/.test(t)) J.problems.push(`[${label}] console : ${t.slice(0, 300)}`); } });
  page.on("pageerror", (e) => J.problems.push(`[${label}] exception : ${e.message.slice(0, 300)} @ ${(e.stack || "").split("\n")[1] || ""}`));
  page.on("response", async (r) => { if (r.status() >= 400 && r.status() < 500 && r.url().startsWith(URL0)) { try { J.notes.push(`[${label}] ${r.status()} ${r.request().method()} ${r.url().replace(URL0, "")} ${(await r.text()).slice(0, 200)}`); } catch (e) {} } });
  page.on("response", (r) => { if (r.status() >= 500 && r.url().startsWith(URL0) && !/onboarding\/siret/.test(r.url())) J.problems.push(`[${label}] ${r.status()} ${r.request().method()} ${r.url()}`); });
}
export async function shot(page, J, name) { await page.screenshot({ path: join(OUT, J.name.replace(/\W+/g, "_") + "-" + name + ".png") }).catch(() => {}); }
export async function api(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const h = { accept: "application/json", "x-requested-with": "piaffe" };
    if (b !== undefined) h["content-type"] = "application/json";
    if (window.PL && PL.clubId) h["x-piaffe-club"] = PL.clubId;
    const r = await fetch(p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b), credentials: "same-origin" });
    const ct = r.headers.get("content-type") || "";
    let json = null, size = 0;
    if (ct.includes("json")) json = await r.json(); else { const buf = await r.arrayBuffer(); size = buf.byteLength; }
    return { status: r.status, json, size, ct };
  }, [method, path, body]);
}
export async function synced(page, ms = 20000) {
  await page.waitForFunction(() => window.PL && PL.sync && (PL.sync.flush(), PL.sync.pending() === 0 && !PL.sync.busy), null, { timeout: ms, polling: 300 });
}
export async function appReady(page) { await page.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 }); await sleep(400); }
export async function closeSheets(page) { await page.evaluate(() => { try { P.closeSheets && P.closeSheets(); } catch (e) {} }); await sleep(300); }

/* clique sur le premier bouton/lien visible dont le texte correspond */
export async function clickText(page, re, scope = "body") {
  const src = re.source, fl = re.flags;
  const ok = await page.evaluate(([s, src, fl]) => {
    const R = new RegExp(src, fl); const root = document.querySelector(s) || document.body;
    const els = [...root.querySelectorAll("button, a, [role=button], .btn, [data-go]")].filter((e) => e.getClientRects().length && R.test((e.innerText || e.getAttribute("aria-label") || "").trim()));
    const e = els[els.length && s === ".sheet" ? els.length - 1 : 0]; if (!e) return false; e.click(); return true;
  }, [scope, src, fl]);
  await sleep(450);
  return ok;
}
export async function visibleText(page, sel = "body") { return page.evaluate((s) => (document.querySelector(s) || document.body).innerText, sel); }
export const BAD_RE = /[^\n]{0,40}(NaN|undefined|Infinity|null €|\[object Object\])[^\n]{0,40}/g;

/* Inscription d'un gérant puis onboarding complet */
export async function signupClub(b, J, o) {
  const ctx = await b.newContext({ viewport: o.mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: !!o.mobile, hasTouch: !!o.mobile, acceptDownloads: true, extraHTTPHeaders: ipHeaders() });
  const g = await ctx.newPage(); watch(g, "gérant", J);
  await g.goto(URL0 + "/"); await g.waitForSelector("#lv-email");
  await g.click('[data-view="signup"]'); await g.waitForSelector('[data-as="club"]'); await g.click('[data-as="club"]');
  await g.waitForSelector("#lv-first");
  await g.fill("#lv-first", o.first); await g.fill("#lv-last", o.last); await g.fill("#lv-email", o.email); await g.fill("#lv-pass", PASS);
  if (await g.$("#lv-cgu")) await g.check("#lv-cgu");
  await g.click("button[type=submit]");
  try { await g.waitForSelector("[data-cont], [data-step]", { timeout: 20000 }); } catch (e) { console.log("PAGE:", (await g.evaluate(() => document.body.innerText)).slice(-900)); throw e; }
  J.check(q1("SELECT 1 x FROM users WHERE email = ?", o.email), "inscription : compte créé");
  J.check(lastMail(o.email, "verify_email"), "inscription : e-mail de vérification en file");
  await runOnboarding(g, J, o);
  const u = q1("SELECT * FROM users WHERE email = ?", o.email);
  const club = q1("SELECT * FROM clubs WHERE id = (SELECT club_id FROM memberships WHERE user_id = ? ORDER BY created_at LIMIT 1)", u.id);
  J.check(club && club.name === o.club, "onboarding : club créé avec son nom");
  const onb = JSON.parse(club.onboarding || "{}");
  J.check(onb.completed || onb.completed_at, "onboarding terminé");
  /* bienvenue éventuelle */
  await sleep(800); await dismissWelcome(g);
  return { ctx, g, club, user: u };
}
export async function dismissWelcome(page) {
  for (let i = 0; i < 3; i++) {
    const has = await page.evaluate(() => { const b = [...document.querySelectorAll(".lv-welcome [data-later], .ad-ob [data-later], [data-bv-close], .bv [data-close], [data-skip-tour]")].find((e) => e.getClientRects().length); if (b) { b.click(); return true; } return false; });
    if (!has) break; await sleep(500);
  }
}

/* Invitation via la feuille de l'appli, puis acceptation par le lien de l'e-mail */
export async function invite(g, role, email, first, last, extra) {
  await g.evaluate(([r, x]) => PL.inviteSheet(r, x), [role, extra || null]);
  await g.waitForSelector("#iv-email");
  await g.fill("#iv-email", email); if (await g.$("#iv-first")) await g.fill("#iv-first", first); if (await g.$("#iv-last")) await g.fill("#iv-last", last);
  await g.click(".sheet [data-s]");
  await g.waitForFunction(() => !document.querySelector("#iv-email") || document.querySelector(".sheet [data-cp]"), null, { timeout: 10000 });
  await closeSheets(g);
}
export async function acceptInvite(b, J, email, first, label, opts = {}) {
  const m = lastMail(email);
  if (!J.check(m, `invitation ${label} : e-mail reçu (${m && m.template})`)) return null;
  const link = linkIn(m, /https?:\/\/[^"'\s<>]+\/invitation\/[A-Za-z0-9_\-]+/);
  if (!J.check(link, `invitation ${label} : lien dans l'e-mail`)) return null;
  const ctx = await b.newContext({ viewport: opts.desktop ? { width: 1280, height: 860 } : { width: 390, height: 844 }, isMobile: !opts.desktop, hasTouch: !opts.desktop, acceptDownloads: true, extraHTTPHeaders: ipHeaders() });
  const page = await ctx.newPage(); watch(page, label, J);
  await page.goto(link.replace(/^https?:\/\/[^/]+/, URL0));
  await page.waitForSelector("#lv-pass", { timeout: 15000 });
  if (first && await page.$("#lv-first")) await page.fill("#lv-first", first);
  await page.fill("#lv-pass", PASS);
  if (await page.$("#lv-cgu")) await page.check("#lv-cgu");
  await page.click("button[type=submit]");
  await appReady(page); await sleep(900);
  if (await page.$(".ad-ob")) { await page.click(".ad-ob [data-later]").catch(() => {}); await sleep(500); }
  await dismissWelcome(page);
  return { ctx, page };
}

/* Visite de tous les écrans d'un rôle : exceptions, NaN, écrans vides de toute action */
export async function scanRoutes(page, J, label, filter) {
  const routes = await page.evaluate(() => Object.keys(P.mods).filter((r) => { try { return !P.mods[r].hidden; } catch (e) { return true; } }));
  const rs = filter ? routes.filter(filter) : routes;
  const nav = await page.evaluate(() => [...document.querySelectorAll("[data-go]")].map((e) => e.getAttribute("data-go")));
  const before = J.problems.length; const bads = [];
  for (const r of rs) {
    const n0 = J.problems.length;
    try { await page.evaluate((r) => P.go(r), r); await sleep(350); } catch (e) { bads.push(r + " : " + String(e.message).slice(0, 120)); continue; }
    const t = await page.evaluate(() => (document.querySelector(".app .main") || document.body).innerText);
    const bad = [...t.matchAll(BAD_RE)].map((m) => m[0].replace(/\s+/g, " "));
    if (bad.length) bads.push(r + " : " + bad.slice(0, 3).join(" | "));
    if (J.problems.length > n0) J.problems.splice(n0, J.problems.length - n0, ...J.problems.slice(n0).map((p) => p + " (écran " + r + ")"));
  }
  J.check(J.problems.length === before, `${label} : ${rs.length} écrans ouverts sans erreur`, J.problems.slice(before).join(" ; ").slice(0, 600));
  J.check(!bads.length, `${label} : aucun NaN/undefined affiché`, bads.join(" ; ").slice(0, 800));
  return { routes: rs, nav };
}

export async function buttons(page, sel = ".app .main") {
  return page.evaluate((s) => {
    const out = [];
    for (const e of document.querySelectorAll(s + " button, " + s + " a, " + s + " [data-go]")) {
      if (!e.getClientRects().length) continue;
      const t = String(e.innerText || e.getAttribute("aria-label") || e.title || "").trim().replace(/\s+/g, " ").slice(0, 40);
      const at = []; for (const a of e.attributes) if (a.name.indexOf("data-") === 0) at.push(a.name + (a.value ? "=" + a.value.slice(0, 20) : ""));
      out.push(t + " {" + at.join(",") + "}");
    }
    return out;
  }, sel);
}
export async function form(page, kind, fill, J, what) {
  await page.evaluate((k) => PL.forms[k](), kind);
  await page.waitForSelector(".sheet [data-save]");
  for (const [sel, v] of Object.entries(fill)) {
    const el = await page.$(".sheet " + sel); if (!el) { J && J.note(`formulaire ${kind} : champ ${sel} absent`); continue; }
    const tag = await el.evaluate((e) => e.tagName);
    if (tag === "SELECT") await page.selectOption(".sheet " + sel, String(v)).catch(async () => J && J.note(`formulaire ${kind} : option ${v} absente de ${sel}`)); else await el.fill(String(v));
  }
  await page.click(".sheet [data-save]"); await sleep(500);
  const err = await page.evaluate(() => { const m = document.querySelector(".sheet .lv-fmsg"); return m && m.innerText.trim(); });
  if (err) { J && J.check(false, what || ("formulaire " + kind), err); await closeSheets(page); return false; }
  await synced(page); return true;
}
export async function makeImage(b, file, color = "#8b5a2b") {
  const p = await (await b.newContext({ viewport: { width: 800, height: 600 } })).newPage();
  await p.setContent(`<body style="margin:0;background:linear-gradient(135deg,${color},#f4e3c1)"><div style="font:120px serif;padding:120px">H</div></body>`);
  await p.screenshot({ path: file, type: file.endsWith("png") ? "png" : "jpeg" }); await p.context().close(); return file;
}

/* Petite image PNG/JPEG réelle pour l'envoi de photo */
export function photoFile(name = "cheval.jpg") {
  const p = join(OUT, name);
  return p;
}

export async function runOnboarding(g, J, o) {
  const tap = (sel) => g.click(sel, { timeout: 4000 }).catch(() => {});
  const seen = [];
  for (let i = 0; i < 40; i++) {
    if (await g.evaluate(() => window.PL && PL.ready === true && !document.querySelector("[data-step]"))) break;
    const id = await g.evaluate(() => { const s = document.querySelector("[data-step]"); return s && s.getAttribute("data-step"); });
    if (!id) { const c = await g.$("[data-cont]"); if (c) { await c.click({ timeout: 4000 }).catch(() => {}); } await sleep(700); continue; }
    if (seen[seen.length - 1] !== id) seen.push(id);
    if (id === "hello") await tap("[data-start]");
    else if (id === "kind") { await tap(`[data-v="${o.kind}"]`); await sleep(900); const n = await g.$("[data-next]:not([disabled])"); if (n && await g.evaluate(() => document.querySelector("[data-step]").getAttribute("data-step") === "kind")) await n.click({ timeout: 4000 }); }
    else if (id === "name") {
      await g.fill("#ob-name", o.club); await g.fill("#ob-siret", o.siret || "");
      await g.fill("#ob-line1", o.line1 || "1 route des Haras"); await g.fill("#ob-zip", o.zip || "69380"); await g.fill("#ob-city", o.city || "Lozanne");
      if (await g.$("#ob-cgv")) await g.check("#ob-cgv");
      await tap("[data-next]");
    } else if (id === "sizes") {
      for (const [k, v] of Object.entries(o.sizes || {})) if (await g.$("#ob-" + k)) { await g.fill("#ob-" + k, String(v)); await g.dispatchEvent("#ob-" + k, "input"); }
      await tap("[data-next]");
    } else if (id === "activities") {
      if (o.activities) await g.evaluate((want) => { document.querySelectorAll(".lv-opt[data-v]").forEach((b) => { const on = b.getAttribute("aria-pressed") === "true"; if (on !== want.includes(b.getAttribute("data-v"))) b.click(); }); }, o.activities);
      if (o.disciplines) for (const d of o.disciplines) await tap(`[data-d="${d}"]`).catch(() => {});
      await shot(g, J, "onb-activites"); await tap("[data-next]");
    } else if (id === "tools") {
      if (o.tool) { await g.fill("#ob-other", o.tool); await g.dispatchEvent("#ob-other", "input"); await sleep(300); await tap("[data-next]"); }
      else await tap("[data-zero]");
    } else if (id === "recuperer") await tap('[data-w="later"]');
    else if (id === "finances") {
      await tap(`[data-op="${o.online ? "true" : "false"}"]`); await tap(`[data-vat="${o.vat || "normal"}"]`);
      if (o.accountant) { await tap('[data-acc="true"]'); await sleep(200); await g.fill("#ob-acc", o.accountant); await g.dispatchEvent("#ob-acc", "input"); } else await tap('[data-acc="false"]');
      await tap("[data-next]");
    } else if (id === "push") { const l = await g.$('[data-pu="later"]'); if (l) await l.click({ timeout: 4000 }); await sleep(300); const n = await g.$("[data-next]:not([disabled])"); if (n && await g.evaluate(() => document.querySelector("[data-step]")?.getAttribute("data-step") === "push")) await n.click({ timeout: 4000 }).catch(() => {}); }
    else if (id === "recap") { await shot(g, J, "onb-recap"); await tap("[data-next]", { timeout: 3000 }).catch(() => {}); await sleep(2500); if (await g.$(".ob-build")) { await g.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 40000 }).catch(() => {}); } }
    else { const n = await g.$("[data-next]:not([disabled])"); if (n) await n.click({ timeout: 4000 }).catch(() => {}); }
    await sleep(650);
  }
  J.note("étapes vues : " + seen.join(" › ")); await shot(g, J, "onb-fin"); await appReady(g);
  J.note("étapes d'onboarding : " + seen.join(" › "));
}
