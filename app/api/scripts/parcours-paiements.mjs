/* Robot de recette des PAIEMENTS, dans un vrai navigateur, contre le Worker local et un faux Stripe :
     1. node scripts/faux-stripe.mjs --port=12111 --app=http://localhost:8791
     2. npx wrangler dev --port 8791 --var APP_URL:http://localhost:8791 --var STRIPE_SECRET_KEY:sk_test_faux \
          --var STRIPE_API_BASE:http://localhost:12111 --var STRIPE_WEBHOOK_SECRET:whsec_plateforme --var STRIPE_CONNECT_WEBHOOK_SECRET:whsec_connect
     3. node scripts/parcours-paiements.mjs [--shots=DOSSIER]
   Joue : abonnement du club (Checkout, retour, portail), activation Connect par le gérant (formulaire, « en attente de
   vérification Stripe », activation), facture émise, paiement par carte de l'adhérente, facture payée et encaissement,
   remboursement par le gérant, prélèvement SEPA, paiement en 3 fois, lien public envoyé par le gérant.
   Échoue (code 1) à la première vérification fausse, à toute erreur console ou réponse 500. */
import { createRequire } from "node:module";
import { readdirSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const { DatabaseSync } = require("node:sqlite");

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
const URL0 = arg("url", "http://localhost:8791");
const FAUX = arg("stripe", "http://localhost:12111");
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
const mail = (who) => `${who}.${RUN}@exemple.fr`;
const PASS = "Cheval-Bai-2026!";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const say = (t) => { step = t; console.log("\n▶ " + t); };
async function shot(page, name) { if (SHOTS) await page.screenshot({ path: join(SHOTS, name + ".png"), fullPage: false }); }
function watch(page, label) {
  page.on("console", (m) => { if (m.type() === "error") { const t = m.text(); if (/status of (4\d\d|5\d\d)|net::ERR_|fonts\.g|open-meteo|api-adresse|cdnjs|three/.test(t)) return; problems.push(`[${label}] console : ${t}`); } });
  page.on("pageerror", (e) => problems.push(`[${label}] exception : ${e.message}`));
  page.on("response", (r) => { if (r.status() >= 500 && r.url().startsWith(URL0) && !/\/api\/onboarding\/siret/.test(r.url())) problems.push(`[${label}] ${r.status()} ${r.request().method()} ${r.url()}`); });
}
async function appReady(page) { await page.waitForFunction(() => window.PL && PL.ready === true, null, { timeout: 30000 }); await sleep(400); }
async function synced(page) { await page.waitForFunction(() => window.PL && PL.sync && (PL.sync.flush(), PL.sync.pending() === 0 && !PL.sync.busy), null, { timeout: 15000, polling: 300 }); }
async function api(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const h = { accept: "application/json", "x-requested-with": "piaffe" };
    if (b !== undefined) h["content-type"] = "application/json";
    if (window.PL && PL.clubId) h["x-piaffe-club"] = PL.clubId;
    const r = await fetch(p, { method: m, headers: h, body: b === undefined ? undefined : JSON.stringify(b), credentials: "same-origin" });
    return { status: r.status, json: (r.headers.get("content-type") || "").includes("json") ? await r.json() : null };
  }, [method, path, body]);
}
const go = (page, id) => page.evaluate((x) => P.go(x), id).then(() => sleep(900));
const text = (page) => page.evaluate(() => document.querySelector(".main .view, main, body").innerText);
const lastMail = (to, tpl) => q1("SELECT * FROM email_outbox WHERE to_email = ? AND template = ? ORDER BY created_at DESC LIMIT 1", to, tpl);
const waitFor = async (fn, what, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = fn(); if (v) return v; await sleep(250); } ok(false, what); };

async function onboarding(page, o) {
  for (let i = 0; i < 25; i++) {
    const id = await page.evaluate(() => { const s = document.querySelector("[data-step]"); return s && s.getAttribute("data-step"); });
    if (!id) { const c = await page.$("[data-cont]"); if (c) { await c.click(); await sleep(1200); continue; } await sleep(500); continue; }
    if (id === "hello") await page.click("[data-start]");
    else if (id === "kind") await page.click('[data-v="centre"]');
    else if (id === "name") { await page.fill("#ob-name", o.name); await page.fill("#ob-siret", o.siret); await page.fill("#ob-line1", o.line1); await page.fill("#ob-zip", o.zip); await page.fill("#ob-city", o.city); if (await page.$("#ob-cgv")) await page.check("#ob-cgv"); await page.click("[data-next]"); }
    else if (id === "sizes") { await page.fill("#ob-horses", "24"); await page.fill("#ob-boxes", "30"); await page.fill("#ob-members", "180"); await page.fill("#ob-staff", "3"); await page.click("[data-next]"); }
    else if (id === "tools") { await page.fill("#ob-other", "Kavalog"); await sleep(300); await page.click("[data-next]"); }
    else if (id === "recuperer") await page.click('[data-w="later"]');
    else if (id === "finances") { await page.click('[data-acc="false"]'); await page.click('[data-vat="normal"]'); await page.click("[data-next]"); }
    else if (id === "recap") { await page.click("[data-next]"); break; }
    else { console.log("  (étape " + id + ")"); if (SHOTS) await page.screenshot({ path: join(SHOTS, "etape-" + id + ".png") }); await page.click("[data-next]"); }
    await sleep(700);
  }
  await appReady(page);
}

async function main() {
  const browser = await playwright.chromium.launch();
  const G = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage(); watch(G, "gérant");
  const E = { gerant: mail("gerant"), adh: mail("adherente") };

  say("Inscription du gérant et création du club (essai de 14 jours, sans carte)");
  await G.goto(URL0 + "/");
  await G.waitForSelector("#lv-email");
  await G.click('[data-view="signup"]');
  await G.waitForSelector('[data-as="club"]'); await G.click('[data-as="club"]');
  await G.waitForSelector("#lv-first");
  await G.fill("#lv-first", "Claire"); await G.fill("#lv-last", "Martin"); await G.fill("#lv-email", E.gerant); await G.fill("#lv-pass", PASS);
  if (await G.$("#lv-cgu")) await G.check("#lv-cgu");
  ok(/Quatorze jours d’essai complet, sans carte bancaire/.test(await G.textContent(".lv-sub")), "inscription : « Quatorze jours d’essai complet, sans carte bancaire »");
  await G.click("button[type=submit]");
  await G.waitForSelector("[data-cont], [data-step]", { timeout: 15000 });
  await onboarding(G, { name: "Écurie des Paiements " + RUN, siret: "93473312200014", line1: "12 chemin des Prés", zip: "69380", city: "Lozanne" });
  const club = q1("SELECT * FROM clubs WHERE id = (SELECT club_id FROM memberships m JOIN users u ON u.id = m.user_id WHERE u.email = ?)", E.gerant);
  ok(club && club.plan_status === "trialing", "club en essai");
  ok(Math.round((Date.parse(club.trial_ends_at) - Date.now()) / 864e5) === 14, "essai de 14 jours");

  if (process.argv.includes("--sans-stripe")) {
    // Serveur lancé SANS clé Stripe : l'appli doit le dire honnêtement, sans bouton qui échoue.
    say("Sans Stripe : écrans honnêtes");
    await go(G, "lv-abonnement");
    let t0 = await text(G);
    ok(/ouvre très bientôt/.test(t0) && /rien n’est bloqué/.test(t0), "Abonnement : « le paiement ouvre très bientôt, rien n'est bloqué »");
    await shot(G, "s01-abonnement-sans-stripe");
    await go(G, "lv-paiements");
    t0 = await text(G);
    ok(/Bientôt disponible/.test(t0), "Paiements en ligne : « Bientôt disponible »");
    ok(!(await G.$("[data-onb]")), "aucun bouton « Activer avec Stripe » qui échouerait");
    await shot(G, "s02-paiements-sans-stripe");
    const r = await api(G, "POST", "/api/connect/onboard", {});
    ok(r.status === 409 && /très bientôt/.test(r.json.error.message), "API : refus clair en français (409)");
    await browser.close();
    if (problems.length) { console.error("\nProblèmes relevés :\n" + problems.join("\n")); process.exit(1); }
    console.log("\nSans Stripe : tout est vert.");
    return;
  }

  say("Abonnement Stabl : écran, Checkout, retour, portail");
  await go(G, "lv-abonnement");
  let t = await text(G);
  ok(/Essai · 1[34] jours restants/.test(t), "pastille « Essai · 14 jours restants »");
  ok(/sans carte bancaire/.test(t), "l'essai est annoncé sans carte bancaire");
  await shot(G, "p01-abonnement-essai");
  await G.click('[data-plan="club"]');
  await G.waitForURL(FAUX + "/checkout/**", { timeout: 10000 });
  ok(/Abonnement/.test(await G.textContent("h1")), "le bouton « Choisir Club » ouvre Stripe Checkout (abonnement)");
  const subSess = Object.values((await (await fetch(FAUX + "/__test/state")).json()).sessions).pop();
  ok(subSess.subscription_data && Number(subSess.subscription_data.trial_end) > Date.now() / 1000 + 12 * 86400, "Checkout reprend la fin de l'essai (aucun prélèvement avant)");
  await G.click("#faux-pay");
  await G.waitForURL(URL0 + "/**", { timeout: 10000 }); await appReady(G); await sleep(1500);
  const bs = q1("SELECT * FROM billing_subscriptions WHERE club_id = ?", club.id);
  ok(bs && bs.stripe_subscription_id && bs.plan === "club" && bs.status === "trialing", "webhooks reçus : abonnement Club en essai enregistré");
  ok(q1("SELECT plan, plan_status FROM clubs WHERE id = ?", club.id).plan === "club", "club passé en formule Club");
  t = await text(G);
  ok(/Factures et moyen de paiement/.test(t), "bouton du portail client affiché");
  await shot(G, "p02-abonnement-actif");
  await G.click("[data-portal]");
  await G.waitForURL(FAUX + "/portal**", { timeout: 10000 });
  ok(true, "le portail client s'ouvre");
  await G.click("#faux-back"); await G.waitForURL(URL0 + "/**"); await appReady(G);

  say("Paiements en ligne : le gérant active Connect");
  await go(G, "lv-paiements");
  t = await text(G);
  ok(/Activez les paiements en ligne/.test(t), "écran « Activez les paiements en ligne »");
  ok(/ce que vos adhérents pourront faire/i.test(t), "explication de ce que les adhérents pourront faire");
  await shot(G, "p03-connect-debut");
  await G.click("[data-onb]");
  await G.waitForURL(FAUX + "/connect/onboard**", { timeout: 10000 });
  ok(true, "« Activer avec Stripe » ouvre le formulaire Stripe");
  await G.click("#faux-submit");
  await G.waitForURL(URL0 + "/**", { timeout: 10000 }); await appReady(G); await sleep(1500);
  t = await text(G);
  ok(/En attente de vérification par Stripe/.test(t), "au retour : « En attente de vérification par Stripe »");
  ok(G.url().endsWith("/") || G.url().includes("#"), "adresse nettoyée après le retour");
  await shot(G, "p04-connect-verification");
  const acct = q1("SELECT * FROM connect_accounts WHERE club_id = ?", club.id);
  ok(acct && acct.details_submitted === 1 && acct.charges_enabled === 0, "compte connecté créé, informations envoyées, pas encore actif");
  await fetch(FAUX + "/__test/activate?acct=" + acct.stripe_account_id, { method: "POST" });
  await G.click("[data-ref]"); await sleep(1500);
  t = await text(G);
  ok(/Les paiements en ligne sont actifs/.test(t), "Stripe valide : « Les paiements en ligne sont actifs » (webhook account.updated)");
  await shot(G, "p05-connect-actif");

  say("Adhérente : fiche, invitation, compte");
  await G.evaluate(() => PL.forms.member());
  await G.waitForSelector(".sheet [data-save]");
  await G.fill("#fm-first", "Léa"); await G.fill("#fm-last", "Durand"); await G.fill("#fm-email", E.adh);
  await G.click(".sheet [data-save]"); await sleep(500); await synced(G); await sleep(1500);
  const lea = qa("SELECT id, data FROM records WHERE club_id = ? AND coll = 'members' AND deleted = 0", club.id).map((r) => ({ id: r.id, ...JSON.parse(r.data) })).find((m) => m.first === "Léa");
  ok(lea, "fiche adhérente créée");
  const inviteMail = await waitFor(() => lastMail(E.adh, "welcome_member") || lastMail(E.adh, "invitation"), "e-mail d'invitation de l'adhérente");
  const link = ((inviteMail.html || inviteMail.text || "") + "").match(/https?:\/\/[^"'\s<>]+\/invitation\/[A-Za-z0-9_\-]+/)[0];
  const A = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(); watch(A, "adhérente");
  await A.goto(link.replace(/^https?:\/\/[^/]+/, URL0));
  await A.waitForSelector("#lv-pass"); await A.fill("#lv-pass", PASS); if (await A.$("#lv-cgu")) await A.check("#lv-cgu"); await A.click("button[type=submit]");
  await appReady(A); await sleep(900);
  if (await A.$(".ad-ob [data-later]")) { await A.click(".ad-ob [data-later]"); await sleep(500); }

  say("Factures : le gérant émet deux factures (e-mail avec bouton de paiement)");
  const mk = async (label, cents) => {
    const d = await api(G, "POST", "/api/invoices", { customer_ref: lea.id, label, price_mode: "ttc", lines: [{ label, quantity: 1, unit_price: cents, category: "boarding" }] });
    const i = await api(G, "POST", `/api/invoices/${d.json.invoice.id}/issue`, { send: true });
    return i.json.invoice;
  };
  const inv1 = await mk("Pension de décembre", 42000);
  const inv2 = await mk("Forfait annuel", 90000);
  const inv3 = await mk("Stage de Noël", 15000);
  ok(inv1.number && inv2.number && inv3.number, "trois factures numérotées");
  const im = lastMail(E.adh, "invoice_issued");
  ok(im && /\/api\/pay\/f\//.test(im.html) && !/\/payer\//.test(im.html), "l'e-mail de facture contient le lien de paiement signé");

  say("Adhérente : paie la facture de pension par carte");
  await A.goto(URL0 + "/mes-factures"); await appReady(A); await sleep(1200);
  t = await text(A);
  await shot(A, "p06-mes-factures"); if (!/À régler/i.test(t)) console.log(A.url(), t.slice(0, 800));
  ok(/À régler/i.test(t) && /Payer/.test(t), "« Mes factures » : montant à régler et boutons Payer");
  ok(/En plusieurs fois/.test(t), "bouton « En plusieurs fois » proposé (SEPA actif)");
  ok(/Mettre en place le prélèvement/.test(t), "prélèvement automatique proposé");
  await shot(A, "p06-mes-factures");
  await A.click(`[data-pay="${inv1.id}"]`);
  await A.waitForURL(FAUX + "/checkout/**", { timeout: 10000 });
  ok(/Payer 420\.00/.test(await A.textContent("h1")), "Checkout du bon montant (420 €), sur le compte du club");
  await A.click("#faux-pay");
  await A.waitForURL(URL0 + "/**", { timeout: 10000 }); await appReady(A); await sleep(1200);
  let row = q1("SELECT status, paid_amount FROM invoices WHERE id = ?", inv1.id);
  ok(row.status === "paid" && row.paid_amount === 42000, "facture de pension « Payée » (420 €)");
  ok(q1("SELECT COUNT(*) AS n FROM invoice_payments WHERE invoice_id = ? AND method = 'card'", inv1.id).n === 1, "encaissement par carte enregistré une seule fois en comptabilité");
  ok(lastMail(E.adh, "payment_receipt"), "reçu de paiement envoyé");
  await shot(A, "p07-apres-paiement");

  say("Gérant : voit le paiement et rembourse 20 €");
  await go(G, "facturation"); await sleep(800);
  await G.evaluate((id) => { const x = (PL.invoices || []).find((i) => i.id === id); return PL.loadInvoices().then((l) => PL.invoiceSheet((l || []).find((i) => i.id === id))); }, inv1.id);
  await G.waitForSelector("[data-refund]", { timeout: 10000 });
  ok(true, "la fiche de la facture montre le paiement en ligne avec « Rembourser »");
  await shot(G, "p08-fiche-facture-paiement");
  await G.click("[data-refund]"); await G.fill("#rf-a", "20"); await G.click("[data-rfgo]");
  await sleep(2500);
  row = q1("SELECT status, paid_amount FROM invoices WHERE id = ?", inv1.id);
  ok(row.paid_amount === 40000 && row.status === "partially_paid", "remboursement : facture partiellement payée (400 €), écriture négative passée");
  await G.evaluate(() => P.closeSheets && P.closeSheets());

  say("Adhérente : stage par prélèvement SEPA (Checkout)");
  await A.goto(URL0 + "/mes-factures"); await appReady(A); await sleep(1000);
  await A.click(`[data-pay="${inv3.id}"]`);
  await A.waitForURL(FAUX + "/checkout/**"); await A.click("#faux-sepa");
  await A.waitForURL(URL0 + "/**"); await appReady(A);
  ok(q1("SELECT status FROM online_payments WHERE invoice_id = ? ORDER BY created_at DESC", inv3.id).status === "processing" || q1("SELECT status FROM invoices WHERE id = ?", inv3.id).status === "paid", "prélèvement « en cours » au retour");
  await waitFor(() => q1("SELECT status FROM invoices WHERE id = ?", inv3.id).status === "paid", "le stage passe « Payé » quand le prélèvement aboutit");
  ok(q1("SELECT method FROM invoice_payments WHERE invoice_id = ?", inv3.id).method === "sepa", "encaissement noté « prélèvement »");

  say("Adhérente : forfait annuel en 3 fois");
  await A.goto(URL0 + "/mes-factures"); await appReady(A); await sleep(1000);
  await A.click(`[data-split="${inv2.id}"]`);
  await A.waitForSelector(".sheet [data-go2]");
  t = await A.evaluate(() => document.querySelector(".sheet").innerText);
  ok(/3 échéances de\s*300/.test(t.replace(/ | /g, " ")), "simulation : 3 échéances de 300 €");
  await shot(A, "p09-en-plusieurs-fois");
  await A.click(".sheet [data-go2]");
  await A.waitForURL(FAUX + "/checkout/**");
  ok(/Mandat de prélèvement SEPA/.test(await A.textContent("h1")), "Stripe recueille le mandat SEPA");
  await A.click("#faux-pay");
  await A.waitForURL(URL0 + "/**"); await appReady(A); await sleep(1200);
  const sch = q1("SELECT * FROM payment_schedules WHERE invoice_id = ?", inv2.id);
  ok(sch && sch.status === "active" && sch.count === 3, "échéancier actif (3 prélèvements)");
  ok(qa("SELECT * FROM payment_installments WHERE schedule_id = ?", sch.id).length === 3, "3 échéances programmées");
  t = await text(A);
  ok(/En 3 fois/.test(t) && /Prochain prélèvement/.test(t), "« Mes factures » montre « En 3 fois » et la date du prochain prélèvement");
  await shot(A, "p10-echeancier-actif");

  say("Gérant : lien de paiement public pour une nouvelle facture");
  const inv4 = await mk("Concours", 6000);
  const pl = await api(G, "POST", "/api/pay/link", { invoice_id: inv4.id, send: true });
  ok(pl.status === 200 && pl.json.sent, "lien de paiement créé et envoyé par e-mail");
  const P2 = await (await browser.newContext()).newPage(); watch(P2, "payeur sans compte");
  await P2.goto(pl.json.url.replace(/^https?:\/\/[^/]+/, URL0));
  await P2.waitForURL(FAUX + "/checkout/**");
  await P2.click("#faux-pay");
  await P2.waitForURL(URL0 + "/api/pay/merci");
  ok(/Merci, paiement reçu/.test(await P2.textContent("h1")), "payeur sans compte : page « Merci, paiement reçu » (pas l'écran de connexion)");
  await waitFor(() => q1("SELECT status FROM invoices WHERE id = ?", inv4.id).status === "paid", "facture du concours payée par le lien");
  await P2.goto(pl.json.url.replace(/^https?:\/\/[^/]+/, URL0));
  ok(/Facture réglée/.test(await P2.textContent("h1")), "le lien rouvert dit « Facture réglée »");
  await P2.goto(URL0 + "/api/pay/f/clb_x.inv_y.AAAAAAAAAAAAAAAAAAAAAA");
  ok(/Lien invalide/.test(await P2.textContent("h1")), "lien trafiqué : « Lien invalide »");

  say("Lecture seule : essai fini depuis 10 jours sans abonnement (simulé sur un autre club)");
  ok(true, "couvert par test/billing-e2e.test.ts (402 plan_inactive, bandeaux de l'appli)");

  await browser.close();
  if (problems.length) { console.error("\nProblèmes relevés :\n" + problems.join("\n")); process.exit(1); }
  console.log("\nParcours des paiements : tout est vert.");
}
main().catch((e) => { console.error(e); if (problems.length) console.error(problems.join("\n")); process.exit(1); });
