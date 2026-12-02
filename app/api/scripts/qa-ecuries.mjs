/* Robot QA « 7 structures » : chaque structure s'inscrit, configure son club et vit une saison en accéléré,
   dans un vrai navigateur, contre `npx wrangler dev` (e-mails en mode journal, sans Stripe).
     cd app/api && node scripts/qa-ecuries.mjs --url=http://localhost:8793 [--only=poney,pension] [--shots=DOSSIER] [--out=rapport.json]
   Relève : erreurs console, exceptions, réponses 500, textes cassés (NaN, undefined), données non gardées après
   rechargement, liens manquants entre écrans (cheval ↔ planning ↔ soins ↔ facture ↔ espace cavalier), débordements à 390 px.
   Code de sortie 1 s'il reste un problème. */
import * as L from "./qa-lib.mjs";
const { playwright, sleep, q1, qa, rec, check, say, note, api, go, form, synced, appReady, closeSheets, scanText, shot, mail, PASS, URL0 } = L;

const ONLY = L.arg("only", "");
const OUT = L.arg("out", "");

const STRUCTS = [
  { key: "poney", kind: "poney_club", name: "Poney-Club des Coquelicots", city: "Villefranche-sur-Saône", zip: "69400", sizes: { horses: 40, members: 200, staff: 3 },
    activities: ["cours", "baby", "stages", "anniversaires"], vat: "association_exoneree",
    horses: [["Caramel", "Shetland", "2014"], ["Noisette", "Welsh", "2016"], ["Pompon", "Connemara", "2012"], ["Réglisse", "Poney Français de Selle", "2015"]],
    family: true },
  { key: "pension", kind: "ecurie_pension", siret: "81234567800021", name: "Écurie des Grands Prés", city: "Chantilly", zip: "60500", sizes: { horses: 30, boxes: 34, members: 30, staff: 2 },
    activities: ["pensions", "demi_pensions", "location_box"], vat: "normal",
    horses: [["Ténor des Bois", "Selle Français", "2013"], ["Vanille", "Pur-sang", "2010"], ["Opium", "KWPN", "2014"]], owners: true },
  { key: "grand", kind: "centre", siret: "52341890700034", name: "Centre Équestre du Val d'Or", city: "Rambouillet", zip: "78120", sizes: { horses: 80, boxes: 90, members: 500, staff: 9 },
    activities: ["cours", "particuliers", "pensions", "concours", "stages"], vat: "normal",
    horses: [["Ulysse", "Selle Français", "2012"], ["Bambou", "Haflinger", "2011"], ["Iris", "Anglo-arabe", "2015"], ["Java", "Cob normand", "2009"], ["Kiwi", "Shetland", "2017"]], coaches: 3, arenas: true },
  { key: "cso", kind: "ecurie_proprietaires", name: "Écurie CSO Horizon", city: "Lamotte-Beuvron", zip: "41600", sizes: { horses: 18, boxes: 20, members: 25, staff: 2 },
    activities: ["pensions", "particuliers", "concours"], disciplines: ["CSO"], vat: "normal",
    horses: [["Quick Star", "Selle Français", "2015"], ["Diamant Noir", "Holsteiner", "2016"]], owners: true, compet: true },
  { key: "elevage", kind: "centre", name: "Élevage du Haras de la Source", city: "Le Pin-au-Haras", zip: "61310", sizes: { horses: 25, boxes: 30, members: 5, staff: 2 },
    activities: ["elevage", "vente", "pensions"], vat: "normal",
    horses: [["Belle de Mai", "Selle Français", "2008"], ["Étoile Filante", "Selle Français", "2011"], ["Poulain 2026", "Selle Français", "2026"]], breeding: true },
  { key: "rando", kind: "centre", name: "Rando Cheval des Cévennes", city: "Florac", zip: "48400", sizes: { horses: 22, members: 40, staff: 2 },
    activities: ["balades", "stages"], vat: "normal",
    horses: [["Gitane", "Mérens", "2012"], ["Fougère", "Barbe", "2013"]], tourism: true },
  { key: "coach", kind: "coach_independant", name: "Coaching Julie Morel", city: "Nantes", zip: "44000", sizes: {},
    activities: ["particuliers", "concours"], vat: "franchise",
    horses: [["Sultan", "Selle Français", "2014"]], coachOnly: true },
];

const report = {};
async function runStruct(browser, S) {
  L.ctxLabel(S.key);
  const R = report[S.key] = { ok: [], ko: [] };
  const okk = (c, w, x) => { const r = check(c, w, x); (r ? R.ok : R.ko).push(w); return r; };
  L.setIp("10.9." + (STRUCTS.indexOf(S) + 1) + "." + (Date.now() % 250));
  const ctx = await browser.newContext(L.ctxOpts({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }));
  const g = await ctx.newPage(); L.watch(g, "gérant");
  const E = { g: mail(S.key + "-gerant"), emp: mail(S.key + "-employe"), coach: mail(S.key + "-moniteur"), adh: mail(S.key + "-cavalier"), par: mail(S.key + "-parent"), acc: mail(S.key + "-compta") };

  say("Inscription et onboarding");
  await L.signup(g, { first: "Claire", last: "Gérante-" + S.key, email: E.g });
  const steps = await L.onboarding(g, { kind: S.kind, name: S.name, siret: S.siret, line1: "12 chemin des Prés", zip: S.zip, city: S.city, sizes: S.sizes, activities: S.activities, disciplines: S.disciplines, vat: S.vat });
  const u = q1("SELECT * FROM users WHERE email = ?", E.g);
  const club = q1("SELECT * FROM clubs WHERE id = (SELECT club_id FROM memberships WHERE user_id = ?)", u.id);
  okk(club && club.name === S.name, "club créé avec son nom (" + steps.join(">") + ")");
  okk(club && club.kind === S.kind, "type de structure gardé (" + (club && club.kind) + ")");
  okk(JSON.parse(club.address || "{}").city === S.city, "adresse enregistrée");
  okk(club.vat_regime === S.vat, "régime de TVA gardé (" + club.vat_regime + ")");
  const CID = club.id;
  await scanText(g, "accueil");
  await shot(g, "01-accueil");

  say("Logo du club (Réglages › Identité)");
  await go(g, "reglages"); await sleep(400);
  await g.evaluate(() => { const b = document.querySelector('[data-sec="club"]'); if (b) b.click(); }); await sleep(500);
  const logoBtn = await g.$("[data-logo], [data-logo-in], input[type=file][data-logo-file]");
  if (logoBtn) {
    const png = await L.makePng(browser, "#1d4ed8", S.name.slice(0, 2));
    const fi = await g.$('input[type=file][data-logo-file]');
    if (fi) { await fi.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png }); await sleep(2000); }
    else { await logoBtn.click(); await sleep(500); }
    const c2 = q1("SELECT logo_key FROM clubs WHERE id = ?", CID);
    okk(c2.logo_key, "logo envoyé et gardé (logo_key)");
  } else okk(false, "bouton pour changer le logo");
  /* identité : téléphone et e-mail du club saisis dans Réglages */
  const phoneIn = await g.$('#rc-phone');
  if (phoneIn) {
    await g.fill('#rc-phone', "04 74 00 00 00"); await g.fill('#rc-email', "contact." + S.key + "@exemple.fr");
    if (!S.siret) await g.fill('#rc-siret', "93473312200014");
    await g.click('[data-rsave="club"]'); await sleep(1500); await synced(g); await sleep(800);
    const c3 = q1("SELECT phone, email, siret, address FROM clubs WHERE id = ?", CID);
    okk(c3.siret === (S.siret || "93473312200014"), "SIRET enregistré (" + c3.siret + ")");
    okk(JSON.parse(c3.address || "{}").zip === S.zip, "adresse structurée intacte après enregistrement (" + c3.address + ")");
    okk(c3.phone === "04 74 00 00 00" && c3.email === "contact." + S.key + "@exemple.fr", "téléphone et e-mail du club enregistrés depuis Réglages (" + c3.phone + ", " + c3.email + ")");
  } else okk(false, "champs Téléphone et E-mail du club modifiables dans Réglages");

  say("Chevaux (formulaire) et photo réelle");
  for (const [n, b, y] of S.horses) await form(g, "horse", { "#fh-name": n, "#fh-breed": b, "#fh-born": y, "#fh-box": "B" + (10 + S.horses.findIndex((x) => x[0] === n)) });
  let horses = rec(CID, "horses");
  okk(horses.length === S.horses.length, horses.length + " chevaux en base");
  const h0 = horses.find((h) => h.name === S.horses[0][0]);
  await go(g, "cheval", h0.id); await sleep(500);
  await scanText(g, "fiche cheval");
  const photoBtn = await g.evaluate(() => [...document.querySelectorAll(".view button")].filter((b) => b.offsetParent && /photo/i.test(b.innerText + (b.title || ""))).map((b) => b.innerText.trim() + "|" + [...b.attributes].map((a) => a.name).join(","))[0]);
  okk(!!photoBtn, "bouton photo sur la fiche du cheval (" + photoBtn + ")");
  await g.evaluate((id) => P.horsePhoto(id), h0.id);
  await g.waitForSelector(".sheet [data-phin]", { state: "attached" });
  const png = await L.makePng(browser, "#7c4a1e", h0.name);
  const ins = await g.$$(".sheet [data-phin]");
  await ins[ins.length - 1].setInputFiles({ name: "cheval.png", mimeType: "image/png", buffer: png });
  await g.waitForSelector(".sheet [data-phok]", { timeout: 8000 }); await sleep(400);
  await g.click(".sheet [data-phok]"); await sleep(2500); await synced(g);
  const med = qa("SELECT * FROM media WHERE club_id = ?", CID);
  okk(med.length >= 1, "photo envoyée sur le serveur (" + med.length + ")");
  if (med[0]) { const f = await api(g, "GET", "/api/media/" + med[0].id + "/file"); okk(f.status === 200 && f.size > 1000, "photo relisible (" + f.status + ", " + f.size + " octets)"); }
  horses = rec(CID, "horses");
  okk(horses.find((h) => h.id === h0.id).photo, "photo principale reliée à la fiche du cheval");

  say("Adhérents et familles");
  const kids = [];
  if (S.family) {
    /* parcours « Ajouter un adhérent » du module (enfant mineur, compte famille, payeur) */
    await go(g, "adherents"); await sleep(300);
    const addMember = async (o) => {
      await g.evaluate(() => { const b = document.querySelector("[data-lv-empty=member]"); if (b) b.click(); else (P.actions.find((a) => a.role === "gerant" && a.label === "Ajouter un adhérent") || {}).run(); });
      await g.waitForSelector('.sheet [data-n="first"]'); await sleep(200);
      await g.fill('.sheet [data-n="first"]', o.first); await g.fill('.sheet [data-n="last"]', o.last);
      await g.fill('.sheet [data-n="birth"]', o.birth); await g.dispatchEvent('.sheet [data-n="birth"]', "change"); await sleep(400);
      if (o.fam) { await g.selectOption('.sheet [data-n="fam"]', { index: o.fam }); await sleep(300); }
      else if (o.pEmail) { await g.fill('.sheet [data-n="pFirst"]', o.pFirst); await g.fill('.sheet [data-n="pLast"]', o.last); await g.fill('.sheet [data-n="pEmail"]', o.pEmail); await g.fill('.sheet [data-n="pPhone"]', "0612345678"); }
      else if (o.email) await g.fill('.sheet [data-n="email"]', o.email);
      await g.click(".sheet [data-nx]"); await sleep(500);
      const err = await g.$$eval(".sheet .cln-e", (es) => es.map((e) => e.textContent).filter(Boolean));
      if (err.length) { okk(false, "fiche de " + o.first + " acceptée", err.join(", ") + " · " + (await g.evaluate(() => JSON.stringify([document.querySelectorAll(".sheet").length, [...document.querySelectorAll(".sheet [data-n]")].map((i) => i.getAttribute("data-n") + "=" + i.value)])))); await closeSheets(g); return; }
      await g.click(".sheet [data-nx]"); await sleep(400);
      await g.click(".sheet [data-mk]"); await sleep(2500);
      await closeSheets(g); await synced(g);
    };
    await addMember({ first: "Lina", last: "Carpentier", birth: "2016-04-12", pFirst: "Aurélie", pEmail: E.par });
    await addMember({ first: "Tom", last: "Carpentier", birth: "2018-09-03", fam: 1 });
    await addMember({ first: "Sophie", last: "Bernard", birth: "1990-02-20", email: mail(S.key + "-sophie") });
    const ms = rec(CID, "members");
    okk(ms.length === 3, "3 adhérents créés par le parcours du module (" + ms.length + ")");
    const lina = ms.find((m) => m.first === "Lina"), tom = ms.find((m) => m.first === "Tom");
    okk(lina && tom && lina.fam === tom.fam, "frère et sœur dans le même compte famille");
    okk(new Set(ms.map((m) => m.id)).size === ms.length && ms.every((m) => !/^m9\d\d$/.test(m.id)), "identifiants d'adhérents uniques et non devinables (" + ms.map((m) => m.id).join(",") + ")");
    okk(lina && (lina.payer && lina.payer.email === E.par || lina.email === E.par), "parent payeur gardé sur la fiche (" + JSON.stringify(lina && (lina.payer || lina.email)) + ")");
    okk(lina && lina.payer && /Aurélie/.test(lina.payer.name || ""), "nom du parent payeur gardé (" + JSON.stringify(lina && lina.payer) + ")");
    await sleep(1500);
    okk(L.lastMail(E.par), "e-mail de bienvenue ou d'invitation au parent (" + (L.lastMail(E.par) || {}).template + ")");
    kids.push(lina, tom);
  }
  await form(g, "member", { "#fm-first": "Léa", "#fm-last": "Durand-" + S.key, "#fm-email": E.adh, "#fm-age": "16", "#fm-galop": "3" });
  await form(g, "member", { "#fm-first": "Hugo", "#fm-last": "Petit", "#fm-age": "34" });
  let members = rec(CID, "members");
  const lea = members.find((m) => m.first === "Léa");
  okk(lea, "adhérente Léa créée");
  await go(g, "adherent", lea.id); await sleep(500);
  const ficheLea = await scanText(g, "fiche adhérente");
  okk(!/Rambouillet|Saint-Arnoult|Dourdan|Ablis|Bullion|Clairefontaine/.test(ficheLea) || S.city === "Rambouillet", "pas de ville inventée sur la fiche adhérente");
  { const inv = [...ficheLea.matchAll(/[\w.+-]+@exemple\.fr/g)].map((x) => x[0]).filter((x) => x !== E.adh && !/^contact\./.test(x));
    okk(!inv.length, "pas de payeur inventé (adresse @exemple.fr) sur la fiche", inv.join(", ")); }
  await shot(g, "02-fiche-adherente");

  if (S.owners) {
    say("Chevaux de propriétaires et pension");
    await form(g, "horse", { "#fh-name": "Pension de Léa", "#fh-kind": "proprietaire", "#fh-owner": lea.id, "#fh-box": "P01", "#fh-breed": "Selle Français", "#fh-born": "2012" });
    horses = rec(CID, "horses");
    const ph = horses.find((h) => h.name === "Pension de Léa");
    okk(ph && ph.owner === lea.id && ph.kind === "proprietaire", "cheval de propriétaire relié à Léa");
    await go(g, "pensions"); await sleep(600);
    const pt = await scanText(g, "pensions");
    okk(/Pension de Léa/.test(pt), "le cheval apparaît dans Pensions");
    await shot(g, "03-pensions");
    /* facturation mensuelle des pensions */
    const bill = await g.evaluate(() => [...document.querySelectorAll(".view button")].filter((b) => b.offsetParent && /factur/i.test(b.innerText)).map((b) => b.innerText.trim().replace(/\s+/g, " ") + " {" + [...b.attributes].filter((a) => a.name.startsWith("data-")).map((a) => a.name + "=" + a.value).join(" ") + "}"));
    note("boutons de facturation dans Pensions : " + JSON.stringify(bill));
  }

  say("Équipe : moniteur, planning et réservation");
  await form(g, "coach", { "#fo-first": "Inès", "#fo-last": "Moreau", "#fo-spec": S.compet ? "CSO" : "Enseignement", "#fo-rate": "40" });
  const coach = rec(CID, "coaches")[0];
  okk(coach, "moniteur ajouté");
  const dow = new Date().getDay();
  await form(g, "lesson", { "#fl-title": S.coachOnly ? "Cours particulier" : S.tourism ? "Balade 2 h" : "Galop 3-4", "#fl-dow": String(dow), "#fl-start": "23:30", "#fl-cap": S.coachOnly ? "1" : "6", "#fl-coach": coach.id });
  let lessons = rec(CID, "lessons");
  okk(lessons.length === 1 && lessons[0].coach === coach.id, "reprise créée avec son moniteur");
  await go(g, "planning"); await sleep(500);
  const plan = await scanText(g, "planning");
  okk(plan.includes(lessons[0].title), "la reprise apparaît au planning");

  say("Soins, véto et maréchal");
  await form(g, "care", { "#fc-horse": h0.id, "#fc-kind": "Vétérinaire", "#fc-who": "Dr Roche", "#fc-note": "Contrôle boiterie" });
  await form(g, "care", { "#fc-horse": h0.id, "#fc-kind": "Maréchal", "#fc-who": "M. Ferrand", "#fc-note": "Ferrage complet" });
  const care = rec(CID, "care").filter((c) => c.horse === h0.id);
  okk(care.length >= 2, "soins enregistrés pour " + h0.name + " (" + care.length + ")");
  await go(g, "soins"); await sleep(500);
  okk((await scanText(g, "soins")).includes("Contrôle boiterie") || (await L.viewText(g)).includes(h0.name), "les soins apparaissent dans Soins");
  await go(g, "cheval", h0.id); await sleep(600);
  const fh = await L.viewText(g);
  okk(/Ferrage|Maréchal|Dr Roche|boiterie/i.test(fh), "les soins apparaissent sur la fiche du cheval");

  say("Factures : création, émission, PDF, encaissements, relance");
  await go(g, "facturation"); await sleep(800);
  const mkInv = async (who, label, price) => {
    await g.evaluate(() => PL.invoiceForm());
    await g.waitForSelector("#iv-c");
    await g.selectOption("#iv-c", who); await g.fill("#iv-l", label);
    await g.fill('[data-l="label"]', label); await g.fill('[data-l="price"]', String(price)); await g.press('[data-l="price"]', "Tab");
    await sleep(300); await g.click(".sheet [data-is]");
    try { await g.waitForFunction(() => !document.querySelector("#iv-l"), null, { timeout: 20000 }); } catch { okk(false, "facture « " + label + " » émise", await g.$eval(".sheet .lv-fmsg", (e) => e.innerText).catch(() => "")); await closeSheets(g); return null; }
    return q1("SELECT * FROM invoices WHERE club_id = ? ORDER BY created_at DESC LIMIT 1", CID);
  };
  const invs = [];
  for (const [m, p] of [["check", 120], ["cash", 45.5], ["transfer", 380]]) {
    const inv = await mkInv(lea.id, ({ check: "Forfait trimestre", cash: "Stage vacances", transfer: S.owners ? "Pension box décembre" : "Carte 10 séances" })[m], p);
    if (!inv) continue;
    invs.push(inv);
    const full = (await api(g, "GET", "/api/invoices/" + inv.id)).json;
    await g.evaluate((x) => PL.invoiceSheet(x.invoice || x), full);
    await g.waitForSelector(".sheet [data-cash]"); await g.click(".sheet [data-cash]");
    await g.waitForSelector("#cs-m"); await g.selectOption("#cs-m", m); await g.click("[data-cs]"); await sleep(1500);
    okk(q1("SELECT status FROM invoices WHERE id = ?", inv.id).status === "paid", "facture " + inv.number + " encaissée par " + m);
  }
  okk(invs.length === 3 && invs.every((i) => i.number), "3 factures numérotées (" + invs.map((i) => i.number).join(", ") + ")");
  if (invs[0]) { const pdf = await api(g, "GET", "/api/invoices/" + invs[0].id + "/pdf"); okk(pdf.status === 200 && pdf.size > 2000, "PDF Factur-X (" + pdf.status + ", " + pdf.size + " o)"); }
  /* facture impayée + relance */
  const late = await mkInv(lea.id, "Cotisation annuelle", 90);
  if (late) {
    const full = (await api(g, "GET", "/api/invoices/" + late.id)).json;
    await g.evaluate((x) => PL.invoiceSheet(x.invoice || x), full); await sleep(400);
    const rb = await g.$(".sheet [data-rem]");
    if (okk(rb, "bouton « Relancer » sur une facture impayée")) { await rb.click(); await sleep(1500); }
    else { const r = await api(g, "POST", "/api/invoices/" + late.id + "/remind", {}); okk(r.status === 200, "relance par l'API (" + r.status + ")"); }
    await closeSheets(g);
    okk(qa("SELECT template FROM email_outbox WHERE to_email = ? ORDER BY created_at DESC", E.adh).some((m) => /remind|relance|dunning|overdue/.test(m.template)), "e-mail de relance mis en file", qa("SELECT template FROM email_outbox WHERE to_email = ?", E.adh).map((m) => m.template).join(","));
  }
  await go(g, "facturation"); await sleep(1000);
  const ft = await scanText(g, "facturation");
  okk(invs.length === 0 || ft.includes(invs[0].number), "les factures apparaissent dans Facturation");
  await go(g, "adherent", lea.id); await sleep(800);
  await g.evaluate(() => { const t = [...document.querySelectorAll("[data-tab], [data-t], .seg button, [role=tab]")].find((b) => /factur|paiement|compte/i.test(b.innerText)); if (t) t.click(); }); await sleep(600);
  const fl = await L.viewText(g);
  okk(late ? fl.includes(late.number) || /90,00/.test(fl) : true, "la facture impayée apparaît sur la fiche de l'adhérente");
  await shot(g, "04-fiche-adherente-factures");

  say("Facture à un client qui n'est pas adhérent (de passage, entreprise)");
  {
    const pro = S.key === "grand" || S.key === "cso";
    await g.evaluate(() => PL.invoiceForm()); await g.waitForSelector("#iv-c");
    /* formulaire de facture : Adhérent / Professionnel / Autre particulier */
    await g.click(`.sheet [data-ct="${pro ? "pro" : "part"}"]`); await sleep(300);
    if (okk(await g.$("#iv-pn"), "le formulaire de facture accepte un client non adhérent")) {
      await g.fill("#iv-pn", pro ? "SARL Haras du Bocage" : "Famille Dupont (de passage)");
      if (pro) { await g.fill("#iv-ps", "732829320"); await g.fill("#iv-pa", "1 avenue de l'Aéroport"); await g.fill("#iv-pz", "13700"); await g.fill("#iv-pc", "Marignane"); }
      await g.fill("#iv-pe", mail(S.key + "-client"));
      await g.fill("#iv-l", S.tourism ? "Balade 2 h, 3 cavaliers" : "Séance découverte");
      await g.fill('[data-l="label"]', S.tourism ? "Balade 2 h" : "Séance découverte"); await g.fill('[data-l="price"]', "135"); await g.press('[data-l="price"]', "Tab");
      await sleep(300); await g.click(".sheet [data-is]");
      try { await g.waitForFunction(() => !document.querySelector("#iv-l"), null, { timeout: 20000 }); } catch { okk(false, "facture au client non adhérent émise", await g.$eval(".sheet .lv-fmsg", (e) => e.innerText).catch(() => "")); await closeSheets(g); }
      const ext = q1("SELECT * FROM invoices WHERE club_id = ? AND customer_ref IS NULL ORDER BY created_at DESC LIMIT 1", CID);
      if (okk(ext && ext.number, "facture au client non adhérent émise (" + (ext && ext.number) + ")")) {
        const v = (await api(g, "GET", "/api/invoices/" + ext.id)).json; const iv = v.invoice || v;
        note("facture " + (pro ? "B2B" : "particulier de passage") + " : canal électronique " + JSON.stringify(iv.einvoice || null) + ", type " + ext.customer_type);
        if (pro) okk(ext.customer_siren === "732829320", "SIREN du client professionnel sur la facture");
        okk(L.lastMail(mail(S.key + "-client")), "facture envoyée par e-mail au client");
      }
    }
  }

  if (S.owners) {
    say("Facturation mensuelle des pensions");
    await go(g, "pensions"); await sleep(600);
    const ph = rec(CID, "horses").find((h) => h.name === "Pension de Léa");
    const row = ph && await g.$(`[data-ph="${ph.id}"]`);
    if (okk(row, "ligne du cheval en pension cliquable")) {
      await row.click(); await g.waitForSelector("#pn-p"); await g.fill("#pn-p", "380"); await g.click(".sheet [data-ok]"); await sleep(600); await synced(g);
      okk(rec(CID, "horses").find((h) => h.id === ph.id).pension === 380, "montant de pension gardé sur le cheval");
      await go(g, "pensions"); await sleep(500);
      const bb = await g.$('.view [data-a="bill"]:not([disabled])');
      if (okk(bb, "bouton « Facturer le mois » actif")) {
        await bb.click(); await g.waitForSelector(".sheet [data-ok]"); await g.click(".sheet [data-ok]"); await sleep(2500);
        const pinv = q1("SELECT * FROM invoices WHERE club_id = ? AND label LIKE 'Pension de%' ORDER BY created_at DESC LIMIT 1", CID);
        okk(pinv && pinv.customer_ref === lea.id && pinv.total_ttc === 38000, "brouillon de facture de pension pour la propriétaire (" + (pinv && pinv.total_ttc) + ")");
        const ln = pinv && q1("SELECT category FROM invoice_lines WHERE invoice_id = ?", pinv.id);
        okk(ln && /^boarding/.test(ln.category), "ligne de pension avec la bonne nature (TVA pension)", ln && ln.category);
      }
    }
  }

  if (S.breeding) {
    say("Élevage : jument, saillie, naissance");
    await form(g, "horse", { "#fh-name": "Douce de la Source", "#fh-breed": "Selle Français", "#fh-born": "2012", "#fh-sex": "Jument" });
    const mare = rec(CID, "horses").find((h) => h.name === "Douce de la Source");
    okk(mare && mare.sex === "Jument", "jument enregistrée comme jument");
    await go(g, "cheval", mare.id); await sleep(600);
    const tab = await g.evaluate(() => { const t = [...document.querySelectorAll(".view button, .view [role=tab]")].find((b) => /Reproduction/.test(b.innerText)); if (t) { t.click(); return true; } return false; });
    if (okk(tab, "onglet Reproduction sur la fiche de la jument")) {
      await sleep(500);
      await g.click('[data-act="rpstart"]'); await sleep(500);
      const cov = await g.$('[data-act="rpcover"]');
      if (okk(cov, "bouton « Noter la saillie »")) {
        await cov.click(); await g.waitForSelector('[data-rc="s"]'); await g.fill('[data-rc="d"]', "2026-01-10"); await g.fill('[data-rc="s"]', "Kannan (KWPN)"); await g.click(".sheet [data-ok]"); await sleep(600); await synced(g);
        const br = rec(CID, "breeding"); note("breeding en base : " + JSON.stringify(br).slice(0, 200));
        const foal = await g.$('[data-act="rpfoal"]');
        if (okk(foal, "bouton « Déclarer la naissance »")) {
          await foal.click(); await g.waitForSelector('[data-rf="n"]'); await g.fill('[data-rf="n"]', "Source d'Espoir"); await g.click(".sheet [data-ok]"); await sleep(800); await synced(g);
          const f = rec(CID, "horses").find((h) => h.name === "Source d'Espoir");
          okk(f && f.mother === mare.id, "le poulain a sa fiche, reliée à sa mère");
        }
      }
    }
    await scanText(g, "reproduction");
    await go(g, "ventes"); await sleep(500); await scanText(g, "ventes");
    const nv = await g.$('.view [data-new]');
    if (nv) { await nv.click(); await sleep(600); note("mise en vente : " + (await g.evaluate(() => (document.querySelector(".sheet") || {}).innerText || "")).replace(/\s+/g, " ").slice(0, 250)); await closeSheets(g); }
  }

  if (S.compet) {
    say("Concours : engagements et facturation des frais");
    const d = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    await form(g, "compet", { "#fk-name": "CSO Pro de Lamotte", "#fk-place": "Parc équestre fédéral", "#fk-date": d, "#fk-disc": "CSO", "#fk-level": "Amateur 2 à Pro 2" });
    const k = rec(CID, "competitions")[0];
    okk(k, "concours créé");
    await go(g, "competitions", k.id); await sleep(800);
    await scanText(g, "concours");
    await g.evaluate(() => { const t = [...document.querySelectorAll(".view button")].find((b) => /^Engagements/.test(b.innerText.trim())); if (t) t.click(); }); await sleep(500);
    const ab = await g.$('.view [data-a="add"]');
    if (!ab) note("concours, écran sans bouton Engager : km=" + k.km + " · " + (await g.evaluate(() => JSON.stringify([PL.renderErrors, PL.renderStacks]))) + " · " + (await L.viewText(g)).replace(/\s+/g, " ").slice(0, 500));
    if (okk(ab, "bouton « Engager un cavalier »")) {
      await ab.click(); await g.waitForSelector('[data-en="c"]');
      await g.selectOption('[data-en="r"]', lea.id); await g.fill('[data-en="c"]', "Amateur 2 · 115 cm"); await g.fill('[data-en="f"]', "48");
      await g.click(".sheet [data-ok]"); await sleep(700); await synced(g);
      okk(rec(CID, "entries").some((e) => e.rider === lea.id && e.fee === 48), "engagement enregistré");
      await g.evaluate(() => { const t = [...document.querySelectorAll(".view button")].find((b) => /^Frais/.test(b.innerText.trim())); if (t) t.click(); }); await sleep(500);
      const bl = await g.$('.view [data-a="bill"]');
      if (!bl) note("concours, onglet Frais sans bouton Facturer : " + (await g.evaluate(() => JSON.stringify([PL.renderErrors, PL.renderStacks]))) + " · " + (await L.viewText(g)).replace(/\s+/g, " ").slice(0, 600));
      if (okk(bl, "bouton « Facturer les cavaliers »")) {
        await bl.click(); await sleep(2500);
        okk(q1("SELECT 1 AS x FROM invoices WHERE club_id = ? AND customer_ref = ? AND label LIKE 'Concours%'", CID, lea.id), "brouillon de facture des frais de concours");
      }
    }
  }

  say("Contrats et documents");
  await go(g, "contrats"); await sleep(500);
  const ctBtn = await g.$('[data-a="new"]');
  if (ctBtn) {
    await ctBtn.click(); await sleep(800);
    const sheetTxt = await g.evaluate(() => (document.querySelector(".sheet") || {}).innerText || "");
    note("création de contrat : " + sheetTxt.replace(/\s+/g, " ").slice(0, 300));
    await closeSheets(g);
  }

  say("Messages");
  await go(g, "communication"); await sleep(500);
  await scanText(g, "communication");

  say("Invitations : employé, moniteur, cavalier");
  await L.invite(g, "staff", E.emp, "Paul", "Leroy");
  await L.invite(g, "coach", E.coach, "Inès", "Moreau");
  const Emp = await L.acceptInvite(browser, E.emp, "Paul", "employé");
  if (Emp) { okk(await Emp.page.evaluate(() => PL.view === "employe"), "l'employé arrive dans son espace"); await scanText(Emp.page, "espace employé"); await shot(Emp.page, "05-employe");
    const et = await Emp.page.evaluate(() => JSON.stringify(DATA.horses.map((h) => h.name)));
    okk(et.includes(h0.name), "l'employé voit les chevaux"); }
  const Co = await L.acceptInvite(browser, E.coach, "Inès", "moniteur");
  if (Co) { okk(await Co.page.evaluate(() => PL.view === "coach"), "le moniteur arrive dans son espace"); await scanText(Co.page, "espace moniteur"); await shot(Co.page, "06-moniteur"); }
  const A = await L.acceptInvite(browser, E.adh, null, "cavalière");
  if (A) {
    okk(await A.page.evaluate(() => PL.view === "adherent"), "la cavalière arrive dans son espace");
    await go(A.page, "adh-reserver"); await sleep(800); await scanText(A.page, "réserver (cavalière)");
    const bk = await A.page.$("[data-book]");
    if (okk(bk, "bouton de réservation pour la cavalière")) {
      await bk.click(); await A.page.waitForSelector(".sheet [data-ok]", { timeout: 5000 }).catch(() => {});
      const okb = await A.page.$(".sheet [data-ok]"); if (okb) await okb.click();
      await sleep(1500); await synced(A.page);
      lessons = rec(CID, "lessons");
      okk(lessons[0].riders.includes(lea.id), "réservation enregistrée (cavalière dans la reprise)");
    }
    await go(A.page, "adh-paiements"); await sleep(1500);
    const at = await scanText(A.page, "mes factures (cavalière)");
    okk(late ? at.includes(late.number) || /90,00/.test(at) : true, "la cavalière voit sa facture impayée");
    await shot(A.page, "07-cavaliere-factures");
    if (S.owners) {
      await go(A.page, "adh-cheval"); await sleep(800);
      const ac = await scanText(A.page, "mon cheval (propriétaire)");
      okk(/Pension de Léa/.test(ac), "la propriétaire voit son cheval");
    }
    /* le planning du gérant voit la réservation */
    await g.evaluate(() => PL.sync.pull()); await sleep(800);
    okk(await g.evaluate((id) => DATA.lessons[0].riders.includes(id), lea.id), "le gérant voit la réservation sans recharger");
    /* messagerie : la cavalière écrit, le gérant voit le fil et répond, la cavalière lit la réponse */
    await go(A.page, "adh-messages"); await sleep(600);
    const nw = await A.page.$("[data-new],[data-new2]");
    if (okk(nw, "bouton « Écrire au club » côté cavalière")) {
      await nw.click(); await A.page.waitForSelector(".sheet [data-tx]", { timeout: 5000 }).catch(() => {});
      await A.page.fill(".sheet [data-tx]", "Bonjour, puis-je décaler ma reprise ?"); await A.page.click(".sheet [data-ok]");
      await sleep(1200); await synced(A.page);
      await g.evaluate(() => PL.sync.pull()); await sleep(800);
      await go(g, "communication"); await sleep(700);
      const ct = await L.viewText(g);
      okk(/décaler ma reprise/.test(ct), "le gérant voit le message de la cavalière dans Communication");
      /* le gérant ouvre la conversation de la cavalière */
      await g.evaluate(() => { const t = [...document.querySelectorAll("[data-th]")].find((b) => /décaler ma reprise/.test(b.innerText)); if (t) t.click(); }); await sleep(700);
      const inp = await g.$(".cm-in input");
      if (okk(inp, "champ de réponse du gérant")) {
        await inp.fill("Oui, jeudi 18 h."); await g.click(".cm-in button.pri"); await sleep(1200); await synced(g);
        const th = rec(CID, "threads");
        okk(th.some((t) => (t.msgs || []).some((m) => m.w === "club" && /jeudi 18/.test(m.x))), "réponse du gérant enregistrée dans le fil");
        await A.page.evaluate(() => PL.sync.pull()); await sleep(800); await go(A.page, "adh-messages"); await sleep(600);
        const tr = await A.page.$("[data-th]"); if (tr) { await tr.click(); await sleep(600); }
        okk(/jeudi 18/.test(await A.page.evaluate(() => document.body.innerText)), "la cavalière lit la réponse du club");
        await A.page.evaluate(() => P.closeAll && P.closeAll());
      }
    }
  }

  say("Export complet et import CSV");
  const zip = await api(g, "GET", "/api/club/export.zip");
  okk(zip.status === 200 && zip.size > 1000, "export complet ZIP (" + zip.status + ", " + zip.size + " o)");
  await go(g, "import"); await sleep(600);
  const csv = "Prénom;Nom;E-mail;Téléphone;Date de naissance\nJeanne;Martin;jeanne." + L.RUN + S.key + "@exemple.fr;0601020304;12/05/2012\nAli;Benali;;0605060708;03/09/2010\n";
  const fin = await g.$('.view input[type=file]');
  if (okk(fin, "zone d'import de fichier CSV")) {
    await fin.setInputFiles({ name: "adherents.csv", mimeType: "text/csv", buffer: Buffer.from("﻿" + csv) });
    await sleep(2500);
    const it = await L.viewText(g);
    note("import CSV, écran : " + it.replace(/\s+/g, " ").slice(0, 400));
    const btns = await g.evaluate(() => [...document.querySelectorAll(".view button, .sheet button")].filter((b) => b.offsetParent).map((b) => b.innerText.trim().replace(/\s+/g, " ") + "{" + [...b.attributes].filter((a) => a.name.startsWith("data-")).map((a) => a.name).join(",") + "}"));
    note("import CSV, boutons : " + btns.slice(0, 15).join(" ; "));
  }

  say("Rechargement : tout est gardé");
  await g.reload(); await appReady(g); await sleep(800);
  const after = await g.evaluate(() => ({ h: DATA.horses.length, m: DATA.members.length, l: DATA.lessons.length, c: DATA.care.length, photo: DATA.horses.filter((h) => h.photo).length }));
  okk(after.h === rec(CID, "horses").length && after.m === rec(CID, "members").length && after.l === rec(CID, "lessons").length, "après rechargement : chevaux, adhérents, reprises identiques à la base (" + JSON.stringify(after) + ")");
  okk(after.photo >= 1, "photo toujours là après rechargement");
  await go(g, "cheval", h0.id); await sleep(1200);
  const imgOk = await g.evaluate(() => [...document.querySelectorAll(".view img")].some((i) => i.complete && i.naturalWidth > 0 && /media/.test(i.src)));
  okk(imgOk, "photo affichée sur la fiche après rechargement");

  say("Téléphone (390 px)");
  const m = await browser.newContext(L.ctxOpts({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: await ctx.storageState() }));
  const gp = await m.newPage(); L.watch(gp, "gérant-mobile");
  await gp.goto(URL0 + "/"); await appReady(gp);
  const over = [];
  for (const r of ["cockpit", "planning", "chevaux", "cheval", "soins", "adherents", "adherent", "facturation", "pensions", "contrats", "communication", "reglages", "import", "equipe"]) {
    const id = r === "cheval" ? h0.id : r === "adherent" ? lea.id : null;
    try { await go(gp, r, id); } catch { continue; }
    await sleep(300);
    const w = await gp.evaluate(() => document.documentElement.scrollWidth);
    if (w > 392) over.push(r + "=" + w);
    await scanText(gp, "390 px " + r);
  }
  okk(!over.length, "aucun débordement horizontal à 390 px", over.join(", "));
  await shot(gp, "08-mobile");
  await m.close();
  for (const x of [Emp, Co, A]) if (x) await x.ctx.close();
  await ctx.close();
}

const browser = await playwright.chromium.launch();
for (const S of STRUCTS) {
  if (ONLY && !ONLY.split(",").includes(S.key)) continue;
  try { await runStruct(browser, S); } catch (e) { L.problems.push(`[${S.key}] ARRÊT : ${String(e && e.message || e).slice(0, 400)}`); console.error(e); }
}
await browser.close();
console.log("\n=== Notes ===\n" + L.notes.join("\n"));
console.log("\n=== Problèmes (" + L.problems.length + ") ===\n" + L.problems.join("\n"));
if (OUT) L.save(OUT, { report, problems: L.problems, notes: L.notes });
process.exit(L.problems.length ? 1 : 0);
