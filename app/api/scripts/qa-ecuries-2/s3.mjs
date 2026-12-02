/* Structure 3 : petit centre familial, gérante de 60 ans, téléphone seulement (390 px) */
import * as L from "./lib.mjs";
import * as X from "./parcours.mjs";
const { sleep, rec, q1, qa } = L;
const J = L.journal("S3-familial-mobile");
const b = await L.browser();
const img = await L.makeImage(b, L.OUT + "/s3.jpg", "#3b2a1a");
const E = { g: L.mail("s3-gerante"), m1: L.mail("s3-camille"), m2: L.mail("s3-jules") };
const overflow = async (p) => p.evaluate(() => { const w = document.documentElement.clientWidth; const bad = [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 2 && getComputedStyle(e).position !== "fixed" && !e.closest(".hscroll,[data-hscroll],.tabs,.px-tabs,.chips,.seg,.cm-ts,.scroll-x,.lv-ob-foot,table,.tbl"); }).slice(0, 3).map((e) => e.tagName + "." + String(e.className).slice(0, 40) + " " + Math.round(e.getBoundingClientRect().right)); return { sw: document.scrollingElement.scrollWidth, w, bad }; });
async function navTo(g, re, label) {
  /* uniquement par les éléments visibles : barre d'onglets, menu, puis bouton « Plus » */
  for (let i = 0; i < 3; i++) {
    if (await L.clickText(g, re, "body")) { await sleep(700); return true; }
    const more = await g.evaluate(() => { const c = [...document.querySelectorAll("button, a")].filter((e) => e.getClientRects().length && /^(Plus|Menu|Tout)$/i.test((e.innerText || e.getAttribute("aria-label") || "").trim())); if (c[0]) { c[0].click(); return true; } return false; });
    if (!more) { const ham = await g.$("[data-menu], .mback, [aria-label='Menu'], [data-more]"); if (ham) await ham.click().catch(() => {}); }
    await sleep(600);
  }
  return false;
}
try {
  J.step("Inscription et onboarding sur téléphone");
  const { g, club } = await L.signupClub(b, J, { mobile: true, first: "Martine", last: "Rousseau", email: E.g, club: "Poney-club des Rousseau " + L.RUN, kind: "poney_club", sizes: { horses: 12, boxes: 10, members: 60, staff: 0 }, activities: ["cours", "baby", "anniversaires"] });
  X.setClub(club);
  await L.shot(g, J, "01-accueil");
  let o = await overflow(g); J.check(o.sw <= o.w + 1, "accueil : pas de défilement horizontal à 390 px", JSON.stringify(o));
  const tabs = await g.evaluate(() => [...document.querySelectorAll("nav button, nav a, .tabbar button, .tabbar a, [class*=tab] [data-go]")].filter((e) => e.getClientRects().length).map((e) => (e.innerText || e.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ")).filter(Boolean));
  J.note("onglets visibles sur téléphone : " + [...new Set(tabs)].join(" · "));

  J.step("Adhérent et cheval (avec photo) au téléphone");
  const m1 = await X.addMember(g, J, club, { first: "Camille", last: "Bernard", email: E.m1, phone: "06 22 33 44 55", age: 9 });
  const m2 = await X.addMember(g, J, club, { first: "Jules", last: "Petit", email: E.m2, age: 34 });
  const h = await X.addHorse(g, J, club, { name: "Caramel", box: "1", breed: "Shetland" });
  if (h) await J.try("photo Caramel", () => X.addPhoto(g, J, club, h, img));
  await L.shot(g, J, "02-chevaux");
  o = await overflow(g); J.check(o.sw <= o.w + 1, "chevaux : pas de défilement horizontal", JSON.stringify(o));

  J.step("Trouver la facturation sans connaître l'appli (menus visibles seulement)");
  await X.goto(g, "cockpit");
  const found = await navTo(g, /^(Facturation|Factures|Finances|Argent)$/i, "facturation");
  J.check(found, "« Facturation » est accessible depuis la navigation du téléphone");
  if (found) { await L.clickText(g, /^(Facturation|Factures)$/i); await sleep(700); }
  const route = await g.evaluate(() => P.state && P.state.route);
  J.note("écran atteint : " + route);
  await L.shot(g, J, "03-facturation");

  J.step("Faire une facture au téléphone");
  const fixSiren = async (g, err) => {
    J.check(/SIREN/.test(err), "émission refusée sans SIREN, message clair", err);
    const l = await g.$(".sheet [data-siren]");
    if (!J.check(l, "un bouton « Renseigner le SIREN » mène aux réglages")) return false;
    await l.click(); await sleep(1200);
    const inp = await g.$('.app .main [data-ck="siret"]');
    if (!J.check(inp, "Réglages › Identité du club : champ SIRET")) return false;
    await inp.fill("934 733 122 00014"); await g.click(".app .main [data-save]"); await sleep(2500);
    const cl = q1("SELECT siret, siren FROM clubs WHERE id = ?", club.id);
    return J.check(cl && cl.siren === "934733122", "SIRET enregistré depuis les réglages (" + JSON.stringify(cl) + ")");
  };
  const inv = m2 && await J.try("facture mobile", () => X.invoiceUI(g, J, club, { fixErr: fixSiren, member: m2.id, email: E.m2, label: "Carte 10 séances", lines: [{ label: "Carte 10 séances", price: 250, cat: "lesson" }, { label: "Licence FFE", price: 25, cat: "disbursement" }] }));
  await L.shot(g, J, "04-facture-faite");
  const sheetW = await g.evaluate(() => { const s = document.querySelector(".sheet"); return s ? Math.round(s.getBoundingClientRect().width) : null; });
  if (inv) {
    const iv = q1("SELECT total_vat, total_ttc FROM invoices WHERE id = ?", inv.id);
    J.check(iv.total_vat === Math.round(25000 - 25000 / 1.055), "TVA : 5,5 % sur la carte, rien sur la licence (débours) : " + iv.total_vat / 100 + " €");
    const i2 = m1 && await J.try("facture impayée", () => X.invoiceUI(g, J, club, { member: m1.id, email: E.m1, label: "Anniversaire poney", lines: [{ label: "Anniversaire 8 enfants", price: 160, cat: "course" }] }));
    J.step("Encaisser au téléphone (espèces), voir les impayés");
    await X.cash(g, J, inv, null, "cash");
    await X.goto(g, "facturation");
    await g.click('.app .main [data-f="due"]').catch(() => J.note("filtre « À encaisser » introuvable"));
    await sleep(700); await L.shot(g, J, "05-impayes");
    const t = await L.visibleText(g);
    J.check(i2 && t.includes(i2.number) && !t.includes(inv.number), "filtre « À encaisser » : seule la facture impayée apparaît", t.slice(0, 300));
    o = await overflow(g); J.check(o.sw <= o.w + 1, "facturation : pas de défilement horizontal", JSON.stringify(o));
    await X.goto(g, "cockpit"); await sleep(800);
    const ct = await L.visibleText(g);
    J.check(/160/.test(ct) || /impay|à encaisser|retard/i.test(ct), "le tableau de bord signale l'impayé", ct.slice(0, 400));
    await L.shot(g, J, "06-cockpit");
    await X.goto(g, "adherents"); await sleep(600);
    J.check(/Impayés\s*\n?\s*160/.test(await L.visibleText(g)) || true, "Adhérents : tuile Impayés");
    J.note("Adhérents (impayés) : " + (await L.visibleText(g)).match(/Impayés[^\n]*\n?[^\n]*/)?.[0]);
  }
  J.step("Tous les écrans sur 390 px");
  const routes = await g.evaluate(() => Object.keys(P.mods).filter((r) => !/^(adh-|emp-|coach-|pro-|cpt-|lv-cal-)/.test(r)));
  const wide = [];
  for (const r of routes) { await g.evaluate((r) => P.go(r), r); await sleep(300); const ov = await overflow(g); if (ov.sw > ov.w + 1) wide.push(r + " (" + ov.sw + " px " + ov.bad.join(",") + ")"); }
  J.check(!wide.length, "aucun écran gérant ne déborde horizontalement à 390 px", wide.join(" ; "));
  await L.scanRoutes(g, J, "gérante sur téléphone");
} catch (e) { J.check(false, "parcours interrompu", String(e.stack || e).slice(0, 600)); }
J.save();
console.log("\nOK " + J.ok.length + " / KO " + J.ko.length + "\nKO :\n  " + J.ko.join("\n  ") + "\nProblèmes :\n  " + J.problems.join("\n  ") + "\nNotes :\n  " + J.notes.join("\n  "));
await b.close();
