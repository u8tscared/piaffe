/* Robot QA « facture électronique » : un gérant de centre équestre active la facture électronique, saisit son
   SIREN, raccorde sa structure (mode essai), émet une facture à un professionnel (B2B, plateforme agréée) et une
   à un particulier (e-reporting), reçoit puis refuse une facture fournisseur, dépose un PDF Factur-X, voit les statuts.
   À lancer contre `npx wrangler dev` (EINVOICE_PROVIDER=sandbox, sans secrets) :
     cd app/api && npx wrangler dev &   puis   node scripts/parcours-facture-electronique.mjs [--url=http://localhost:8787] [--shots=DOSSIER] [--pdf=facture.pdf]
   Échoue (code 1) à la première vérification fausse, à toute erreur console ou réponse 500. */
import { createRequire } from "node:module";
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const { DatabaseSync } = require("node:sqlite");

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
const URL0 = arg("url", "http://localhost:8787");
const SHOTS = arg("shots", "");
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const D1DIR = join(HERE, "..", ".wrangler", "state", "v3", "d1", "miniflare-D1DatabaseObject");
const dbFile = readdirSync(D1DIR).find((f) => /^[0-9a-f]{64}\.sqlite$/.test(f));
const db = new DatabaseSync(join(D1DIR, dbFile), { readOnly: true });
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const qa = (sql, ...a) => db.prepare(sql).all(...a);

const problems = [];
let step = "";
const ok = (cond, what) => { if (!cond) { console.error("✗ " + step + " : " + what); throw new Error(what); } console.log("  ✓ " + what); };
const RUN = Date.now().toString(36);
const PASS = "Cheval-Bai-2026!";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (t) => { step = t; console.log("\n▶ " + t); };
function watch(page) {
  page.on("console", (m) => { if (m.type() === "error") { const t = m.text(); if (!/status of (4\d\d|502)|net::ERR_|fonts\.g|open-meteo|api-adresse|cdnjs/.test(t)) problems.push("console : " + t); } });
  page.on("pageerror", (e) => problems.push("exception : " + e.message));
  page.on("response", (r) => { if (r.status() >= 500 && r.url().startsWith(URL0) && !/\/api\/onboarding\/siret/.test(r.url())) problems.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
}
async function shot(page, name) { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + ".png"), fullPage: true }); }
async function appReady(page) { await page.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 }); await sleep(400); }
async function text(page) { return page.evaluate(() => document.body.innerText); }
/* le texte visible ne doit jamais montrer de code brut (fr:205, api:sent, b2b…) */
async function noRawCodes(page, where) {
  const t = await text(page);
  const raw = t.match(/\b(fr:\d{3}|api:[a-z_]+|per_invoice|ereporting|submitted|pending)\b/);
  ok(!raw, where + " : aucun code technique affiché" + (raw ? " (trouvé « " + raw[0] + " »)" : ""));
}
async function openEinvoice(page) {
  await page.evaluate(() => P.go("lv-einvoice")); await page.waitForSelector(".lv-ei-steps", { timeout: 15000 }); await sleep(500);
}
async function onboarding(page, o) {
  for (let i = 0; i < 25; i++) {
    const id = await page.evaluate(() => { const s = document.querySelector("[data-step]"); return s && s.getAttribute("data-step"); });
    if (!id) { const c = await page.$("[data-cont]"); if (c) { await c.click(); await sleep(1200); continue; } if (await page.evaluate(() => window.PL && PL.ready === true)) break; await sleep(500); continue; }
    if (id === "hello") await page.click("[data-start]");
    else if (id === "kind") await page.click('[data-v="centre"]');
    else if (id === "name") { await page.fill("#ob-name", o.name); await page.fill("#ob-siret", o.siret); await page.fill("#ob-line1", o.line1); await page.fill("#ob-zip", o.zip); await page.fill("#ob-city", o.city); const cg = await page.$("#ob-cgv"); if (cg && !(await cg.isChecked())) await cg.check(); await page.click("[data-next]"); }
    else if (id === "sizes") { await page.fill("#ob-horses", "24"); await page.fill("#ob-boxes", "30"); await page.fill("#ob-members", "180"); await page.fill("#ob-staff", "3"); await page.click("[data-next]"); }
    else if (id === "tools") { await page.fill("#ob-other", "Kavalog"); await sleep(300); await page.click("[data-next]"); }
    else if (id === "recuperer") await page.click('[data-w="later"]');
    else if (id === "finances") { await page.click('[data-acc="false"]'); await page.click('[data-vat="normal"]'); await page.click("[data-next]"); }
    else if (id === "recap") { await page.click("[data-next]"); break; }
    else await page.click("[data-next]");
    await sleep(700);
  }
  await appReady(page);
}
async function newInvoice(page, kind, fill, lines) {
  await page.evaluate(() => P.go("facturation")); await page.waitForSelector("[data-new]"); await sleep(300);
  await page.click("[data-new]"); await page.waitForSelector(".sheet [data-ct]");
  await page.click(`.sheet [data-ct="${kind}"]`); await sleep(200);
  for (const [sel, v] of Object.entries(fill)) await page.fill(sel, v);
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) { await page.click(".sheet [data-add]"); await sleep(150); }
    await page.fill(`.sheet [data-l="label"][data-i="${i}"]`, lines[i][0]);
    await page.selectOption(`.sheet [data-l="cat"][data-i="${i}"]`, lines[i][2]);
    await page.fill(`.sheet [data-l="price"][data-i="${i}"]`, lines[i][1]); await page.press(`.sheet [data-l="price"][data-i="${i}"]`, "Tab"); await sleep(150);
  }
  await shot(page, "fe-form-" + kind);
  await page.click(".sheet [data-is]");
  await page.waitForFunction(() => !document.querySelector(".sheet [data-is]"), null, { timeout: 15000 }); await sleep(600);
}

const browser = await playwright.chromium.launch();
let failed = false, G = null;
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "fr-FR" });
  const g = await ctx.newPage(); G = g; watch(g);
  const EMAIL = `gerant.fe.${RUN}@exemple.fr`;

  say("Inscription du gérant et création du centre ");
  await g.goto(URL0 + "/inscription"); await g.waitForSelector('[data-as="club"], #lv-first');
  if (await g.$('[data-as="club"]')) await g.click('[data-as="club"]');
  await g.waitForSelector("#lv-first");
  await g.fill("#lv-first", "Claire"); await g.fill("#lv-last", "Martin"); await g.fill("#lv-email", EMAIL); await g.fill("#lv-pass", PASS);
  const cgu = await g.$("#lv-cgu, .lv-cgu input"); if (cgu) await cgu.check();
  await g.click("button[type=submit]");
  await g.waitForSelector("[data-cont], [data-step]", { timeout: 15000 });
  await onboarding(g, { name: "Centre équestre des Tilleuls " + RUN, siret: "93473312200014", line1: "12 chemin des Prés", zip: "69380", city: "Lozanne" });
  const u = q1("SELECT id FROM users WHERE email = ?", EMAIL);
  const club = q1("SELECT * FROM clubs WHERE id = (SELECT club_id FROM memberships WHERE user_id = ?)", u.id);
  ok(club, "centre créé");

  say("Écran Facture électronique : mode essai annoncé honnêtement, SIREN tiré du SIRET");
  await openEinvoice(g);
  let t = await text(g);
  ok(/Mode essai/.test(t) && /rien n’est transmis/.test(t), "bandeau « Mode essai : rien n’est transmis »");
  ok(/1er septembre 2027/.test(t) && /Depuis le 1er septembre 2026/.test(t), "calendrier de la réforme affiché");
  ok((await g.inputValue("#ei-siren")).replace(/\s/g, "") === "934733122", "SIREN prérempli depuis le SIRET de l'inscription");
  await shot(g, "fe-01-ecran-vide");

  say("Saisie d'un SIREN faux, puis du bon");
  await g.fill("#ei-siren", "123 456 789"); await g.click("[data-siren]"); await sleep(800);
  ok(q1("SELECT siren FROM clubs WHERE id = ?", club.id)?.siren !== "123456789", "SIREN invalide refusé (clé de contrôle)");
  await g.fill("#ei-siren", "552 100 554"); await g.click("[data-siren]");
  await sleep(1500);
  const c2 = q1("SELECT siren, siret FROM clubs WHERE id = ?", club.id);
  ok(c2.siren === "552100554", "SIREN 552 100 554 enregistré");
  ok(!c2.siret || c2.siret.startsWith("552100554"), "l'ancien SIRET d'une autre entreprise est retiré");

  say("Activation et raccordement (mode essai)");
  if ((await g.getAttribute("#ei-on", "aria-checked")) !== "true") { await g.click("#ei-on"); await sleep(1000); }
  ok((await g.evaluate(() => PL.get("/api/einvoicing"))).enabled === true, "facture électronique activée");
  await g.click("[data-con]"); await g.waitForSelector("[data-sync]", { timeout: 10000 }); await sleep(400);
  const acc = q1("SELECT * FROM einvoice_accounts WHERE club_id = ?", club.id);
  ok(acc && acc.status === "connected", "compte de facture électronique raccordé");
  await shot(g, "fe-02-raccorde");

  say("Facture B2B à un propriétaire professionnel");
  await newInvoice(g, "pro", { "#iv-pn": "SARL Haras du Bocage", "#iv-ps": "732 829 320", "#iv-pe": "compta@haras-bocage.example", "#iv-pa": "1 route du Haras", "#iv-pz": "61000", "#iv-pc": "Alençon", "#iv-dl": "Écurie de propriétaires, box 12", "#iv-l": "Pension de novembre" },
    [["Pension box, novembre", "504", "boarding_std"], ["Cours particuliers", "140", "lesson"]]);
  const b2b = q1("SELECT * FROM invoices WHERE club_id = ? AND customer_siren = '732829320' ORDER BY created_at DESC LIMIT 1", club.id);
  ok(b2b && b2b.number, "facture B2B émise et numérotée (" + (b2b && b2b.number) + ")");
  ok(b2b.einvoice_channel === "b2b", "canal B2B (plateforme agréée)");
  ok(JSON.parse(b2b.delivery_address || "{}").line1 === "Écurie de propriétaires, box 12", "adresse de livraison enregistrée");

  say("Facture B2C à une cavalière (e-reporting)");
  await newInvoice(g, "part", { "#iv-pn": "Léa Durand", "#iv-pe": "lea.durand@exemple.fr", "#iv-l": "Forfait de décembre" }, [["Forfait mensuel", "120", "lesson"]]);
  const b2c = q1("SELECT * FROM invoices WHERE club_id = ? AND customer_name = 'Léa Durand' ORDER BY created_at DESC LIMIT 1", club.id);
  ok(b2c && b2c.number && b2c.einvoice_channel === "b2c", "facture B2C émise, canal e-reporting");
  const nums = qa("SELECT seq FROM invoices WHERE club_id = ? AND kind != 'credit_note' AND number IS NOT NULL ORDER BY seq", club.id).map((r) => r.seq);
  ok(nums.every((n, i) => i === 0 || n === nums[i - 1] + 1), "numérotation continue, sans trou (" + nums.join(", ") + ")");

  say("Synchronisation : la plateforme (simulée) renvoie les statuts");
  await openEinvoice(g); await g.click("[data-sync]"); await sleep(1500); await openEinvoice(g);
  t = await text(g);
  const b2bRow = await g.$eval(`[data-inv="${b2b.id}"]`, (e) => e.innerText);
  console.log("    B2B : " + b2bRow.replace(/\s+/g, " "));
  const b2cRow = await g.$eval(`[data-inv="${b2c.id}"]`, (e) => e.innerText);
  console.log("    B2C : " + b2cRow.replace(/\s+/g, " "));
  ok(/Client professionnel/.test(b2bRow) && /Particulier/.test(b2cRow), "les deux factures listées avec leur type de client");
  ok(/essai|déposée|reçue|transmise|attente|Mise à disposition|Prise en charge|Approuvée/i.test(b2bRow), "statut B2B en français");
  ok(/e-reporting|déclar|essai/i.test(b2cRow), "statut B2C en français (e-reporting)");
  await noRawCodes(g, "écran Facture électronique");
  await shot(g, "fe-03-statuts");

  say("Fiche de la facture B2B : statut et suivi de la plateforme");
  await g.click(`[data-inv="${b2b.id}"]`); await g.waitForSelector(".sheet .lv-kv"); await sleep(1200);
  t = await g.$eval(".sheet", (e) => e.innerText);
  ok(/Facture électronique/.test(t), "ligne « Facture électronique » dans la fiche");
  ok(!/\bfr:\d|api:/.test(t), "pas de code brut dans la fiche");
  ok(/Suivi de la plateforme/i.test(t) && /Déposée/.test(t), "historique des statuts de la plateforme dans la fiche");
  ok(/mode essai/.test(t), "statut marqué « simulé, mode essai »");
  await shot(g, "fe-04-fiche-b2b");
  await g.evaluate(() => P.closeSheets && P.closeSheets()); await sleep(400);

  say("Avoir sur la facture B2B (motif demandé)");
  await g.evaluate(() => P.go("facturation")); await g.waitForSelector(`[data-row="${b2b.id}"]`); await g.click(`[data-row="${b2b.id}"]`);
  await g.waitForSelector(".sheet [data-cn]"); await g.click(".sheet [data-cn]"); await g.waitForSelector("#cn-r");
  await g.click(".sheet [data-cnok]"); await sleep(300);
  ok(!q1("SELECT id FROM invoices WHERE club_id = ? AND kind = 'credit_note'", club.id), "sans motif, rien n'est établi");
  await g.fill("#cn-r", "Pension facturée deux fois"); await g.click(".sheet [data-cnok]"); await sleep(1500);
  const cn = q1("SELECT * FROM invoices WHERE club_id = ? AND kind = 'credit_note'", club.id);
  ok(cn && cn.number && cn.einvoice_channel === "b2b", "avoir " + (cn && cn.number) + " émis, transmis comme la facture");

  say("Réception d'une facture fournisseur (simulée), puis refus avec motif");
  await openEinvoice(g); await g.click("[data-sim]"); await g.waitForSelector("[data-pur]", { timeout: 15000 }); await sleep(400);
  const pur = q1("SELECT * FROM incoming_invoices WHERE club_id = ? ORDER BY received_at DESC LIMIT 1", club.id);
  ok(pur && pur.status === "received", "facture fournisseur reçue « À vérifier » (" + (pur && pur.supplier_name) + ")");
  await shot(g, "fe-05-fournisseur-recue");
  await g.click(`[data-pur="${pur.id}"]`); await g.waitForSelector('.sheet [data-st="refused"]');
  await g.click('.sheet [data-st="refused"]'); await sleep(300);
  ok(q1("SELECT status FROM incoming_invoices WHERE id = ?", pur.id).status === "received", "refus sans motif bloqué");
  await g.fill("#pu-r", "Livraison de foin incomplète"); await g.click('.sheet [data-st="refused"]'); await sleep(1500);
  ok(q1("SELECT status FROM incoming_invoices WHERE id = ?", pur.id).status === "refused", "facture fournisseur refusée");
  const ev = q1("SELECT * FROM einvoice_events WHERE club_id = ? AND incoming_id = ? ORDER BY at DESC LIMIT 1", club.id, pur.id);
  ok(ev && ev.code === "210" && /incomplète/.test(ev.reason || ""), "refus (210) transmis au fournisseur avec son motif");
  await openEinvoice(g);
  t = await g.$eval(`[data-pur="${pur.id}"]`, (e) => e.innerText);
  ok(/Refusée/.test(t) && /fournisseur prévenu/.test(t), "liste : « Refusée · fournisseur prévenu »");

  const pdfPath = arg("pdf", "");
  if (pdfPath) {
    say("Dépôt manuel d'un PDF Factur-X reçu par e-mail");
    await g.setInputFiles("[data-up]", pdfPath); await sleep(2500);
    const up = q1("SELECT * FROM incoming_invoices WHERE club_id = ? AND source = 'upload'", club.id);
    ok(up && up.total_ttc > 0, "facture déposée lue et rangée (" + (up && up.supplier_name) + ", " + (up && up.total_ttc) + " cts)");
    const bad = join(tmpdir(), "pas-une-facture-" + RUN + ".pdf"); writeFileSync(bad, "%PDF-1.4\n%%EOF\n");
    await g.setInputFiles("[data-up]", bad); await sleep(1500);
    ok(qa("SELECT id FROM incoming_invoices WHERE club_id = ? AND source = 'upload'", club.id).length === 1, "PDF sans données Factur-X refusé");
  }
  await noRawCodes(g, "écran final");
  await shot(g, "fe-06-final");

  say("Téléphone : l'écran tient sur 390 px");
  await g.setViewportSize({ width: 390, height: 844 }); await openEinvoice(g);
  const over = await g.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok(over <= 1, "pas de défilement horizontal (" + over + " px)");
  await shot(g, "fe-07-mobile");
} catch (e) { failed = true; console.error(e); if (G) { await shot(G, "fe-erreur").catch(() => {}); console.error("Page : " + (await G.evaluate(() => document.body.innerText.slice(0, 600)).catch(() => ""))); } }
await browser.close();
if (problems.length) { console.error("\nProblèmes relevés :\n" + problems.map((p) => "  - " + p).join("\n")); failed = true; }
console.log(failed ? "\nÉCHEC" : "\nParcours facture électronique : tout est bon.");
process.exit(failed ? 1 : 0);
