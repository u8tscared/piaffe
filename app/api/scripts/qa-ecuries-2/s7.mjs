/* Structure 7 : pension au pré uniquement (rotation des prés, alimentation, foin, stock) */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S7-pre");
const b = await L.browser();
const E = { g: L.mail("s7-gerant"), emp: L.mail("s7-emp") };
const dump = async (g, r) => { await X.goto(g, r); await sleep(500); const t = await L.visibleText(g, ".app .main"); J.note("« " + r + " » : " + t.slice(0, 450).replace(/\n/g, " | ")); J.note("boutons « " + r + " » : " + (await L.buttons(g)).slice(0, 40).join(" · ")); return t; };
try {
  J.step("Inscription pension au pré");
  const { g, club } = await L.signupClub(b, J, { first: "Bernard", last: "Fournier", email: E.g, club: "Pension des Grands Prés " + L.RUN, kind: "ecurie_pension", siret: "93473312200014", sizes: { horses: 30, boxes: 0, members: 25, staff: 1 }, activities: ["pensions"] });
  X.setClub(club);
  const horses = [];
  for (const n of ["Barnabé", "Câline", "Domino", "Éclipse"]) horses.push(await X.addHorse(g, J, club, { name: n, box: "", breed: "Selle français" }));
  const own = await X.addMember(g, J, club, { first: "Marc", last: "Bonnet", email: L.mail("s7-marc"), age: 52 });

  J.step("Prés : créer des parcelles et faire une rotation");
  let t = await dump(g, "pres");
  J.check(!/Tilleuls|Ulysse|Tornade/.test(t), "l'écran Prés ne montre pas de données de démonstration");
  const pre = await X.tryCreate(g, J, club, "pres", /^Ajouter un pré/i, "pré", { tag: "Pre" });
  const prs = await g.evaluate(() => (window.DATA && (DATA.paddocks || (DATA.club && DATA.club.paddocks) || [])).map((p) => p.name || p.n));
  J.note("prés connus : " + JSON.stringify(prs));
  const gen = await L.clickText(g, /Proposer un plan/i, ".app .main");
  J.note("« Proposer un plan » : " + gen);
  if (gen) { await sleep(1200); J.note("plan proposé : " + (await L.visibleText(g, ".sheet")).slice(0, 400).replace(/\n/g, " | ")); await L.clickText(g, /Appliquer/i, ".sheet"); await sleep(1000); await L.synced(g).catch(() => {}); }

  J.step("Alimentation : rations et stock de foin");
  t = await dump(g, "alimentation");
  J.check(!/NaN|undefined/.test(t), "Alimentation sans NaN");
  await X.tryCreate(g, J, club, "alimentation", /^Ajouter (le|un) stock/i, "stock de foin", { tag: "Foin" });
  J.step("Entretien et stocks");
  await dump(g, "entretien");
  await X.tryCreate(g, J, club, "entretien", /^Nouvelle tâche/i, "tâche d'entretien", { tag: "Clôture" });
  J.step("Stock en base");
  const stock = rec(club.id, "stock");
  J.note("stock en base : " + stock.map((s) => (s.name || s.n) + " " + (s.qty ?? s.q ?? "") + (s.unit || s.u || "")).join(" ; "));

  J.step("Soigneur : sorties au pré");
  await X.invite(g, J, "staff", E.emp, "Paul", "Girard");
  const ex = await L.acceptInvite(b, J, E.emp, "Paul", "soigneur");
  if (ex) { await ex.page.evaluate(() => P.go("emp-pres")); await sleep(900); const tt = await L.visibleText(ex.page, ".app .main"); J.note("emp-pres : " + tt.slice(0, 400).replace(/\n/g, " | ")); J.check(!/Tilleuls|Ulysse|Tornade/.test(tt), "« Sorties au pré » du soigneur sans données de démonstration"); await L.scanRoutes(ex.page, J, "soigneur", (r) => /^emp-/.test(r)); }
  J.step("Propriétaire : « Au pré »");
  if (own) {
    const ox = await L.acceptInvite(b, J, L.mail("s7-marc"), "Marc", "propriétaire");
    if (ox) { await ox.page.evaluate(() => P.go("adh-pre")); await sleep(900); const tt = await L.visibleText(ox.page, ".app .main"); J.note("adh-pre : " + tt.slice(0, 400).replace(/\n/g, " | ")); J.check(!/Tilleuls|Ulysse|Tornade/.test(tt), "« Au pré » du propriétaire sans données de démonstration"); }
  }
  J.step("Facturer la pension pré");
  if (horses[0] && own) { await g.evaluate(([hid, oid]) => { const x = DATA.horses.find((y) => y.id === hid); if (x) { x.owner = oid; P.rerender(); } }, [horses[0].id, own.id]); await L.synced(g).catch(() => {}); }
  if (horses[0]) await J.try("pension pré", () => X.billPensions(g, J, club, horses[0], 220));
  await L.scanRoutes(g, J, "gérant pension pré");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
