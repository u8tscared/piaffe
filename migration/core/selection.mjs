// Choisir quels adhérents passent dans Stabl (étape « Et vos adhérents ? » de la passerelle).
// Trois modes :
//   tout   : on importe tout et chaque adhérent reçoit l'e-mail d'accueil ;
//   choix  : seuls les adhérents cochés sont importés et prévenus (chevaux, tarifs, planning, soins, équipe passent quand même) ;
//   essai  : tout est importé pour tester, personne n'est prévenu.
// Tout est pur (aucun accès au navigateur) et testé dans test/tests.mjs.
import { idPersonne } from './vers-api.mjs';

export const MODES = ['tout', 'choix', 'essai'];

// Saison équestre : de septembre à août. Le 24/11/2026 -> saison 2026-2027, licences 2027.
export function saison(aujourdhui = new Date().toISOString().slice(0, 10)) {
  const an = +aujourdhui.slice(0, 4), debut = aujourdhui.slice(5) >= '09' ? an : an - 1;
  return { debut: `${debut}-09-01`, fin: `${debut + 1}-08-31`, licence: debut + 1 };
}

const pureEquipe = p => p.roles.length > 0 && p.roles.every(r => r === 'equipe');

// Les fiches que le gérant peut cocher : tout le monde sauf l'équipe seule (salariés sans fiche d'adhérent).
export function adherentsSelectionnables(paquet, aujourdhui) {
  const s = saison(aujourdhui);
  const parRef = new Map(paquet.personnes.map(p => [p.ref, p]));
  const enfants = new Map();
  for (const p of paquet.personnes) for (const r of p.responsables || []) { if (!enfants.has(r)) enfants.set(r, []); enfants.get(r).push(p.ref); }
  const abo = new Map(); for (const a of paquet.abonnements || []) if (!abo.has(a.personne)) abo.set(a.personne, a.libelle);
  const factureSaison = new Set((paquet.factures || []).filter(f => f.date && f.date >= s.debut && f.date <= s.fin).map(f => f.client));
  const auPlanning = new Set((paquet.reprises || []).flatMap(r => r.inscrits.map(i => i.personne)));
  const avecEmail = p => !!p.email || (p.responsables || []).some(r => parRef.get(r)?.email);
  return paquet.personnes.filter(p => !pureEquipe(p)).map(p => {
    const forfait = abo.get(p.ref) || null;
    const kids = enfants.get(p.ref) || [];
    const actif = (p.licence?.annee >= s.licence) || !!forfait || factureSaison.has(p.ref) || auPlanning.has(p.ref)
      || kids.some(k => abo.has(k) || auPlanning.has(k) || parRef.get(k)?.licence?.annee >= s.licence);
    return {
      ref: p.ref, external_id: idPersonne(p), prenom: p.prenom || '', nom: p.nom || '', email: p.email || null,
      foyer: p.foyer || null, mineur: p.mineur === true, roles: p.roles, responsables: p.responsables || [], enfants: kids,
      galop: typeof p.galop === 'number' ? p.galop : null, forfait, actif, a_forfait: !!forfait, sans_email: !avecEmail(p),
      responsable_seul: p.roles.length === 1 && p.roles[0] === 'responsable',
    };
  }).sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr') || (a.prenom || '').localeCompare(b.prenom || '', 'fr'));
}

export const FILTRES = {
  actifs: { libelle: 'Actifs cette saison', test: a => a.actif },
  forfait: { libelle: 'Avec un forfait en cours', test: a => a.a_forfait },
  familles: { libelle: 'Familles', test: a => !!a.foyer },
  mineurs: { libelle: 'Mineurs', test: a => a.mineur },
  sans_email: { libelle: 'Sans e-mail', test: a => a.sans_email },
};

// Ajoute à la sélection les responsables (et leurs propres responsables) : un enfant ne part jamais sans son parent.
export function fermerFamilles(paquet, refs) {
  const parRef = new Map(paquet.personnes.map(p => [p.ref, p]));
  const ok = new Set(), pile = [...refs];
  while (pile.length) {
    const r = pile.pop(); if (ok.has(r) || !parRef.has(r)) continue;
    ok.add(r);
    for (const x of parRef.get(r).responsables || []) pile.push(x);
  }
  return ok;
}

// Traduit une liste d'external_id (ou de refs du paquet) en refs.
function versRefs(paquet, choisis) {
  const parExt = new Map(paquet.personnes.map(p => [idPersonne(p), p.ref]));
  const refs = new Set(paquet.personnes.map(p => p.ref));
  return [...choisis].map(x => refs.has(x) ? x : parExt.get(x)).filter(Boolean);
}

// Un paquet qui ne garde que les adhérents choisis, en restant cohérent :
// - les responsables des enfants choisis viennent avec eux ;
// - l'équipe reste (sans son rôle de cavalier si elle n'est pas cochée) ;
// - chevaux, tarifs, planning, soins, stocks restent ; un cheval dont le propriétaire n'est pas choisi perd ce lien (noté sur sa fiche) ;
// - les reprises ne gardent que les cavaliers choisis ; seules les factures et règlements des personnes choisies restent.
export function filtrerPaquet(paquet, externalIdsChoisis, aujourdhui) {
  const choisis = fermerFamilles(paquet, versRefs(paquet, externalIdsChoisis));
  const equipe = new Set((paquet.equipe || []).map(e => e.personne));
  const gardes = new Set([...choisis, ...paquet.personnes.filter(p => equipe.has(p.ref) && !choisis.has(p.ref)).map(p => p.ref)]);
  const parRef = new Map(paquet.personnes.map(p => [p.ref, p]));
  const personnes = paquet.personnes.filter(p => gardes.has(p.ref)).map(p => choisis.has(p.ref) ? p
    : { ...p, roles: ['equipe'], responsables: [], foyer: null, solde: null });
  const nomDe = ref => { const p = parRef.get(ref); return p ? [p.prenom, p.nom].filter(Boolean).join(' ') : null; };
  const chevaux = paquet.chevaux.map(c => c.proprietaire && !choisis.has(c.proprietaire)
    ? { ...c, proprietaire: null, notes: [c.notes, `Propriétaire : ${nomDe(c.proprietaire)} (fiche non transférée)`].filter(Boolean).join(' · ') } : c);
  const factures = paquet.factures.filter(f => f.client && choisis.has(f.client));
  const numeros = new Set(factures.map(f => f.numero));
  const reglements = paquet.reglements.filter(r => (r.client && choisis.has(r.client)) || (!r.client && r.facture && numeros.has(r.facture)));
  const reprises = paquet.reprises.map(r => ({ ...r, inscrits: r.inscrits.filter(i => choisis.has(i.personne)) }));
  // Les remarques qui ne parlent que de personnes écartées disparaissent.
  const lignesGardees = new Set(personnes.flatMap(p => (p.origine || []).map(o => o.fichier + '#' + o.ligne)));
  const lignesEcartees = new Set(paquet.personnes.filter(p => !gardes.has(p.ref)).flatMap(p => (p.origine || []).map(o => o.fichier + '#' + o.ligne)));
  const avertissements = paquet.avertissements.filter(a => !(a.fichier && a.ligne && lignesEcartees.has(a.fichier + '#' + a.ligne) && !lignesGardees.has(a.fichier + '#' + a.ligne)));
  const total = adherentsSelectionnables(paquet, aujourdhui).length;
  const q = {
    ...paquet, personnes, chevaux, factures, reglements, reprises, avertissements,
    abonnements: paquet.abonnements.filter(a => choisis.has(a.personne)),
    selection: { mode: 'choix', choisis: [...choisis].map(r => idPersonne(parRef.get(r))), adherents: choisis.size, sur: total },
  };
  q.controle = recompterControle(q, aujourdhui);
  return q;
}

// Mêmes chiffres que core/paquet.mjs, recalculés après un filtre ou une lecture de records Stabl.
export function recompterControle(p) {
  const personnes = p.personnes || [], factures = p.factures || [], reglements = p.reglements || [], chevaux = p.chevaux || [];
  const r2 = n => Math.round(n * 100) / 100;
  return {
    personnes: personnes.length, cavaliers: personnes.filter(x => x.roles.includes('cavalier')).length,
    responsables: personnes.filter(x => x.roles.includes('responsable')).length,
    foyers: new Set(personnes.map(x => x.foyer).filter(Boolean)).size,
    fiches_fusionnees: p.controle?.fiches_fusionnees ?? 0,
    chevaux: chevaux.length, chevaux_proprietaires: chevaux.filter(c => c.type === 'proprietaire' || (c.type === 'demi_pension' && c.proprietaire)).length,
    prestations: (p.prestations || []).length, factures: factures.length,
    chiffre_factures_ttc: r2(factures.reduce((a, f) => a + (f.total_ttc || 0), 0)),
    impayes_factures_ttc: r2(factures.filter(f => f.reste > 0).reduce((a, f) => a + f.reste, 0)),
    soldes_negatifs_fiches: r2(personnes.filter(x => x.solde < 0).reduce((a, x) => a + x.solde, 0)),
    reglements: reglements.length, encaisse_ttc: r2(reglements.reduce((a, r) => a + (r.montant || 0), 0)),
    reprises: (p.reprises || []).length, soins: (p.soins || []).length, stocks: (p.stocks || []).length, fournisseurs: (p.fournisseurs || []).length,
    sans_email: personnes.filter(x => x.roles.includes('cavalier') && !x.email && !(x.responsables || []).length).length,
  };
}

// Ce que le gérant doit savoir avant d'importer : qui passe, qui est prévenu, ce qui est écarté.
// `choisis` : external_id ou refs ; ignoré pour les modes « tout » et « essai ».
export function resumeSelection(paquet, mode = 'tout', choisis = [], aujourdhui) {
  const tous = adherentsSelectionnables(paquet, aujourdhui);
  const q = mode === 'choix' ? filtrerPaquet(paquet, choisis, aujourdhui) : paquet;
  const gardes = mode === 'choix' ? new Set(versRefs(paquet, q.selection.choisis)) : new Set(tous.map(a => a.ref));
  const demandes = mode === 'choix' ? new Set(versRefs(paquet, choisis)) : gardes;
  const liste = tous.filter(a => gardes.has(a.ref));
  const prevenus = mode === 'essai' ? [] : liste.filter(a => a.email);
  return {
    mode, adherents: liste.length, sur: tous.length,
    ajoutes_famille: liste.filter(a => !demandes.has(a.ref)).map(a => ({ ref: a.ref, prenom: a.prenom, nom: a.nom })),
    prevenus: prevenus.map(a => ({ ref: a.ref, external_id: a.external_id, prenom: a.prenom, nom: a.nom, email: a.email })),
    sans_email: mode === 'essai' ? 0 : liste.filter(a => !a.email).length,
    chevaux: q.chevaux.length, prestations: q.prestations.length, reprises: q.reprises.length,
    factures: q.factures.length, factures_ecartees: paquet.factures.length - q.factures.length,
    inscrits_ecartes: paquet.reprises.reduce((n, r) => n + r.inscrits.length, 0) - q.reprises.reduce((n, r) => n + r.inscrits.length, 0),
    controle: q.controle,
  };
}

// Paquet à envoyer selon le mode choisi.
export function paquetPourMode(paquet, mode, choisis = [], aujourdhui) {
  if (mode !== 'choix') return { ...paquet, selection: { mode, adherents: adherentsSelectionnables(paquet, aujourdhui).length } };
  return filtrerPaquet(paquet, choisis, aujourdhui);
}

// Corps de POST /api/migration/campagne après un import réel. `ids` : report.ids renvoyé par /commit.
// Renvoie null quand personne ne doit être prévenu (mode essai).
export function corpsCampagne({ mode, ids, date_envoi = null, logiciel_precedent = null }) {
  if (mode === 'essai') return null;
  const membres = Object.values(ids?.members || {});
  if (!membres.length && mode === 'choix') return null;   // sans correspondance, on ne prévient pas au hasard
  return Object.fromEntries(Object.entries({ cibles: membres.length ? membres : 'tous', date_envoi, logiciel_precedent }).filter(([, v]) => v !== null && v !== undefined && v !== ''));
}
