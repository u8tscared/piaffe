/* Briques de parcours réutilisées par les 7 structures. Chaque brique vérifie en base et à l'écran. */
import * as L from "./lib.mjs";
const { sleep, rec, q1, qa } = L;

export async function goto(g, r) { await L.closeSheets(g); await g.evaluate((r) => P.go(r), r); await sleep(650); }
export async function screenHas(g, re, sel = ".app .main") { const t = await L.visibleText(g, sel); return re.test(t); }

/* Cheval ajouté par le bouton « Ajouter un cheval » de l'écran Chevaux */
export async function addHorse(g, J, club, h) {
  await goto(g, "chevaux");
  const clicked = await g.evaluate(() => { const b = document.querySelector('.app .main [data-add], .app .main [data-lv-empty="horse"]'); if (b) { b.click(); return true; } return false; });
  if (!clicked) await g.evaluate(() => PL.forms.horse());
  try { await g.waitForSelector(".sheet #fh-name", { timeout: 4000 }); } catch (e) {
    J.note("le bouton « Ajouter un cheval » n'ouvre pas le formulaire rapide : " + (await L.visibleText(g, ".sheet")).slice(0, 200).replace(/\n/g, " | "));
    await L.shot(g, J, "ajout-cheval-" + h.name.replace(/\W+/g, "")); await L.closeSheets(g); await g.evaluate(() => PL.forms.horse()); await g.waitForSelector(".sheet #fh-name");
  }
  const fill = { "#fh-name": h.name, "#fh-box": h.box || "", "#fh-breed": h.breed || "", "#fh-born": h.born || "" };
  for (const [s, v] of Object.entries(fill)) if (v) await g.fill(".sheet " + s, String(v));
  if (h.kind) { await g.selectOption(".sheet #fh-kind", h.kind).catch(() => J.note("type de cheval " + h.kind + " absent du formulaire")); await sleep(400); }
  if (h.owner) await g.selectOption(".sheet #fh-owner", h.owner).catch(() => J.note("propriétaire introuvable dans la liste"));
  await g.click(".sheet [data-save]"); await sleep(500);
  const err = await g.evaluate(() => { const m = document.querySelector(".sheet .lv-fmsg"); return m && m.innerText.trim(); });
  if (err) { J.check(false, "ajout du cheval " + h.name, err); await L.closeSheets(g); return null; }
  await L.synced(g);
  const r = rec(club.id, "horses").find((x) => x.name === h.name);
  J.check(r, "cheval « " + h.name + " » enregistré en base" + (h.owner ? " (propriétaire relié : " + (r && r.owner === h.owner) + ")" : ""));
  return r;
}

/* Photo réelle : bouton appareil photo de la carte du cheval, choix dans la galerie, recadrage, enregistrement */
export async function addPhoto(g, J, club, horse, file) {
  await goto(g, "chevaux");
  const btn = await g.$(`[data-phcap="${horse.id}"]`);
  if (!J.check(btn, "bouton photo sur la carte de " + horse.name)) return;
  await btn.click(); await sleep(600);
  const ins = await g.$$(".sheet input[data-phin]");
  await ins[ins.length - 1].setInputFiles(file); await sleep(1500);
  await g.click(".sheet [data-phok]"); await sleep(2500);
  const m = q1("SELECT * FROM media WHERE club_id = ? AND horse_id = ? AND deleted_at IS NULL", club.id, horse.id);
  J.check(m && m.bytes > 1000, "photo de " + horse.name + " envoyée sur le serveur (" + (m ? m.bytes + " o, " + m.mime : "rien") + ")");
  const h2 = rec(club.id, "horses").find((x) => x.id === horse.id);
  J.check(h2 && h2.photo === (m && m.id), "photo de profil reliée à la fiche de " + horse.name, "photo=" + (h2 && h2.photo));
}

export async function addMember(g, J, club, m) {
  const ok = await L.form(g, "member", { "#fm-first": m.first, "#fm-last": m.last, "#fm-email": m.email || "", "#fm-phone": m.phone || "", "#fm-age": m.age || "", ...(m.galop ? { "#fm-galop": m.galop } : {}), ...(m.forfait ? { "#fm-forfait": m.forfait } : {}) }, J, "ajout de l'adhérent " + m.first);
  if (!ok) return null;
  const r = rec(club.id, "members").find((x) => x.first === m.first && x.last === m.last);
  J.check(r, "adhérent " + m.first + " " + m.last + " en base");
  return r;
}

/* Assistant « Ajouter un adhérent » de l'écran Adhérents (3 étapes) */
export async function addMemberWizard(g, J, club, m) {
  await goto(g, "adherents");
  await g.click('.app .main [data-a="new"]'); await g.waitForSelector('.sheet [data-n="first"]');
  await g.fill('.sheet [data-n="first"]', m.first); await g.fill('.sheet [data-n="last"]', m.last);
  if (m.birth) { await g.fill('.sheet [data-n="birth"]', m.birth); await g.dispatchEvent('.sheet [data-n="birth"]', "change"); await sleep(400); }
  if (m.email && await g.$('.sheet [data-n="email"]')) await g.fill('.sheet [data-n="email"]', m.email);
  if (m.phone && await g.$('.sheet [data-n="phone"]')) await g.fill('.sheet [data-n="phone"]', m.phone);
  if (m.fam) {
    const opts = await g.evaluate(() => [...document.querySelectorAll('.sheet [data-n="fam"] option')].map((o) => [o.value, o.textContent]));
    const hit = opts.find((o) => o[0] === m.fam);
    J.check(hit, "le compte famille existant est proposé pour " + m.first, "options : " + opts.map((o) => o[1]).join(", "));
    if (hit) { await g.selectOption('.sheet [data-n="fam"]', m.fam); await sleep(400); }
  }
  if (m.parent && await g.$('.sheet [data-n="pFirst"]')) {
    await g.fill('.sheet [data-n="pFirst"]', m.parent.first); await g.fill('.sheet [data-n="pLast"]', m.parent.last);
    await g.fill('.sheet [data-n="pEmail"]', m.parent.email); await g.fill('.sheet [data-n="pPhone"]', m.parent.phone || "06 12 34 56 78");
  }
  await g.click(".sheet [data-nx]"); await sleep(700);
  if (m.galop != null) await g.click(`.sheet [data-gal="${m.galop}"]`).catch(() => {});
  if (m.forfait) { const f = await g.$(`.sheet [data-fo="${m.forfait}"]`); if (f) await f.click(); else J.note("forfait " + m.forfait + " absent de l'assistant"); }
  await sleep(300);
  await g.click(".sheet [data-nx]"); await sleep(700);
  const recap = await L.visibleText(g, ".sheet");
  const mk = await g.$(".sheet [data-mk]");
  if (!J.check(mk, "assistant adhérent : étape « Vérifier » atteinte pour " + m.first, recap.slice(0, 300))) { await L.closeSheets(g); return null; }
  await mk.click(); await sleep(1500); await L.synced(g).catch(() => {});
  await L.closeSheets(g);
  const r = rec(club.id, "members").find((x) => x.first === m.first && x.last === m.last);
  J.check(r, "adhérent " + m.first + " " + m.last + " créé par l'assistant");
  return { member: r, recap };
}

export async function invite(g, J, role, email, first, last, ref) {
  await g.evaluate((r) => PL.inviteSheet(r), role);
  await g.waitForSelector("#iv-email");
  if (ref) await g.selectOption("#iv-ref", ref).catch(() => J.note("fiche à relier introuvable (" + ref + ")"));
  await g.fill("#iv-email", email); await g.fill("#iv-first", first); await g.fill("#iv-last", last);
  await g.click(".sheet [data-s]");
  await g.waitForFunction(() => !document.querySelector("#iv-email") || document.querySelector(".sheet [data-cp]") || (document.querySelector(".sheet .lv-fmsg") || {}).innerText, null, { timeout: 10000 }).catch(() => {});
  const msg = await g.evaluate(() => (document.querySelector(".sheet .lv-fmsg") || {}).innerText || "");
  await L.closeSheets(g);
  return J.check(q1("SELECT 1 x FROM invitations WHERE email = ? AND role = ? AND club_id = ?", email, role, club_of(g)), "invitation " + role + " créée pour " + email, msg);
}
let CLUB = null; export const setClub = (c) => { CLUB = c; }; const club_of = () => CLUB && CLUB.id;

/* Facture saisie à l'écran Facturation, émise, PDF, encaissée (option), avoir (option), relance (option) */
export async function invoiceUI(g, J, club, o) {
  await goto(g, "facturation");
  await g.click(".app .main [data-new]"); await g.waitForSelector("#iv-c");
  const opts = await g.evaluate(() => [...document.querySelectorAll(".sheet #iv-c option")].map((x) => x.value));
  if (!opts.includes(o.member)) { J.check(false, "client " + o.member + " proposé dans « Nouvelle facture »", "options : " + opts.join(",") + " ; DATA.members : " + await g.evaluate(() => DATA.members.map((m) => m.id + ":" + m.first).join(","))); await L.closeSheets(g); return null; }
  try { await g.selectOption(".sheet #iv-c", o.member, { timeout: 5000 }); } catch (e) {
    await L.shot(g, J, "facture-select"); J.note("select facture : " + await g.evaluate(() => [...document.querySelectorAll(".sheet")].map((s) => s.className + " " + s.getClientRects().length + " " + (s.innerText || "").slice(0, 60).replace(/\n/g, " ")).join(" || ")));
    throw e;
  }
  await g.fill("#iv-l", o.label);
  for (let i = 0; i < o.lines.length; i++) {
    if (i > 0) { await g.click(".sheet [data-add]"); await sleep(250); }
    await g.fill(`[data-l="label"][data-i="${i}"]`, o.lines[i].label);
    await g.fill(`[data-l="price"][data-i="${i}"]`, String(o.lines[i].price)); await g.press(`[data-l="price"][data-i="${i}"]`, "Tab"); await sleep(200);
    if (o.lines[i].cat) {
      const vis = await g.evaluate((i) => { const s = document.querySelector(`.sheet [data-l="cat"][data-i="${i}"]`); return s ? s.getClientRects().length > 0 : null; }, i);
      if (vis) await g.selectOption(`.sheet [data-l="cat"][data-i="${i}"]`, o.lines[i].cat, { timeout: 5000 });
      else { J.note("catégorie (TVA) de ligne non visible dans le formulaire de facture (" + vis + ")"); await g.evaluate(([i, v]) => { const s = document.querySelector(`.sheet [data-l="cat"][data-i="${i}"]`); if (s) { s.value = v; s.dispatchEvent(new Event("change")); } }, [i, o.lines[i].cat]); }
    }
  }
  const total = await g.evaluate(() => (document.querySelector(".sheet .lv-total .num") || {}).innerText);
  const expect = o.lines.reduce((s, l) => s + l.price, 0);
  J.check(total && parseFloat(total.replace(/[^\d,]/g, "").replace(",", ".")) === expect, "total affiché dans le formulaire = " + expect + " €", total);
  await g.click(o.draft ? ".sheet [data-dr]" : ".sheet [data-is]");
  await g.waitForFunction(() => !document.querySelector("#iv-c"), null, { timeout: 25000 }).catch(() => {});
  const err = await g.evaluate(() => (document.querySelector(".sheet .lv-fmsg") || {}).innerText || "");
  if (err && o.fixErr) { const again = await o.fixErr(g, err); if (again) return invoiceUI(g, J, club, { ...o, fixErr: null }); }
  if (err) { J.check(false, "facture « " + o.label + " »", err); await L.closeSheets(g); return null; }
  const inv = q1("SELECT * FROM invoices WHERE club_id = ? ORDER BY created_at DESC LIMIT 1", club.id);
  J.check(inv && (o.draft ? inv.status === "draft" : inv.number && inv.status !== "draft"), "facture « " + o.label + " » " + (o.draft ? "en brouillon" : "émise " + (inv && inv.number)) + ", " + (inv && inv.total_ttc / 100) + " €");
  J.check(inv && inv.total_ttc === Math.round(expect * 100), "montant en base = saisi (" + expect + " €)", inv && inv.total_ttc);
  if (!o.draft) {
    const pdf = await L.api(g, "GET", "/api/invoices/" + inv.id + "/pdf");
    J.check(pdf.status === 200 && /pdf/.test(pdf.ct) && pdf.size > 5000, "PDF Factur-X téléchargeable (" + pdf.size + " o)");
    J.check(L.lastMail(o.email || "-", "invoice") || !o.email || L.qa("SELECT template FROM email_outbox WHERE to_email = ?", o.email).some((m) => /invoice/.test(m.template)), "facture envoyée par e-mail au client", JSON.stringify(L.qa("SELECT template FROM email_outbox WHERE to_email = ?", o.email || "").map((x) => x.template)));
    /* la facture apparaît dans la liste de l'écran */
    await goto(g, "facturation");
    J.check(await screenHas(g, new RegExp(inv.number)), "la facture " + inv.number + " apparaît dans la liste Facturation");
  }
  return inv;
}
export async function openInvoice(g, inv) {
  const full = (await L.api(g, "GET", "/api/invoices/" + inv.id)).json;
  await g.evaluate((x) => PL.invoiceSheet(x.invoice || x), full); await sleep(500);
}
export async function cash(g, J, inv, amount, method = "check") {
  await openInvoice(g, inv);
  if (!J.check(await g.$(".sheet [data-cash]"), "bouton Encaisser sur la facture " + inv.number)) { await L.closeSheets(g); return; }
  await g.click(".sheet [data-cash]"); await g.waitForSelector("#cs-m");
  if (amount != null) await g.fill("#cs-a", String(amount).replace(".", ","));
  await g.selectOption("#cs-m", method); await g.click("[data-cs]"); await sleep(1500);
  const x = q1("SELECT status, paid_amount, total_ttc FROM invoices WHERE id = ?", inv.id);
  J.check(x && (amount == null || amount * 100 >= x.total_ttc ? x.status === "paid" : x.status !== "paid"), `encaissement ${amount == null ? "total" : amount + " €"} (${method}) → statut ${x && x.status}`);
  return x;
}
export async function remindUI(g, J, inv) {
  await openInvoice(g, inv);
  const b = await g.$(".sheet [data-rem]");
  if (!J.check(b, "bouton « Relancer » sur une facture impayée")) { await L.closeSheets(g); return false; }
  const n0 = L.qa("SELECT 1 FROM email_outbox WHERE template LIKE '%remind%' OR template LIKE '%relance%' OR template LIKE '%overdue%'").length;
  await b.click(); await sleep(1500);
  const n1 = L.qa("SELECT 1 FROM email_outbox WHERE template LIKE '%remind%' OR template LIKE '%relance%' OR template LIKE '%overdue%'").length;
  J.check(n1 > n0, "relance envoyée par e-mail");
  await L.closeSheets(g); return true;
}
export async function creditNote(g, J, club, inv) {
  await openInvoice(g, inv);
  if (!J.check(await g.$(".sheet [data-cn]"), "bouton « Établir un avoir »")) { await L.closeSheets(g); return; }
  await g.click(".sheet [data-cn]"); await sleep(500);
  const cno = await g.$(".sheet [data-cno]");
  if (cno) { await g.selectOption(".sheet #cn-r", "Erreur de facturation"); await cno.click(); }
  await sleep(2000);
  const msg = await g.evaluate(() => (document.querySelector(".sheet .lv-x") || {}).innerText || "");
  if (msg) J.note("avoir : " + msg.slice(0, 200));
  const cn = q1("SELECT * FROM invoices WHERE club_id = ? AND kind = 'credit_note' ORDER BY created_at DESC LIMIT 1", club.id);
  J.check(cn && cn.number && cn.total_ttc === -inv.total_ttc || cn && Math.abs(cn.total_ttc) === inv.total_ttc, "avoir " + (cn && cn.number) + " émis pour " + inv.number + " (" + (cn && cn.total_ttc / 100) + " €)");
  const pdf = cn && await L.api(g, "GET", "/api/invoices/" + cn.id + "/pdf");
  J.check(pdf && pdf.status === 200, "PDF de l'avoir");
  return cn;
}

/* Export complet : ZIP et contenu */
export async function exportZip(g, J, expects) {
  const r = await g.evaluate(async () => { const x = await fetch("/api/club/export.zip", { headers: { "x-requested-with": "piaffe", "x-piaffe-club": PL.clubId } }); const b = new Uint8Array(await x.arrayBuffer()); return { s: x.status, n: b.length, b: Array.from(b) }; });
  if (!J.check(r.s === 200 && r.n > 500, "export complet (ZIP " + r.n + " o)")) return null;
  const { writeFileSync, mkdirSync, readdirSync, readFileSync } = await import("node:fs");
  const { execSync } = await import("node:child_process");
  const dir = L.OUT + "/zip-" + J.name.replace(/\W+/g, "_"); mkdirSync(dir, { recursive: true });
  writeFileSync(dir + ".zip", Buffer.from(r.b)); execSync(`cd "${dir}" && unzip -o -q "${dir}.zip"`);
  const files = readdirSync(dir); const all = files.map((f) => { try { return readFileSync(dir + "/" + f, "utf8"); } catch { return ""; } }).join("\n");
  for (const e of expects || []) J.check(all.includes(e), "l'export contient « " + e + " »");
  return { files, all };
}

/* Pension : montant mensuel puis « Facturer <mois> » (brouillons par propriétaire), puis émission */
export async function billPensions(g, J, club, horse, amount) {
  await goto(g, "pensions");
  const ph = await g.$(`.app .main [data-ph="${horse.id}"]`);
  if (ph) { await ph.click(); await g.waitForSelector(".sheet #pn-p"); await g.fill(".sheet #pn-p", String(amount)); await g.click(".sheet [data-ok]"); await sleep(700); await L.synced(g); }
  else J.note("pas de bouton « Indiquer le montant » pour " + horse.name + " (montant déjà connu ?)");
  await goto(g, "pensions");
  const bill = await g.$('.app .main [data-a="bill"]:not([disabled])');
  if (!J.check(bill, "bouton « Facturer le mois » actif après saisie du montant")) return [];
  const n0 = qa("SELECT id FROM invoices WHERE club_id = ?", club.id).map((x) => x.id);
  await bill.click(); await g.waitForSelector(".sheet [data-ok]"); await g.click(".sheet [data-ok]"); await sleep(2500);
  const fresh = qa("SELECT * FROM invoices WHERE club_id = ?", club.id).filter((x) => !n0.includes(x.id));
  J.check(fresh.length >= 1 && fresh.every((x) => x.status === "draft"), "« Facturer le mois » prépare " + fresh.length + " brouillon(s) de pension (" + fresh.map((x) => x.total_ttc / 100 + " €").join(", ") + ")");
  return fresh;
}
export async function issueDraft(g, J, inv) {
  await openInvoice(g, inv);
  const b = await g.$(".sheet [data-iss]"); if (!J.check(b, "bouton « Émettre et envoyer » sur le brouillon")) { await L.closeSheets(g); return null; }
  await b.click(); await sleep(2500);
  const x = q1("SELECT * FROM invoices WHERE id = ?", inv.id);
  J.check(x.number && x.status !== "draft", "brouillon émis : " + x.number);
  return x;
}
/* Contrat : création depuis un modèle, envoi en signature, signature par l'adhérent depuis son espace */
export async function contractFlow(g, J, club, o, memberPage) {
  await goto(g, o.from || "contrats");
  await g.click(o.from === "pensions" ? '.app .main [data-a="newct"]' : '.app .main [data-a="new"]'); await sleep(900);
  if (o.tpl) { const t = await g.$(`.sheet [data-tp="${o.tpl}"]`); if (t) { await t.click(); await sleep(800); } else J.note("modèle " + o.tpl + " introuvable"); }
  if (o.party) await g.selectOption(".sheet [data-party]", o.party).catch(() => J.note("signataire non proposé"));
  if (o.horse) await g.selectOption(".sheet [data-horse]", o.horse).catch(() => J.note("cheval non proposé"));
  if (o.amount) { const a = await g.$(".sheet [data-amt]"); if (a) await a.fill(String(o.amount)); }
  const n0 = rec(club.id, "contracts").length;
  const send = await g.$(".sheet [data-go2]");
  if (!J.check(send, "bouton « Envoyer en signature »")) { J.note("contrat : " + (await L.visibleText(g, ".sheet")).slice(0, 300).replace(/\n/g, " | ")); await L.closeSheets(g); return null; }
  await send.click(); await sleep(1200);
  J.note("après envoi : " + (await L.visibleText(g, ".sheet")).slice(0, 250).replace(/\n/g, " | "));
  await L.clickText(g, /Envoyer|Confirmer|Terminer|Fermer/, ".sheet"); await sleep(800);
  await L.synced(g).catch(() => {});
  const cts = rec(club.id, "contracts");
  const ct = cts[cts.length - 1];
  J.check(cts.length > n0, "contrat « " + (ct && (ct.title || ct.name || ct.tpl)) + " » enregistré (" + (ct && ct.status) + ")");
  if (memberPage && ct) {
    await memberPage.evaluate(() => PL.sync.pull()); await sleep(800);
    await memberPage.evaluate(() => P.go("adh-contrats")); await sleep(900);
    const row = await memberPage.$("[data-ct]");
    if (J.check(row, "le contrat apparaît dans l'espace de l'adhérent")) {
      await row.click(); await sleep(900);
      /* signature au doigt : tracer sur le canvas */
      const cv = await memberPage.$(".sheet canvas");
      if (cv) { const bb = await cv.boundingBox(); await memberPage.mouse.move(bb.x + 20, bb.y + 30); await memberPage.mouse.down(); for (let i = 0; i < 12; i++) await memberPage.mouse.move(bb.x + 30 + i * 12, bb.y + 30 + (i % 3) * 10); await memberPage.mouse.up(); }
      await memberPage.click('.sheet .chk[data-id="read"]').catch(() => {}); await sleep(300);
      const okb = await memberPage.$(".sheet [data-ok]:not([disabled])");
      J.check(okb, "bouton « Signer le document » actif après lecture et signature");
      if (okb) await okb.click();
      await sleep(1500); await L.synced(memberPage).catch(() => {});
      const after = rec(club.id, "contracts").find((x) => x.id === ct.id);
      J.check(after && (after.signed || []).length > 0, "signature de l'adhérent enregistrée (signataires : " + JSON.stringify(after && after.signed) + ", état « " + (after && after.status) + " »)");
      await g.evaluate(() => PL.sync.pull()); await sleep(800); await goto(g, "contrats");
      J.check(await screenHas(g, /sign/i), "le gérant voit l'avancement de la signature dans Contrats");
    }
  }
  return ct;
}

/* Petite réservation : l'adhérent connecté réserve la première reprise disponible */
export async function memberBook(p, J) {
  await p.evaluate(() => P.go("adh-reserver")); await sleep(900);
  const b = await p.$("[data-book]");
  if (!J.check(b, "l'adhérent voit une reprise réservable")) return false;
  await b.click(); await p.waitForSelector(".sheet [data-ok]", { timeout: 5000 }).catch(() => {});
  const ok = await p.$(".sheet [data-ok]"); if (ok) await ok.click();
  await sleep(1500); await L.synced(p).catch(() => {});
  return true;
}

/* Sonde générique : sur l'écran r, clique le bouton dont le texte correspond à btnRe, remplit les champs visibles
   de la feuille avec un marqueur unique, valide, puis recharge et cherche le marqueur à l'écran et en base. */
export async function tryCreate(g, J, club, r, btnRe, label, opts = {}) {
  await goto(g, r); await sleep(500);
  const ok = await L.clickText(g, btnRe, ".app .main");
  if (!ok) { J.check(false, label + " : bouton " + btnRe + " sur « " + r + " »", (await L.buttons(g)).slice(0, 30).join(" · ")); return null; }
  await sleep(900);
  const tag = (opts.tag || "Qa") + Math.random().toString(36).slice(2, 6);
  const fields = await g.evaluate((tag) => {
    const sh = [...document.querySelectorAll(".sheet")].filter((s) => s.getClientRects().length).pop(); if (!sh) return null;
    const out = []; let first = true;
    sh.querySelectorAll("input, textarea, select").forEach((i) => {
      if (!i.getClientRects().length || i.disabled || i.readOnly) return;
      const lab = ((i.closest("label") || {}).innerText || i.placeholder || i.name || i.id || "").split("\n")[0].slice(0, 30);
      if (i.tagName === "SELECT") { if (i.options.length > 1 && !i.value) { i.selectedIndex = 1; i.dispatchEvent(new Event("change", { bubbles: true })); } out.push(lab + "=" + i.value); return; }
      if (i.type === "checkbox" || i.type === "radio" || i.type === "file") return;
      if (i.value && !first) { out.push(lab + "=" + i.value); return; }
      const v = i.type === "number" || i.inputMode === "decimal" || i.inputMode === "numeric" ? "12" : i.type === "date" ? "2026-12-20" : i.type === "time" ? "10:00" : i.type === "email" ? "qa@exemple.fr" : (first ? tag : "Essai " + tag);
      if (i.type === "text" || i.tagName === "TEXTAREA" || i.type === "search" || !i.type) first = false;
      i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true }));
      out.push(lab + "=" + v);
    });
    return { title: (sh.querySelector("h2, .sh-t, header") || {}).innerText, fields: out };
  }, tag);
  if (!fields) J.note(label + " : aucune feuille ouverte (action directe ?)");
  else J.note(label + " : feuille « " + (fields.title || "").replace(/\n/g, " ") + " » champs " + fields.fields.join(", "));
  if (fields) {
    const okBtn = await g.evaluate(() => { const sh = [...document.querySelectorAll(".sheet")].filter((s) => s.getClientRects().length).pop(); const b = [...sh.querySelectorAll("button")].filter((b) => b.getClientRects().length && !b.disabled && (/\bpri\b/.test(b.className) || b.hasAttribute("data-ok"))).pop(); if (b) { const t = b.innerText; b.click(); return t; } return null; });
    J.note(label + " : validé par « " + (okBtn || "?").trim() + " »"); await sleep(1500);
  }
  await L.synced(g).catch(() => {});
  const inDb = qa("SELECT coll FROM records WHERE club_id = ? AND data LIKE ? AND deleted = 0", club.id, "%" + tag + "%").map((x) => x.coll);
  await g.reload(); await L.appReady(g); await goto(g, r); await sleep(800);
  const seen = (await L.visibleText(g, ".app .main")).includes(tag);
  J.check(inDb.length > 0 || seen, label + " : enregistré (" + (inDb.join(",") || "rien en base") + ", " + (seen ? "visible" : "non visible") + " après rechargement)");
  return { tag, inDb, seen };
}
