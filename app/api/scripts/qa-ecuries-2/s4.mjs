/* Structure 4 : club venant de Kavalog. Import CSV/Excel par l'écran Importer, puis passerelle /migration, totaux contrôlés */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S4-kavalog");
const b = await L.browser();
const FX = L.ROOT + "/migration/fixtures";
const E = { g: L.mail("s4-gerant") };
const dumpFrame = async (fr) => (await fr.evaluate(() => document.body.innerText)).replace(/\n+/g, " | ").slice(0, 900);
try {
  J.step("Inscription : logiciel actuel Kavalog");
  const { g, club } = await L.signupClub(b, J, { first: "Sophie", last: "Garnier", email: E.g, club: "Écuries des Tilleuls " + L.RUN, kind: "centre", sizes: { horses: 45, boxes: 50, members: 180, staff: 3 }, tool: "Kavalog" });
  X.setClub(club);
  const onb = JSON.parse(club.onboarding || "{}");
  J.check(JSON.stringify(onb).includes("kavalog") || JSON.stringify(onb).includes("Kavalog"), "Kavalog mémorisé à l'onboarding");

  J.step("Import CSV Kavalog (écran Importer)");
  await X.goto(g, "import");
  const fin = await g.$(".app .main .lv-drop input[type=file]");
  await fin.setInputFiles(FX + "/kavalog-cavaliers.csv"); await sleep(2500);
  let t = await L.visibleText(g, ".app .main .lv-imp"); J.note("aperçu CSV : " + t.replace(/\n/g, " | "));
  J.check(/adhérents détectés/.test(t), "aperçu : adhérents détectés dans le CSV Kavalog");
  await g.click(".app .main .lv-imp [data-dry]"); await sleep(2500);
  t = await L.visibleText(g, ".app .main .lv-imp"); J.note("essai à blanc : " + t.replace(/\n/g, " | "));
  J.check(rec(club.id, "members").length === 0, "l'essai à blanc n'écrit rien");
  J.check(await g.$(".app .main .lv-imp [data-go]"), "après l'essai à blanc, un bouton permet d'importer pour de bon");
  await g.click(".app .main .lv-imp [data-go]"); await sleep(4000);
  t = await L.visibleText(g, ".app .main .lv-imp"); J.note("import CSV : " + t.replace(/\n/g, " | "));
  const nCsv = rec(club.id, "members").length;
  J.check(nCsv === 8, "8 cavaliers importés du CSV (" + nCsv + ")");
  const solde = rec(club.id, "members").reduce((s, m) => s + (+m.balance || 0), 0);
  J.note("solde total des fiches importées : " + solde + " €");

  J.step("Import Excel (.xlsx) par l'écran Importer");
  await X.goto(g, "import");
  const fin2 = await g.$(".app .main .lv-drop input[type=file]");
  J.check(/xlsx/.test(await fin2.getAttribute("accept")), "le sélecteur accepte les fichiers Excel");
  await fin2.setInputFiles(FX + "/kavalog-reel/kavalog-chevaux.xlsx"); await sleep(3500);
  t = await L.visibleText(g, ".app .main .lv-imp"); J.note("aperçu xlsx : " + t.replace(/\n/g, " | "));
  const go = await g.$(".app .main .lv-imp [data-go]");
  if (J.check(go, "aperçu Excel avec bouton Importer")) { await go.click(); await sleep(5000); t = await L.visibleText(g, ".app .main .lv-imp"); J.note("import xlsx : " + t.replace(/\n/g, " | ")); }
  const nH = rec(club.id, "horses").length;
  J.check(nH === 45, "45 chevaux importés de l'Excel Kavalog (" + nH + ")");

  J.step("Passerelle /migration : tous les exports Kavalog");
  await X.goto(g, "import"); await g.click(".app .main [data-mig]"); await sleep(2500);
  const fr = g.frames().find((f) => /\/migration/.test(f.url()));
  if (J.check(fr, "la passerelle s'ouvre dans l'appli")) {
    const files = ["kavalog-cavaliers.xlsx", "kavalog-chevaux.xlsx", "kavalog-clients.xlsx", "kavalog-factures.xlsx", "kavalog-reglements.xlsx", "kavalog-planning.xlsx"].map((f) => FX + "/kavalog-reel/" + f);
    await (await fr.$("#choisir")).setInputFiles(files); await sleep(6000);
    const txt = await dumpFrame(fr); J.note("passerelle après dépôt : " + txt);
    await L.shot(g, J, "passerelle-1");
    const btns = await fr.evaluate(() => [...document.querySelectorAll("button, a")].filter((e) => e.getClientRects().length).map((e) => (e.innerText || "").trim().slice(0, 50) + "{" + (e.id || e.className) + "}"));
    J.note("boutons passerelle : " + btns.join(" · "));
    const T = (sel) => fr.evaluate((s) => { const e = document.querySelector(s); return e && !e.closest("[hidden]") ? e.innerText.replace(/\n+/g, " | ").slice(0, 700) : null; }, sel);
    J.note("tuiles : " + await T("#tuiles"));
    J.note("à vérifier : " + await T("#avert"));
    J.note("fichiers reconnus : " + await T("#fichiers"));
    J.note("adhérents : " + await T("#etape-adherents"));
    const md = await fr.$('#modes-adherents [data-mode="essai"]'); J.check(md, "choix « Juste récupérer » proposé"); if (md) { await md.click(); await sleep(800); }
    const imp = await fr.$("#importer");
    const vis = imp && await imp.evaluate((e) => !!e.getClientRects().length && !e.disabled);
    if (J.check(vis, "bouton « Importer dans Stabl » actif dans la passerelle", await T("#importer-zone"))) {
      await imp.click(); await fr.waitForFunction(() => !document.querySelector("#confirmer").hidden || /erreur|impossible/i.test(document.querySelector("#importer-sortie").innerText), null, { timeout: 120000 }).catch(() => {});
      J.note("essai passerelle : " + await T("#importer-sortie"));
      const cf = await fr.$("#confirmer:not([hidden])");
      if (J.check(cf, "bouton « Confirmer l'import » après l'essai")) {
        await cf.click(); await fr.waitForFunction(() => /terminé|erreur|impossible/i.test(document.querySelector("#importer-quoi").innerText + document.querySelector("#importer-sortie").innerText), null, { timeout: 240000 }).catch(() => {});
        J.note("import passerelle : " + await T("#importer-zone"));
      }
    }
    await L.shot(g, J, "passerelle-2");
  }
  await sleep(2000);
  J.step("Totaux après reprise");
  const M = rec(club.id, "members"), H = rec(club.id, "horses"), INV = rec(club.id, "invoices"), PAY = rec(club.id, "payments");
  const typed = qa("SELECT COUNT(*) n, SUM(total_ttc) t FROM invoices WHERE club_id = ?", club.id)[0];
  J.note(`en base : ${M.length} adhérents, ${H.length} chevaux, ${INV.length} factures reprises (records), ${PAY.length} règlements, factures Stabl ${typed.n}`);
  J.check(M.length >= 180, "au moins 180 cavaliers après reprise (" + M.length + ")");
  J.check(H.length === 45, "45 chevaux sans doublon après deux imports (" + H.length + ")");
  J.check(INV.length === 665, "665 factures Kavalog reprises (" + INV.length + ")");
  const reste = INV.reduce((s, x) => s + (+x.rest || 0), 0);
  J.check(Math.round(reste) === 19630, "reste dû repris = 19 630 € comme dans Kavalog (" + reste + ")");
  const totalF = INV.reduce((s, x) => s + (+x.amount || 0), 0);
  J.check(Math.round(totalF) === 402085, "total facturé repris = 402 085 € comme dans Kavalog, avoirs déduits (" + totalF + ")");
  await g.reload(); await L.appReady(g);
  await X.goto(g, "facturation"); await sleep(1500);
  const ft = await L.visibleText(g); J.note("Facturation après reprise : " + ft.slice(0, 600).replace(/\n/g, " | "));
  J.check(/19\s?630/.test(ft), "l'écran Facturation affiche le reste dû repris (19 630 €)");
  await X.goto(g, "adherents"); await sleep(1000);
  const at = await L.visibleText(g); J.check(new RegExp("\\b" + M.length + "\\b").test(at), "l'écran Adhérents compte " + M.length + " fiches");
  await L.scanRoutes(g, J, "gérant après reprise");
  J.step("Export retour Kavalog");
  const back = await L.api(g, "GET", "/api/v1/migration/retour-kavalog");
  J.check(back.status === 200 && back.size > 1000, "export « retour vers Kavalog » (" + back.status + ", " + back.size + " o)");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
