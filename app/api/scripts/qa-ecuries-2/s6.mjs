/* Structure 6 : club de pony-games et compétition jeunes, stages de vacances (stages, liste d'attente, acompte) */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S6-ponygames");
const b = await L.browser();
const E = { g: L.mail("s6-gerant"), p1: L.mail("s6-parent1"), coach: L.mail("s6-coach") };
const dump = async (g, r) => { await X.goto(g, r); await sleep(500); const t = await L.visibleText(g, ".app .main"); J.note("« " + r + " » : " + t.slice(0, 450).replace(/\n/g, " | ")); J.note("boutons « " + r + " » : " + (await L.buttons(g)).slice(0, 40).join(" · ")); return t; };
try {
  J.step("Inscription poney-club compétition");
  const { g, club } = await L.signupClub(b, J, { first: "Nicolas", last: "Leroy", email: E.g, club: "Pony-games de la Vallée " + L.RUN, kind: "poney_club", siret: "93473312200014", sizes: { horses: 18, boxes: 12, members: 110, staff: 2 }, activities: ["cours", "stages", "concours"], disciplines: ["Pony-games"] });
  X.setClub(club);
  const kids = [];
  for (const [f, l, a] of [["Inès", "Lopez", 11], ["Noah", "Garcia", 10], ["Zoé", "Martinez", 12]]) kids.push(await X.addMember(g, J, club, { first: f, last: l, email: L.mail("s6-" + f.toLowerCase().normalize("NFD").replace(/\W/g, "")), age: a }));
  const h = await X.addHorse(g, J, club, { name: "Pistache", box: "3", breed: "Connemara" });

  J.step("Créer un stage de vacances (places limitées, acompte)");
  let t = await dump(g, "boutique");
  const st = await X.tryCreate(g, J, club, "boutique", /^Créer un stage/i, "stage de vacances", { tag: "Stage" });
  if (st) J.note("stage en base : " + JSON.stringify(qa("SELECT coll, data FROM records WHERE club_id = ? AND data LIKE ?", club.id, "%" + st.tag + "%").map((x) => x.coll + " " + x.data.slice(0, 300))));
  t = await L.visibleText(g, ".app .main");
  J.check(/acompte/i.test(t), "la boutique parle d'acompte");
  J.check(/attente/i.test(t), "la boutique parle de liste d'attente");

  J.step("Inscrire des cavaliers au stage depuis l'écran");
  const ins = await L.clickText(g, /Inscrire un cavalier/i, ".app .main");
  J.note("bouton « Inscrire un cavalier » : " + ins);
  if (ins) { await sleep(800); J.note("feuille inscription : " + (await L.visibleText(g, ".sheet")).slice(0, 400).replace(/\n/g, " | ")); }
  await L.closeSheets(g);

  J.step("Compétitions jeunes");
  await dump(g, "competitions");
  await X.tryCreate(g, J, club, "competitions", /^(Ajouter|Nouveau|Nouvelle|Créer|Inscrire)/i, "concours", { tag: "Concours" });

  J.step("Coach : invitation et espace");
  await X.invite(g, J, "coach", E.coach, "Julie", "Petit");
  const cx = await L.acceptInvite(b, J, E.coach, "Julie", "coach");
  if (cx) await L.scanRoutes(cx.page, J, "coach pony-games", (r) => /^coach-/.test(r));

  J.step("Côté parent : le stage est-il réservable en ligne ?");
  if (kids[0]) {
    const px = await L.acceptInvite(b, J, L.mail("s6-ines"), "Inès", "cavalière");
    if (px) {
      const routes = await px.page.evaluate(() => Object.keys(P.mods).filter((r) => /^adh-/.test(r)));
      J.note("écrans adhérent : " + routes.join(", "));
      for (const r of routes.filter((r) => /stage|boutique|reserv|activ/.test(r))) { await px.page.evaluate((r) => P.go(r), r); await sleep(800); const tt = await L.visibleText(px.page, ".app .main"); J.note("adhérent « " + r + " » : " + tt.slice(0, 300).replace(/\n/g, " | ")); if (st) J.check(tt.includes(st.tag), "le stage créé est visible par la famille sur « " + r + " »"); }
    }
  }
  await L.scanRoutes(g, J, "gérant pony-games");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
