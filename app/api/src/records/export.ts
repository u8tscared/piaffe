import type { Env } from "../env";
import { all, one } from "../lib/db";
import { isColl, isSingleton } from "./collections";
import { PAY_METHODS, STATUS_FR, type PayMethod } from "../invoicing/catalog";
import { zip, type ZipEntry } from "../invoicing/zip";

/**
 * Récupération complète des données d'un club (réversibilité).
 * Un ZIP avec un fichier CSV par sorte de fiche (séparateur « ; », UTF-8 avec BOM pour Excel, en-têtes en français,
 * dates JJ/MM/AAAA, montants à virgule), donnees.json (tout, brut) et LISEZMOI.txt.
 * Les colonnes reprennent les noms que les logiciels de centres équestres reconnaissent à l'import
 * (nom, prénom, date de naissance, e-mail, téléphone, n° de licence, galop, SIRE, puce…).
 */

type Row = Record<string, any>;
const BOM = "﻿";

/** AAAA-MM-JJ (ou date ISO complète) → JJ/MM/AAAA ; toute autre valeur est rendue telle quelle. */
export function dateFr(v: unknown): string {
  if (v == null || v === "") return "";
  const s = String(v);
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(s);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : s;
}
/** Montant en euros → « 1234,50 ». */
export function eur(v: unknown): string {
  if (v == null || v === "") return "";
  const n = Number(v);
  return Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : String(v);
}
const cents = (v: unknown) => (v == null ? "" : eur(Number(v) / 100));
const yesNo = (v: unknown) => (v === true || v === 1 || v === "1" || v === "oui" ? "oui" : v === false || v === 0 || v === "0" || v === "non" ? "non" : v == null ? "" : String(v));

function cell(v: unknown): string {
  if (v == null) return "";
  let s = Array.isArray(v) ? v.filter((x) => x != null && x !== "").join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  // Une cellule qui commence par = ou @ serait lue comme une formule par Excel.
  if (/^[=@]/.test(s)) s = "'" + s;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function csv(headers: string[], rows: unknown[][]): string {
  return BOM + [headers, ...rows].map((r) => r.map(cell).join(";")).join("\r\n") + "\r\n";
}

const parse = (s: string | null): any => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
const list = (d: Row, k: string): Row[] => (Array.isArray(d[k]) ? d[k] : []);
const full = (p: Row | undefined) => (p ? [p.first, p.last].filter(Boolean).join(" ") || p.name || "" : "");

/** Adresse d'une fiche : objet (ligne1/line1, code_postal/zip, ville/city) ou texte, plus zip et city à plat. */
function addr(m: Row): { line: string; zip: string; city: string } {
  const a = m.address;
  if (a && typeof a === "object") {
    return {
      line: [a.ligne1 || a.line1, a.ligne2 || a.line2].filter(Boolean).join(", "),
      zip: a.code_postal || a.zip || m.zip || "", city: a.ville || a.city || m.city || "",
    };
  }
  return { line: a ? String(a) : "", zip: m.zip || "", city: m.city || "" };
}

const DOW = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
const HORSE_KIND: Record<string, string> = { club: "Cheval du club", proprietaire: "Propriétaire (pension)", demi: "Propriétaire (demi-pension)" };

export interface ClubExport { entries: ZipEntry[]; counts: Record<string, number>; filename: string }

export async function buildClubExport(env: Env, clubId: string, now = new Date()): Promise<ClubExport> {
  const db = env.DB;
  const club = await one<Row>(db, `SELECT id, name, slug, kind, legal_form, siren, siret, vat_number, vat_regime, address, email, phone, ffe_number,
    timezone, plan, plan_status, trial_ends_at, settings, created_at FROM clubs WHERE id = ?`, clubId);
  const recs = await all<{ coll: string; id: string; data: string; updated_at: string }>(db,
    "SELECT coll, id, data, updated_at FROM records WHERE club_id = ? AND deleted = 0 ORDER BY coll, created_at, id", clubId);
  const D: Row = {};
  for (const r of recs) {
    if (!isColl(r.coll)) continue;
    const d = parse(r.data); if (!d || typeof d !== "object") continue;
    if (isSingleton(r.coll)) D[r.coll] = d; else (D[r.coll] ||= []).push(d);
  }
  const invoices = await all<Row>(db, "SELECT * FROM invoices WHERE club_id = ? AND (issuer IS NULL OR issuer = 'club') ORDER BY COALESCE(issue_date, created_at), series, seq", clubId);
  const lines = await all<Row>(db, "SELECT * FROM invoice_lines WHERE club_id = ? ORDER BY invoice_id, position", clubId);
  const payments = await all<Row>(db, "SELECT * FROM invoice_payments WHERE club_id = ? ORDER BY paid_at, created_at", clubId);
  const access = await all<Row>(db, `SELECT u.email, u.first, u.last, m.role, m.person_ref, m.status, m.created_at FROM memberships m
    JOIN users u ON u.id = m.user_id WHERE m.club_id = ? ORDER BY m.created_at`, clubId);

  const idx = (k: string) => new Map(list(D, k).map((x) => [String(x.id), x]));
  const members = idx("members"), horses = idx("horses"), staff = idx("staff"), coaches = idx("coaches"), forfaits = idx("forfaits");
  const person = (id: unknown) => { const k = String(id ?? ""); return full(members.get(k) || staff.get(k) || coaches.get(k)) || k; };
  const horse = (id: unknown) => horses.get(String(id ?? ""))?.name || (id ? String(id) : "");
  const arenas = new Map<string, string>((Array.isArray(D.club?.arenas) ? D.club.arenas : []).map((a: Row) => [String(a.id), a.name]));
  const arena = (id: unknown) => arenas.get(String(id ?? "")) || (id ? String(id) : "");

  const files: { name: string; text: string; coll: string; n: number }[] = [];
  const add = (name: string, coll: string, headers: string[], rows: unknown[][]) => files.push({ name, coll, n: rows.length, text: csv(headers, rows) });

  /* Adhérents */
  add("adherents.csv", "members",
    ["Identifiant", "Nom", "Prénom", "Date de naissance", "Âge", "Sexe", "E-mail", "Téléphone", "Téléphone 2", "Adresse", "Code postal", "Ville",
      "N° licence FFE", "Année de licence", "Type de licence", "Galop", "Code famille", "Responsable légal", "Mineur", "Forfait", "Solde (€)",
      "Certificat médical", "Droit à l'image", "Adhérent depuis", "Contact d'urgence", "Téléphone d'urgence", "Notes"],
    list(D, "members").map((m) => {
      const a = addr(m);
      return [m.id, m.last, m.first, dateFr(m.birth), m.age, m.sex, m.email, m.phone, m.phone2, a.line, a.zip, a.city,
        m.lic, m.licence, m.licenceType, m.galop, m.fam, list(m, "guardians").map(person), yesNo(m.minor),
        forfaits.get(String(m.forfait))?.name || m.forfaitName || m.forfait, eur(m.balance),
        m.certDate ? dateFr(m.certDate) : yesNo(m.cert), yesNo(m.photo), m.since, m.emergency, m.emergencyPhone, m.notes];
    }));

  /* Familles : regroupées par code famille */
  const fams = new Map<string, Row[]>();
  for (const m of list(D, "members")) if (m.fam) { const k = String(m.fam); (fams.get(k) || fams.set(k, []).get(k)!).push(m); }
  add("familles.csv", "members",
    ["Code famille", "Nom de famille", "Membres", "Nombre de membres", "E-mail de contact", "Téléphone de contact", "Solde de la famille (€)"],
    [...fams].map(([k, ms]) => {
      const adult = ms.find((m) => !m.minor) || ms[0];
      return [k, adult.last, ms.map(full), ms.length, adult.email, adult.phone, eur(ms.reduce((s, m) => s + (Number(m.balance) || 0), 0))];
    }));

  /* Chevaux */
  add("chevaux.csv", "horses",
    ["Identifiant", "Nom", "N° SIRE ou UELN", "N° de puce", "Race", "Sexe", "Robe", "Année de naissance", "Taille (cm)", "Poids (kg)", "Type",
      "Propriétaire", "Box", "Pré ou paddock", "Niveau", "Dernier vaccin", "Dernier vermifuge", "Dernier passage du maréchal", "Dernier dentiste",
      "Dernier ostéopathe", "Ration de foin", "Ration de grain", "Complément", "Coût mensuel (€)", "Alertes", "Notes"],
    list(D, "horses").map((h) => [h.id, h.name, h.sire, h.chip, h.breed, h.sex, h.coat, h.born, h.height, h.weight, HORSE_KIND[h.kind] || h.kind,
      h.owner ? person(h.owner) : h.ownerName, h.box, h.paddock, h.level, dateFr(h.vacc), dateFr(h.worm), dateFr(h.farrier), dateFr(h.dentist),
      dateFr(h.osteo), h.ration?.hay, h.ration?.grain, h.ration?.supp, eur(h.costMonth), list(h, "alerts"), h.notes]));

  /* Pensions : chevaux de propriétaires, avec le contrat de pension s'il existe */
  const plans = idx("pensionPlans");
  const ctOf = (h: Row) => list(D, "contracts").find((c) => c.horse === h.id && c.party === h.owner && c.status !== "résilié");
  add("pensions.csv", "horses",
    ["Cheval", "N° SIRE ou UELN", "Propriétaire", "Formule", "Prix mensuel (€)", "Box", "Contrat", "Date du contrat", "État du contrat"],
    list(D, "horses").filter((h) => h.owner && h.kind !== "club").map((h) => {
      const ct = ctOf(h), plan = plans.get(String(h.pensionPlan || h.plan || ""));
      return [h.name, h.sire, person(h.owner), plan?.name || (HORSE_KIND[h.kind] || h.kind), eur(h.pension || ct?.amount || plan?.price), h.box, ct?.title, dateFr(ct?.date), ct?.status];
    }));
  add("formules-de-pension.csv", "pensionPlans", ["Identifiant", "Formule", "Prix mensuel (€)", "Ce qui est compris"],
    list(D, "pensionPlans").map((p) => [p.id, p.name, eur(p.price), list(p, "inc").join(" ; ")]));
  add("demi-pensions.csv", "halfboard", ["Cheval", "Demi-pensionnaire", "Jours", "Prix mensuel (€)", "État", "Depuis le"],
    list(D, "halfboard").map((x) => [horse(x.horse), person(x.rider), x.days, eur(x.price), x.status, dateFr(x.since)]));

  /* Forfaits et cartes */
  add("forfaits.csv", "forfaits", ["Identifiant", "Nom", "Prix (€)", "Type", "Nombre d'adhérents"],
    list(D, "forfaits").map((f) => [f.id, f.name, eur(f.price), f.kind, list(D, "members").filter((m) => m.forfait === f.id).length]));
  add("cartes.csv", "cards", ["Adhérent", "Carte", "Séances au total", "Séances restantes", "Valable jusqu'au", "Dernière séance"],
    list(D, "cards").map((k) => [person(k.member), k.label, k.total, k.left, dateFr(k.until), dateFr(k.last)]));

  /* Reprises et réservations */
  const lessonRows = list(D, "lessons");
  const when = (l: Row) => [l.date ? dateFr(l.date) : "", typeof l.dow === "number" ? DOW[l.dow] : l.day || ""];
  add("reprises.csv", "lessons",
    ["Identifiant", "Date", "Jour", "Heure", "Durée (min)", "Intitulé", "Moniteur", "Lieu", "Places", "Inscrits", "Liste d'attente", "Type", "État"],
    lessonRows.map((l) => [l.id, ...when(l), l.start, l.dur, l.title, person(l.coach), arena(l.arena), l.cap, list(l, "riders").length, l.wait, l.kind, l.status]));
  const resa: unknown[][] = [];
  for (const l of lessonRows) for (const r of list(l, "riders")) {
    const m = members.get(String(r));
    resa.push([l.title, ...when(l), l.start, m?.last || "", m?.first || person(r), m?.lic || "", horse(l.horses?.[String(r)])]);
  }
  add("reservations.csv", "lessons", ["Reprise", "Date", "Jour", "Heure", "Nom", "Prénom", "N° licence FFE", "Cheval attribué"], resa);

  /* Factures : celles faites dans Stabl, puis celles reprises d'un autre logiciel */
  const invRows: unknown[][] = invoices.map((i) => [i.number || "(brouillon)", dateFr(i.issue_date), dateFr(i.due_date), i.customer_name || person(i.customer_ref),
    i.customer_email, i.label, cents(i.total_ht), cents(i.total_vat), cents(i.total_ttc), cents(i.paid_amount),
    cents(Math.max(0, (i.total_ttc || 0) - (i.paid_amount || 0) - (i.prepaid_amount || 0) - (i.credited_amount || 0))),
    STATUS_FR[i.status] || i.status, i.kind === "credit_note" ? "Avoir" : i.kind === "deposit" ? "Acompte" : "Facture", "Stabl"]);
  for (const i of list(D, "invoices")) {
    const ttc = Number(i.amount) || 0, rate = Number(i.vat) || 0, ht = rate ? ttc / (1 + rate / 100) : ttc;
    const paid = i.paid != null ? Number(i.paid) : /pay/i.test(String(i.status)) ? ttc : 0;
    invRows.push([i.id, dateFr(i.date), dateFr(i.due), person(i.member), members.get(String(i.member))?.email, i.label, eur(ht), eur(ttc - ht), eur(ttc),
      eur(paid), eur(i.rest != null ? i.rest : Math.max(0, ttc - paid)), i.status, "Facture", "Reprise d'un autre logiciel"]);
  }
  add("factures.csv", "invoices",
    ["N° de facture", "Date", "Échéance", "Client", "E-mail du client", "Libellé", "Montant HT (€)", "TVA (€)", "Montant TTC (€)", "Déjà payé (€)",
      "Reste à payer (€)", "État", "Type", "Origine"], invRows);
  const numOf = new Map(invoices.map((i) => [i.id, i]));
  add("lignes-de-factures.csv", "invoices", ["N° de facture", "Libellé", "Quantité", "Prix unitaire (€)", "Taux de TVA (%)", "Total HT (€)", "Total TTC (€)"],
    lines.map((l) => [numOf.get(l.invoice_id)?.number || "(brouillon)", l.label, String(l.quantity).replace(".", ","), cents(l.unit_price),
      String((l.vat_rate_bp || 0) / 100).replace(".", ","), cents(l.line_ht), cents(l.line_ttc)]));
  const payRows: unknown[][] = payments.map((p) => {
    const i = numOf.get(p.invoice_id);
    return [dateFr(p.paid_at), i?.number || "", i?.customer_name || person(i?.customer_ref), cents(p.amount), PAY_METHODS[p.method as PayMethod]?.label || p.method, p.reference, p.note];
  });
  for (const p of list(D, "payments").concat(list(D, "receipts"))) {
    payRows.push([dateFr(p.date), p.invoice || "", person(p.member), eur(p.amount), p.method, p.reference || p.ref, p.note || p.label]);
  }
  add("paiements.csv", "payments", ["Date", "N° de facture", "Client", "Montant (€)", "Moyen de paiement", "Référence (chèque, virement…)", "Note"], payRows);

  /* Équipe et intervenants */
  add("employes.csv", "staff", ["Identifiant", "Nom", "Prénom", "Poste", "Diplômes", "Contrat", "Heures par semaine", "Téléphone", "E-mail", "Depuis le"],
    list(D, "staff").map((s) => [s.id, s.last, s.first, s.role, s.dip, s.contract, s.hours, s.phone, s.email, dateFr(s.since)]));
  add("moniteurs.csv", "coaches", ["Identifiant", "Nom", "Prénom", "Discipline", "Niveau", "Tarif (€ par heure)", "Extérieur au club", "Téléphone", "E-mail"],
    list(D, "coaches").map((c) => [c.id, c.last, c.first, c.spec, c.level, eur(c.rate), yesNo(c.ext), c.phone, c.email]));
  add("praticiens.csv", "practitioners", ["Nom", "Métier", "Téléphone", "E-mail", "Jours de passage"],
    list(D, "practitioners").map((p) => [p.name, p.job, p.phone, p.email, p.days]));

  /* Soins, contrats, concours, stock */
  add("soins.csv", "care", ["Date", "Heure", "Cheval", "N° SIRE ou UELN", "Type de soin", "Intervenant", "Note", "État", "Coût (€)", "Prochain le"],
    list(D, "care").map((s) => [dateFr(s.date), s.time, horse(s.horse), horses.get(String(s.horse))?.sire, s.kind, s.who, s.note, s.status, eur(s.cost), dateFr(s.next)]));
  add("contrats.csv", "contracts", ["Contrat", "Signataire principal", "Cheval", "Date", "État", "Montant (€)"],
    list(D, "contracts").map((c) => [c.title, person(c.party), horse(c.horse), dateFr(c.date), c.status, eur(c.amount)]));
  add("concours.csv", "competitions", ["Concours", "Date", "Lieu", "Discipline", "Clôture des engagements"],
    list(D, "competitions").map((c) => [c.name || c.title, dateFr(c.date), c.place || c.where, c.discipline || c.disc, dateFr(c.closes)]));
  add("stock.csv", "stock", ["Article", "Quantité", "Unité", "Seuil d'alerte", "Prix (€)"],
    list(D, "stock").map((s) => [s.name || s.label, s.qty, s.unit, s.min, eur(s.price)]));

  const counts: Record<string, number> = {};
  for (const f of files) counts[f.name] = f.n;

  const stamp = now.toISOString();
  const json = {
    format: "stabl-export", version: 1, exporte_le: stamp,
    club: club ? { ...club, address: parse(club.address), settings: parse(club.settings) } : null,
    acces: access,
    fiches: D,
    factures: invoices.map((i) => ({ ...i, snapshot: parse(i.snapshot) })),
    lignes_de_factures: lines,
    paiements: payments,
  };

  const enc = new TextEncoder();
  const entries: ZipEntry[] = [
    { name: "LISEZMOI.txt", data: enc.encode(readme(club?.name || "votre club", now, files)), date: now },
    ...files.map((f) => ({ name: f.name, data: enc.encode(f.text), date: now })),
    { name: "donnees.json", data: enc.encode(JSON.stringify(json, null, 2)), date: now },
  ];
  const slug = String(club?.slug || "club").replace(/[^a-z0-9-]/gi, "-").slice(0, 40);
  return { entries, counts, filename: `stabl-${slug}-donnees-${stamp.slice(0, 10)}.zip` };
}

const ABOUT: Record<string, string> = {
  "adherents.csv": "Tous les adhérents et cavaliers : identité, contact, adresse, n° de licence FFE, galop, forfait, solde.",
  "familles.csv": "Les familles (adhérents qui partagent un même code famille) et leur solde total.",
  "chevaux.csv": "Tous les chevaux et poneys : n° SIRE ou UELN, n° de puce, race, robe, propriétaire, box, derniers soins.",
  "pensions.csv": "Les chevaux de propriétaires en pension, avec la formule, le prix et le contrat.",
  "formules-de-pension.csv": "Les formules de pension proposées par le club et leurs prix.",
  "demi-pensions.csv": "Les demi-pensions en cours : cheval, cavalier, jours, prix.",
  "forfaits.csv": "Les forfaits et cartes vendus par le club.",
  "cartes.csv": "Les cartes de séances de chaque adhérent et les séances qui restent.",
  "reprises.csv": "Le planning des reprises : jour, heure, moniteur, lieu, places.",
  "reservations.csv": "Qui est inscrit à quelle reprise, avec le cheval attribué.",
  "factures.csv": "Toutes les factures et avoirs : montants, ce qui est payé, ce qui reste.",
  "lignes-de-factures.csv": "Le détail ligne par ligne des factures faites dans Stabl.",
  "paiements.csv": "Tous les paiements reçus : date, montant, moyen de paiement.",
  "employes.csv": "L'équipe du club : poste, contrat, heures.",
  "moniteurs.csv": "Les moniteurs et coachs, du club ou extérieurs.",
  "praticiens.csv": "Vétérinaires, maréchaux, dentistes, ostéopathes.",
  "soins.csv": "L'historique et le planning des soins de chaque cheval.",
  "contrats.csv": "Les contrats (pension, demi-pension, inscription) et leur état.",
  "concours.csv": "Les concours suivis par le club.",
  "stock.csv": "Le stock (foin, paille, aliments, matériel).",
};

function readme(name: string, now: Date, files: { name: string; n: number }[]): string {
  const d = dateFr(now.toISOString());
  const rows = files.map((f) => `- ${f.name} (${f.n} ligne${f.n > 1 ? "s" : ""}) : ${ABOUT[f.name] || ""}`).join("\r\n");
  return `Données de ${name}
Récupérées sur Stabl le ${d}.

Ces données sont les vôtres. Vous pouvez les garder, les ouvrir dans Excel ou les remettre dans un autre logiciel.


CE QUE CONTIENT CE DOSSIER

${rows}
- donnees.json : absolument tout, sans mise en forme (y compris ce qui n'a pas de fichier ci-dessus). Utile à un informaticien ou à un autre logiciel.


COMMENT OUVRIR LES FICHIERS

Double-cliquez sur un fichier .csv : il s'ouvre dans Excel, LibreOffice ou Numbers.
Les colonnes sont séparées par un point-virgule, les accents sont bien gardés.
Les dates sont au format JJ/MM/AAAA et les montants en euros avec une virgule (520,00).


COMMENT LES REMETTRE DANS UN AUTRE LOGICIEL

La plupart des logiciels de centres équestres savent importer un fichier Excel ou CSV.
1. Dans votre ancien ou nouveau logiciel, cherchez « Importer » (souvent dans les adhérents ou les chevaux).
2. Choisissez adherents.csv pour les cavaliers, puis chevaux.csv pour les chevaux.
3. Le logiciel vous demande à quoi correspond chaque colonne. Les noms sont les plus courants :
   Nom, Prénom, Date de naissance, E-mail, Téléphone, Adresse, Code postal, Ville, N° licence FFE, Galop,
   et pour les chevaux : Nom, N° SIRE ou UELN, N° de puce, Race, Robe, Propriétaire.
4. Faites d'abord un essai avec quelques lignes si le logiciel le permet.

Pour les factures et paiements, votre comptable peut aussi utiliser les exports comptables de Stabl (FEC, journal des ventes).

Besoin d'aide pour remettre vos données dans votre ancien logiciel ? Écrivez-nous à contact@stablapp.fr : on s'en occupe avec vous, gratuitement.
`.replace(/\r?\n/g, "\r\n");
}

/** ZIP prêt à envoyer. */
export async function clubExportZip(env: Env, clubId: string, now = new Date()) {
  const r = await buildClubExport(env, clubId, now);
  return { data: zip(r.entries), counts: r.counts, filename: r.filename };
}
