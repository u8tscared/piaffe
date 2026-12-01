// Données fictives du faux Kavalog : un centre équestre près de Lyon, deux saisons de facturation.
// Tirage déterministe (graine fixe) : mêmes données à chaque lancement, donc des totaux vérifiables.
// Rien ici n'est une vraie personne : prénoms et noms courants tirés au hasard.

export const REF = '2026-12-01';            // « aujourd'hui » du faux logiciel (fixe, pour des totaux stables)
export const CLUB = { code: 'ECURIES_DES_TILLEULS', nom: 'Écuries des Tilleuls', ville: 'Dardilly', cp: '69570' };

function alea(graine) { let a = graine >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PRENOMS_F = ['Léa', 'Chloé', 'Inès', 'Zoé', 'Manon', 'Jade', 'Louise', 'Alice', 'Lina', 'Rose', 'Noémie', 'Élodie', 'Maëlys', 'Anaïs', 'Clémence', 'Héloïse', 'Margaux', 'Lou', 'Capucine', 'Romane', 'Agathe', 'Juliette', 'Océane', 'Lætitia', 'Anne-Sophie', 'Maëlle', 'Éléonore', 'Salomé', 'Camille', 'Emma'];
const PRENOMS_M = ['Lucas', 'Hugo', 'Jules', 'Nathan', 'Tom', 'Paul', 'Arthur', 'Gaël', 'Mathéo', 'Noé', 'Raphaël', 'Théo', 'Léon', 'Baptiste', 'Timothée', 'Côme', 'Évan', 'Maxime', 'Jérôme', 'François'];
const PARENTS_F = ['Sophie', 'Isabelle', 'Céline', 'Nathalie', 'Aurélie', 'Stéphanie', 'Virginie', 'Delphine', 'Hélène', 'Sandrine', 'Émilie', 'Karine', 'Valérie', 'Géraldine'];
const PARENTS_M = ['Thomas', 'Nicolas', 'Julien', 'Sébastien', 'Frédéric', 'Olivier', 'Stéphane', 'Grégory', 'Jérémie', 'Cédric'];
const NOMS = ['MARTIN', 'BERNARD', 'DUBOIS', 'GIRARD', 'FAURE', 'ROUSSEAU', 'GUÉRIN', 'LAMBERT', 'FONTAINE', 'CHEVALIER', 'MOREL', 'PERRIN', 'BLANC', 'ROUX', 'BONNET', 'DUPONT', 'LEFÈVRE', 'MERCIER', 'CHAPUIS', 'BRUNET', 'VIDAL', 'MOULIN', 'LE GOFF', 'DE LA ROCHE', "N'DIAYE", 'BARRAL', 'COLLOMB', 'JACQUEMET', 'PERRET', 'GAILLARD', 'BOIS', 'MICHON', 'DESCHAMPS', 'CHARVET', 'GRANGE', 'TISSOT', 'FERRAND', 'BESSON', 'MAGNIN', 'PÉLISSIER', 'SAINT-ANDRÉ', 'BÉRARD', 'COUTURIER', 'DUMAS', 'ESCOFFIER', 'GONNET', 'JOLY', 'LACROIX', 'MOINE', 'RIVIÈRE', 'THÉVENET', 'VALLET', 'ZIMMERMANN', 'ÉTIENNE', 'ABOU', 'NGUYEN', 'DA SILVA', 'MÜLLER', 'CÔTE', 'BAILLY'];
const RUES = ['chemin des Tilleuls', 'rue de la République', 'avenue de Verdun', 'route de Lyon', 'impasse des Érables', 'montée de la Garde', 'rue Pasteur', 'allée des Châtaigniers', 'chemin du Bois d’Ars', 'place de l’Église'];
const VILLES = [['69570', 'Dardilly'], ['69760', 'Limonest'], ['69890', 'La Tour-de-Salvagny'], ['69130', 'Écully'], ['69160', 'Tassin-la-Demi-Lune'], ['69009', 'Lyon'], ['69380', 'Lissieu'], ['69410', 'Champagne-au-Mont-d’Or'], ['69370', 'Saint-Didier-au-Mont-d’Or'], ['69280', 'Marcy-l’Étoile']];
const CHEVAUX = ['Éclair', 'Câline', 'Ulysse de la Roche', 'Quick d’Or', 'Vanille', 'Tornado', 'Opale', 'Quartz', 'Réglisse', 'Saphir', 'Tango', 'Iris', 'Domino', 'Noisette', 'Gribouille', 'Pépite', 'Caramel', 'Hélios', 'Joker', 'Kiwi', 'Lune', 'Mistral', 'Nougat', 'Orphée', 'Praline', 'Rubis', 'Sultan', 'Tempête', 'Uranie', 'Vénus', 'Willow', 'Xénon', 'Yoda', 'Zéphyr', 'Arès', 'Bijou', 'Cannelle', 'Diablo', 'Étoile', 'Flocon', 'Galaxie', 'Hermès', 'Indigo', 'Jasmin', 'Kalinka'];
const RACES = ['Selle Français', 'Poney Français de Selle', 'Connemara', 'KWPN', 'Anglo-Arabe', 'Pur-sang', 'Shetland', 'Welsh', 'Haflinger', 'Origine non constatée'];
const ROBES = ['Bai', 'Alezan', 'Gris', 'Noir', 'Bai brun', 'Pie', 'Palomino', 'Isabelle'];
const MONITEURS = ['Jade ROUSSEL', 'Hugo PERRIN', 'Camille DURET'];

const pad = (n, l = 2) => String(n).padStart(l, '0');
const fr = iso => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
export const euros = n => (n < 0 ? '-' : '') + Math.abs(n).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' €';
export { fr };
const ajouterJours = (iso, j) => new Date(Date.parse(iso + 'T12:00:00Z') + j * 864e5).toISOString().slice(0, 10);
const r2 = x => Math.round(x * 100) / 100;

export function catalogue(unite = 'FERS') {
  const u = unite === 'heures' ? 'heures' : 'FERS';
  return [
    { code: 'FA1', libelle: 'Forfait annuel 1 h / semaine', type: 'Forfait', unites: 34, prix: 690, tva: 5.5, validite: 'Saison' },
    { code: 'FA2', libelle: 'Forfait annuel 2 h / semaine', type: 'Forfait', unites: 68, prix: 1190, tva: 5.5, validite: 'Saison' },
    { code: 'FT1', libelle: 'Forfait trimestriel 1 h / semaine', type: 'Forfait', unites: 11, prix: 260, tva: 5.5, validite: '3 mois' },
    { code: 'FBP', libelle: 'Forfait baby poney (30 min)', type: 'Forfait', unites: 34, prix: 420, tva: 5.5, validite: 'Saison' },
    { code: 'C10', libelle: u === 'FERS' ? 'Carnet 100 FERS' : 'Carte 10 heures', type: 'Carte', unites: u === 'FERS' ? 100 : 10, prix: 275, tva: 5.5, validite: '12 mois' },
    { code: 'C20', libelle: u === 'FERS' ? 'Carnet 150 FERS' : 'Carte 20 heures', type: 'Carte', unites: u === 'FERS' ? 150 : 20, prix: 520, tva: 5.5, validite: '12 mois' },
    { code: 'LJ', libelle: 'Licence FFE 2027 Junior', type: 'Licence', unites: 0, prix: 25, tva: 0, validite: 'Année civile' },
    { code: 'LS', libelle: 'Licence FFE 2027 Senior', type: 'Licence', unites: 0, prix: 36, tva: 0, validite: 'Année civile' },
    { code: 'ADH', libelle: 'Adhésion club', type: 'Cotisation', unites: 0, prix: 45, tva: 0, validite: 'Saison' },
    { code: 'STG', libelle: 'Stage vacances 3 jours', type: 'Stage', unites: 0, prix: 185, tva: 5.5, validite: '' },
    { code: 'PBX', libelle: 'Pension box paddock (mois)', type: 'Pension', unites: 0, prix: 540, tva: 20, validite: 'Mois' },
    { code: 'PPR', libelle: 'Pension pré (mois)', type: 'Pension', unites: 0, prix: 330, tva: 20, validite: 'Mois' },
    { code: 'DPE', libelle: 'Demi-pension cheval club (mois)', type: 'Demi-pension', unites: 0, prix: 160, tva: 5.5, validite: 'Mois' },
  ].map(x => ({ ...x, unite: x.type === 'Carte' || x.type === 'Forfait' ? u : '' }));
}

export function generer({ unite = 'FERS' } = {}) {
  const A = alea(20261201);
  const pick = t => t[Math.floor(A() * t.length)];
  const entre = (a, b) => a + Math.floor(A() * (b - a + 1));
  const cat = catalogue(unite); const art = c => cat.find(x => x.code === c);
  const clients = [], cavaliers = [];
  let nCli = 0, nCav = 0;
  const mail = (p, n) => (p + '.' + n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z.]+/g, '') + '@' + pick(['gmail.com', 'orange.fr', 'free.fr', 'laposte.net', 'hotmail.fr', 'sfr.fr']);
  const tel = () => '0' + pick(['6', '7']) + ' ' + pad(entre(10, 99)) + ' ' + pad(entre(10, 99)) + ' ' + pad(entre(10, 99)) + ' ' + pad(entre(10, 99));
  const nouveauClient = (civ, prenom, nom) => {
    const [cp, ville] = pick(VILLES);
    const c = { code: 'C' + pad(++nCli, 4), civilite: civ, prenom, nom, adresse: entre(1, 140) + ' ' + pick(RUES), cp, ville, tel: '04 78 ' + pad(entre(10, 99)) + ' ' + pad(entre(10, 99)) + ' ' + pad(entre(10, 99)), portable: tel(), email: mail(prenom, nom), cree: ajouterJours('2018-09-01', entre(0, 2900)), cavaliers: [] };
    if (c.cree > '2026-09-15') c.cree = '2026-09-15';
    clients.push(c); return c;
  };
  const nouveauCavalier = (client, prenom, nom, naiss, sexe, soi = false) => {
    const age = 2026 - +naiss.slice(0, 4);
    const galop = age < 7 ? 0 : Math.min(7, Math.max(0, Math.floor((age - 6) / 2) + entre(-1, 1)));
    const licencie = A() > 0.06;
    const c = { id: 1000 + (++nCav), client: client.code, prenom, nom, naissance: naiss, sexe, galop, age,
      licence: licencie ? String(entre(1000000, 9999999)) + pick('ABCDEFGHJKLMNPRSTUVWXYZ'.split('')) : '', typeLicence: licencie ? (galop >= 5 && A() > 0.6 ? 'Compétition' : 'Pratiquant') : '',
      email: soi ? client.email : (age >= 16 && A() > 0.5 ? mail(prenom, nom) : ''), portable: soi ? client.portable : (age >= 14 && A() > 0.4 ? tel() : ''),
      certificat: A() > 0.3 ? ajouterJours('2026-08-20', entre(0, 60)) : '', forfait: '', payeur: client };
    client.cavaliers.push(c); cavaliers.push(c); return c;
  };
  const naissEnfant = () => `${entre(2010, 2021)}-${pad(entre(1, 12))}-${pad(entre(1, 28))}`;
  const naissAdulte = () => `${entre(1965, 2004)}-${pad(entre(1, 12))}-${pad(entre(1, 28))}`;
  const prenomEnfant = () => (A() > 0.25 ? pick(PRENOMS_F) : pick(PRENOMS_M));
  // 1. familles : un parent payeur qui ne monte pas, 1 à 3 enfants cavaliers
  for (let i = 0; i < 52; i++) {
    const nom = pick(NOMS), m = A() > 0.8; const cl = nouveauClient(m ? 'M.' : 'Mme', m ? pick(PARENTS_M) : pick(PARENTS_F), nom);
    const n = A() > 0.55 ? 1 : A() > 0.4 ? 2 : 3; const vus = new Set();
    for (let k = 0; k < n; k++) { let p = prenomEnfant(); while (vus.has(p)) p = prenomEnfant(); vus.add(p); nouveauCavalier(cl, p, nom, naissEnfant(), PRENOMS_F.includes(p) ? 'F' : 'M'); }
  }
  // 2. familles où le payeur monte aussi
  for (let i = 0; i < 6; i++) {
    const nom = pick(NOMS), f = A() > 0.3, p0 = f ? pick(PARENTS_F) : pick(PARENTS_M);
    const cl = nouveauClient(f ? 'Mme' : 'M.', p0, nom);
    nouveauCavalier(cl, p0, nom, naissAdulte(), f ? 'F' : 'M', true);
    for (let k = 0, n = entre(1, 2); k < n; k++) { const p = prenomEnfant(); nouveauCavalier(cl, p, nom, naissEnfant(), PRENOMS_F.includes(p) ? 'F' : 'M'); }
  }
  // 3. homonymes : deux « MARTIN Léa » dans deux familles différentes, deux « BERNARD Thomas » adultes
  { const a = nouveauClient('Mme', 'Céline', 'MARTIN'); nouveauCavalier(a, 'Léa', 'MARTIN', '2014-03-14', 'F'); const b = nouveauClient('M.', 'Olivier', 'MARTIN'); nouveauCavalier(b, 'Léa', 'MARTIN', '2016-07-02', 'F'); nouveauCavalier(b, 'Jules', 'MARTIN', '2013-01-23', 'M'); }
  { const a = nouveauClient('M.', 'Thomas', 'BERNARD'); nouveauCavalier(a, 'Thomas', 'BERNARD', '1984-05-09', 'M', true); const b = nouveauClient('M.', 'Thomas', 'BERNARD'); nouveauCavalier(b, 'Thomas', 'BERNARD', '1999-11-30', 'M', true); }
  // 4. adultes qui paient pour eux-mêmes, jusqu'à 180 cavaliers
  while (cavaliers.length < 180) { const f = A() > 0.25, p = f ? pick(PRENOMS_F) : pick(PRENOMS_M), nom = pick(NOMS); const cl = nouveauClient(f ? 'Mme' : 'M.', p, nom); nouveauCavalier(cl, p, nom, naissAdulte(), f ? 'F' : 'M', true); }
  // forfaits de la saison en cours
  for (const c of cavaliers) c.forfait = c.age < 7 ? 'FBP' : A() > 0.82 ? 'FA2' : A() > 0.2 ? 'FA1' : A() > 0.5 ? 'FT1' : '';

  // chevaux : 30 du club, 15 de propriétaires (pension)
  const proprios = clients.filter(c => A() > 0.75).slice(0, 15);
  const chevaux = CHEVAUX.map((nom, i) => {
    const club = i >= 15 || !proprios[i]; const poney = /Shetland|Welsh|Poney|Connemara/.test(RACES[i % RACES.length]);
    const an = entre(2003, 2020);
    const sire = String(entre(10000000, 29999999)) + pick('ABCDEFGHJKLMNPRSTUVWXYZ'.split(''));
    return { id: 'E' + pad(i + 1, 3), nom, sexe: pick(['Jument', 'Hongre', 'Hongre', 'Entier']), robe: pick(ROBES), race: RACES[i % RACES.length], naissance: `${an}-${pad(entre(3, 6))}-${pad(entre(1, 28))}`,
      taille: poney ? entre(108, 148) : entre(155, 172), sire: i === 44 ? '' : sire, ueln: i === 44 ? '' : '250001' + String(an).slice(2) + pad(entre(1000, 9999), 4) + String(entre(100, 999)),
      puce: i % 9 === 4 ? '' : '250259' + String(entre(100000000, 999999999)), type: club ? (i % 7 === 0 ? 'Club (demi-pension)' : 'Club') : 'Propriétaire',
      proprietaire: club ? null : proprios[i], pension: club ? '' : (i % 3 ? 'Pension box paddock' : 'Pension pré'), box: club ? 'B' + pad(i + 1) : (i % 3 ? 'B' + pad(i + 1) : 'Pré nord'),
      arrivee: ajouterJours('2015-01-01', entre(0, 4000)), activite: club ? entre(6, 14) : 0 };
  });

  // planning : 28 créneaux par semaine (mardi au dimanche), cavaliers à forfait répartis, cheval affecté
  const LIB = [['Baby poney', 'Débutant', 30], ['Galop 1-2', 'Galop 1', 60], ['Galop 3', 'Galop 3', 60], ['Galop 4-5', 'Galop 4', 60], ['Galop 6-7 CSO', 'Galop 6', 60], ['Adultes débutants', 'Galop 1', 60], ['Adultes confirmés', 'Galop 5', 60]];
  const creneaux = []; const jours = [2, 3, 3, 3, 3, 3, 4, 5, 5, 6, 6, 6, 6, 6, 6, 7, 7, 2, 3, 4, 5, 3, 6, 6, 3, 7, 4, 5];
  const heures = ['09:00', '10:00', '11:00', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30'];
  const pris = new Set();
  jours.forEach((j, i) => {
    let h; do { h = pick(heures); } while (pris.has(j + h)); pris.add(j + h);
    const [lib, niv, duree] = LIB[i % LIB.length];
    creneaux.push({ id: 'R' + pad(i + 1, 3), jour: j, debut: h, fin: (() => { const m = +h.slice(0, 2) * 60 + +h.slice(3) + duree; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); })(), libelle: lib, niveau: niv, moniteur: MONITEURS[i % 3], lieu: i % 2 ? 'Carrière' : 'Manège', places: lib === 'Baby poney' ? 6 : 8, inscrits: [] });
  });
  const club = chevaux.filter(c => c.type.startsWith('Club'));
  for (const c of cavaliers.filter(x => x.forfait)) {
    const cand = creneaux.filter(r => (c.forfait === 'FBP') === (r.libelle === 'Baby poney') && (c.age >= 18) === /Adultes/.test(r.libelle) && r.inscrits.length < r.places);
    const n = c.forfait === 'FA2' ? 2 : 1;
    for (let k = 0; k < n && cand.length; k++) { const r = cand.splice(Math.floor(A() * cand.length), 1)[0]; r.inscrits.push({ cavalier: c, cheval: club[(r.inscrits.length * 7 + creneaux.indexOf(r)) % club.length] }); }
  }
  for (const r of creneaux) if (!r.inscrits.length) { const c = cavaliers.find(x => !x.forfait && x.age >= 7) || cavaliers[0]; r.inscrits.push({ cavalier: c, cheval: club[0] }); }

  // factures et règlements : saison 2025-2026 (septembre à août) et 2026-2027 (septembre à aujourd'hui)
  const factures = [], reglements = []; const num = { 2025: 0, 2026: 0 }; let nAv = 0, nRec = 0;
  const facturer = (client, date, lignes, etat) => {
    const an = +date.slice(0, 4); const n = ++num[an] || (num[an] = 1);
    const total = r2(lignes.reduce((a, l) => a + l.prix * (l.q || 1), 0));
    const f = { numero: `FA${an}-${pad(n, 5)}`, date, client, lignes, total, type: 'Facture', regle: 0, echeance: ajouterJours(date, 30) };
    factures.push(f);
    const payer = (montant, d) => { if (montant <= 0) return; const mode = pick(['Chèque', 'Chèque', 'CB', 'Espèces', 'Prélèvement', 'Virement', 'Chèques vacances ANCV']); reglements.push({ recu: 'RG' + pad(++nRec, 6), date: d, client, mode, montant: r2(montant), facture: f.numero, ref: mode === 'Chèque' ? pick(['CA', 'LCL', 'BNP', 'CIC', 'SG', 'CE', 'BP']) + ' n° ' + entre(1000000, 9999999) : '', remise: mode === 'Chèque' || mode === 'Espèces' ? 'RB' + date.slice(2, 4) + date.slice(5, 7) + '-' + entre(1, 4) : '' }); f.regle = r2(f.regle + montant); };
    if (etat === 'paye') { if (total > 600 && A() > 0.4) { const t = r2(total / 3); payer(t, date); payer(t, ajouterJours(date, 30)); payer(r2(total - 2 * t), ajouterJours(date, 60)); } else payer(total, ajouterJours(date, entre(0, 20))); }
    else if (etat === 'partiel') payer(r2(Math.round(total * (0.3 + A() * 0.4))), ajouterJours(date, entre(0, 15)));
    return f;
  };
  for (const saison of [2025, 2026]) {
    const debut = `${saison}-09-${pad(entre(2, 12))}`;
    for (const cl of clients) {
      const l = [{ libelle: art('ADH').libelle, prix: art('ADH').prix, tva: 0 }];
      for (const c of cl.cavaliers) {
        if (c.licence) l.push({ libelle: (c.age < 18 ? art('LJ') : art('LS')).libelle + ' — ' + c.prenom, prix: (c.age < 18 ? art('LJ') : art('LS')).prix, tva: 0 });
        const fo = saison === 2026 ? c.forfait : (A() > 0.15 ? c.forfait || 'FA1' : '');
        if (fo) l.push({ libelle: art(fo).libelle + ' — ' + c.prenom, prix: art(fo).prix, tva: art(fo).tva });
      }
      const d = ajouterJours(debut, entre(0, 18));
      const etat = saison === 2025 ? (A() > 0.985 ? 'du' : 'paye') : (A() > 0.9 ? 'partiel' : A() > 0.96 ? 'du' : 'paye');
      facturer(cl, d, l, etat);
    }
    // cartes et stages
    for (const c of cavaliers) {
      if (!c.forfait || A() > 0.85) for (let k = 0, n = entre(0, 2); k < n; k++) { const d = saison === 2025 ? `2025-${pad(entre(10, 12))}-${pad(entre(1, 28))}` : `2026-${pad(entre(9, 11))}-${pad(entre(1, 28))}`; const a = art(A() > 0.7 ? 'C20' : 'C10'); facturer(c.payeur, d, [{ libelle: a.libelle + ' — ' + c.prenom, prix: a.prix, tva: a.tva }], d > '2026-11-10' && A() > 0.5 ? 'du' : 'paye'); }
      if (A() > 0.8) { const d = saison === 2025 ? '2025-10-18' : '2026-10-17'; facturer(c.payeur, d, [{ libelle: 'Stage vacances 3 jours (Toussaint) — ' + c.prenom, prix: art('STG').prix, tva: 5.5 }], A() > 0.93 ? 'du' : 'paye'); }
    }
    // pensions mensuelles des chevaux de propriétaires
    const mois = saison === 2025 ? ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08'] : ['2026-09', '2026-10', '2026-11'];
    for (const m of mois) for (const ch of chevaux.filter(x => x.proprietaire)) {
      const a = art(ch.pension === 'Pension pré' ? 'PPR' : 'PBX');
      facturer(ch.proprietaire, m + '-01', [{ libelle: `${a.libelle.replace(' (mois)', '')} ${ch.nom} — ${m.slice(5)}/${m.slice(0, 4)}`, prix: a.prix, tva: 20 }], m === '2026-11' && A() > 0.6 ? 'du' : m === '2026-10' && A() > 0.85 ? 'partiel' : 'paye');
    }
  }
  // avoirs (remboursement de stage annulé, geste commercial)
  for (let i = 0; i < 9; i++) {
    const f = factures.filter(x => x.lignes.some(l => /Stage/.test(l.libelle)))[i * 3]; if (!f) break;
    const d = ajouterJours(f.date, 5);
    factures.push({ numero: `AV${d.slice(0, 4)}-${pad(++nAv, 4)}`, date: d, client: f.client, lignes: [{ libelle: 'Avoir sur ' + f.numero + ' (stage annulé)', prix: -f.total, tva: 5.5 }], total: -f.total, type: 'Avoir', regle: -f.total, echeance: d, origine: f.numero });
  }
  factures.sort((a, b) => a.date.localeCompare(b.date) || a.numero.localeCompare(b.numero));
  // numérotation chronologique continue par année (NF525)
  const nouveau = new Map(), cpt = {};
  for (const f of factures) { const p = f.type === 'Avoir' ? 'AV' : 'FA', an = f.date.slice(0, 4), k = p + an; cpt[k] = (cpt[k] || 0) + 1; nouveau.set(f.numero, `${p}${an}-${pad(cpt[k], p === 'AV' ? 4 : 5)}`); }
  for (const f of factures) { f.numero = nouveau.get(f.numero); if (f.origine) { f.origine = nouveau.get(f.origine); f.lignes[0].libelle = 'Avoir sur ' + f.origine + ' (stage annulé)'; } }
  for (const r of reglements) r.facture = nouveau.get(r.facture);
  reglements.sort((a, b) => a.date.localeCompare(b.date) || a.recu.localeCompare(b.recu));
  for (const f of factures) { f.reste = f.type === 'Avoir' ? 0 : r2(f.total - f.regle); f.etat = f.type === 'Avoir' ? 'Avoir' : f.reste <= 0 ? 'Soldée' : f.regle > 0 ? 'Partiellement réglée' : 'Non réglée'; }
  for (const cl of clients) cl.solde = r2(-factures.filter(f => f.client === cl).reduce((a, f) => a + f.reste, 0));
  // cartes en cours (solde d'unités)
  const cartes = factures.filter(f => f.date >= '2026-09-01' && f.lignes.some(l => /Carnet|Carte/.test(l.libelle))).map((f, i) => { const l = f.lignes[0]; const a = cat.find(x => l.libelle.startsWith(x.libelle)); const prenom = l.libelle.split(' — ')[1]; const cav = f.client.cavaliers.find(c => c.prenom === prenom) || f.client.cavaliers[0]; return { cavalier: cav, libelle: a.libelle, achat: f.date, total: a.unites, restant: Math.max(0, a.unites - (i % 5) * Math.round(a.unites / 10)), unite: a.unite }; });

  return { clients, cavaliers, chevaux, creneaux, factures, reglements, catalogue: cat, cartes, unite: unite === 'heures' ? 'heures' : 'FERS' };
}

// Ce que le club verrait dans son logiciel : les vrais totaux, pour vérifier une reprise.
export function totaux(D, compte = null) {
  const cl = compte ? D.clients.filter(c => c.code === compte) : D.clients;
  const cav = cl.flatMap(c => c.cavaliers);
  const fac = D.factures.filter(f => cl.includes(f.client));
  const familles = cl.filter(c => new Set([...c.cavaliers, ...(c.cavaliers.some(x => x.prenom === c.prenom && x.nom === c.nom && x.email === c.email) ? [] : [c])]).size >= 2).length;
  return {
    cavaliers: cav.length, clients: cl.length, familles, chevaux: compte ? 0 : D.chevaux.length,
    chevaux_proprietaires: compte ? 0 : D.chevaux.filter(c => c.proprietaire).length,
    factures: fac.length, avoirs: fac.filter(f => f.type === 'Avoir').length,
    chiffre_ttc: r2(fac.reduce((a, f) => a + f.total, 0)), reste_du: r2(fac.reduce((a, f) => a + f.reste, 0)),
    reglements: D.reglements.filter(r => cl.includes(r.client)).length, encaisse: r2(D.reglements.filter(r => cl.includes(r.client)).reduce((a, r) => a + r.montant, 0)),
    reprises: compte ? undefined : D.creneaux.length, licences: cav.filter(c => c.licence).length,
  };
}
