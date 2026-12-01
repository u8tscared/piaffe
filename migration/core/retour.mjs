// « Renvoyer mes données vers Kavalog » : à partir d'un paquet Stabl, des fichiers qu'un club peut réimporter
// dans son ancien logiciel (ou ouvrir dans un tableur). CSV point-virgule, Windows-1252, fin de ligne Windows,
// dates JJ/MM/AAAA, montants « 12,50 », comme les exports Kavalog.
// depuisRecords() fait l'inverse de core/vers-api.mjs : records Stabl (members, horses, invoices…) -> paquet minimal,
// pour que l'appli rende ses données en fin d'essai.
import { recompterControle } from './selection.mjs';

// En-têtes imitant les exports Kavalog (fixtures/kavalog-cavaliers.csv et kavalog-factures.csv).
// À CONFIRMER AVEC UN VRAI EXPORT KAVALOG : ces intitulés sont déduits, pas relevés chez un club.
// Chaque intitulé doit rester reconnu par core/champs.mjs (le test d'aller-retour le vérifie).
export const ENTETES_KAVALOG = {
  cavaliers: ['Code cavalier', 'NOM', 'Prénom', 'Né(e) le', 'Adresse', 'CP', 'Ville', 'Tél portable', 'E-mail', 'N° licence', 'Galop', 'Responsable légal', 'Tél responsable', 'Forfait', 'Solde'],
  chevaux: ['Nom du cheval', 'N° SIRE', 'UELN', 'N° transpondeur', 'Année de naissance', 'Sexe', 'Race', 'Robe', 'Taille', 'Type', 'Propriétaire', 'Box', 'Date entrée', 'Pension', 'Observations'],
  factures: ['N° facture', 'Date', 'Code client', 'Client', 'Désignation', 'Qté', 'PU TTC', 'Taux TVA', 'Total TTC', 'Réglé', 'Mode de règlement'],
  reglements: ['Date règlement', 'Code client', 'Client', 'Montant', 'Mode de règlement', 'N° facture', 'N° chèque', 'Bordereau'],
  // Payeurs et responsables qui ne montent pas (comme l'export « Clients » de Kavalog) : sans ce fichier, leurs
  // coordonnées (adresse, e-mail, téléphone) et leur solde seraient perdus au retour.
  clients: ['Code client', 'Civilité', 'Nom', 'Prénom', 'Adresse', 'CP', 'Ville', 'Téléphone', 'Portable', 'E-mail', 'Solde'],
};

const MOYEN = { carte: 'Carte bancaire', prelevement: 'Prélèvement', virement: 'Virement', cheque: 'Chèque', especes: 'Espèces', cheque_vacances: 'Chèques vacances', coupon_sport: 'Coupon sport', pass_sport: "Pass'Sport", en_ligne: 'Paiement en ligne', autre: 'Autre' };
const SEXE = { hongre: 'Hongre', jument: 'Jument', etalon: 'Étalon' };
const TYPE = { club: 'Club', proprietaire: 'Propriétaire', demi_pension: 'Demi-pension' };

const dateFr = d => /^\d{4}-\d{2}-\d{2}/.test(d || '') ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '';
const montantFr = n => typeof n === 'number' && isFinite(n) ? n.toFixed(2).replace('.', ',') : '';
const tauxFr = n => typeof n === 'number' ? String(n).replace('.', ',') + '%' : '';
const telFr = t => /^\+33\d{9}$/.test(t || '') ? '0' + t.slice(3).replace(/(\d)(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5') : (t || '');
const nomClient = p => p ? [String(p.nom || '').toUpperCase(), p.prenom].filter(Boolean).join(' ') : '';

function champ(v) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ');
  return /[;"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function versCSV(entetes, lignes) {
  return [entetes, ...lignes].map(l => l.map(champ).join(';')).join('\r\n') + '\r\n';
}

// Windows-1252 : Latin-1 plus les signes de 0x80 à 0x9F ; un caractère sans équivalent devient « ? ».
const CP1252 = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
export function encoderWindows1252(texte) {
  const s = String(texte).normalize('NFC'), out = new Uint8Array(s.length);
  let n = 0;
  for (const c of s) {
    const k = c.codePointAt(0);
    out[n++] = CP1252[c] ?? ((k < 0x80 || (k >= 0xa0 && k <= 0xff)) ? k : 0x3f);
  }
  return out.subarray(0, n);
}

// Codes cavalier : ceux de l'ancien logiciel quand on les a (« fichier#C0001 »), sinon S0001, S0002…
function codes(paquet) {
  const m = new Map(), pris = new Set(); let n = 0;
  for (const p of paquet.personnes) {
    const c = (p.ids_source || []).map(s => String(s).split('#').pop()).find(x => x && !pris.has(x));
    if (c) { m.set(p.ref, c); pris.add(c); }
  }
  for (const p of paquet.personnes) if (!m.has(p.ref)) { let c; do c = 'S' + String(++n).padStart(4, '0'); while (pris.has(c)); m.set(p.ref, c); pris.add(c); }
  return m;
}

// Une ligne par cavalier, propriétaire ou client ; les responsables apparaissent dans la colonne « Responsable légal »
// de leurs enfants, comme dans Kavalog ; l'équipe seule n'y figure pas.
export function tablesRetour(paquet) {
  const parRef = new Map(paquet.personnes.map(p => [p.ref, p]));
  const code = codes(paquet);
  const estResponsable = new Set(paquet.personnes.flatMap(p => p.responsables || []));
  const abo = new Map(); for (const a of paquet.abonnements || []) if (!abo.has(a.personne)) abo.set(a.personne, a.libelle);
  const lignesPersonnes = paquet.personnes.filter(p => p.roles.includes('cavalier') || (!estResponsable.has(p.ref) && p.roles.some(r => r === 'proprietaire' || r === 'client')));
  const cavaliers = lignesPersonnes.map(p => {
    const r = parRef.get((p.responsables || [])[0]);
    return [code.get(p.ref), String(p.nom || '').toUpperCase(), p.prenom || '', dateFr(p.naissance), p.adresse?.ligne1 || '', p.adresse?.code_postal || '', p.adresse?.ville || '',
      telFr(p.telephone), p.email || '', p.licence?.numero || '', typeof p.galop === 'number' ? p.galop : '', nomClient(r), telFr(r?.telephone), abo.get(p.ref) || '', montantFr(p.solde ?? 0)];
  });
  const chevaux = paquet.chevaux.map(c => [c.nom || '', c.sire || '', c.ueln || '', c.puce || '', c.naissance || '', SEXE[c.sexe] || '', c.race || '', c.robe || '', c.taille_cm || '',
    TYPE[c.type] || '', nomClient(parRef.get(c.proprietaire)), c.box || '', dateFr(c.arrivee), c.pension || '', c.notes || '']);
  // Code client : celui du client, ou pour un parent celui de son premier enfant (c'est ainsi que Kavalog relie le payeur).
  const enfantDe = new Map(); for (const p of paquet.personnes) for (const r of p.responsables || []) if (!enfantDe.has(r)) enfantDe.set(r, p.ref);
  // Un payeur qui avait son propre code dans l'ancien logiciel (« C0001 ») le retrouve.
  const codePropre = p => !!(p && (p.ids_source || []).length);
  const codeClient = ref => { if (!ref) return ''; const p = parRef.get(ref); if (lignesPersonnes.includes(p) || codePropre(p)) return code.get(ref); return enfantDe.has(ref) ? code.get(enfantDe.get(ref)) : ''; };
  const dansCavaliers = new Set(lignesPersonnes.map(p => p.ref));
  const payeurs = new Set([...estResponsable, ...paquet.factures.map(f => f.client), ...(paquet.reglements || []).map(r => r.client)].filter(Boolean));
  const fixe = t => /^(\+33|0)[1-59]/.test(String(t || '').replace(/[\s.]/g, ''));   // « +33478… » (passerelle) ou « 04 78 … » (Stabl)
  const civilite = p => p.sexe === 'F' ? 'Mme' : p.sexe === 'M' ? 'M.' : '';
  const clients = paquet.personnes.filter(p => !dansCavaliers.has(p.ref) && payeurs.has(p.ref)).map(p => [codeClient(p.ref), civilite(p), String(p.nom || '').toUpperCase(), p.prenom || '',
    p.adresse?.ligne1 || '', p.adresse?.code_postal || '', p.adresse?.ville || '', telFr(fixe(p.telephone) ? p.telephone : fixe(p.telephone2) ? p.telephone2 : ''),
    telFr(!fixe(p.telephone) ? p.telephone : !fixe(p.telephone2) ? p.telephone2 : ''), p.email || '', typeof p.solde === 'number' ? montantFr(p.solde) : '']);
  const factures = [];
  for (const f of paquet.factures) {
    const lignes = f.lignes.length ? f.lignes : [{ libelle: 'Prestation', quantite: 1, prix_unitaire_ttc: f.total_ttc, tva: null, total_ttc: f.total_ttc }];
    // Le montant réglé est réparti ligne par ligne (le total réglé de la facture est conservé).
    let reste = f.avoir ? 0 : (f.paye ?? (f.reste !== null && f.reste !== undefined ? f.total_ttc - f.reste : 0));
    lignes.forEach((l, i) => {
      const t = l.total_ttc ?? 0, part = i === lignes.length - 1 ? reste : Math.max(0, Math.min(reste, t));
      reste = Math.round((reste - part) * 100) / 100;
      factures.push([f.numero, dateFr(f.date), codeClient(f.client), nomClient(parRef.get(f.client)) || f.client_nom || '', l.libelle || '', l.quantite ?? 1,
        montantFr(l.prix_unitaire_ttc ?? t), tauxFr(l.tva), montantFr(t), montantFr(part), MOYEN[f.moyen] || '']);
    });
  }
  const reglements = (paquet.reglements || []).map(r => [dateFr(r.date), codeClient(r.client), nomClient(parRef.get(r.client)), montantFr(r.montant), MOYEN[r.moyen] || '', r.facture || '', r.reference || '', r.remise || '']);
  return { cavaliers, chevaux, factures, reglements, clients };
}

// Les fichiers, prêts à télécharger : [{ nom, texte, octets }] (clients.csv seulement s'il y a des payeurs à part).
export function retour(paquet) {
  const t = tablesRetour(paquet);
  return ['cavaliers', 'chevaux', 'factures', 'reglements', 'clients'].filter(k => k !== 'clients' || t.clients.length).map(k => {
    const texte = versCSV(ENTETES_KAVALOG[k], t[k]);
    return { nom: k + '.csv', texte, octets: encoderWindows1252(texte), lignes: t[k].length };
  });
}

// ---------- Archive .zip (sans compression, sans bibliothèque) ----------
const TABLE_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function zip(fichiers, quand = new Date()) {
  const enc = new TextEncoder(), parts = [], centre = [];
  const dosT = (quand.getHours() << 11) | (quand.getMinutes() << 5) | (quand.getSeconds() >> 1);
  const dosD = ((quand.getFullYear() - 1980) << 9) | ((quand.getMonth() + 1) << 5) | quand.getDate();
  let pos = 0;
  for (const f of fichiers) {
    const nom = enc.encode(f.nom), data = f.octets, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
    h.setUint16(10, dosT, true); h.setUint16(12, dosD, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nom, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
    c.setUint16(12, dosT, true); c.setUint16(14, dosD, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nom.length, true); c.setUint32(42, pos, true);
    centre.push(new Uint8Array(c.buffer), nom);
    pos += 30 + nom.length + data.length;
  }
  const tailleCentre = centre.reduce((a, b) => a + b.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true); fin.setUint16(10, fichiers.length, true);
  fin.setUint32(12, tailleCentre, true); fin.setUint32(16, pos, true);
  const tout = [...parts, ...centre, new Uint8Array(fin.buffer)];
  const out = new Uint8Array(tout.reduce((a, b) => a + b.length, 0)); let o = 0;
  for (const b of tout) { out.set(b, o); o += b.length; }
  return out;
}

// ---------- Records Stabl -> paquet minimal ----------
const INV_SEXE = { Hongre: 'hongre', Jument: 'jument', 'Étalon': 'etalon' };
const INV_KIND = { club: 'club', proprietaire: 'proprietaire', demi: 'demi_pension' };
const INV_MOYEN = { 'Carte bancaire': 'carte', 'Prélèvement SEPA': 'prelevement', Virement: 'virement', 'Chèque': 'cheque', 'Espèces': 'especes', 'Chèques-vacances ANCV': 'cheque_vacances', 'Coupon sport': 'coupon_sport', "Pass'Sport": 'pass_sport', 'Paiement en ligne': 'en_ligne', Autre: 'autre' };
const STATUT = { 'payée': 'payee', 'annulée': 'annulee', avoir: 'avoir', 'en retard': 'due', 'envoyée': 'due' };

// records : tableaux de { id, data } (forme des collections de l'API) ou directement les objets data avec un id.
// forfaits et payments sont facultatifs (sans eux, le forfait d'un adhérent n'a pas de libellé).
export function depuisRecords({ members = [], horses = [], invoices = [], payments = [], forfaits = [] } = {}) {
  const lire = r => ({ id: r.id ?? r.data?.id ?? null, d: r.data && typeof r.data === 'object' ? r.data : r });
  const sansExt = v => typeof v === 'string' ? v.replace(/^ext:/, '') : v;
  const M = members.map(lire), refDe = new Map();
  M.forEach((m, i) => refDe.set(String(m.id), 'p' + String(i + 1).padStart(4, '0')));
  const forfaitNom = new Map(forfaits.map(lire).map(f => [String(f.id), f.d.name]));
  const personnes = M.map(({ id, d }) => ({
    ref: refDe.get(String(id)), prenom: d.first || null, nom: d.last || null, naissance: d.birth || null, sexe: d.sex || null,
    email: d.email || null, telephone: d.phone || null, telephone2: d.phone2 || null, adresse: d.address || null,
    roles: Array.isArray(d.roles) && d.roles.length ? d.roles : ['cavalier'],
    licence: d.lic ? { numero: d.lic, annee: /^\d{4}$/.test(String(d.licence || '')) ? +d.licence : null, type: d.licenceType || null } : null,
    galop: typeof d.galop === 'number' ? d.galop : null, certificat_medical: d.certDate || (d.cert ? 'fourni' : null), droit_image: d.photo ?? null,
    responsables: (d.guardians || []).map(g => refDe.get(String(sansExt(g)))).filter(Boolean), foyer: d.fam || null, mineur: d.minor ?? null,
    solde: typeof d.balance === 'number' ? d.balance : null, inscription: d.since ? d.since + '-09-01' : null, notes: d.notes || null,
    ids_source: (d.sourceCode || d.code) ? ['stabl#' + (d.sourceCode || d.code)] : [], origine: [], _forfait: d.forfait ? (forfaitNom.get(String(sansExt(d.forfait))) || null) : null,
  }));
  const abonnements = personnes.filter(p => p._forfait).map(p => ({ personne: p.ref, libelle: p._forfait, prestation: null }));
  for (const p of personnes) delete p._forfait;
  const chevaux = horses.map(lire).map(({ d }, i) => {
    const num = String(d.sire || '').toUpperCase();
    return { ref: 'c' + String(i + 1).padStart(4, '0'), nom: d.name || '', sire: /^\d{8}[A-Z]$/.test(num) ? num : null, ueln: /^\d{3}[0-9A-Z]{12}$/.test(num) ? num : null,
      puce: d.chip || null, naissance: d.born || null, sexe: INV_SEXE[d.sex] || null, race: d.breed || null, robe: d.coat || null, taille_cm: d.height || null,
      type: INV_KIND[d.kind] || 'club', proprietaire: refDe.get(String(sansExt(d.owner))) || null, box: d.box || null, arrivee: d.since || null, pension: d.pension || null, notes: d.notes || null, origine: [] };
  });
  const factures = invoices.map(lire).map(({ id, d }, i) => {
    const total = typeof d.amount === 'number' ? d.amount : (d.lines || []).reduce((a, l) => a + (l.total_ttc || 0), 0);
    const avoir = d.status === 'avoir' || total < 0;
    const reste = avoir ? 0 : (typeof d.rest === 'number' ? d.rest : d.status === 'payée' ? 0 : null);
    const paye = typeof d.paid === 'number' ? d.paid : reste !== null ? Math.round((total - reste) * 100) / 100 : null;
    // Le numéro d'origine (« FA2026-00121 ») plutôt que l'identifiant interne de Stabl (« F-IMP-0001 »).
    return { ref: 'fa' + String(i + 1).padStart(5, '0'), numero: String(d.number || d.id || id || 'F' + (i + 1)), date: d.date || null, echeance: d.due || null,
      client: refDe.get(String(sansExt(d.member))) || null, client_nom: null,
      lignes: d.lines?.length ? d.lines : [{ libelle: d.label || 'Prestation', quantite: 1, prix_unitaire_ttc: total, tva: d.vat ?? null, total_ttc: total }],
      total_ttc: total, paye, reste, statut: avoir ? 'avoir' : STATUT[d.status] || 'inconnu', moyen: INV_MOYEN[d.method] || null, avoir, origine: [] };
  });
  const reglements = payments.map(lire).map(({ d }, i) => ({ ref: 'rg' + String(i + 1).padStart(5, '0'), date: d.date || null, client: refDe.get(String(sansExt(d.member))) || null,
    montant: d.amount, moyen: INV_MOYEN[d.method] || null, facture: d.invoice ? String(d.invoice).replace(/^ext:facture:/, '') : null, reference: d.ref || null, remise: d.deposit || null, origine: [] }));
  const p = { format: 'piaffe-import', version: '1.0', genere_le: new Date().toISOString(), outil: { nom: 'Stabl (fin d’essai)', version: '0.1.0' }, sources: [],
    personnes, chevaux, prestations: [], abonnements, factures, reglements, reprises: [], equipe: [], soins: [], stocks: [], fournisseurs: [], avertissements: [] };
  p.controle = recompterControle(p);
  return p;
}
