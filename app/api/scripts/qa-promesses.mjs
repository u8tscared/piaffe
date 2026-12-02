/* QA des promesses du site, côté serveur, dans un VRAI club (pas la démo).
   Chaque vérification correspond à une promesse de site/contenu.js (grille tarifaire, pages, FAQ).
     cd app/api && npx wrangler d1 migrations apply piaffe --local && npx wrangler dev --port 8796 &
     node scripts/qa-promesses.mjs --url=http://localhost:8796 [--clubs=20]
   --clubs=N : joue le parcours de base dans N clubs différents (tailles et types variés) pour vérifier qu'aucun ne casse.
   Sortie : une ligne par promesse (✓ / ✗) et un résumé ; code 1 si une vérification échoue. */
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite");

const HERE = dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find((a) => a.startsWith("--" + k + "=")) || "").split("=").slice(1).join("=") || d;
const URL0 = arg("url", "http://localhost:8787");
const NCLUBS = +arg("clubs", "3");
const RUN = Date.now().toString(36);
const PASS = "Cheval-Bai-2026!";

/* base locale : lecture, et écriture pour simuler la formule souscrite (Stripe absent en local) */
const D1DIR = join(HERE, "..", ".wrangler", "state", "v3", "d1", "miniflare-D1DatabaseObject");
const dbFile = readdirSync(D1DIR).find((f) => /^[0-9a-f]{64}\.sqlite$/.test(f));
const db = new DatabaseSync(join(D1DIR, dbFile));
const q1 = (sql, ...a) => db.prepare(sql).get(...a);

const results = [];
function check(promise, cond, proof) { results.push({ promise, ok: !!cond, proof }); console.log((cond ? "  ✓ " : "  ✗ ") + promise + (proof ? "  · " + String(proof).slice(0, 160) : "")); return !!cond; }

/* client HTTP avec cookie de session */
function client() {
  let cookie = "", club = "", bearer = "";
  const ip = "10." + Math.floor(Math.random() * 250) + "." + Math.floor(Math.random() * 250) + "." + Math.floor(Math.random() * 250); // chaque club depuis sa propre connexion
  async function call(method, path, body, opts = {}) {
    const h = { accept: "application/json", "x-requested-with": "piaffe", "cf-connecting-ip": ip };
    if (cookie) h.cookie = cookie;
    if (club) h["x-piaffe-club"] = club;
    if (bearer) h.authorization = "Bearer " + bearer;
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { h["content-type"] = "application/json"; payload = JSON.stringify(body); }
    const r = await fetch(URL0 + path, { method, headers: { ...h, ...(opts.headers || {}) }, body: payload, redirect: "manual" });
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    for (const s of sc) { const m = /^(piaffe_s=[^;]*)/.exec(s); if (m) cookie = m[1]; }
    const ct = r.headers.get("content-type") || "";
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: r.status, ct, buf, json: ct.includes("json") ? JSON.parse(buf.toString() || "null") : null, text: ct.includes("json") ? "" : buf.toString("latin1") };
  }
  return { call, setClub: (c) => (club = c), setBearer: (b) => (bearer = b), get club() { return club; } };
}

async function newClub(label, o = {}) {
  const c = client();
  const email = `qa.${label}.${RUN}@exemple.fr`;
  let r = await c.call("POST", "/auth/signup", { email, password: PASS, first: o.first || "Claire", last: o.last || "Martin", accept_cgu: true });
  if (r.status >= 300) throw new Error("inscription " + r.status + " " + JSON.stringify(r.json));
  r = await c.call("POST", "/api/clubs", { name: o.name || "Écurie " + label + " " + RUN, kind: o.kind || "centre", accept_cgv: true, siret: "93473312200014",
    address: { line1: "12 chemin des Prés", zip: "69380", city: "Lozanne" } });
  if (r.status >= 300) throw new Error("club " + r.status + " " + JSON.stringify(r.json));
  const id = (r.json.club || r.json).id;
  c.setClub(id);
  r = await c.call("POST", "/api/onboarding/complete", { answers: { kind: o.kind || "centre", horses: o.horses || 20, members: 100, staff: 2 } });
  if (r.status >= 300) throw new Error("onboarding " + r.status + " " + JSON.stringify(r.json));
  return { c, id, email };
}
const batch = (c, ops) => c.call("POST", "/api/records/batch", { ops });
const up = (coll, id, data) => ({ op: "upsert", coll, id, data });

async function parcoursBase(label, kind, nHorses) {
  const { c, id } = await newClub(label, { kind });
  const ops = [];
  for (let i = 0; i < nHorses; i++) ops.push(up("horses", "h" + i, { name: "Cheval " + i, breed: "Selle Français", born: 2010 + (i % 10), sire: "250001" + String(i).padStart(6, "0") + "X" }));
  for (let i = 0; i < 8; i++) ops.push(up("members", "m" + i, { first: "Cavalier" + i, last: "Test", email: `cav${i}.${label}.${RUN}@exemple.fr`, level: "Galop " + (1 + (i % 6)) }));
  ops.push(up("lessons", "l1", { title: "Galop 3", dow: 3, start: "17:00", dur: 60, cap: 8, riders: ["m0", "m1"], coach: null }));
  const r = await batch(c, ops);
  const ok = r.status === 200 && r.json.results.every((x) => x.ok);
  const inv = await c.call("POST", "/api/invoices", { customer_ref: "m0", label: "Forfait", lines: [{ label: "Forfait trimestre", unit_price: 21000, qty: 1 }] });
  const iss = inv.json && await c.call("POST", `/api/invoices/${(inv.json.invoice || inv.json).id}/issue`, {});
  return ok && iss && iss.status < 300;
}

async function main() {
  console.log("\n▶ Club principal (gérante), données réelles");
  const G = await newClub("gerante");
  const c = G.c;

  /* ---------- Votre écurie / planning ---------- */
  let r = await batch(c, [
    up("horses", "hA", { name: "Ulysse QA", breed: "Selle Français", born: 2015, sire: "25000115123456X", chip: "250259600123456", box: "b01" }),
    up("members", "mA", { first: "Inès", last: "Vasseur", email: `ines.${RUN}@exemple.fr`, level: "Galop 3", fam: "fA" }),
    up("members", "mB", { first: "Paul", last: "Vasseur", email: `paul.${RUN}@exemple.fr`, level: "Galop 1", fam: "fA" }),
    up("lessons", "lA", { title: "Galop 3 mercredi", dow: 3, start: "17:00", dur: 60, cap: 1, riders: ["mA"], arena: null }),
  ]);
  check("Fiches chevaux (SIRE, puce) et adhérents enregistrées dans le vrai club", r.status === 200 && r.json.results.every((x) => x.ok), "POST /api/records/batch → " + r.status);
  const boot = await c.call("GET", "/api/club/bootstrap");
  check("Données relues au démarrage (aucune donnée de démonstration)", boot.json && boot.json.data.horses.length === 1 && !JSON.stringify(boot.json.data).includes("Quiétude"), "GET /api/club/bootstrap · chevaux=" + (boot.json && boot.json.data.horses.length));

  /* ---------- Factures et facture électronique ---------- */
  console.log("\n▶ Facturation");
  r = await c.call("POST", "/api/invoices", { customer_ref: "mA", label: "Forfait annuel", lines: [{ label: "Forfait annuel 1 h par semaine", unit_price: 58000, qty: 1, cat: "lesson" }, { label: "Licence FFE", unit_price: 3600, qty: 1, vat_rate: 0 }] });
  const invId = r.json && (r.json.invoice || r.json).id;
  check("Facture brouillon créée", r.status < 300 && invId, "POST /api/invoices → " + r.status);
  r = await c.call("POST", `/api/invoices/${invId}/issue`, {});
  const num = r.json && (r.json.invoice || r.json).number;
  check("Numérotation légale continue à l'émission", r.status < 300 && /\d/.test(num || ""), "POST /issue → " + r.status + " n° " + num);
  r = await c.call("GET", `/api/invoices/${invId}/pdf`);
  const pdf = r.buf.toString("latin1");
  check("PDF de la facture", r.status === 200 && pdf.startsWith("%PDF"), r.status + " " + r.ct + " " + r.buf.length + " octets");
  check("Facture électronique au format Factur-X (XML CII embarqué, PDF/A-3)", /factur-x\.xml/i.test(pdf) && /AFRelationship|pdfaid/i.test(pdf), "pièce jointe factur-x.xml " + (/factur-x\.xml/i.test(pdf) ? "présente" : "absente"));
  r = await c.call("GET", `/api/invoices/${invId}/facturx.xml`);
  check("XML Factur-X lisible (profil EN 16931)", r.status === 200 && /CrossIndustryInvoice/.test(r.text) && /en16931|EN16931|urn:cen\.eu/i.test(r.text), "GET /facturx.xml → " + r.status);
  r = await c.call("GET", "/api/einvoicing");
  check("Raccordement plateforme agréée (réception/transmission 2026-2027)", r.status === 200, "GET /api/einvoicing → " + r.status + " " + JSON.stringify(r.json).slice(0, 200));
  r = await c.call("POST", `/api/invoices/${invId}/payments`, { amount: 10000, method: "check", date: new Date().toISOString().slice(0, 10) });
  check("Paiement manuel (chèque) rattaché à la facture", r.status < 300, "POST /payments → " + r.status + " " + JSON.stringify(r.json).slice(0, 120));
  r = await c.call("POST", `/api/invoices/${invId}/payments`, { amount: 5000, method: "ancv", date: new Date().toISOString().slice(0, 10) });
  check("Chèques-vacances (ANCV) acceptés", r.status < 300, "POST /payments ancv → " + r.status);
  r = await c.call("POST", `/api/invoices/${invId}/remind`, {});
  check("Relance d'une facture (e-mail avec lien)", r.status < 300, "POST /remind → " + r.status + " " + JSON.stringify(r.json).slice(0, 160));
  r = await c.call("POST", `/api/invoices/${invId}/credit-note`, { reason: "Geste commercial", lines: [{ label: "Remise", unit_price: 1000, qty: 1 }] });
  check("Avoir", r.status < 300, "POST /credit-note → " + r.status + " " + JSON.stringify(r.json).slice(0, 160));
  r = await c.call("POST", `/api/pay/invoice/${invId}`, {});
  check("Paiement en ligne par carte (Stripe Connect du club)", r.status < 300 || (r.json && r.json.error && r.json.error.code === "payments_not_enabled"), "POST /api/pay/invoice → " + r.status + " " + (r.json && r.json.error ? r.json.error.code + " : " + r.json.error.message : "URL Checkout"));
  r = await c.call("GET", "/api/accounting/exports/fec?year=" + new Date().getFullYear());
  check("Export FEC", r.status === 200 && /JournalCode/.test(r.text), "GET /fec → " + r.status + " " + r.text.slice(0, 60).replace(/\s+/g, " "));
  r = await c.call("GET", "/api/accounting/vat");
  check("TVA par taux", r.status === 200, "GET /api/accounting/vat → " + r.status);
  r = await c.call("GET", "/api/accounting/exports/sales.csv");
  check("Journal des ventes CSV", r.status === 200, "GET /sales.csv → " + r.status);
  r = await c.call("GET", "/api/club/export.zip");
  check("Export complet du club (ZIP)", r.status === 200 && r.buf.slice(0, 2).toString() === "PK", "GET /api/club/export.zip → " + r.status + " " + r.buf.length + " octets");

  /* ---------- Agendas, accès, API ---------- */
  console.log("\n▶ Agendas, accès, API");
  r = await c.call("POST", "/api/calendars", { scope: "club" });
  const ics = r.json && ((r.json.links && r.json.links.url) || r.json.url || r.json.https_url || r.json.ics_url || r.json.webcal_url);
  check("Agenda synchronisé (lien ICS)", r.status < 300 && ics, "POST /api/calendars → " + r.status);
  if (ics) { const f = await fetch(ics.replace(/^https?:\/\/[^/]+/, URL0)); const t = await f.text(); check("Flux ICS lisible par Google, Apple, Outlook", f.status === 200 && /BEGIN:VCALENDAR/.test(t), "GET ics → " + f.status); }
  r = await c.call("POST", "/api/api-keys", { name: "QA", scopes: ["read", "write"] });
  const key = r.json && (r.json.token || r.json.key || (r.json.api_key && r.json.api_key.token));
  check("Clé d'API créée", r.status < 300 && key, "POST /api/api-keys → " + r.status);
  if (key) {
    const k = client(); k.setBearer(key);
    const rb = await k.call("GET", "/api/club/bootstrap");
    check("API : lecture avec la clé", rb.status === 200, "GET /api/club/bootstrap (Bearer) → " + rb.status);
    const rw = await k.call("POST", "/api/records/batch", { ops: [up("members", "mAPI", { first: "Depuis", last: "API" })] });
    check("API : écriture avec la clé", rw.status === 200 && rw.json.results[0].ok, "POST /api/records/batch (Bearer) → " + rw.status);
  }
  r = await c.call("GET", "/api/mcp/tools");
  check("Connecteur Claude et ChatGPT (MCP)", r.status === 200 && r.json && (r.json.tools || []).length > 5, "GET /api/mcp/tools → " + r.status + " · " + ((r.json && r.json.tools) || []).length + " outils");
  r = await c.call("GET", "/api/push/key");
  check("Notifications sur le téléphone (clé VAPID configurée)", r.status === 200 && r.json && r.json.key, "GET /api/push/key → " + r.status + " " + JSON.stringify(r.json).slice(0, 120));
  check("Webhooks sortants (API et webhooks)", false, "aucune route d'abonnement à des webhooks sortants dans app/api/src (seulement /webhooks/stripe et /webhooks/mail entrants)");

  /* ---------- Photo d'un cheval ---------- */
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(400, 7), Buffer.from([0xff, 0xd9])]);
  const fd = new FormData(); fd.set("id", "med_qa" + RUN); fd.set("horse", "hA"); fd.set("file", new Blob([jpg], { type: "image/jpeg" }), "photo.jpg"); fd.set("thumb", new Blob([jpg], { type: "image/jpeg" }), "t.jpg");
  r = await c.call("POST", "/api/media", fd);
  check("Photo ajoutée à la fiche d'un cheval", r.status < 300, "POST /api/media → " + r.status + " " + JSON.stringify(r.json).slice(0, 140));
  void png;

  /* ---------- Rappels, liste d'attente ---------- */
  r = await c.call("PATCH", "/api/onboarding/club", { mail: { lesson_reminder: true } });
  const st = JSON.parse(q1("SELECT settings FROM clubs WHERE id = ?", G.id).settings || "{}");
  check("Rappel de reprise la veille : réglable par le club (Réglages › Notifications)", r.status === 200 && st.mail && st.mail.lesson_reminder === true, "PATCH /api/onboarding/club {mail} → " + r.status + " · settings.mail = " + JSON.stringify(st.mail));

  /* ---------- Limites de la formule Essentiel ---------- */
  console.log("\n▶ Formule Essentiel : 25 chevaux, 2 comptes (appliqué par le serveur)");
  const E = await newClub("essentiel", { name: "Petite écurie " + RUN });
  db.prepare("UPDATE clubs SET plan = 'essentiel', plan_status = 'active' WHERE id = ?").run(E.id);
  const ops = []; for (let i = 0; i < 25; i++) ops.push(up("horses", "e" + i, { name: "Poney " + i }));
  r = await batch(E.c, ops);
  check("Essentiel : 25 chevaux acceptés", r.json.results.every((x) => x.ok), "25 créations → " + r.json.results.filter((x) => x.ok).length + " ok");
  r = await batch(E.c, [up("horses", "e25", { name: "Poney 26" })]);
  const lim = r.json.results[0];
  check("Essentiel : 26e cheval refusé avec une explication claire", !lim.ok && lim.error && lim.error.code === "plan_limit", JSON.stringify(lim.error || lim).slice(0, 220));
  r = await batch(E.c, [up("horses", "e0", { name: "Poney 0 modifié" })]);
  check("Essentiel : modifier un cheval existant reste possible", r.json.results[0].ok, "upsert e0 → " + r.json.results[0].ok);
  /* import CSV : même limite */
  const csv = "Nom;Race\nImporté 1;Poney\nImporté 2;Poney\n";
  const fdi = new FormData(); fdi.set("file", new Blob([csv], { type: "text/csv" }), "chevaux.csv"); fdi.set("coll", "horses");
  fdi.set("action", "commit");
  r = await E.c.call("POST", "/api/v1/import/csv?coll=horses&action=commit", fdi);
  const job = r.json && r.json.job_id;
  const created = (((r.json && r.json.report && r.json.report.counts) || {}).horses || {}).created || 0;
  const nH = q1("SELECT COUNT(*) AS n FROM records WHERE club_id = ? AND coll = 'horses' AND deleted = 0", E.id).n;
  const ierr = ((r.json && r.json.report && r.json.report.errors) || []).map((e) => e.code);
  check("Essentiel : l'import de fichier ne dépasse pas 25 chevaux, et dit pourquoi", nH <= 25 && ierr.includes("plan_limit"), "erreurs : " + ierr.join(",") + " · " + "import CSV → " + r.status + " job=" + job + " créés=" + created + " · chevaux en base : " + nH);
  /* comptes */
  r = await E.c.call("POST", "/api/invitations", { email: `emp1.${RUN}@exemple.fr`, role: "staff", first: "Kévin" });
  check("Essentiel : 2e compte de l'équipe accepté", r.status < 300, "POST /api/invitations staff → " + r.status);
  r = await E.c.call("POST", "/api/invitations", { email: `emp2.${RUN}@exemple.fr`, role: "coach", first: "Jade" });
  check("Essentiel : 3e compte refusé avec une explication claire", r.status === 403 && r.json.error.code === "plan_limit", r.status + " " + (r.json && r.json.error && r.json.error.message));
  r = await E.c.call("POST", "/api/invitations", { email: `parent.${RUN}@exemple.fr`, role: "member", first: "Parent" });
  check("Essentiel : cavaliers et familles illimités (invitation adhérent acceptée)", r.status < 300, "POST /api/invitations member → " + r.status);
  /* un adhérent promu employé ne doit pas contourner la limite */
  const parent = await client();
  const pm = q1("SELECT * FROM email_outbox WHERE to_email = ? ORDER BY created_at DESC LIMIT 1", `parent.${RUN}@exemple.fr`);
  const tok = pm && /invitation\/([A-Za-z0-9_\-]+)/.exec(pm.html || pm.text || pm.data || "");
  if (tok) {
    const a = await parent.call("POST", `/auth/invitations/${tok[1]}/accept`, { password: PASS, first: "Parent", last: "Test", accept_cgu: true });
    const u = q1("SELECT id FROM users WHERE email = ?", `parent.${RUN}@exemple.fr`);
    db.prepare("DELETE FROM invitations WHERE club_id = ? AND accepted_at IS NULL").run(E.id); // libère la place de l'invitation en attente : il reste titulaire + adhérent
    const okInv = await E.c.call("POST", "/api/invitations", { email: `emp3.${RUN}@exemple.fr`, role: "staff", first: "Lou" });
    const p = u && await E.c.call("PATCH", `/api/club/users/${u.id}`, { role: "staff" });
    check("Essentiel : passer un adhérent en employé ne contourne pas la limite", p && p.status === 403, "accept → " + a.status + " · 2e compte → " + okInv.status + " · PATCH member→staff → " + (p && p.status) + " " + (p && p.json && p.json.error ? p.json.error.code : ""));
  }
  /* pendant l'essai : tout Club */
  r = await batch(c, Array.from({ length: 30 }, (_, i) => up("horses", "t" + i, { name: "Essai " + i })));
  check("Essai de 14 jours : tout Club, sans limite de chevaux", r.json.results.every((x) => x.ok), "30 chevaux pendant l'essai → " + r.json.results.filter((x) => x.ok).length + " ok");
  const tr = q1("SELECT trial_ends_at, created_at FROM clubs WHERE id = ?", G.id);
  const days = Math.round((Date.parse(tr.trial_ends_at) - Date.parse(tr.created_at)) / 864e5);
  check("Essai gratuit de 14 jours (comme sur le site)", days === 14, "trial_ends_at - created_at = " + days + " jours");

  /* ---------- Plusieurs clubs ---------- */
  console.log(`\n▶ Parcours de base dans ${NCLUBS} clubs différents`);
  const kinds = ["centre", "poney_club", "ecurie_pension", "ecurie_proprietaires", "association", "coach_independant"];
  let okN = 0;
  for (let i = 0; i < NCLUBS; i++) {
    try { if (await parcoursBase("multi" + i, kinds[i % kinds.length], 3 + (i * 7) % 40)) okN++; else console.log("    club " + i + " : parcours incomplet"); }
    catch (e) { console.log("    club " + i + " : " + e.message.slice(0, 200)); }
  }
  check(`Parcours de base (chevaux, adhérents, reprise, facture émise) dans ${NCLUBS} clubs`, okN === NCLUBS, okN + "/" + NCLUBS);

  const ko = results.filter((x) => !x.ok);
  console.log(`\n${results.length - ko.length}/${results.length} promesses vérifiées.` + (ko.length ? " Non tenues : " + ko.map((x) => x.promise).join(" | ") : ""));
  process.exit(ko.length ? 1 : 0);
}
main().catch((e) => { console.error("ÉCHEC", e); process.exit(2); });
