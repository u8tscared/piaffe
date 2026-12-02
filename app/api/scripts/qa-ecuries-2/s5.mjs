/* Structure 5 : deux sites en formule Domaine (comptes séparés, rôles, permissions) */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S5-domaine");
const b = await L.browser();
const E = { g: L.mail("s5-gerant"), empA: L.mail("s5-empA"), empB: L.mail("s5-empB"), compta: L.mail("s5-compta") };
try {
  J.step("Site A : inscription");
  const { g, club: A, user } = await L.signupClub(b, J, { first: "Antoine", last: "Mercier", email: E.g, club: "Domaine de Beaulieu " + L.RUN, kind: "centre", siret: "93473312200014", sizes: { horses: 70, boxes: 60, members: 300, staff: 8 }, activities: ["cours", "pensions", "stages"] });
  X.setClub(A);
  const hA = await X.addHorse(g, J, club_(A), { name: "Uranus A", box: "1", breed: "SF" });
  const mA = await X.addMember(g, J, A, { first: "Alice", last: "Site-A", email: L.mail("s5-alice"), age: 30 });

  J.step("Abonnement : la formule Domaine annonce 3 sites");
  await X.goto(g, "lv-abonnement"); await sleep(800);
  const ab = await L.visibleText(g, ".app .main");
  J.note("Abonnement : " + ab.slice(0, 700).replace(/\n/g, " | "));
  J.check(/Domaine/.test(ab), "la formule Domaine est présentée");

  J.step("Site B : création depuis le menu du compte");
  const switcher = await g.evaluate(() => !!document.querySelector("[data-ac-newclub]"));
  J.note("bouton « Créer un autre club » présent dans le DOM : " + switcher);
  await g.evaluate(() => PL.newClub()); await sleep(2500);
  await g.waitForSelector("[data-step], [data-cont]", { timeout: 20000 }).catch(() => {});
  await L.runOnboarding(g, J, { club: "Domaine de Beaulieu, annexe des Bois " + L.RUN, kind: "centre", siret: "93473312200022", sizes: { horses: 20, boxes: 20 }, activities: ["pensions"] });
  const clubs = qa("SELECT c.id, c.name, c.plan, c.plan_status, c.trial_ends_at FROM memberships m JOIN clubs c ON c.id = m.club_id WHERE m.user_id = ?", user.id);
  J.note("clubs du gérant : " + JSON.stringify(clubs));
  J.check(clubs.length === 2, "le gérant a deux sites (" + clubs.length + ")");
  const B = clubs.find((c) => c.id !== A.id);
  J.check(B && B.plan === A.plan, "le second site suit la même formule que le premier (" + (B && B.plan) + " / " + A.plan + ")");
  J.note("chaque site a son propre essai et son propre abonnement : " + clubs.map((c) => c.name.slice(0, 30) + " " + c.plan_status + " jusqu'au " + (c.trial_ends_at || "").slice(0, 10)).join(" ; "));
  if (B) {
    X.setClub(B);
    J.step("Isolation des données entre sites");
    const t = await g.evaluate(() => DATA.horses.map((h) => h.name).join(",") + " | " + DATA.members.map((m) => m.first).join(","));
    J.check(!/Uranus A|Alice/.test(t), "le site B ne voit pas les chevaux ni les adhérents du site A", t);
    const hB = await X.addHorse(g, J, B, { name: "Vigie B", box: "2", breed: "PFS" });
    J.check(!rec(A.id, "horses").some((h) => h.name === "Vigie B"), "un cheval du site B n'atterrit pas dans le site A");
    J.step("Employé du site B seulement");
    await X.invite(g, J, "staff", E.empB, "Bruno", "Site-B");
    const ex = await L.acceptInvite(b, J, E.empB, "Bruno", "employé site B");
    if (ex) {
      const mine = await L.api(ex.page, "GET", "/api/me");
      J.note("/api/me employé B : " + JSON.stringify(mine.json && (mine.json.clubs || mine.json.memberships || mine.json)).slice(0, 300));
      const sw = await L.api(ex.page, "POST", "/api/me/club", { club_id: A.id });
      J.check(sw.status >= 400, "l'employé du site B ne peut pas basculer sur le site A (" + sw.status + ")");
      const hs = await ex.page.evaluate(() => DATA.horses.map((h) => h.name).join(","));
      J.check(!/Uranus A/.test(hs), "l'employé du site B ne voit pas les chevaux du site A", hs);
      const fact = await L.api(ex.page, "GET", "/api/invoices");
      J.note("employé : GET /api/invoices → " + fact.status);
      J.check(fact.status === 403 || fact.status === 401, "un employé n'a pas accès aux factures (" + fact.status + ")");
    }
    J.step("Retour au site A par le sélecteur de club");
    await g.evaluate((id) => PL.switchClub(id), A.id); await sleep(2500); await L.appReady(g);
    const back = await g.evaluate(() => DATA.horses.map((h) => h.name).join(","));
    J.check(/Uranus A/.test(back) && !/Vigie B/.test(back), "après bascule, le site A retrouve ses chevaux et seulement eux", back);
    J.step("Rôles sur mesure");
    await g.evaluate(() => P.go("reglages", { sec: "roles" })); await sleep(900);
    const rt = await L.visibleText(g, ".app .main");
    J.note("Réglages › Rôles : " + rt.slice(0, 600).replace(/\n/g, " | "));
    J.note("boutons rôles : " + (await L.buttons(g)).slice(0, 30).join(" · "));
    J.step("Vue consolidée des deux sites");
    const cons = await g.evaluate(() => Object.keys(P.mods).filter((r) => /site|multi|groupe|consolid/i.test(r + " " + (P.mods[r].title || ""))).map((r) => r + ":" + P.mods[r].title));
    J.note("écrans multi-sites : " + cons.join(", "));
  }
  await L.scanRoutes(g, J, "gérant domaine");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
function club_(c) { return c; }
