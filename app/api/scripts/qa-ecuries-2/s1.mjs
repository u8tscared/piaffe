/* Structure 1 : centre équestre multi-activités, école (forfaits trimestriels) + pension */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S1-centre-multi");
const b = await L.browser();
const img = await L.makeImage(b, L.OUT + "/s1.jpg", "#6b3e1f");
const E = { g: L.mail("s1-gerant"), paul: L.mail("s1-paul"), anne: L.mail("s1-anne"), emp: L.mail("s1-emp"), coach: L.mail("s1-coach"), compta: L.mail("s1-compta") };
try {
  J.step("Inscription et onboarding");
  const { g, club } = await L.signupClub(b, J, { first: "Claire", last: "Martin", email: E.g, club: "Centre équestre des Tilleuls " + L.RUN, kind: "centre", siret: "93473312200014", sizes: { horses: 45, boxes: 38, members: 260, staff: 5 }, activities: ["cours", "particuliers", "pensions", "demi_pensions", "stages", "concours"], disciplines: ["CSO", "Dressage"], accountant: E.compta });
  X.setClub(club);
  J.check(q1("SELECT 1 x FROM invitations WHERE email = ? AND role = 'accountant'", E.compta), "comptable invité dès l'onboarding");
  const forf = rec(club.id, "forfaits");
  J.note("forfaits préparés : " + forf.map((f) => f.name + " " + f.price + "€ " + (f.period || f.per || f.kind || "")).join(" ; "));
  J.check(forf.some((f) => /trimes/i.test(JSON.stringify(f))), "un forfait trimestriel est proposé ou paramétrable");

  J.step("Forfaits : ajout d'un forfait trimestriel dans Réglages › Tarifs");
  await X.goto(g, "reglages"); await g.click('[data-sec="tarifs"]').catch(() => {}); await sleep(700);
  await g.click("[data-newt]").catch(() => {}); await sleep(800); J.note("Ajouter un tarif : " + (await L.visibleText(g, ".sheet")).slice(0, 500).replace(/\n/g, " | ")); await L.shot(g, J, "nouveau-tarif"); await L.closeSheets(g);
  await L.shot(g, J, "tarifs");

  J.step("Chevaux avec photo");
  const paul = await X.addMember(g, J, club, { first: "Paul", last: "Durand", email: E.paul, phone: "06 10 20 30 40", age: 44, galop: 5 });
  const h1 = await X.addHorse(g, J, club, { name: "Ulysse des Tilleuls", box: "a1", breed: "Selle Français", born: "2014" });
  const h2 = await X.addHorse(g, J, club, { name: "Pompon", box: "P2", breed: "Shetland", born: "2016" });
  const h3 = await X.addHorse(g, J, club, { name: "Tornade", box: "B3", kind: "proprietaire", owner: paul && paul.id });
  for (const h of [h1, h2, h3]) if (h) await J.try("photo " + h.name, () => X.addPhoto(g, J, club, h, img));
  J.check(h1 && rec(club.id, "horses").find((x) => x.id === h1.id).box === "A1", "box normalisé en majuscules");

  J.step("Adhérents et familles (assistant de l'écran Adhérents)");
  const z = await J.try("assistant Zoé", () => X.addMemberWizard(g, J, club, { first: "Zoé", last: "Durand", birth: "2014-05-03", parent: { first: "Anne", last: "Durand", email: E.anne }, galop: 2, forfait: "f_annuel" }));
  if (z && z.member) {
    J.check(L.lastMail(E.anne), "e-mail de bienvenue au parent (Anne)", JSON.stringify(qa("SELECT template FROM email_outbox WHERE to_email = ?", E.anne).map((x) => x.template)));
    const fact = /Première facture\s*\n?\s*([\d\s ]+)\s?€/.exec(z.recap); J.note("récap assistant : première facture annoncée " + (fact ? fact[1] : "?"));
    await sleep(1500);
    const invZ = qa("SELECT number, status, total_ttc FROM invoices WHERE club_id = ?", club.id);
    J.check(invZ.length > 0, "l'assistant annonce « Première facture … payable en 10 prélèvements » : une facture ou un échéancier existe", JSON.stringify(invZ));
    const tom = await J.try("assistant Tom", () => X.addMemberWizard(g, J, club, { first: "Tom", last: "Durand", birth: "2017-09-12", fam: z.member.fam, galop: 0, forfait: "f_carte10" }));
    if (tom && tom.member) J.check(tom.member.fam === z.member.fam, "Tom rattaché à la famille de Zoé");
    /* famille d'un adulte déjà adhérent */
    const lou = await J.try("assistant Lou", () => X.addMemberWizard(g, J, club, { first: "Lou", last: "Durand", birth: "2015-01-20", fam: paul && paul.fam, galop: 1 }));
  }
  await X.goto(g, "adherents"); await g.click('[data-view="fam"]').catch(() => {}); await sleep(600);
  await L.shot(g, J, "familles");

  J.step("Planning : reprise et réservation");
  const dow = new Date().getDay();
  await L.form(g, "lesson", { "#fl-title": "Galop 2-3", "#fl-dow": String(dow), "#fl-start": "23:00", "#fl-cap": "8" }, J, "création de reprise");
  J.check(rec(club.id, "lessons").some((l) => l.title === "Galop 2-3"), "reprise enregistrée");
  await L.form(g, "care", { "#fc-note": "Vaccin grippe", ...(h1 ? { "#fc-horse": h1.id } : {}) }, J, "soin planifié");
  J.check(rec(club.id, "care").length >= 1, "soin en base");
  await L.form(g, "stock", { "#fk-n": "Foin de Crau", "#fk-q": "120", "#fk-u": "bottes", "#fk-min": "30" }, J, "stock ajouté");
  J.check(rec(club.id, "stock").some((s) => /Foin/.test(s.name || s.n || JSON.stringify(s))), "stock en base");

  J.step("Invitations : employé, coach, cavalier (Paul), comptable");
  await X.invite(g, J, "staff", E.emp, "Hugo", "Lemaire");
  await X.invite(g, J, "coach", E.coach, "Inès", "Moreau");
  const P1 = await L.acceptInvite(b, J, E.paul, "Paul", "cavalier");
  if (P1) {
    J.check(await P1.page.evaluate(() => PL.view === "adherent"), "Paul arrive dans l'espace cavalier", await P1.page.evaluate(() => PL.view));
    await X.memberBook(P1.page, J);
    J.check(rec(club.id, "lessons").find((l) => l.title === "Galop 2-3").riders.includes(paul.id), "réservation de Paul visible dans le planning du club (base)");
    await L.scanRoutes(P1.page, J, "espace cavalier", (r) => /^adh-|^lv-cal-adh/.test(r));
    /* message au club */
    await P1.page.evaluate(() => P.go("adh-messages")); await sleep(700);
    const nb = await P1.page.$("[data-new]");
    if (J.check(nb, "bouton « Écrire au club » côté cavalier")) {
      await nb.click(); await sleep(600);
      const ta = await P1.page.$(".sheet textarea, .sheet input[type=text], .sheet input:not([type])");
      if (ta) { await ta.fill("Bonjour, Tornade boite un peu ce matin."); await L.clickText(P1.page, /Envoyer/, ".sheet"); await sleep(1200); await L.synced(P1.page).catch(() => {}); }
      J.check(rec(club.id, "threads").length > 0, "message du cavalier enregistré (threads)");
    }
  }
  const C = await L.acceptInvite(b, J, E.compta, "Marc", "comptable", { desktop: true });
  if (C) { J.check(await C.page.evaluate(() => PL.view), "comptable connecté (" + await C.page.evaluate(() => PL.view) + ")"); }
  const Emp = await L.acceptInvite(b, J, E.emp, "Hugo", "employé");
  if (Emp) { J.check(await Emp.page.evaluate(() => PL.view === "employe"), "l'employé arrive dans son espace"); await L.scanRoutes(Emp.page, J, "espace employé", (r) => /^emp-/.test(r)); }
  const Co = await L.acceptInvite(b, J, E.coach, "Inès", "coach");
  if (Co) { J.check(await Co.page.evaluate(() => PL.view === "coach"), "le coach arrive dans son espace"); await L.scanRoutes(Co.page, J, "espace coach", (r) => /^coach-/.test(r)); }

  J.step("Messagerie côté gérant");
  await g.evaluate(() => PL.sync.pull()); await sleep(800);
  await X.goto(g, "communication");
  J.check(await X.screenHas(g, /Tornade boite/), "le gérant voit le message de Paul dans Communication › Messagerie");
  await L.shot(g, J, "messagerie");

  J.step("Factures : pension, forfait trimestriel, encaissement partiel, relance, avoir");
  await g.evaluate(() => PL.sync.pull()); await sleep(500);
  const i1 = await J.try("facture pension", () => X.invoiceUI(g, J, club, { member: paul.id, email: E.paul, label: "Pension de Tornade, décembre", lines: [{ label: "Pension box décembre", price: 480, cat: "boarding" }, { label: "Copeaux supplémentaires", price: 35.5, cat: "goods" }] }));
  if (i1) { await X.cash(g, J, i1, 200, "check"); await X.remindUI(g, J, i1); await X.cash(g, J, q1("SELECT * FROM invoices WHERE id = ?", i1.id), null, "transfer"); }
  const zid = rec(club.id, "members").find((m) => m.first === "Zoé");
  const i2 = zid && await J.try("facture trimestre", () => X.invoiceUI(g, J, club, { member: zid.id, email: E.anne, label: "Forfait du 1er trimestre", lines: [{ label: "Forfait trimestriel 1 h par semaine", price: 210, cat: "lesson" }] }));
  if (i2) await X.creditNote(g, J, club, i2);

  J.step("Pensions : montant, facturation du mois, contrat signé par le propriétaire");
  await X.goto(g, "pensions");
  J.check(await X.screenHas(g, /Tornade/), "Tornade apparaît dans Pensions");
  if (h3) {
    const dr = await X.billPensions(g, J, club, h3, 480);
    if (dr[0]) { const iss = await X.issueDraft(g, J, dr[0]); if (iss) J.check(iss.customer_email === E.paul || qa("SELECT template FROM email_outbox WHERE to_email = ?", E.paul).some((m) => /invoice/.test(m.template)), "facture de pension envoyée à Paul"); }
    await X.contractFlow(g, J, club, { from: "pensions", party: paul.id, horse: h3.id, amount: 480 }, P1 && P1.page);
  }
  if (P1) {
    await P1.page.evaluate(() => PL.sync.pull()); await sleep(600);
    await P1.page.evaluate(() => P.go("adh-paiements")); await sleep(1500);
    const t = await L.visibleText(P1.page);
    J.check(/480/.test(t), "Paul voit sa facture de pension dans « Mes factures »", t.slice(0, 300));
    await P1.page.evaluate(() => P.go("adh-cheval")); await sleep(900);
    J.check(/Tornade/.test(await L.visibleText(P1.page)), "Paul voit son cheval Tornade dans son espace");
  }

  J.step("Rapports et tableau de bord : les chiffres suivent");
  await X.goto(g, "rapports"); await L.shot(g, J, "rapports");
  const rt = await L.visibleText(g);
  J.note("Rapports : " + rt.slice(0, 500).replace(/\n/g, " | "));
  await X.goto(g, "cockpit"); await L.shot(g, J, "cockpit");

  J.step("Export complet");
  await X.exportZip(g, J, ["Ulysse des Tilleuls", "Zoé", "Durand", "Galop 2-3", i1 && i1.number].filter(Boolean));

  J.step("Rechargement : tout est encore là");
  await g.reload(); await L.appReady(g);
  J.check(await g.evaluate(() => DATA.horses.length === 3 && DATA.members.length >= 4), "après rechargement : chevaux et adhérents présents", await g.evaluate(() => DATA.horses.length + " chevaux, " + DATA.members.length + " adhérents"));
  await L.scanRoutes(g, J, "gérant (club rempli)");
  J.step("Rapports après rechargement");
  const issued = qa("SELECT total_ttc, kind FROM invoices WHERE club_id = ? AND status != 'draft' AND number IS NOT NULL", club.id);
  const ca = issued.reduce((s, x) => s + (x.kind === "credit_note" ? -Math.abs(x.total_ttc) : x.total_ttc), 0) / 100;
  await X.goto(g, "rapports");
  await sleep(2500); const rt2 = await L.visibleText(g);
  const m = /Chiffre d’affaires, 12 mois\s*\n?\s*([\d\s  ,]+)\s?€/.exec(rt2);
  J.check(m && Math.round(parseFloat(m[1].replace(/[\s  ]/g, "").replace(",", "."))) === Math.round(ca), "Rapports : chiffre d'affaires = factures émises moins avoirs (" + ca + " €)", m ? m[1] : rt2.slice(0, 200));
  await X.goto(g, "facturation");
  J.note("Facturation après rechargement : " + (await L.visibleText(g)).slice(0, 400).replace(/\n/g, " | "));
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
