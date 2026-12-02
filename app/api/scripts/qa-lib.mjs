/* Outils partagés des robots QA (qa-ecuries.mjs) : navigateur, base locale, inscription, onboarding.
   À lancer contre `npx wrangler dev` (sans secrets, e-mails en mode journal). */
import { createRequire } from "node:module";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const { DatabaseSync } = require("node:sqlite");
export { playwright };

const HERE = dirname(fileURLToPath(import.meta.url));
export const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
export const URL0 = arg("url", "http://localhost:8787");
export const SHOTS = arg("shots", "");
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
export const RUN = Date.now().toString(36);
export const PASS = "Cheval-Bai-2026!";
/* une adresse IP par structure : l'inscription est limitée à 10 par heure et par adresse. En local, wrangler dev
   impose cf-connecting-ip = 127.0.0.1 : resetLimits() remet à zéro les compteurs d'inscription et de connexion
   de la base LOCALE avant chaque inscription (jamais ailleurs que dans .wrangler/state) */
let IP = "10.9.0.1";
export const setIp = (ip) => { IP = ip; };
export const ctxOpts = (o = {}) => ({ ...o, extraHTTPHeaders: { ...(o.extraHTTPHeaders || {}), "x-real-ip": IP } });
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const mail = (who) => `${who}.${RUN}@exemple.fr`;

const D1DIR = join(HERE, "..", ".wrangler", "state", "v3", "d1", "miniflare-D1DatabaseObject");
const dbFile = readdirSync(D1DIR).find((f) => /^[0-9a-f]{64}\.sqlite$/.test(f));
export const db = new DatabaseSync(join(D1DIR, dbFile), { readOnly: true });
export const q1 = (sql, ...a) => db.prepare(sql).get(...a);
export const resetLimits = () => { try { const w = new DatabaseSync(join(D1DIR, dbFile)); w.prepare("delete from rate_limits where key like 'signup:ip:%' or key like 'login:ip:%'").run(); w.close(); } catch (e) { console.warn("resetLimits", e.message); } };
export const qa = (sql, ...a) => db.prepare(sql).all(...a);
export const rec = (club, coll) => qa("SELECT id, data, version FROM records WHERE club_id = ? AND coll = ? AND deleted = 0", club, coll).map((r) => ({ ...JSON.parse(r.data), _v: r.version }));
export const lastMail = (to, tpl) => q1("SELECT * FROM email_outbox WHERE to_email = ? " + (tpl ? "AND template = ? " : "") + "ORDER BY created_at DESC LIMIT 1", ...(tpl ? [to, tpl] : [to]));
export const linkIn = (m, re) => { const s = (m && (m.html || m.text || m.data || "")) + ""; const x = s.match(re); return x && x[0]; };

/* ---------- Relevé des problèmes ---------- */
export const problems = [];
export const notes = [];
let step = "", label0 = "";
export const ctxLabel = (l) => { label0 = l; };
export const say = (t) => { step = t; console.log("\n▶ [" + label0 + "] " + t); };
export function check(cond, what, extra) {
  if (cond) { console.log("  ✓ " + what); return true; }
  const m = `[${label0}] ${step} : ${what}` + (extra ? " (" + String(extra).slice(0, 300) + ")" : "");
  console.log("  ✗ " + m); problems.push(m); return false;
}
export const note = (t) => { const m = `[${label0}] ${t}`; console.log("  • " + m); notes.push(m); };
export let expected4xx = 0;
export const expect4xx = (n = 1) => { expected4xx += n; };
const IGN = /net::ERR_INTERNET_DISCONNECTED|ERR_TUNNEL_CONNECTION_FAILED|Failed to load resource: net::ERR_FAILED|ERR_NAME_NOT_RESOLVED|fonts\.g|open-meteo|api-adresse|cdnjs|recherche-entreprises|502 \(Bad Gateway\)/;
export function watch(page, label) {
  page.on("console", (m) => { if (m.type() !== "error") return; const t = m.text(); if (expected4xx > 0 && /status of 4\d\d/.test(t)) { expected4xx--; return; } if (!IGN.test(t)) problems.push(`[${label0}/${label}] console (${step}) : ${t.slice(0, 300)}`); });
  page.on("pageerror", (e) => problems.push(`[${label0}/${label}] exception (${step}) : ${e.message.slice(0, 300)} @ ${String(e.stack || "").split("\n").slice(1, 3).join(" ").replace(/\s+/g, " ").slice(0, 300)}`));
  /* /api/onboarding/siret interroge l'annuaire public des entreprises : 502 attendu sans internet */
  page.on("response", (r) => { if (r.status() >= 500 && r.url().startsWith(URL0) && !/\/api\/onboarding\/siret/.test(r.url())) problems.push(`[${label0}/${label}] ${r.status()} ${r.request().method()} ${r.url()} (${step})`); });
  page.on("dialog", (d) => { problems.push(`[${label0}/${label}] boîte de dialogue native (${step}) : ${d.message().slice(0, 120)}`); d.dismiss().catch(() => {}); });
}
export async function shot(page, name) { if (SHOTS) await page.screenshot({ path: join(SHOTS, label0.replace(/\W+/g, "_") + "-" + name + ".png") }).catch(() => {}); }
export async function api(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const h = { accept: "application/json", "x-requested-with": "piaffe" };
    if (b !== undefined) h["content-type"] = "application/json";
    if (window.PL && PL.clubId) h["x-piaffe-club"] = PL.clubId;
    const r = await fetch(p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b), credentials: "same-origin" });
    const ct = r.headers.get("content-type") || "";
    let json = null, size = 0;
    if (ct.includes("json")) json = await r.json(); else size = (await r.arrayBuffer()).byteLength;
    return { status: r.status, json, size, headers: Object.fromEntries(r.headers) };
  }, [method, path, body]);
}
export async function synced(page, ms = 15000) {
  try { await page.waitForFunction(() => window.PL && PL.sync && (PL.sync.flush(), PL.sync.pending() === 0 && !PL.sync.busy), null, { timeout: ms, polling: 300 }); return true; }
  catch { problems.push(`[${label0}] ${step} : la file d'enregistrement ne se vide pas`); return false; }
}
export async function appReady(page) { await page.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 }); await sleep(300); }
export async function closeSheets(page) { await page.evaluate(() => { document.querySelectorAll(".sheet").forEach(() => {}); P.closeSheets && P.closeSheets(); }); await sleep(250); }
export async function go(page, route, id) { await page.evaluate(([r, i]) => P.go(r, i ? { id: i } : undefined), [route, id]); await sleep(600); }
export async function viewText(page) { return page.evaluate(() => (document.querySelector(".view") || document.body).innerText); }
/* fautes d'affichage visibles : NaN, undefined, null, [object Object], Infinity */
export async function scanText(page, where) {
  const t = await page.evaluate(() => document.body.innerText);
  const bad = [...t.matchAll(/[^\n]{0,40}(NaN|undefined|\[object Object\]|Infinity|\bnull\b €?)[^\n]{0,40}/g)].map((m) => m[0].trim());
  if (bad.length) problems.push(`[${label0}] ${where} : texte cassé « ${bad.slice(0, 3).join(" | ")} »`);
  return t;
}
export async function form(page, kind, fill) {
  await page.evaluate((k) => PL.forms[k](), kind);
  await page.waitForSelector(".sheet [data-save]");
  for (const [sel, v] of Object.entries(fill)) {
    const tag = await page.$eval(sel, (e) => e.tagName);
    if (tag === "SELECT") await page.selectOption(sel, v); else await page.fill(sel, String(v));
  }
  await page.click(".sheet [data-save]");
  await sleep(400);
  const err = await page.$(".sheet .lv-fmsg .lv-msg");
  if (err) { problems.push(`[${label0}] ${step} : formulaire ${kind} refusé : ${await err.innerText()}`); await closeSheets(page); }
  await synced(page);
}
/* image réelle (PNG) fabriquée par le navigateur */
export async function makePng(browser, color, text) {
  const ctx = await browser.newContext({ viewport: { width: 640, height: 420 } });
  const p = await ctx.newPage();
  await p.setContent(`<body style="margin:0;background:${color};display:grid;place-items:center;height:420px;font:bold 60px sans-serif;color:#fff">${text}</body>`);
  const buf = await p.screenshot({ type: "png" }); await ctx.close(); return buf;
}

/* ---------- Inscription et onboarding par l'interface ---------- */
export async function signup(page, o) {
  resetLimits();
  await page.goto(URL0 + "/");
  await page.waitForSelector("#lv-email");
  await page.click('[data-view="signup"]');
  await page.waitForSelector('[data-as="club"]'); await page.click('[data-as="club"]');
  await page.waitForSelector("#lv-first");
  await page.fill("#lv-first", o.first); await page.fill("#lv-last", o.last); await page.fill("#lv-email", o.email); await page.fill("#lv-pass", PASS);
  if (await page.$("#lv-cgu")) await page.check("#lv-cgu");
  await page.click("button[type=submit]");
  await page.waitForSelector("[data-cont], [data-step]", { timeout: 15000 });
}
export async function onboarding(page, o) {
  const seen = [];
  for (let i = 0; i < 45; i++) {
    if (await page.evaluate(() => window.PL && PL.ready === true && !document.querySelector("[data-step]"))) break;
    const id = await page.evaluate(() => { const s = document.querySelector("[data-step]"); return s && s.getAttribute("data-step"); });
    if (!id) { const c = await page.$("[data-cont]"); if (c) { await c.click().catch(() => {}); } await sleep(700); continue; }
    if (seen[seen.length - 1] !== id) seen.push(id);
    if (id === "hello") { await page.click("[data-start]"); await sleep(600); continue; }
    if (id === "kind") { await page.click(`[data-v="${o.kind}"]`); await sleep(900); continue; }
    if (id === "name") {
      await page.fill("#ob-name", o.name);
      if (o.siret && await page.$("#ob-siret")) await page.fill("#ob-siret", o.siret);
      for (const [s, v] of [["#ob-line1", o.line1], ["#ob-zip", o.zip], ["#ob-city", o.city]]) if (await page.$(s)) await page.fill(s, v);
      if (await page.$("#ob-cgv")) await page.check("#ob-cgv");
    }
    if (id === "sizes") {
      for (const [k, v] of Object.entries(o.sizes || {})) if (await page.$("#ob-" + k)) await page.fill("#ob-" + k, String(v));
    }
    if (id === "activities" && o.activities) {
      await page.evaluate((want) => { document.querySelectorAll('[data-step="activities"] .lv-opt[data-v]').forEach((b) => { const on = b.getAttribute("aria-pressed") === "true"; if (on !== want.includes(b.getAttribute("data-v"))) b.click(); }); }, o.activities);
      if (o.disciplines) await page.evaluate((ds) => { ds.forEach((d) => { const b = document.querySelector(`[data-d="${d}"]`); if (b && b.getAttribute("aria-pressed") !== "true") b.click(); }); }, o.disciplines);
    }
    if (id === "tools") { const z = await page.$("[data-zero]"); if (z && (await z.getAttribute("aria-pressed")) !== "true") await z.click(); }
    if (id === "recuperer") { const w = await page.$('[data-w="later"]'); if (w) await w.click(); }
    if (id === "finances") {
      await page.evaluate((o) => { const c = (sel) => { const b = document.querySelector(sel); if (b) b.click(); }; c('[data-op="false"]'); c(`[data-vat="${o.vat || "normal"}"]`); c('[data-acc="false"]'); }, o);
    }
    if (id === "push") { const b = (await page.$('[data-pu="later"]')) || (await page.$("[data-pu]")); if (b) await b.click().catch(() => {}); }
    /* toute question à choix restée sans réponse : première option */
    await page.evaluate(() => { const o = [...document.querySelectorAll(".lv-opt[data-v]")].filter((b) => b.offsetParent); if (o.length && !o.some((b) => b.getAttribute("aria-pressed") === "true")) o[0].click(); });
    await sleep(200);
    const btn = await page.$("[data-next]:not([disabled]), [data-finish], [data-done]");
    if (btn) { try { await btn.click({ timeout: 2000 }); } catch {} }
    await sleep(800);
  }
  await appReady(page);
  return seen;
}
/* invitation par l'interface (Accès et invitations) */
export async function invite(page, role, email, first, last) {
  await page.evaluate((r) => PL.inviteSheet(r), role);
  await page.waitForSelector("#iv-email");
  await page.fill("#iv-email", email); await page.fill("#iv-first", first); await page.fill("#iv-last", last);
  await page.click(".sheet [data-s]");
  await page.waitForFunction(() => !document.querySelector("#iv-email") || document.querySelector(".sheet [data-cp]"), null, { timeout: 10000 });
  await page.evaluate(() => P.closeSheets && P.closeSheets()); await sleep(500);
}
export async function acceptInvite(browser, email, first, label, mobile = true) { resetLimits();
  const all = qa("SELECT * FROM email_outbox WHERE to_email = ? ORDER BY created_at DESC", email);
  const m = all.find((x) => linkIn(x, /\/invitation\/[A-Za-z0-9_\-]+/)) || all[0];
  if (!check(m, "e-mail reçu par " + email + " (" + (m && m.template) + ")")) return null;
  const link = linkIn(m, /https?:\/\/[^"'\s<>]+\/invitation\/[A-Za-z0-9_\-]+/);
  if (!check(link, "lien d'invitation dans l'e-mail")) return null;
  const ctx = await browser.newContext(ctxOpts(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 860 } }));
  const page = await ctx.newPage(); watch(page, label);
  await page.goto(link.replace(/^https?:\/\/[^/]+/, URL0));
  await page.waitForSelector("#lv-pass");
  if (first && await page.$("#lv-first")) await page.fill("#lv-first", first);
  await page.fill("#lv-pass", PASS);
  if (await page.$("#lv-cgu")) await page.check("#lv-cgu");
  await page.click("button[type=submit]");
  await appReady(page);
  await sleep(900);
  if (await page.$(".ad-ob")) { const l = await page.$(".ad-ob [data-later]"); if (l) await l.click(); await sleep(500); }
  return { ctx, page };
}
export function save(path, obj) { writeFileSync(path, JSON.stringify(obj, null, 1)); }
