/* Balayage des écrans d'un VRAI club (QA des promesses du site).
   Crée un club neuf par l'API, y ajoute quelques données, puis ouvre chaque écran de chaque rôle et signale :
   données de la démo qui fuient (noms fictifs), erreurs console, réponses 500, écrans vides ou cassés.
     cd app/api && npx wrangler dev --port 8796 &   puis   node scripts/qa-ecrans.mjs --url=http://localhost:8796 [--shots=DOSSIER] [--role=gerant]
   Écrit un rapport JSON sur la sortie standard (dernière ligne) et un résumé lisible avant. */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }

const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
const URL0 = arg("url", "http://localhost:8787");
const SHOTS = arg("shots", "");
const ONLY_ROLE = arg("role", "");
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const RUN = Date.now().toString(36);
const PASS = "Cheval-Bai-2026!";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* noms du jeu de démonstration : ils ne doivent JAMAIS apparaître dans un vrai club */
const DEMO = ["Quiétude", "Tornado", "Kalinka", "Les Tilleuls", "Claire Dumont", "Saint-Arnoult", "Kévin Bernard", "Pistache", "Réglisse", "Xanthos", "Jade Fontaine", "Thomas Roux", "Lune d’Or", "Sirius du Moulin"];

async function api(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const h = { accept: "application/json", "x-requested-with": "piaffe" };
    if (b !== undefined) h["content-type"] = "application/json";
    if (window.PL && PL.clubId) h["x-piaffe-club"] = PL.clubId;
    const r = await fetch(p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b), credentials: "same-origin" });
    const ct = r.headers.get("content-type") || "";
    return { status: r.status, json: ct.includes("json") ? await r.json() : null };
  }, [method, path, body]);
}

async function main() {
  const browser = await playwright.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [];
  let cur = "(démarrage)";
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_|fonts\.g|open-meteo|api-adresse|cdnjs|status of 4\d\d/.test(m.text())) errs.push([cur, m.text().slice(0, 200)]); });
  page.on("pageerror", (e) => errs.push([cur, "exception : " + e.message.slice(0, 200)]));
  page.on("response", (r) => { if (r.status() >= 500 && r.url().startsWith(URL0)) errs.push([cur, r.status() + " " + r.url()]); });

  await page.goto(URL0 + "/");
  const email = `qa.ecrans.${RUN}@exemple.fr`;
  let r = await api(page, "POST", "/auth/signup", { email, password: PASS, first: "Alice", last: "Garnier", accept_cgu: true });
  if (r.status >= 300) throw new Error("inscription " + r.status + " " + JSON.stringify(r.json));
  r = await api(page, "POST", "/api/clubs", { name: "Écurie QA " + RUN, kind: "centre", accept_cgv: true, siret: "93473312200014", address: { line1: "3 route des Bois", zip: "69380", city: "Lozanne" } });
  if (r.status >= 300) throw new Error("club " + r.status + " " + JSON.stringify(r.json));
  const clubId = (r.json.club || r.json).id;
  await page.evaluate((id) => { window.PL = window.PL || {}; PL.clubId = id; }, clubId);
  await api(page, "POST", "/api/me/club", { club_id: clubId });
  r = await api(page, "POST", "/api/onboarding/complete", { answers: { kind: "centre", horses: 20, boxes: 22, members: 120, staff: 3 } });
  if (r.status >= 300) throw new Error("onboarding " + r.status + " " + JSON.stringify(r.json));
  /* quelques vraies données */
  const ops = [
    { op: "upsert", coll: "horses", id: "hqa1", data: { name: "Bérénice QA", breed: "Selle Français", born: 2014, box: "b01", kind: "club" } },
    { op: "upsert", coll: "horses", id: "hqa2", data: { name: "Gaspard QA", breed: "Poney Français de Selle", born: 2016, pony: true, kind: "club" } },
    { op: "upsert", coll: "members", id: "mqa1", data: { first: "Inès", last: "Vasseur", email: `ines.${RUN}@exemple.fr`, level: "Galop 3", phone: "0611223344" } },
  ];
  r = await api(page, "POST", "/api/records/batch", { ops });
  await page.reload();
  await page.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 });
  await sleep(800);

  /* autres rôles : invitation par la gérante, acceptée par l'API, puis connexion dans un navigateur séparé */
  const { DatabaseSync } = require("node:sqlite");
  const D1DIR = join(HERE, "..", ".wrangler", "state", "v3", "d1", "miniflare-D1DatabaseObject");
  const dbf = readdirSync(D1DIR).find((f) => /^[0-9a-f]{64}\.sqlite$/.test(f));
  const db = new DatabaseSync(join(D1DIR, dbf), { readOnly: true });
  const pages = { gerant: page };
  for (const [role, apiRole, ref] of [["employe", "staff", null], ["coach", "coach", null], ["adherent", "member", "mqa1"]]) {
    if (ONLY_ROLE && ONLY_ROLE !== role) continue;
    const em = `qa.${role}.${RUN}@exemple.fr`;
    const ri = await api(page, "POST", "/api/invitations", { email: em, role: apiRole, first: role, last: "QA", person_ref: ref || undefined });
    const m = db.prepare("SELECT * FROM email_outbox WHERE to_email = ? ORDER BY created_at DESC LIMIT 1").get(em);
    const tok = ((ri.json && ri.json.invitation_url) || "").match(/invitation\/([A-Za-z0-9_\-]+)/) || (m && String(m.html || m.text || m.data || "").match(/invitation\/([A-Za-z0-9_\-]+)/));
    if (!tok) { console.log("invitation " + role + " impossible : " + ri.status + " " + JSON.stringify(ri.json).slice(0, 200)); continue; }
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p2 = await ctx2.newPage();
    p2.on("console", (x) => { if (x.type() === "error" && !/ERR_|fonts\.g|open-meteo|api-adresse|cdnjs|status of 4\d\d/.test(x.text())) errs.push([cur, x.text().slice(0, 200)]); });
    p2.on("pageerror", (e) => errs.push([cur, "exception : " + e.message.slice(0, 200)]));
    await p2.goto(URL0 + "/");
    const ra = await api(p2, "POST", "/auth/invitations/" + tok[1] + "/accept", { password: PASS, first: role, last: "QA", accept_cgu: true });
    if (ra.status >= 300) { console.log("acceptation " + role + " : " + ra.status); continue; }
    await p2.reload();
    await p2.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 }).catch(() => {});
    await sleep(800);
    await p2.evaluate(() => { const b = document.querySelector(".ad-ob [data-later]"); if (b) b.click(); });
    pages[role] = p2;
  }
  const report = [];
  for (const role of Object.keys(pages)) {
    const pg = pages[role];
    const mods = await pg.evaluate((ro) => P.modsFor(ro, true).map((m) => ({ id: m.id, title: m.title || m.id, group: m.group || "" })), role).catch(() => []);
    for (const m of mods) {
      cur = role + "/" + m.id;
      const nErr = errs.length;
      try {
        await pg.evaluate((id) => { P.closeSheets && P.closeSheets(); P.go(id); }, m.id);
        await sleep(700);
      } catch (e) { errs.push([cur, "go : " + e.message.slice(0, 160)]); }
      const info = await pg.evaluate((demo) => {
        const v = document.querySelector(".main") || document.body;
        const t = v.innerText || "";
        return { len: t.length, demo: demo.filter((d) => t.includes(d)), soon: (t.match(/Bientôt/g) || []).length, crash: !!(window.PL && PL.renderErrors && Object.keys(PL.renderErrors).length) && JSON.stringify(PL.renderErrors), head: t.slice(0, 160).replace(/\s+/g, " ") };
      }, DEMO);
      await pg.evaluate(() => { if (window.PL && PL.renderErrors) for (const k in PL.renderErrors) delete PL.renderErrors[k]; });
      if (SHOTS) await pg.screenshot({ path: join(SHOTS, role + "-" + m.id + ".png") });
      report.push({ role, id: m.id, title: m.title, ...info, errors: errs.slice(nErr).map((e) => e[1]).concat(info.crash ? ["écran en erreur : " + info.crash] : []) });
    }
  }
  for (const x of report) {
    const flag = (x.demo.length ? " DEMO:" + x.demo.join(",") : "") + (x.errors.length ? " ERR:" + x.errors.length : "") + (x.len < 120 ? " VIDE?" : "");
    console.log((flag ? "✗ " : "  ") + x.role + "/" + x.id + " (" + x.title + ")" + flag + (x.soon ? " [Bientôt×" + x.soon + "]" : ""));
  }
  writeFileSync(join(SHOTS || ".", "qa-ecrans-" + RUN + ".json"), JSON.stringify({ report, errs }, null, 1));
  console.log("Rapport : " + join(SHOTS || ".", "qa-ecrans-" + RUN + ".json"));
  await browser.close();
}
main().catch((e) => { console.error("ÉCHEC", e); process.exit(1); });
