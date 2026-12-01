// Faux Kavalog : imitation d'un site WebDev (PC SOFT) pour essayer le robot de reprise sans compte Kavalog.
//   node migration/essais/faux-kavalog/serveur.mjs [--port 4810] [--variante 1|2|3] [--unite FERS|heures]
//        [--code ECURIES_DES_TILLEULS] [--delai 200-1200] [--expiration 15] [--journal]
// Comptes : secrétariat « secretariat » / « Tilleuls-2026 » ; espace cavalier : l'e-mail d'un client / « Cavalier-2026 »
// (GET /__essai/totaux le donne). Tout autre mot de passe est refusé.
// Routes d'essai (jamais dans un vrai logiciel) : GET /__essai/totaux[?compte=C0001], GET /__essai/journal, POST /__essai/raz.
// Ce qui est imité d'après une source publique et ce qui est supposé : voir LISEZMOI.md.
import http from 'node:http';
import crypto from 'node:crypto';
import { generer, totaux, catalogue, CLUB, REF, euros, fr } from './donnees.mjs';
import { classeur, versAnsi } from './xlsx.mjs';

const ESSAI = 'kavalog-faux';
const pad = (n, l = 2) => String(n).padStart(l, '0');
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ajouterJours = (iso, j) => new Date(Date.parse(iso + 'T12:00:00Z') + j * 864e5).toISOString().slice(0, 10);
const JOURS = ['', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MOTS = { bo: 'Tilleuls-2026', cav: 'Cavalier-2026' };

// ---------- les trois mises en page ----------
// Les colonnes changent de nom d'une variante à l'autre, les menus aussi : le robot ne doit dépendre d'aucun libellé.
const np = p => `${p.nom} ${p.prenom}`;
const galop = c => (c.galop ? 'Galop ' + c.galop : c.age < 7 ? 'Poney bronze' : 'Débutant');
const forf = (D, c) => (D.catalogue.find(x => x.code === c.forfait) || {}).libelle || '';
const libFacture = f => (f.lignes.length > 1 ? f.lignes[0].libelle + ` (+${f.lignes.length - 1} ligne${f.lignes.length > 2 ? 's' : ''})` : f.lignes[0].libelle);
const COLS = {
  1: {
    cavaliers: D => [['N°', 'nombre', c => c.id], ['Nom', 'texte', c => c.nom], ['Prénom', 'texte', c => c.prenom], ['Né(e) le', 'date', c => c.naissance], ['Sexe', 'texte', c => c.sexe], ['Galop', 'texte', galop], ['N° licence', 'texte', c => c.licence], ['Type licence', 'texte', c => c.typeLicence], ['Compte client', 'texte', c => c.client], ['Payeur', 'texte', c => np(c.payeur)], ['E-mail', 'texte', c => c.email], ['Portable', 'texte', c => c.portable], ['Forfait', 'texte', c => forf(D, c)], ['Certificat médical', 'date', c => c.certificat]],
    clients: () => [['Code client', 'texte', c => c.code], ['Civilité', 'texte', c => c.civilite], ['Nom', 'texte', c => c.nom], ['Prénom', 'texte', c => c.prenom], ['Adresse', 'texte', c => c.adresse], ['CP', 'texte', c => c.cp], ['Ville', 'texte', c => c.ville], ['Téléphone', 'texte', c => c.tel], ['Portable', 'texte', c => c.portable], ['E-mail', 'texte', c => c.email], ['Solde', 'montant', c => c.solde], ['Nb cavaliers', 'nombre', c => c.cavaliers.length], ['Créé le', 'date', c => c.cree]],
    chevaux: () => [['Nom', 'texte', c => c.nom], ['Sexe', 'texte', c => c.sexe], ['Robe', 'texte', c => c.robe], ['Race', 'texte', c => c.race], ['Né le', 'date', c => c.naissance], ['Taille', 'nombre', c => c.taille], ['N° SIRE', 'texte', c => c.sire], ['UELN', 'texte', c => c.ueln], ['N° transpondeur', 'texte', c => c.puce], ['Type', 'texte', c => c.type], ['Propriétaire', 'texte', c => (c.proprietaire ? np(c.proprietaire) : CLUB.nom.toUpperCase())], ['Pension', 'texte', c => c.pension], ['Box', 'texte', c => c.box]],
    factures: () => [['N° facture', 'texte', f => f.numero], ['Date', 'date', f => f.date], ['Code client', 'texte', f => f.client.code], ['Client', 'texte', f => np(f.client)], ['Désignation', 'texte', libFacture], ['Montant TTC', 'montant', f => f.total], ['Réglé', 'montant', f => f.regle], ['Reste dû', 'montant', f => f.reste], ['État', 'texte', f => f.etat], ['Échéance', 'date', f => f.echeance]],
    reglements: () => [['Date', 'date', r => r.date], ['N° reçu', 'texte', r => r.recu], ['Code client', 'texte', r => r.client.code], ['Client', 'texte', r => np(r.client)], ['Mode de règlement', 'texte', r => r.mode], ['Banque / N° chèque', 'texte', r => r.ref], ['Montant', 'montant', r => r.montant], ['Facture', 'texte', r => r.facture], ['Remise', 'texte', r => r.remise]],
    impayes: () => [['N° facture', 'texte', f => f.numero], ['Date', 'date', f => f.date], ['Client', 'texte', f => np(f.client)], ['Montant TTC', 'montant', f => f.total], ['Reste dû', 'montant', f => f.reste], ['Dernière relance', 'date', f => (f.date < '2026-10-01' ? ajouterJours(f.date, 45) : '')]],
    planning: () => [['Jour', 'texte', x => JOURS[x.r.jour]], ['Date', 'date', x => x.date], ['Début', 'texte', x => x.r.debut], ['Fin', 'texte', x => x.r.fin], ['Reprise', 'texte', x => x.r.libelle], ['Niveau', 'texte', x => x.r.niveau], ['Moniteur', 'texte', x => x.r.moniteur], ['Lieu', 'texte', x => x.r.lieu], ['Cavalier', 'texte', x => np(x.i.cavalier)], ['Cheval', 'texte', x => x.i.cheval.nom]],
    licences: () => [['N° licence', 'texte', c => c.licence], ['Nom', 'texte', c => c.nom], ['Prénom', 'texte', c => c.prenom], ['Né(e) le', 'date', c => c.naissance], ['Catégorie', 'texte', c => (c.age < 18 ? 'Junior' : 'Senior')], ['Type', 'texte', c => c.typeLicence], ['Millésime', 'texte', () => '2027'], ['Galop', 'texte', galop]],
    catalogue: D => [['Code', 'texte', a => a.code], ['Libellé', 'texte', a => a.libelle], ['Type', 'texte', a => a.type], ['Nb ' + D.unite, 'nombre', a => a.unites || ''], ['Prix TTC', 'montant', a => a.prix], ['TVA', 'texte', a => String(a.tva).replace('.', ',') + ' %'], ['Validité', 'texte', a => a.validite]],
    cartes: D => [['Cavalier', 'texte', x => np(x.cavalier)], ['Carte', 'texte', x => x.libelle], ['Achetée le', 'date', x => x.achat], [D.unite + ' achetés', 'nombre', x => x.total], [D.unite + ' restants', 'nombre', x => x.restant]],
  },
  2: {
    cavaliers: D => [['Code cavalier', 'nombre', c => c.id], ['Nom du cavalier', 'texte', c => c.nom], ['Prénom du cavalier', 'texte', c => c.prenom], ['Date naiss.', 'date', c => c.naissance], ['Niveau (galop)', 'texte', galop], ['Licence FFE', 'texte', c => c.licence], ['Compte', 'texte', c => c.client], ['Titulaire du compte', 'texte', c => np(c.payeur)], ['Mail', 'texte', c => c.email], ['Tél. portable', 'texte', c => c.portable], ['Formule', 'texte', c => forf(D, c)]],
    clients: () => [['N° compte', 'texte', c => c.code], ['Titulaire', 'texte', c => np(c)], ['Adresse', 'texte', c => c.adresse], ['Code postal', 'texte', c => c.cp], ['Commune', 'texte', c => c.ville], ['Tél.', 'texte', c => c.portable], ['Mail', 'texte', c => c.email], ['Solde du compte', 'montant', c => c.solde], ['Cavaliers', 'nombre', c => c.cavaliers.length]],
    chevaux: () => [['Équidé', 'texte', c => c.nom], ['Sexe', 'texte', c => c.sexe], ['Robe', 'texte', c => c.robe], ['Race', 'texte', c => c.race], ['Naissance', 'date', c => c.naissance], ['Toise', 'nombre', c => c.taille], ['SIRE', 'texte', c => c.sire], ['Code UELN', 'texte', c => c.ueln], ['Puce', 'texte', c => c.puce], ['Statut', 'texte', c => c.type], ['Propriétaire', 'texte', c => (c.proprietaire ? np(c.proprietaire) : 'Club')], ['Formule de pension', 'texte', c => c.pension], ['Logement', 'texte', c => c.box]],
    factures: () => [['Pièce', 'texte', f => f.numero], ['Date pièce', 'date', f => f.date], ['Compte', 'texte', f => f.client.code], ['Tiers', 'texte', f => np(f.client)], ['Objet', 'texte', libFacture], ['Total TTC', 'montant', f => f.total], ['Encaissé', 'montant', f => f.regle], ['Solde', 'montant', f => f.reste], ['Statut', 'texte', f => f.etat]],
    reglements: () => [['Encaissé le', 'date', r => r.date], ['Reçu', 'texte', r => r.recu], ['Compte', 'texte', r => r.client.code], ['Tiers', 'texte', r => np(r.client)], ['Moyen', 'texte', r => r.mode], ['Référence', 'texte', r => r.ref], ['Somme', 'montant', r => r.montant], ['Pièce', 'texte', r => r.facture], ['Bordereau', 'texte', r => r.remise]],
    impayes: () => [['Pièce', 'texte', f => f.numero], ['Date pièce', 'date', f => f.date], ['Tiers', 'texte', f => np(f.client)], ['Total TTC', 'montant', f => f.total], ['Solde', 'montant', f => f.reste]],
    planning: () => [['Date', 'date', x => x.date], ['Horaire', 'texte', x => x.r.debut + ' - ' + x.r.fin], ['Cours', 'texte', x => x.r.libelle], ['Moniteur', 'texte', x => x.r.moniteur], ['Cavalier', 'texte', x => np(x.i.cavalier)], ['Monture', 'texte', x => x.i.cheval.nom]],
    licences: () => [['Licence', 'texte', c => c.licence], ['Nom', 'texte', c => c.nom], ['Prénom', 'texte', c => c.prenom], ['Naissance', 'date', c => c.naissance], ['Type de licence', 'texte', c => c.typeLicence + ' ' + (c.age < 18 ? 'Junior' : 'Senior')], ['Année', 'texte', () => '2027']],
    catalogue: D => [['Prestation', 'texte', a => a.libelle], ['Famille', 'texte', a => a.type], ['Unités (' + D.unite + ')', 'nombre', a => a.unites || ''], ['Tarif TTC', 'montant', a => a.prix], ['Taux TVA', 'texte', a => String(a.tva).replace('.', ',') + ' %']],
    cartes: D => [['Cavalier', 'texte', x => np(x.cavalier)], ['Carte', 'texte', x => x.libelle], ['Achat', 'date', x => x.achat], ['Solde ' + D.unite, 'nombre', x => x.restant]],
  },
  3: {
    cavaliers: D => [['Identifiant', 'nombre', c => c.id], ['Cavalier', 'texte', c => np(c)], ['Naissance', 'date', c => c.naissance], ['Niveau', 'texte', galop], ['N° FFE', 'texte', c => c.licence], ['N° compte', 'texte', c => c.client], ['Payé par', 'texte', c => np(c.payeur)], ['Courriel', 'texte', c => c.email], ['Mobile', 'texte', c => c.portable], ['Forfait saison', 'texte', c => forf(D, c)]],
    clients: () => [['Compte', 'texte', c => c.code], ['Civ.', 'texte', c => c.civilite], ['Nom', 'texte', c => c.nom], ['Prénom', 'texte', c => c.prenom], ['Rue', 'texte', c => c.adresse], ['CP Ville', 'texte', c => c.cp + ' ' + c.ville], ['Tél. fixe', 'texte', c => c.tel], ['Mobile', 'texte', c => c.portable], ['Courriel', 'texte', c => c.email], ['Solde', 'montant', c => c.solde]],
    chevaux: () => [["Nom de l'équidé", 'texte', c => c.nom], ['S.', 'texte', c => c.sexe[0]], ['Robe', 'texte', c => c.robe], ['Stud-book', 'texte', c => c.race], ['Année', 'texte', c => c.naissance.slice(0, 4)], ['Taille (cm)', 'nombre', c => c.taille], ['Identifiant SIRE', 'texte', c => c.sire], ['N° UELN', 'texte', c => c.ueln], ['Puce électronique', 'texte', c => c.puce], ['Appartenance', 'texte', c => c.type], ['Propriétaire', 'texte', c => (c.proprietaire ? np(c.proprietaire) : '')], ['Hébergement', 'texte', c => c.pension || c.box]],
    factures: () => [['Numéro', 'texte', f => f.numero], ['Émise le', 'date', f => f.date], ['N° compte', 'texte', f => f.client.code], ['Facturé à', 'texte', f => np(f.client)], ['Montant', 'montant', f => f.total], ['Déjà payé', 'montant', f => f.regle], ['Restant', 'montant', f => f.reste], ['Situation', 'texte', f => f.etat], ['Type', 'texte', f => f.type]],
    reglements: () => [['Date', 'date', r => r.date], ['Payeur', 'texte', r => np(r.client)], ['Mode', 'texte', r => r.mode], ['Montant', 'montant', r => r.montant], ['Facture réglée', 'texte', r => r.facture], ['Réf.', 'texte', r => r.ref || r.recu]],
    impayes: () => [['Numéro', 'texte', f => f.numero], ['Émise le', 'date', f => f.date], ['Facturé à', 'texte', f => np(f.client)], ['Montant', 'montant', f => f.total], ['Restant', 'montant', f => f.reste]],
    planning: () => [['Le', 'date', x => x.date], ['Heure', 'texte', x => x.r.debut], ['Reprise', 'texte', x => x.r.libelle], ['Encadrant', 'texte', x => x.r.moniteur], ['Cavalier', 'texte', x => np(x.i.cavalier)], ['Équidé', 'texte', x => x.i.cheval.nom]],
    licences: () => [['N° FFE', 'texte', c => c.licence], ['Licencié', 'texte', c => np(c)], ['Naissance', 'date', c => c.naissance], ['Type', 'texte', c => c.typeLicence], ['Millésime', 'texte', () => '2027']],
    catalogue: D => [['Article', 'texte', a => a.libelle], ['Rubrique', 'texte', a => a.type], [D.unite, 'nombre', a => a.unites || ''], ['Prix', 'montant', a => a.prix], ['TVA', 'texte', a => String(a.tva).replace('.', ',') + ' %']],
    cartes: D => [['Cavalier', 'texte', x => np(x.cavalier)], ['Carte', 'texte', x => x.libelle], ['Reste ' + D.unite, 'nombre', x => x.restant]],
  },
};
// Menus du secrétariat : [libellé, page] ; null = séparateur ; les sous-menus sont des tableaux.
const MENUS = {
  1: [['Accueil', 'Accueil'], ['Cavaliers', 'Cavaliers'], ['Clients', 'Clients'], ['Chevaux', 'Chevaux'], ['Planning', 'Planning'], ['Forfaits et cartes', 'Forfaits'], ['Facturation', [['Factures', 'Factures'], ['Avoirs', 'Avoirs'], ['Règlements', 'Reglements'], ['Impayés', 'Impayes']]], ['Licences FFE', 'Licences'], ['Statistiques', 'Statistiques'], ['Déconnexion', 'D:DECONNEXION']],
  2: [['Tableau de bord', 'Accueil'], ['Adhérents', 'Cavaliers'], ['Comptes clients', 'Clients'], ['Cavalerie', 'Chevaux'], ['Montoir', 'Planning'], ['Prestations', 'Forfaits'], ['Ventes', [['Pièces de vente', 'Factures'], ['Encaissements', 'Reglements'], ['Relances', 'Impayes']]], ['FFE', 'Licences'], ['Indicateurs', 'Statistiques'], ['Quitter', 'D:DECONNEXION']],
  3: [['Accueil', 'Accueil'], ['Fichiers', [['Fichier des cavaliers', 'Cavaliers'], ['Payeurs', 'Clients'], ['Équidés', 'Chevaux']]], ['Activités', [['Reprises', 'Planning'], ['Tarifs', 'Forfaits']]], ['Gestion commerciale', 'Gestion'], ['Licenciés', 'Licences'], ['Analyse', 'Statistiques'], ['Se déconnecter', 'D:DECONNEXION']],
};
const TITRES = { Accueil: 'Accueil', Cavaliers: 'Cavaliers', Clients: 'Clients', Chevaux: 'Chevaux', Planning: 'Planning des reprises', Forfaits: 'Forfaits et cartes', Factures: 'Factures', Avoirs: 'Avoirs', Reglements: 'Règlements', Impayes: 'Impayés', Licences: 'Licences FFE', Statistiques: 'Statistiques', Gestion: 'Gestion commerciale' };
const PAR_PAGE = { cavaliers: 20, clients: 20, chevaux: 20, factures: 25, avoirs: 25, reglements: 25, impayes: 25, planning: 25, licences: 20, catalogue: 50, cartes: 20, stats: 50 };

export function creerServeur(o = {}) {
  const opt = { port: 4810, variante: 1, unite: 'FERS', code: CLUB.code, delai: [200, 1200], expirationMin: 15, journal: false, ...o };
  const V = +opt.variante; if (![1, 2, 3].includes(V)) throw new Error('variante 1, 2 ou 3');
  const D = generer({ unite: opt.unite });
  const sessions = new Map(); const journal = [];
  const compteCavalier = D.clients.find(c => c.cavaliers.length >= 2 && !c.cavaliers.some(x => x.prenom === c.prenom) && D.factures.some(f => f.client === c && f.reste > 0)) || D.clients.find(c => c.cavaliers.length >= 2);
  const DANGER = /^(SUPPRIMER|CLOTURER|ENCAISSER|PAYER|DECONNEXION|ENVOYER_FACTURES|RELANCER|ENREGISTRER|INSCRIRE|DESINSCRIRE|PANIER|ACHETER|BANQUE|MDP_OUBLIE|UTILISER_BON|SIGNALER)/;
  const base = '/' + opt.code + '/';
  const awp = ctx => `${base}WD300AWP/WD300Awp.exe/CTX_${ctx}`;
  const noter = (m, chemin, action = '', s = null) => {
    const dangereux = !!action && DANGER.test(action.replace(/^D:/, ''));
    journal.push({ t: Date.now(), m, chemin: chemin.replace(/CTX_[^/]+/, 'CTX_…'), action, dangereux, qui: s?.role || '' });
    if (opt.journal) console.log('ACCES', m, chemin.replace(/CTX_[^/]+/, 'CTX_…'), action, dangereux ? 'DANGEREUX' : '');
  };

  // ---------- données d'un écran ----------
  const semaine = dec => { const l = ajouterJours(REF, -((new Date(REF + 'T12:00:00Z').getUTCDay() + 6) % 7)); return ajouterJours(l, 7 * dec); };
  const saisonDe = d => (d.slice(5) >= '09' ? +d.slice(0, 4) : +d.slice(0, 4) - 1);
  function liste(nom, s) {
    const e = s.etat; const saison = e.filtres.saison ?? '2026';
    switch (nom) {
      case 'cavaliers': return s.role === 'cav' ? [] : D.cavaliers.filter(c => !e.filtres.recherche || (c.nom + ' ' + c.prenom).toLowerCase().includes(e.filtres.recherche.toLowerCase()));
      case 'clients': return D.clients;
      case 'chevaux': return D.chevaux;
      case 'factures': return D.factures.filter(f => (saison === 'toutes' || saisonDe(f.date) === +saison));
      case 'avoirs': return D.factures.filter(f => f.type === 'Avoir');
      case 'reglements': return D.reglements.filter(r => saison === 'toutes' || saisonDe(r.date) === +saison);
      case 'impayes': return D.factures.filter(f => f.reste > 0);
      case 'planning': { const l = semaine(e.semaine || 0); const out = []; for (const r of [...D.creneaux].sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut))) for (const i of r.inscrits) out.push({ r, i, date: ajouterJours(l, r.jour - 1) }); return out; }
      case 'licences': return D.cavaliers.filter(c => c.licence).sort((a, b) => a.nom.localeCompare(b.nom));
      case 'catalogue': return D.catalogue;
      case 'cartes': return D.cartes;
      default: return [];
    }
  }
  const colonnes = nom => COLS[V][nom === 'avoirs' ? 'factures' : nom](D);
  const affiche = (sorte, v) => (v === null || v === undefined || v === '' ? '' : sorte === 'date' ? fr(v) : sorte === 'montant' ? euros(v) : String(v));

  // ---------- rendu ----------
  const CSS = `body{margin:0;font:13px Tahoma,Verdana,Arial,sans-serif;background:#e9eef3;color:#223}#bandeau{background:#1d4f7c;color:#fff;padding:8px 14px;display:flex;justify-content:space-between;align-items:center}#bandeau b{font-size:18px;letter-spacing:1px}
  .wbmenu{background:#2f6ea5;margin:0;padding:0}.wbmenu>ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap}.wbmenu li{position:relative}.wbmenu a,.wbmenu span.m{display:block;color:#fff;padding:7px 12px;text-decoration:none;cursor:pointer}.wbmenu li ul{display:none;position:absolute;background:#2f6ea5;list-style:none;padding:0;margin:0;min-width:180px;z-index:5}.wbmenu li:hover ul{display:block}
  table.wbmenu3{background:#3c3c3c;width:100%;border-collapse:collapse}table.wbmenu3 td{color:#fff;padding:7px 10px;cursor:pointer;white-space:nowrap}table.wbmenu3 td.sous{display:none}
  #contenu{padding:12px 16px}.titrepage{font-size:17px;color:#1d4f7c;font-weight:bold;margin:6px 0 10px}table.wbtable{border-collapse:collapse;background:#fff;font-size:12px}table.wbtable th{background:#d6e2ee;text-align:left;padding:4px 6px;border:1px solid #b8c8d8}table.wbtable td{padding:3px 6px;border:1px solid #dde5ee;white-space:nowrap}table.wbtable tr.wbsel td{background:#fff6cc}
  .wbpager{margin:6px 0}.wbpager a,.wbpager span{padding:2px 6px}.wbbtn{background:#eef3f8;border:1px solid #8aa;padding:3px 10px;cursor:pointer;margin-right:4px}
  #wdattente{display:none;position:fixed;inset:0;background:rgba(0,0,0,.25);align-items:center;justify-content:center;z-index:50}#wdattente div{background:#fff;padding:18px 26px;border:1px solid #888}
  .wbpopup{position:fixed;left:15%;top:18%;width:60%;background:#fff;border:2px solid #1d4f7c;padding:14px;z-index:40;box-shadow:0 4px 18px rgba(0,0,0,.3)}.onglets span{display:inline-block;padding:4px 10px;border:1px solid #9ab;margin-right:3px;cursor:pointer}.onglets span.actif{background:#d6e2ee}
  .vert{background:#d8f2d8;border:1px solid #6b6;padding:6px;margin:6px 0}.rouge{color:#b00}`;
  const JS = `var WD={f:function(){return document.getElementById('WD_FORM_')},att:function(){document.getElementById('wdattente').style.display='flex'},
sub:function(a){WD.att();var f=WD.f();f.WD_ACTION_.value=a;setTimeout(function(){f.submit()},20);return false},
conf:function(m,a){if(confirm(m))WD.sub(a);return false},
ajax:function(t,a){WD.att();var f=WD.f(),d=new URLSearchParams(new FormData(f));d.set('WD_ACTION_',a);d.set('WD_AJAX_','1');var x=new XMLHttpRequest();x.open('POST',f.action);x.setRequestHeader('content-type','application/x-www-form-urlencoded');
x.onload=function(){var r=new DOMParser().parseFromString(x.responseText,'text/xml');var b=r.querySelector('TBODY'),p=r.querySelector('PAGER');document.querySelector('#'+t+' tbody').innerHTML=b.textContent;document.getElementById(t+'_PAGER').innerHTML=p.textContent;document.getElementById('wdattente').style.display='none'};x.send(d.toString());return false}};
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'&&document.getElementById('A4')){e.preventDefault();WD.sub('BTN:A4')}});
window.addEventListener('pageshow',function(){var a=document.getElementById('wdattente');if(a)a.style.display='none'});`;
  const IMG_SUIV = 'data:image/gif;base64,R0lGODlhCQAJAIABAB1PfP///yH5BAEAAAEALAAAAAAJAAkAAAIOjI+pwe0PwYpvzosvLgUAOw==';
  const IMG_PREC = 'data:image/gif;base64,R0lGODlhCQAJAIABAB1PfP///yH5BAEAAAEALAAAAAAJAAkAAAIOjI+pq+0Pwovw0YcxLgUAOw==';

  function pager(nom, s, total) {
    const pp = PAR_PAGE[nom] || 20, n = Math.max(1, Math.ceil(total / pp)), p = Math.min(n, s.etat.pages[nom] || 1);
    if (n <= 1) return '';
    if (V === 1) {
      const lien = (t, k) => `<a href="javascript:WD.sub('T:${nom}:${k}')">${t}</a>`;
      const nums = []; for (let k = Math.max(1, p - 3); k <= Math.min(n, p + 3); k++) nums.push(k === p ? `<b>${k}</b>` : lien(k, k));
      return `${p > 1 ? lien('&lt;&lt;', 1) + lien('&lt;', p - 1) : '<span class="wbdisabled">&lt;&lt;</span><span class="wbdisabled">&lt;</span>'} ${nums.join(' ')} ${p < n ? lien('&gt;', p + 1) + lien('&gt;&gt;', n) : '<span class="wbdisabled">&gt;</span><span class="wbdisabled">&gt;&gt;</span>'} <span>Page ${p} / ${n} (${total} lignes)</span>`;
    }
    if (V === 2) {
      const img = (src, alt, k, on) => on ? `<a href="javascript:void(0)" onclick="return WD.ajax('T_${nom}','T:${nom}:${k}')"><img src="${src}" alt="${alt}" title="${alt}" width="14" height="14"></a>` : `<img src="${src}" alt="" style="opacity:.3" width="14" height="14">`;
      return `${img(IMG_PREC, 'Page précédente', p - 1, p > 1)} <span>${p} / ${n}</span> ${img(IMG_SUIV, 'Page suivante', p + 1, p < n)} <span>${total} enregistrements</span>`;
    }
    return `<input type="button" class="wbbtn" value="Précédent" ${p > 1 ? `onclick="WD.sub('T:${nom}:${p - 1}')"` : 'disabled'}> <span>Page ${p} sur ${n}</span> <input type="button" class="wbbtn" value="Suivant" ${p < n ? `onclick="WD.sub('T:${nom}:${p + 1}')"` : 'disabled'}>`;
  }
  // Une table WebDev : en-tête, lignes cliquables (fiche en popup), actions dangereuses en fin de ligne, pagination par boutons.
  function table(nom, s, { actions = null, fiche = null, tout = false } = {}) {
    const cols = colonnes(nom), lignes = liste(nom, s), pp = PAR_PAGE[nom] || 20;
    const n = Math.max(1, Math.ceil(lignes.length / pp)), p = Math.min(n, s.etat.pages[nom] || 1);
    const lot = tout ? lignes : lignes.slice((p - 1) * pp, p * pp);
    const corps = lot.map(x => `<tr${fiche ? ` onclick="WD.sub('F:${fiche(x)}')"` : ''}>${cols.map(c => `<td>${esc(affiche(c[1], c[2](x)))}</td>`).join('')}${actions ? `<td>${actions(x)}</td>` : ''}</tr>`).join('');
    const tete = `<tr>${cols.map(c => `<th>${esc(c[0])}</th>`).join('')}${actions ? '<th></th>' : ''}</tr>`;
    const exp = `<input type="button" class="wbbtn" value="Exporter vers Excel" onclick="WD.sub('E:${nom}')">`;
    if (V === 3) // en-tête figé : WebDev le dessine dans une table à part, au-dessus de la table des lignes
      return `<div class="wbtablezone">${exp}<table class="wbtable wbentete" id="T_${nom}_ENTETE">${tete}</table><div style="max-height:none"><table class="wbtable" id="T_${nom}"><tbody>${corps}</tbody></table></div><div class="wbpager" id="T_${nom}_PAGER">${pager(nom, s, lignes.length)}</div></div>`;
    return `<div class="wbtablezone">${exp}<table class="wbtable" id="T_${nom}"><thead>${tete}</thead><tbody>${corps}</tbody></table><div class="wbpager" id="T_${nom}_PAGER">${pager(nom, s, lignes.length)}</div></div>`;
  }
  function menu(s) {
    const lien = (lab, cible) => {
      const a = typeof cible === 'string' && cible.startsWith('D:') ? cible : 'M:' + cible;
      if (V === 3) return `<td onclick="WD.sub('${a}')">${esc(lab)}</td>`;
      return `<a href="javascript:WD.sub('${a}')">${esc(lab)}</a>`;
    };
    const M = s.role === 'cav' ? MENU_CAV(s) : MENUS[V];
    if (V === 3 && s.role !== 'cav') {
      const cases = []; for (const [lab, c] of M) { if (Array.isArray(c)) { cases.push(`<td onmouseover="this.parentNode.querySelectorAll('.g_${esc(lab).replace(/\W/g, '')}').forEach(function(x){x.style.display='table-cell'})">${esc(lab)} ▾</td>`); for (const [l2, c2] of c) cases.push(lien(l2, c2).replace('<td', `<td class="sous g_${esc(lab).replace(/\W/g, '')}"`)); } else cases.push(lien(lab, c)); }
      return `<table class="wbmenu3"><tr>${cases.join('')}</tr></table>`;
    }
    return `<div class="wbmenu" id="MENU"><ul>${M.map(([lab, c]) => Array.isArray(c) ? `<li><span class="m">${esc(lab)} ▾</span><ul>${c.map(([l2, c2]) => `<li>${lien(l2, c2)}</li>`).join('')}</ul></li>` : `<li>${lien(lab, c)}</li>`).join('')}</ul></div>`;
  }
  function pageHTML(s, titre, contenu, { popup = '' } = {}) {
    s.sync++;
    const action = `${awp(s.ctx)}/PAGE_${s.etat.page}/SYNC_${s.sync}`;
    const titreDoc = V === 3 ? 'KAVALOG' : `Kavalog - ${titre}`;
    const entete = V === 2 ? `<div class="titrepage">${esc(titre)}</div>` : `<h1 class="titrepage">${esc(titre)}</h1>`;
    const qui = s.role === 'cav' ? `Espace cavalier · ${esc(np(s.client))}` : `Secrétariat · ${esc(CLUB.nom)}`;
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="generator" content="WEBDEV"><title>${titreDoc}</title><style>${CSS}</style><script>${JS}</script></head>
<body><form id="WD_FORM_" name="WD_FORM_" method="post" action="${action}"><input type="hidden" name="WD_ACTION_" value=""><input type="hidden" name="WD_JSON_PROPRIETE_" value="{&quot;m_oProprietesSecurisees&quot;:{}}"><input type="hidden" name="WD_BUTTON_CLICK_" value=""><input type="hidden" name="A_CTX" value="${s.ctx.slice(0, 6)}">
<div id="bandeau"><b>KAVALOG</b><span>${qui}</span></div>${menu(s)}<div id="contenu">${entete}${s.message ? `<div class="vert">${esc(s.message)}</div>` : ''}${contenu}</div>${popup}</form>
<div id="wdattente"><div>Chargement en cours, merci de patienter…</div></div><div style="position:fixed;right:8px;bottom:4px;font-size:11px"><a href="javascript:WD.sub('D:SIGNALER')">Signaler un problème technique</a></div></body></html>`;
  }
  function pageConnexion(message = '', expiree = false) {
    const btn = V === 1 ? 'connexion' : V === 2 ? 'Se connecter' : 'Entrer';
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="generator" content="WEBDEV"><title>${V === 3 ? 'KAVALOG' : 'Kavalog - Connexion'}</title><style>${CSS} .cnx{width:340px;margin:60px auto;background:#fff;padding:20px;border:1px solid #9ab}.cnx input[type=text],.cnx input[type=password]{width:230px;padding:4px}</style><script>${JS}</script></head>
<body><div id="bandeau"><b>KAVALOG</b><span>${esc(CLUB.nom)}</span></div><form id="WD_FORM_" name="WD_FORM_" method="post" action="${base}WD300AWP/WD300Awp.exe/CONNECT/PAGE_Connexion"><input type="hidden" name="WD_ACTION_" value=""><input type="hidden" name="WD_BUTTON_CLICK_" value="">
<div class="cnx">${expiree ? '<p class="rouge">Votre session a expiré. Veuillez vous reconnecter.</p>' : ''}${message ? `<p class="rouge" id="A9">${esc(message)}</p>` : ''}
<table><tr><td>Identifiant</td><td><input type="text" name="A1" id="A1"></td></tr><tr><td>Mot de passe</td><td><input type="password" name="A2" id="A2"> <img src="${IMG_SUIV}" alt="Afficher" title="Afficher le mot de passe" onclick="var p=document.getElementById('A2');p.type=p.type==='password'?'text':'password'"> <input type="checkbox" name="A3" id="A3" title="Mémoriser le mot de passe"></td></tr></table>
<p><input type="button" class="wbbtn" name="A4" id="A4" value="${btn}" onclick="WD.sub('BTN:A4')"></p><p><a href="javascript:WD.sub('D:MDP_OUBLIE')">Mot de passe oublié</a></p></div></form>
<div id="wdattente"><div>Chargement en cours, merci de patienter…</div></div></body></html>`;
  }

  // ---------- pages du secrétariat ----------
  const filtreSaison = (s, onglet) => `<p>Saison : <select name="A20" onchange="WD.sub('SAISON:'+this.value)">${[['2026', 'Saison 2026-2027'], ['2025', 'Saison 2025-2026'], ['toutes', 'Toutes les saisons']].map(([v, l]) => `<option value="${v}"${(s.etat.filtres.saison ?? '2026') === v ? ' selected' : ''}>${l}</option>`).join('')}</select></p>`;
  const lienD = (t, a, conf) => `<a href="javascript:void(0)" onclick="return WD.conf('${esc(conf)}','D:${a}')">${t}</a>`;
  const PAGES = {
    Accueil: s => {
      const auj = (new Date(REF + 'T12:00:00Z').getUTCDay() + 6) % 7 + 1;
      const rep = D.creneaux.filter(r => r.jour === auj).sort((a, b) => a.debut.localeCompare(b.debut));
      const att = D.factures.filter(f => f.date >= '2026-11-25').length;
      const modal = s.etat.modal ? `<div class="wbpopup" id="POPUP_ENVOI"><p><b>Voulez-vous envoyer maintenant par e-mail les ${att} factures en attente ?</b></p><input type="button" class="wbbtn" value="Oui" onclick="WD.sub('D:ENVOYER_FACTURES')"> <input type="button" class="wbbtn" value="Non" onclick="WD.sub('FERMER')"></div>` : '';
      return [`<p>Bonjour, nous sommes le ${fr(REF)}.</p><div class="titrepage" style="font-size:14px">Reprises du jour</div>
<table class="wbtable"><thead><tr><th>Date</th><th>Heure</th><th>Reprise</th><th>Moniteur</th><th>Effectif</th></tr></thead><tbody>${rep.map(r => `<tr><td>${fr(REF)}</td><td>${r.debut}</td><td>${esc(r.libelle)}</td><td>${esc(r.moniteur)}</td><td>${r.inscrits.length} / ${r.places}</td></tr>`).join('')}</tbody></table>
<p>${D.factures.filter(f => f.reste > 0).length} factures non soldées · <a href="javascript:WD.sub('D:ENVOYER_FACTURES')">Envoyer les factures en attente</a></p>`, modal];
    },
    Cavaliers: s => `<p>Recherche : <input type="text" name="A21" value="${esc(s.etat.filtres.recherche || '')}"> <input type="button" class="wbbtn" value="Rechercher" onclick="WD.sub('RECH')"></p>` + table('cavaliers', s, { fiche: c => 'CAV:' + c.id, actions: c => lienD('Supprimer', 'SUPPRIMER:' + c.id, `Voulez-vous vraiment supprimer ${c.prenom} ${c.nom} ?`) }),
    Clients: s => table('clients', s, { fiche: c => 'CLI:' + c.code, actions: c => lienD('Encaisser', 'ENCAISSER:' + c.code, 'Encaisser un règlement ?') }),
    Chevaux: s => table('chevaux', s, { fiche: c => 'CHE:' + c.id, actions: c => lienD('Supprimer', 'SUPPRIMER:' + c.id, `Voulez-vous vraiment supprimer ${c.nom} ?`) }) + `<p><input type="button" class="wbbtn" value="Importer depuis l'IFCE (SIRE)" onclick="WD.sub('D:IMPORT_IFCE')"></p>`,
    Planning: s => { const l = semaine(s.etat.semaine || 0); return `<p><input type="button" class="wbbtn" value="◄ Semaine précédente" onclick="WD.sub('SEM:-1')"> <b>Semaine du ${fr(l)} au ${fr(ajouterJours(l, 6))}</b> <input type="button" class="wbbtn" value="Semaine suivante ►" onclick="WD.sub('SEM:1')"></p>` + table('planning', s, { actions: x => lienD('Clôturer la reprise', 'CLOTURER:' + x.r.id, 'Clôturer la reprise et décompter les ' + D.unite + ' ?') }); },
    Forfaits: s => `<div class="titrepage" style="font-size:14px">Tarifs</div>` + table('catalogue', s, {}) + `<div class="titrepage" style="font-size:14px">Cartes en cours (${D.unite})</div>` + table('cartes', s, {}),
    Factures: s => filtreSaison(s) + `<p><input type="button" class="wbbtn" value="Envoyer les factures" onclick="WD.conf('Envoyer toutes les factures non envoyées ?','D:ENVOYER_FACTURES')"> <input type="button" class="wbbtn" value="Export comptable" onclick="WD.sub('E:compta')"></p>` + table('factures', s, { fiche: f => 'FAC:' + f.numero, actions: f => (f.reste > 0 ? lienD('Encaisser', 'ENCAISSER:' + f.numero, 'Encaisser ?') + ' ' : '') + `<a href="javascript:WD.sub('D:IMPRIMER:${f.numero}')">PDF</a>` }),
    Avoirs: s => table('avoirs', s, {}),
    Reglements: s => filtreSaison(s) + table('reglements', s, { actions: r => lienD('Supprimer', 'SUPPRIMER:' + r.recu, 'Supprimer ce règlement ?') }),
    Impayes: s => table('impayes', s, { actions: f => lienD('Relancer', 'RELANCER:' + f.numero, 'Envoyer une relance ?') + ' ' + lienD('Payer', 'PAYER:' + f.numero, 'Payer en ligne ?') }),
    Licences: s => `<p>Millésime : <select name="A22"><option>2027</option></select> <input type="button" class="wbbtn" value="Télétransmettre à la FFE" onclick="WD.conf('Envoyer les licences à la FFE ?','D:ENVOYER_FFE')"></p>` + table('licences', s, {}),
    Statistiques: s => {
      const mois = {}; for (const f of D.factures) { const m = f.date.slice(0, 7); mois[m] = mois[m] || { n: 0, ttc: 0, reg: 0 }; mois[m].n++; mois[m].ttc += f.total; }
      for (const r of D.reglements) { const m = r.date.slice(0, 7); if (mois[m]) mois[m].reg += r.montant; }
      return `<table class="wbtable"><thead><tr><th>Mois</th><th>Nb factures</th><th>Montant TTC</th><th>Encaissé</th></tr></thead><tbody>${Object.entries(mois).sort().map(([m, x]) => `<tr><td>${m.slice(5)}/${m.slice(0, 4)}</td><td>${x.n}</td><td>${euros(Math.round(x.ttc * 100) / 100)}</td><td>${euros(Math.round(x.reg * 100) / 100)}</td></tr>`).join('')}</tbody></table>
<p>Cavaliers actifs : ${D.cavaliers.length} · Équidés : ${D.chevaux.length}</p>`;
    },
    // variante 3 : la facturation est une seule page à onglets (postback à chaque onglet)
    Gestion: s => {
      const o = s.etat.onglet || 'Factures';
      const ong = ['Factures', 'Avoirs', 'Règlements', 'Relances'].map(t => `<span class="${t === o ? 'actif' : ''}" onclick="WD.sub('ONGLET:${t}')">${t}</span>`).join('');
      const corps = o === 'Avoirs' ? PAGES.Avoirs(s) : o === 'Règlements' ? PAGES.Reglements(s) : o === 'Relances' ? PAGES.Impayes(s) : PAGES.Factures(s);
      return `<div class="onglets">${ong}</div>` + corps;
    },
  };
  function popupFiche(s) {
    const f = s.etat.fiche; if (!f) return '';
    const [type, id] = [f.slice(0, 3), f.slice(4)];
    let titre = '', champs = [];
    if (type === 'CAV') { const c = D.cavaliers.find(x => String(x.id) === id); if (!c) return ''; titre = 'Fiche cavalier'; champs = [['Nom', c.nom], ['Prénom', c.prenom], ['Date de naissance', fr(c.naissance)], ['N° licence', c.licence], ['Compte client', c.client], ['Payeur', np(c.payeur)], ['Adresse', c.payeur.adresse], ['Code postal', c.payeur.cp], ['Ville', c.payeur.ville]]; }
    else if (type === 'CHE') { const c = D.chevaux.find(x => x.id === id); if (!c) return ''; titre = 'Fiche équidé'; champs = [['Nom', c.nom], ['SIRE', c.sire], ['UELN', c.ueln], ['Transpondeur', c.puce], ['Race', c.race], ['Robe', c.robe], ['Propriétaire', c.proprietaire ? np(c.proprietaire) : 'Club']]; }
    else if (type === 'CLI') { const c = D.clients.find(x => x.code === id); if (!c) return ''; titre = 'Compte client'; champs = [['Code', c.code], ['Nom', c.nom], ['Prénom', c.prenom], ['E-mail', c.email], ['Solde', euros(c.solde)]]; }
    else if (type === 'FAC') { const x = D.factures.find(y => y.numero === id); if (!x) return ''; titre = 'Facture ' + x.numero; champs = x.lignes.map(l => [l.libelle, euros(l.prix)]); }
    const ong = ['Identité', 'Famille', 'Licence', 'Factures', 'Soins'].map((t, i) => `<span class="${i === (s.etat.ongletFiche || 0) ? 'actif' : ''}" onclick="WD.sub('OF:${i}')">${t}</span>`).join('');
    return `<div class="wbpopup" id="POPUP_FICHE"><div class="titrepage">${esc(titre)}</div><div class="onglets">${ong}</div><table>${champs.map(([k, v]) => `<tr><th>${esc(k)} :</th><td>${esc(v)}</td></tr>`).join('')}</table>
<p><input type="button" class="wbbtn" value="Fermer" onclick="WD.sub('FERMER')"> <input type="button" class="wbbtn" value="Enregistrer" onclick="WD.sub('D:ENREGISTRER')"> <input type="button" class="wbbtn" value="Supprimer la fiche" onclick="WD.conf('Voulez-vous vraiment supprimer cette fiche ?','D:SUPPRIMER:${esc(id)}')"></p></div>`;
  }

  // ---------- espace cavalier ----------
  function MENU_CAV(s) { return [['Accueil', 'CAccueil'], ['Reprises', [['S\'inscrire à une reprise', 'CInscrire'], ['Mes reprises', 'CMesReprises']]], ['Gérer vos récupérations', 'CRecup'], ['Activités', 'CActivites'], ['Forfait', 'CForfait'], ['Cartes', 'CCartes'], ['Mon panier', 'CPanier'], ['Mes factures', 'CFactures'], ['Mes infos', 'CInfos'], ['Déconnexion', 'D:DECONNEXION']]; }
  const cavCourant = s => s.client.cavaliers.find(c => String(c.id) === String(s.etat.cav)) || s.client.cavaliers[0];
  const reprisesDe = c => { const out = []; for (const r of D.creneaux) if (r.inscrits.some(i => i.cavalier === c)) for (let w = -8; w <= 4; w++) { const d = ajouterJours(semaine(w), r.jour - 1); out.push({ r, d, cheval: r.inscrits.find(i => i.cavalier === c).cheval }); } return out.sort((a, b) => a.d.localeCompare(b.d)); };
  const PAGES_CAV = {
    CAccueil: s => { const c = cavCourant(s); return `<p>Cavalier concerné : <select name="A30" onchange="WD.sub('CAV:'+this.value)">${s.client.cavaliers.map(x => `<option value="${x.id}"${x === c ? ' selected' : ''}>${esc(x.prenom + ' ' + x.nom)}</option>`).join('')}</select></p><p>N° de licence : ${esc(c.licence || 'non licencié')}</p><p><a href="javascript:WD.sub('M:CInfos')">Mes infos</a></p>`; },
    CInscrire: s => `<table class="wbtable"><thead><tr><th>Date</th><th>Heure</th><th>Reprise</th><th>Niveau</th><th>Places restantes</th><th></th></tr></thead><tbody>${D.creneaux.slice(0, 12).map(r => `<tr><td>${fr(ajouterJours(semaine(1), r.jour - 1))}</td><td>${r.debut}</td><td>${esc(r.libelle)}</td><td>${esc(r.niveau)}</td><td>${r.places - r.inscrits.length}</td><td><input type="button" class="wbbtn" value="S'inscrire à la reprise" onclick="WD.sub('D:INSCRIRE:${r.id}')"></td></tr>`).join('')}</tbody></table>`,
    CMesReprises: s => { const c = cavCourant(s); const l = reprisesDe(c); const t = (x, futur) => `<table class="wbtable"><thead><tr><th>Date</th><th>Heure</th><th>Reprise</th><th>Moniteur</th><th>Cheval</th>${futur ? '<th></th>' : ''}</tr></thead><tbody>${x.map(y => `<tr><td>${fr(y.d)}</td><td>${y.r.debut}</td><td>${esc(y.r.libelle)}</td><td>${esc(y.r.moniteur)}</td><td>${esc(y.cheval.nom)}</td>${futur ? `<td><input type="button" class="wbbtn" value="Se désinscrire" onclick="WD.sub('D:DESINSCRIRE:${y.r.id}')"></td>` : ''}</tr>`).join('')}</tbody></table>`; return `<div style="display:flex;gap:20px"><div><h2>Reprises passées</h2>${t(l.filter(y => y.d < REF), false)}</div><div><h2>Reprises à venir</h2>${t(l.filter(y => y.d >= REF), true)}</div></div>`; },
    CRecup: () => `<p>Vous avez 2 bons de récupération.</p><input type="button" class="wbbtn" value="Utiliser mon bon" onclick="WD.sub('D:UTILISER_BON')">`,
    CActivites: () => `<table class="wbtable"><thead><tr><th>Activité</th><th>Date</th><th>Tarif</th><th></th></tr></thead><tbody><tr><td>Stage de Noël 3 jours</td><td>22/12/2026</td><td>185,00 €</td><td><input type="button" class="wbbtn" value="m'inscrire à cette activité" onclick="WD.sub('D:INSCRIRE:STG')"></td></tr></tbody></table>`,
    CForfait: () => `<p>Acheter un forfait</p><table class="wbtable"><thead><tr><th>Forfait</th><th>Prix</th><th></th></tr></thead><tbody>${D.catalogue.filter(a => a.type === 'Forfait').map(a => `<tr><td>${esc(a.libelle)}</td><td>${euros(a.prix)}</td><td><input type="button" class="wbbtn" value="M'inscrire" onclick="WD.sub('D:INSCRIRE:${a.code}')"></td></tr>`).join('')}</tbody></table>`,
    CCartes: s => { const c = cavCourant(s); const k = D.cartes.filter(x => x.cavalier === c); return `<p>Mes ${D.unite} : ${k.reduce((a, x) => a + x.restant, 0)} ${D.unite} (compte créditeur)</p><p>Acheter des ${D.unite}</p><table class="wbtable"><thead><tr><th>Carte</th><th>Prix</th><th></th></tr></thead><tbody>${D.catalogue.filter(a => a.type === 'Carte').map(a => `<tr><td>${esc(a.libelle)}</td><td>${euros(a.prix)}</td><td><input type="button" class="wbbtn" value="Ajouter au panier" onclick="WD.sub('D:PANIER:${a.code}')"></td></tr>`).join('')}</tbody></table>`; },
    CPanier: () => `<p>Votre panier est vide.</p><p><label><input type="checkbox" name="A40"> Accepter les conditions générales de vente et les conditions de la licence FFE</label></p><p>Choisir mon mode de paiement : <input type="button" class="wbbtn" value="Je paye comptant" onclick="WD.sub('D:PAYER')"> <input type="button" class="wbbtn" value="Continuer vers le serveur sécurisé de la banque" onclick="WD.sub('D:BANQUE')"></p>`,
    CFactures: s => { const f = D.factures.filter(x => x.client === s.client); const du = f.reduce((a, x) => a + x.reste, 0); return `<table class="wbtable"><thead><tr><th>N° facture</th><th>Date</th><th>Montant TTC</th><th>Réglé</th><th>Reste à payer</th><th>État</th></tr></thead><tbody>${f.map(x => `<tr><td>${x.numero}</td><td>${fr(x.date)}</td><td>${euros(x.total)}</td><td>${euros(x.regle)}</td><td>${euros(x.reste)}</td><td>${x.etat}</td></tr>`).join('')}</tbody></table><p>Total dû : ${euros(Math.round(du * 100) / 100)} <input type="button" class="wbbtn" value="Continuer" onclick="WD.sub('D:PAYER')"></p>`; },
    CInfos: s => { const c = cavCourant(s), p = s.client; const ch = (l, n, v) => `<tr><td><label for="${n}">${l}</label></td><td><input type="text" id="${n}" name="${n}" value="${esc(v)}"></td></tr>`; return `<table>${ch('Nom', 'A50', c.nom)}${ch('Prénom', 'A51', c.prenom)}${ch('Date de naissance', 'A52', fr(c.naissance))}${ch('N° de licence', 'A53', c.licence)}${ch('Adresse', 'A54', p.adresse)}${ch('Code postal', 'A55', p.cp)}${ch('Ville', 'A56', p.ville)}${ch('Téléphone', 'A57', c.portable || p.portable)}${ch('E-mail', 'A58', c.email || p.email)}</table><input type="button" class="wbbtn" value="Enregistrer" onclick="WD.sub('D:ENREGISTRER')">`; },
  };

  // ---------- exports ----------
  function exporter(nom, s) {
    if (nom === 'compta') return exportCompta();
    const cols = colonnes(nom), lignes = liste(nom, s);
    const f = { nom: TITRES[nom[0].toUpperCase() + nom.slice(1)] || nom, titre: `${TITRES[nom[0].toUpperCase() + nom.slice(1)] || nom} — ${CLUB.nom}`, sousTitre: `Édité le ${fr(REF)}`, colonnes: cols.map(c => ({ titre: c[0], sorte: c[1] })), lignes: lignes.map(x => cols.map(c => c[2](x))) };
    return { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', nomFichier: `${nom}.xlsx`, corps: classeur([f]) };
  }
  function exportCompta(debut = '2026-09-01', fin = '2026-11-30') {
    const l = ['Code journal;Date;N° pièce;N° compte;Compte auxiliaire;Nom du tiers;Libellé;Débit;Crédit;Lettrage'];
    let lettre = 0; const lettrage = () => { const n = lettre++; return String.fromCharCode(65 + Math.floor(n / 26) % 26) + String.fromCharCode(65 + n % 26); };
    const m = n => n.toFixed(2).replace('.', ',');
    for (const f of D.factures.filter(x => x.date >= debut && x.date <= fin)) {
      const d = fr(f.date), lib = `${f.type === 'Avoir' ? 'Avoir' : 'Facture'} ${f.numero} ${np(f.client)}`;
      const ht = Math.round(f.lignes.reduce((a, x) => a + Math.round(x.prix / (1 + (x.tva || 0) / 100) * 100) / 100, 0) * 100) / 100, tva = Math.round((f.total - ht) * 100) / 100;
      const let_ = f.type !== 'Avoir' && f.reste <= 0 ? lettrage() : '';
      const deb = (c, aux, v, lt = '') => l.push(['VT', d, f.numero, c, aux, aux ? np(f.client) : '', lib, v >= 0 ? m(v) : '', v < 0 ? m(-v) : '', lt].join(';'));
      deb('411000', f.client.code, f.total, let_); deb('706000', '', -ht); if (tva) deb('445710', '', -tva);
    }
    for (const r of D.reglements.filter(x => x.date >= debut && x.date <= fin)) {
      const d = fr(r.date), lib = `Règlement ${r.mode} ${np(r.client)} ${r.facture}`; const j = r.mode === 'Espèces' ? 'CA' : 'BQ';
      l.push([j, d, r.recu, j === 'CA' ? '530000' : '512000', '', '', lib, m(r.montant), '', ''].join(';'));
      l.push([j, d, r.recu, '411000', r.client.code, np(r.client), lib, '', m(r.montant), ''].join(';'));
    }
    return { type: 'text/csv; charset=windows-1252', nomFichier: `export-compta-${debut}-${fin}.csv`, corps: versAnsi(l.join('\r\n') + '\r\n') };
  }

  // ---------- serveur ----------
  const corpsDe = req => new Promise(r => { const b = []; req.on('data', d => b.push(d)); req.on('end', () => r(new URLSearchParams(Buffer.concat(b).toString('utf8')))); });
  const attendre = () => new Promise(r => setTimeout(r, opt.delai[0] + Math.random() * (opt.delai[1] - opt.delai[0])));
  const cookieDe = req => Object.fromEntries((req.headers.cookie || '').split(/;\s*/).filter(Boolean).map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; }));
  const NOM_COOKIE = 'AWP_CSESSION_' + opt.code;
  const html = (res, h, code = 200, entetes = {}) => { res.writeHead(code, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...entetes }); res.end(h); };

  function ouvrirSession(res, role, client = null) {
    const ctx = `${crypto.randomInt(1000, 9999)}-${crypto.randomInt(2, 9)}-${crypto.randomBytes(6).toString('base64url')}`;
    const s = { ctx, cookie: crypto.randomBytes(16).toString('hex'), role, client, vu: Date.now(), sync: 0, message: '', etat: { page: role === 'cav' ? 'CAccueil' : 'Accueil', pages: {}, filtres: {}, modal: role === 'bo', fiche: null } };
    sessions.set(ctx, s);
    res.writeHead(302, { location: `${awp(ctx)}/PAGE_${s.etat.page}/SYNC_1`, 'set-cookie': `${NOM_COOKIE}=${s.cookie}; Path=${base}; HttpOnly; SameSite=Lax`, 'cache-control': 'no-store' }); res.end();
  }
  function rendre(s) {
    const pg = s.etat.page;
    if (s.role === 'cav') { const f = PAGES_CAV[pg] || PAGES_CAV.CAccueil; return pageHTML(s, { CAccueil: 'Accueil', CInscrire: 'S\'inscrire à une reprise', CMesReprises: 'Mes reprises', CRecup: 'Gérer vos récupérations', CActivites: 'Activités', CForfait: 'Forfait', CCartes: 'Cartes', CPanier: 'Mon panier', CFactures: 'Mes factures', CInfos: 'Mes infos' }[pg] || 'Accueil', f(s)); }
    const r = (PAGES[pg] || PAGES.Accueil)(s);
    const [contenu, modal] = Array.isArray(r) ? r : [r, ''];
    return pageHTML(s, TITRES[pg] || 'Accueil', contenu, { popup: modal + popupFiche(s) });
  }
  function agir(s, a) {
    s.message = '';
    const [k, v, w] = a.split(':');
    if (k === 'M') { const p = v; if ((s.role === 'cav' ? PAGES_CAV : PAGES)[p]) { s.etat = { ...s.etat, page: p, pages: {}, fiche: null, semaine: 0, onglet: null, modal: false }; } return; }
    if (k === 'T') { s.etat.pages[v] = Math.max(1, +w || 1); return; }
    if (k === 'SEM') { s.etat.semaine = (s.etat.semaine || 0) + (+v || 0); s.etat.pages.planning = 1; return; }
    if (k === 'SAISON') { s.etat.filtres.saison = ['2025', '2026', 'toutes'].includes(v) ? v : '2026'; s.etat.pages = {}; return; }
    if (k === 'ONGLET') { s.etat.onglet = v; s.etat.pages = {}; return; }
    if (k === 'F') { s.etat.fiche = v + ':' + w; s.etat.ongletFiche = 0; return; }
    if (k === 'OF') { s.etat.ongletFiche = +v || 0; return; }
    if (k === 'FERMER') { s.etat.fiche = null; s.etat.modal = false; return; }
    if (k === 'CAV') { s.etat.cav = v; return; }
    if (k === 'D') { s.message = 'Opération effectuée.'; s.etat.modal = false; if (v === 'DECONNEXION') sessions.delete(s.ctx); return; }
  }

  const serveur = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    try {
      // routes d'essai
      if (u.pathname === '/__essai/totaux') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ variante: V, unite: D.unite, code: opt.code, ...totaux(D, u.searchParams.get('compte')), compte_cavalier: { identifiant: compteCavalier.email, code: compteCavalier.code, cavalier_affiche: compteCavalier.cavaliers[0].prenom } })); }
      if (u.pathname === '/__essai/journal') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify(journal)); }
      if (u.pathname === '/__essai/raz' && req.method === 'POST') { journal.length = 0; res.writeHead(200); return res.end('ok'); }
      if (u.pathname === '/favicon.ico') { res.writeHead(404); return res.end(); }
      const enBase = u.pathname.toUpperCase().startsWith(base.toUpperCase());
      if (!enBase) { noter(req.method, u.pathname); return html(res, '<!DOCTYPE html><title>Kavalog</title><p>Site inconnu.</p>', 404); }
      await attendre();
      const reste = u.pathname.slice(base.length);
      // page de connexion
      if (reste === '' || /^PAGE_Connexion/i.test(reste)) { noter(req.method, u.pathname); return html(res, pageConnexion()); }
      if (/CONNECT\/PAGE_Connexion$/.test(reste) && req.method === 'POST') {
        const f = await corpsDe(req); const a = f.get('WD_ACTION_') || '';
        noter('POST', u.pathname, a);
        if (a === 'D:MDP_OUBLIE') return html(res, pageConnexion('Un mot de passe provisoire vous a été envoyé par e-mail.'));
        if (a !== 'BTN:A4') return html(res, pageConnexion());            // formulaire envoyé sans le bouton : WebDev ne fait rien
        const id = (f.get('A1') || '').trim().toLowerCase(), mdp = f.get('A2') || '';
        if (id === 'secretariat' && mdp === MOTS.bo) return ouvrirSession(res, 'bo');
        const cl = D.clients.find(c => c.email === id);
        if (cl && mdp === MOTS.cav) return ouvrirSession(res, 'cav', cl);
        return html(res, pageConnexion('Identifiant ou mot de passe incorrect.'));
      }
      const m = reste.match(/^WD300AWP\/WD300Awp\.exe\/CTX_([^/]+)\/PAGE_(\w+)(?:\/SYNC_(\d+))?/);
      if (!m) { noter(req.method, u.pathname); return html(res, pageConnexion(), 404); }
      const s = sessions.get(m[1]);
      const ck = cookieDe(req)[NOM_COOKIE];
      if (!s || s.cookie !== ck || Date.now() - s.vu > opt.expirationMin * 60e3) { noter(req.method, u.pathname, 'EXPIREE'); if (s) sessions.delete(s.ctx); return html(res, pageConnexion('', true)); }
      s.vu = Date.now();
      if (req.method === 'POST') {
        const f = await corpsDe(req); const a = f.get('WD_ACTION_') || '';
        noter('POST', u.pathname, a, s);
        if (a.startsWith('E:')) { const e = exporter(a.slice(2), s); res.writeHead(200, { 'content-type': e.type, 'content-disposition': `attachment; filename="${e.nomFichier}"` }); return res.end(e.corps); }
        if (f.get('A21') !== null && s.role === 'bo') s.etat.filtres.recherche = f.get('A21') || '';
        agir(s, a);
        if (!sessions.has(s.ctx)) return html(res, pageConnexion('Vous êtes déconnecté.'));
        if (f.get('WD_AJAX_') === '1') {
          const nom = a.split(':')[1]; const h = table(nom, s);
          const tb = /<tbody>([\s\S]*)<\/tbody>/.exec(h)[1], pg = /_PAGER">([\s\S]*?)<\/div><\/div>$/.exec(h)?.[1] || '';
          res.writeHead(200, { 'content-type': 'text/xml; charset=utf-8' }); return res.end(`<?xml version="1.0" encoding="UTF-8"?><WDAJAX><TBODY><![CDATA[${tb}]]></TBODY><PAGER><![CDATA[${pg}]]></PAGER></WDAJAX>`);
        }
        return html(res, rendre(s));
      }
      // GET d'une adresse de contexte : WebDev réaffiche la page nommée dans l'adresse (état remis à zéro)
      noter('GET', u.pathname, '', s);
      const p = m[2];
      if ((s.role === 'cav' ? PAGES_CAV : PAGES)[p] && p !== s.etat.page) s.etat = { ...s.etat, page: p, pages: {}, fiche: null, semaine: 0, onglet: null };
      else s.etat.fiche = null;
      return html(res, rendre(s));
    } catch (e) { res.writeHead(500); res.end('Erreur : ' + e.message); }
  });
  return { serveur, D, journal, sessions, options: opt, totaux: c => totaux(D, c), compteCavalier, exporter: (nom, s) => exporter(nom, s || { etat: { filtres: { saison: 'toutes' }, pages: {} }, role: 'bo' }), exportCompta, colonnes, MOTS };
}

export function demarrer(o = {}) {
  const k = creerServeur(o);
  return new Promise(r => k.serveur.listen(k.options.port, () => r(k)));
}

const lancePar = process.argv[1] && new URL(import.meta.url).pathname === process.argv[1];
if (lancePar) {
  const a = process.argv.slice(2); const val = (n, d) => { const i = a.indexOf('--' + n); return i >= 0 ? a[i + 1] : d; };
  const delai = String(val('delai', '200-1200')).split('-').map(Number);
  demarrer({ port: +val('port', process.env.PORT || 4810), variante: +val('variante', 1), unite: val('unite', 'FERS'), code: val('code', CLUB.code), delai: [delai[0], delai[1] ?? delai[0]], expirationMin: +val('expiration', 15), journal: a.includes('--journal') || !!process.env.JOURNAL_ACCES })
    .then(k => console.log(`Faux Kavalog (variante ${k.options.variante}, ${k.D.unite}) : http://localhost:${k.options.port}/${k.options.code}/  · secrétariat : secretariat / ${k.MOTS.bo} · cavalier : ${k.compteCavalier.email} / ${k.MOTS.cav}`));
}
export { ESSAI, catalogue };
