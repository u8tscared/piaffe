/* Structure 2 : écurie de dressage, propriétaires et demi-pensionnaires (contrats de demi-pension, partage des frais) */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S2-dressage");
const b = await L.browser();
const img = await L.makeImage(b, L.OUT + "/s2.jpg", "#5b3a29");
const E = { g: L.mail("s2-gerant"), own: L.mail("s2-proprio"), dp: L.mail("s2-dp") };
try {
  J.step("Inscription écurie de dressage");
  const { g, club } = await L.signupClub(b, J, { first: "Hélène", last: "Moreau", email: E.g, club: "Écurie de dressage du Val " + L.RUN, kind: "ecurie_proprietaires", siret: "93473312200014", sizes: { horses: 22, boxes: 24, members: 30, staff: 2 }, activities: ["pensions", "demi_pensions", "particuliers"], disciplines: ["Dressage"] });
  X.setClub(club);
  J.step("Propriétaire, demi-pensionnaire, cheval");
  const own = await X.addMember(g, J, club, { first: "Isabelle", last: "Dumont", email: E.own, age: 45 });
  const dp = await X.addMember(g, J, club, { first: "Léna", last: "Robert", email: E.dp, age: 19 });
  const h = await X.addHorse(g, J, club, { name: "Quartz de Lune", box: "7", breed: "KWPN", owner: own && own.id });
  if (h) await J.try("photo", () => X.addPhoto(g, J, club, h, img));
  if (h && own) {
    await g.evaluate(([hid, oid]) => { const x = DATA.horses.find((y) => y.id === hid); if (x && !x.owner) { x.owner = oid; P.rerender(); } }, [h.id, own.id]);
    await L.synced(g).catch(() => {});
  }
  J.step("Contrat de pension pour la propriétaire, contrat de demi-pension");
  for (const r of ["contrats", "pensions"]) { await X.goto(g, r); J.note("boutons « " + r + " » : " + (await L.buttons(g)).slice(0, 40).join(" · ")); }
  const dpx = await L.acceptInvite(b, J, E.dp, "Léna", "demi-pensionnaire");
  const dpg = dpx && dpx.page;
  if (own && h) await J.try("contrat pension", () => X.contractFlow(g, J, club, { tpl: "Pension complète", party: own.id, horse: h.id, amount: 650 }, null));
  if (dp && h) await J.try("contrat demi-pension", () => X.contractFlow(g, J, club, { tpl: "Demi-pension", party: dp.id, horse: h.id, amount: 180 }, dpg));
  const cts = rec(club.id, "contracts");
  J.note("contrats en base : " + cts.map((c) => (c.kind || c.type || c.title || "?") + " " + (c.amount || c.price || "") + " " + (c.status || "")).join(" ; "));
  J.check(cts.some((c) => /demi/i.test(JSON.stringify(c))), "un contrat de demi-pension existe");

  J.step("Partage des frais (copropriété / demi-pension)");
  if (h) {
    await g.evaluate((id) => P.go("cheval", { id }), h.id); await sleep(900);
    const t = await L.visibleText(g, ".app .main");
    J.note("fiche cheval : " + t.slice(0, 500).replace(/\n/g, " | "));
    J.note("boutons fiche cheval : " + (await L.buttons(g)).slice(0, 50).join(" · "));
    J.check(/demi-pension|copropri|partag/i.test(t), "la fiche cheval parle de demi-pension ou de partage des frais");
  }
  await X.goto(g, "pensions"); await sleep(600);
  const pt = await L.visibleText(g, ".app .main");
  J.note("Pensions : " + pt.slice(0, 600).replace(/\n/g, " | "));
  const share = await L.clickText(g, /copropri|partag|Ajouter un payeur/i, ".app .main");
  J.note("bouton de partage des frais : " + share);
  if (share) { await sleep(700); J.note("feuille partage : " + (await L.visibleText(g, ".sheet")).slice(0, 400).replace(/\n/g, " | ")); await L.closeSheets(g); }

  J.step("Espace de la demi-pensionnaire");
  if (dpg) {
    await dpg.evaluate(() => P.go("adh-demipension")); await sleep(1000);
    const t = await L.visibleText(dpg, ".app .main");
    J.note("adh-demipension : " + t.slice(0, 500).replace(/\n/g, " | "));
    J.check(!/Ulysse|Tilleuls|Hugo/.test(t), "l'écran demi-pension n'affiche pas de données de démonstration");
    await L.scanRoutes(dpg, J, "demi-pensionnaire", (r) => /^adh-/.test(r));
  }
  J.step("Facturation de la pension et de la demi-pension");
  if (h) await J.try("pensions", () => X.billPensions(g, J, club, h, 650));
  await L.scanRoutes(g, J, "gérante dressage");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
