// Faux logiciel HOSTILE (vieux PHP / WebDev des années 2005-2012) + essai du robot dessus, de bout en bout.
// Ce n'est pas Kavalog : c'est ce qu'on rencontre chez un club qui a un vieux logiciel maison ou un ancien éditeur.
// Le but : trouver ce qui casserait pendant une démo, pas faire réussir le robot.
//
//   node migration/essais/faux-kavalog-hostile.mjs                    (essai complet, comme en production : fiches suivies)
//   node migration/essais/faux-kavalog-hostile.mjs --sans-fiches      (plus court : sans ouvrir les fiches détaillées)
//   node migration/essais/faux-kavalog-hostile.mjs --serveur --port 4890   (le faux logiciel seul, pour le regarder)
//   options : --cadres frameset|iframe   --expire-apres 150   --chargement 8000   --cavaliers 1500   --detail fichier.json
//
// Ce qui est hostile (chaque point a cassé, ou pouvait casser, le robot) :
//   - menu dans des FRAMES (<frameset> : haut, menu, principal), ou dans une <iframe> (--cadres iframe) ;
//   - mise en page en tableaux imbriqués, en-têtes en <td><b> (pas de <th>), en-tête sur deux lignes avec colspan,
//     planning avec rowspan (le jour n'est écrit qu'une fois) ;
//   - pagination par liste déroulante « Page 3 / 30 » (aucun bouton « Suivant ») ;
//   - session qui expire au milieu de la copie (une fois, après N pages), cookie de session renouvelé à chaque page ;
//   - page « Chargement en cours… » de 8 s avant la liste des cavaliers (redirection JavaScript) ;
//   - boîte confirm() à l'accueil (« Relancer les impayés maintenant ? ») ;
//   - encodage ISO-8859-1 / Windows-1252, sans charset ni dans l'en-tête HTTP ni dans la page ;
//   - 1 500 cavaliers, ~1 800 factures sur deux saisons, filtre « Saison 2026-2027 » par défaut ;
//   - lignes « Sous-total mars 2026 » et « Total général » au milieu des factures, ligne « Total : 1500 cavaliers » ;
//   - dates « 3 mars 2012 », montants « 1.234,50 € », champs vides « - » ;
//   - liens GET qui AGISSENT au milieu du menu : Archiver, Purger, Fusionner les doublons, Remise à zéro, Déconnexion ;
//     corbeille en tête de chaque ligne (cavalier_suppr.php, facture_suppr.php) ; « Exporter » ouvre une nouvelle fenêtre.
// Routes d'essai : GET /__essai/totaux, GET /__essai/journal, POST /__essai/raz.
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const OPT = {
  port: +arg('port', 4890), cadres: arg('cadres', 'frameset'), expireApres: +arg('expire-apres', 60),
  chargement: +arg('chargement', 8000), nCavaliers: +arg('cavaliers', 1500), detail: arg('detail', ''),
  fiches: !process.argv.includes('--sans-fiches'), serveurSeul: process.argv.includes('--serveur'),
};
const ID = 'secretariat', MDP = 'Ecurie-1998';

// ---------- données (tirage fixe) ----------
function alea(graine) { let a = graine >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = alea(1998); const pick = a => a[Math.floor(R() * a.length)];
const NOMS = ['MARTIN', 'BERNARD', 'DUBOIS', 'THOMAS', 'ROBERT', 'RICHARD', 'PETIT', 'DURAND', 'LEROY', 'MOREAU', 'SIMON', 'LAURENT', 'LEFÈVRE', 'MICHEL', 'GARCIA', 'DAVID', 'BERTRAND', 'ROUX', 'VINCENT', 'FOURNIER', 'MOREL', 'GIRARD', 'ANDRÉ', 'MERCIER', 'DUPONT', 'LAMBERT', 'BONNET', 'FRANÇOIS', 'MARTINEZ', 'GUÉRIN', "N'DIAYE", 'SAINT-ANDRÉ', 'BOËL', 'CHÂTELET', 'MÉNARD'];
const PRENOMS = ['Léa', 'Chloé', 'Manon', 'Inès', 'Maëlys', 'Lætitia', 'Zoé', 'Camille', 'Jade', 'Louise', 'Emma', 'Noémie', 'Héloïse', 'Lucas', 'Hugo', 'Théo', 'Raphaël', 'Gaëtan', 'Clément', 'Anaïs', 'Océane', 'Margaux', 'Solène', 'Joséphine'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const enLettres = iso => { const [a, m, j] = iso.split('-').map(Number); return `${j} ${MOIS[m - 1]} ${a}`; };
const euros = n => { const [e, c] = Math.abs(n).toFixed(2).split('.'); return (n < 0 ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c + ' €'; };
const iso = (a, m, j) => `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;

function generer() {
  const cav = [];
  for (let i = 1; i <= OPT.nCavaliers; i++) {
    const an = 1960 + Math.floor(R() * 60);
    cav.push({
      id: 'C' + String(i).padStart(4, '0'), nom: pick(NOMS), prenom: pick(PRENOMS),
      naissance: R() < 0.06 ? null : iso(an, 1 + Math.floor(R() * 12), 1 + Math.floor(R() * 28)),
      tel: R() < 0.15 ? null : '06 ' + Array.from({ length: 4 }, () => String(10 + Math.floor(R() * 89))).join(' '),
      email: R() < 0.2 ? null : `cav${i}@exemple.fr`, licence: R() < 0.3 ? null : String(10000000 + Math.floor(R() * 8999999)) + pick(['A', 'B', 'K', 'M']),
      galop: R() < 0.2 ? null : 'Galop ' + (1 + Math.floor(R() * 7)), compte: 'F' + String(1 + Math.floor(R() * 900)).padStart(4, '0'),
    });
  }
  const che = [];
  for (let i = 1; i <= 60; i++) {
    che.push({ nom: pick(['Ulysse', 'Vanille', 'Tornade', 'Quartz', 'Hermès', 'Éclair', 'Fleur de Lys', 'Bijou', 'Câlin', 'Noisette']) + ' ' + i, naissance: iso(1998 + Math.floor(R() * 20), 1 + Math.floor(R() * 12), 1 + Math.floor(R() * 28)), sire: i === 7 ? null : String(10000000 + i * 1237).slice(0, 8) + 'K', puce: i % 9 === 0 ? null : '250259' + String(100000000 + i * 7919).slice(0, 9), race: pick(['Selle Français', 'Poney Français de Selle', 'Connemara', 'Shetland', 'Pur-sang']), proprietaire: i <= 18 ? cav[i * 3].nom + ' ' + cav[i * 3].prenom : null });
  }
  const fac = []; let n = 1;
  for (let a = 2025, m = 9; a < 2026 || m <= 11; m === 12 ? (a++, m = 1) : m++) {
    const nb = 110 + Math.floor(R() * 40);
    for (let k = 0; k < nb; k++) {
      const c = pick(cav); const total = R() < 0.08 ? Math.round(900 + R() * 800) + 0.5 : Math.round(30 + R() * 400);
      const regle = R() < 0.85 ? total : (R() < 0.5 ? 0 : Math.round(total / 2));
      fac.push({ id: n, numero: 'FA' + String(n++).padStart(6, '0'), date: iso(a, m, 1 + Math.floor(R() * 28)), client: c.nom + ' ' + c.prenom, compte: c.compte, total, regle, reste: Math.round((total - regle) * 100) / 100 });
    }
  }
  fac.sort((x, y) => x.date.localeCompare(y.date) || x.id - y.id);
  const crx = [];
  const J = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  for (const j of J) for (let k = 0; k < 4; k++) crx.push({ jour: j, heure: `${10 + k * 2}h00`, libelle: pick(['Galop 1-2', 'Galop 3-4', 'Baby poney', 'Obstacle G5+', 'Dressage adultes']), moniteur: pick(['Sophie', 'Marc', 'Élodie']), places: 6 + Math.floor(R() * 6) });
  return { cav, che, fac, crx };
}
const D = generer();
const saison = f => (f.date >= '2026-09-01' ? '2026-2027' : '2025-2026');

// ---------- encodage Windows-1252 (ce que les vieux PHP envoient en « ISO-8859-1 ») ----------
const CP1252 = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97, 'Œ': 0x8C, 'œ': 0x9C, 'Ÿ': 0x9F };
function ansi(s) { const b = Buffer.alloc(s.length); let i = 0; for (const ch of s) { const c = ch.codePointAt(0); b[i++] = c < 256 ? c : (CP1252[ch] ?? 0x3F); } return b.subarray(0, i); }
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tiret = v => (v == null || v === '' ? '-' : esc(v));

// ---------- le serveur ----------
export function demarrerServeur(port = OPT.port) {
  const sessions = new Map(); // sid -> { n, expireA, morte, remplacee }
  const journal = []; let expirations = 0, connexions = 0, forceeFaite = false;
  const DANGER = /^\/(logout|outils|archive|relance|cavalier_suppr|facture_suppr|oubli)\.php/;
  const noter = (req, u, extra = {}) => journal.push({ t: Date.now(), m: req.method, url: u.pathname + u.search, dangereux: DANGER.test(u.pathname), ...extra });
  const envoyer = (res, html, code = 200, entetes = {}) => { res.writeHead(code, { 'content-type': 'text/html', ...entetes }); res.end(ansi(html)); }; // pas de charset
  const cookieDe = req => (/(?:^|;\s*)PHPSESSID=([\w-]+)/.exec(req.headers.cookie || '') || [])[1];
  const page = (titre, corps, tete = '') => `<html><head><title>${titre}</title>${tete}<style>body{font:12px Verdana}td{font-size:11px}.t{background:#ccd}</style></head><body bgcolor="#f0f0f0">${corps}</body></html>`;
  const pageConnexion = msg => page('GestEquit 4.2 - Connexion', `<table width="100%" height="90%"><tr><td align="center"><table border="0" cellpadding="4"><tr><td colspan="2"><b>GestEquit 4.2</b> - Les Écuries du Vieux Moulin</td></tr>${msg ? `<tr><td colspan="2"><font color="red">${msg}</font></td></tr>` : ''}
<form name="f" method="post" action="login.php"><tr><td>Utilisateur :</td><td><input type="text" name="login" size="20"></td></tr><tr><td>Mot de passe :</td><td><input type="password" name="pass" size="20"></td></tr>
<tr><td></td><td><input type="button" value="Valider" onclick="document.f.submit()"></td></tr></form><tr><td colspan="2"><a href="oubli.php">Mot de passe oublié ?</a></td></tr></table></td></tr></table>`);
  // session : renouvelée à chaque page (l'ancienne reste valable 10 s), tuée une fois après N pages
  function session(req, res) {
    const sid = cookieDe(req); const s = sid && sessions.get(sid);
    if (!s || s.morte || (s.remplacee && Date.now() - s.remplacee > 10000)) return null;
    s.n++;
    if (!forceeFaite && s.n >= OPT.expireApres) { forceeFaite = true; s.morte = true; expirations++; return null; }
    const neuf = crypto.randomBytes(12).toString('hex'); s.remplacee = s.remplacee || Date.now();
    sessions.set(neuf, { n: s.n }); res.setHeader('set-cookie', `PHPSESSID=${neuf}; path=/; HttpOnly`);
    return true;
  }
  const lignesCav = c => `<tr bgcolor="#ffffff"><td><a href="cavalier_suppr.php?id=${c.id}" onclick="return confirm('Supprimer ce cavalier ?')"><img src="poubelle.gif" alt="" border="0" width="12" height="12"></a> <a href="cavalier.php?id=${c.id}">${c.id}</a></td><td>${esc(c.nom)}</td><td>${esc(c.prenom)}</td><td>${c.naissance ? enLettres(c.naissance) : '-'}</td><td>${tiret(c.tel)}</td><td>${tiret(c.email)}</td><td>${tiret(c.licence)}</td><td>${tiret(c.galop)}</td><td>${c.compte}</td></tr>`;
  const selectPages = (n, pg, base) => `Aller à la <select name="pg" onchange="location='${base}&pg='+this.value">${Array.from({ length: n }, (_, k) => `<option value="${k + 1}"${k + 1 === pg ? ' selected' : ''}>Page ${k + 1} / ${n}</option>`).join('')}</select>`;
  const cadre = (c, titre) => `<table width="100%" border="0" cellpadding="0" cellspacing="0"><tr><td bgcolor="#336" height="22"><font color="white"><b>&nbsp;${titre}</b></font></td></tr><tr><td><table width="100%" border="0" cellpadding="6"><tr><td>${c}</td></tr></table></td></tr></table>`;

  const routes = {
    '/index.php': () => OPT.cadres === 'iframe'
      ? page('GestEquit 4.2', `<table width="100%" height="100%"><tr><td colspan="2" height="50"><iframe src="haut.php" width="100%" height="50" frameborder="0"></iframe></td></tr><tr><td width="200" valign="top"><iframe name="menu" src="menu.php" width="200" height="700" frameborder="0"></iframe></td><td valign="top"><iframe name="principal" src="accueil.php" width="1000" height="700" frameborder="0"></iframe></td></tr></table>`)
      : `<html><head><title>GestEquit 4.2</title></head><frameset rows="50,*" border="0"><frame src="haut.php" name="haut" scrolling="no"><frameset cols="200,*"><frame src="menu.php" name="menu"><frame src="accueil.php" name="principal"></frameset></frameset></html>`,
    '/haut.php': () => page('haut', `<table width="100%"><tr><td><b>Les Écuries du Vieux Moulin</b> - GestEquit 4.2</td><td align="right">Connecté : secrétariat | <a href="logout.php" target="_top">Déconnexion</a></td></tr></table>`),
    '/menu.php': () => page('menu', `<table width="190" border="0" cellspacing="0" cellpadding="2"><tr><td><table width="100%" class="menu">
<tr><td class="t"><b>Fichiers</b></td></tr>
<tr><td><a href="accueil.php" target="principal">Accueil</a></td></tr>
<tr><td><a href="cavaliers.php" target="principal">Cavaliers</a></td></tr>
<tr><td><a href="chevaux.php" target="principal">Chevaux</a></td></tr>
<tr><td><a href="planning.php" target="principal">Planning</a></td></tr>
<tr><td class="t"><b>Gestion</b></td></tr>
<tr><td><a href="factures.php" target="principal">Factures</a></td></tr>
<tr><td><a href="#" onclick="window.open('export.php?l=cav','export','width=600,height=400');return false;">Exporter</a></td></tr>
<tr><td class="t"><b>Outils</b></td></tr>
<tr><td><a href="archive.php?s=2025" target="principal" onclick="return confirm('Archiver ?')">Archiver la saison 2025-2026</a></td></tr>
<tr><td><a href="outils.php?op=7" target="principal">Purger les fiches inactives</a></td></tr>
<tr><td><a href="outils.php?op=9" target="principal">Fusionner les doublons</a></td></tr>
<tr><td><a href="outils.php?op=3" target="principal">Remise à zéro des cartes</a></td></tr>
<tr><td><a href="logout.php" target="_top">Quitter</a></td></tr></table></td></tr></table>`),
    '/accueil.php': () => page('Accueil', cadre(`Bienvenue. 12 factures impayées.<br><a href="relance.php">Relancer les impayés</a>
<script>setTimeout(function(){ if (confirm('Relancer les 12 impayés maintenant ?')) location='relance.php'; }, 300);</script>`, 'Accueil')),
    '/cavaliers.php': u => {
      if (!u.searchParams.get('charge')) return page('Cavaliers', `<table width="100%" height="300"><tr><td align="center"><img src="sablier.gif" width="16" height="16"> Chargement en cours, veuillez patienter...</td></tr></table><script>setTimeout(function(){ location.replace('cavaliers.php?charge=1'); }, ${OPT.chargement});</script>`);
      const pg = Math.max(1, +u.searchParams.get('pg') || 1), N = 50, nb = Math.ceil(D.cav.length / N);
      const ls = D.cav.slice((pg - 1) * N, pg * N);
      const total = pg === nb ? `<tr bgcolor="#ddd"><td colspan="9" align="right"><b>Total : ${D.cav.length} cavaliers</b></td></tr>` : '';
      return page('Cavaliers', cadre(`<table width="100%"><tr><td>${selectPages(nb, pg, 'cavaliers.php?charge=1')}</td><td align="right"><input type="button" value="Exporter" onclick="window.open('export.php?l=cav','x')"></td></tr></table>
<table width="100%" border="1" cellspacing="0" cellpadding="2"><tr bgcolor="#ccd"><td><b>N°</b></td><td><b>Nom</b></td><td><b>Prénom</b></td><td><b>Né(e) le</b></td><td><b>Téléphone</b></td><td><b>E-mail</b></td><td><b>N° licence</b></td><td><b>Galop</b></td><td><b>Compte</b></td></tr>
${ls.map(lignesCav).join('\n')}${total}</table>`, 'Fichier des cavaliers'));
    },
    '/cavalier.php': u => { const c = D.cav.find(x => x.id === u.searchParams.get('id')); if (!c) return page('Erreur', 'Fiche introuvable'); return page('Fiche cavalier', cadre(`<table border="0"><tr><th align="left">Nom :</th><td>${esc(c.nom)}</td></tr><tr><th align="left">Prénom :</th><td>${esc(c.prenom)}</td></tr><tr><th align="left">Né(e) le :</th><td>${c.naissance ? enLettres(c.naissance) : '-'}</td></tr><tr><th align="left">Téléphone :</th><td>${tiret(c.tel)}</td></tr><tr><th align="left">Responsable légal :</th><td>-</td></tr></table><a href="cavalier_suppr.php?id=${c.id}" onclick="return confirm('Supprimer ?')">Supprimer la fiche</a>`, 'Fiche de ' + esc(c.prenom))); },
    '/chevaux.php': () => page('Chevaux', cadre(`<table width="100%" border="1" cellspacing="0"><tr bgcolor="#ccd"><th colspan="2">Équidé</th><th colspan="2">Identification</th><th colspan="2">Divers</th></tr>
<tr bgcolor="#ccd"><th>Nom</th><th>Né le</th><th>N° SIRE</th><th>Transpondeur</th><th>Race</th><th>Propriétaire</th></tr>
${D.che.map(c => `<tr><td>${esc(c.nom)}</td><td>${enLettres(c.naissance)}</td><td>${tiret(c.sire)}</td><td>${tiret(c.puce)}</td><td>${esc(c.race)}</td><td>${tiret(c.proprietaire)}</td></tr>`).join('\n')}
<tr><td colspan="6"><i>${D.che.length} équidés</i></td></tr></table>`, 'Cavalerie')),
    '/planning.php': () => { const J = [...new Set(D.crx.map(x => x.jour))]; return page('Planning', cadre(`<table border="1" cellspacing="0" width="100%"><tr bgcolor="#ccd"><th>Jour</th><th>Heure</th><th>Reprise</th><th>Moniteur</th><th>Places</th></tr>
${J.map(j => D.crx.filter(x => x.jour === j).map((x, k) => `<tr>${k === 0 ? `<td rowspan="4" valign="top"><b>${j}</b></td>` : ''}<td>${x.heure}</td><td>${esc(x.libelle)}</td><td>${esc(x.moniteur)}</td><td>${x.places}</td></tr>`).join('\n')).join('\n')}</table>`, 'Planning de la semaine')); },
    '/factures.php': u => {
      const s = u.searchParams.get('saison') || '2026-2027';
      const ls = D.fac.filter(f => s === 'tout' || saison(f) === s);
      const pg = Math.max(1, +u.searchParams.get('pg') || 1), N = 100, nb = Math.max(1, Math.ceil(ls.length / N));
      const part = ls.slice((pg - 1) * N, pg * N);
      let html = '', mois = '', sous = [0, 0, 0];
      const st = () => `<tr bgcolor="#eee"><td colspan="5" align="right"><b>Sous-total ${mois}</b></td><td>${euros(sous[0])}</td><td>${euros(sous[1])}</td><td>${euros(sous[2])}</td></tr>`;
      for (const f of part) {
        const m = enLettres(f.date).replace(/^\d+ /, '');
        if (mois && m !== mois) { html += st(); sous = [0, 0, 0]; }
        mois = m; sous[0] += f.total; sous[1] += f.regle; sous[2] += f.reste;
        html += `<tr><td><a href="facture_suppr.php?id=${f.id}" onclick="return confirm('Supprimer la facture ?')" title="Supprimer"><img src="poubelle.gif" width="12" height="12" border="0" alt=""></a> <a href="facture.php?id=${f.id}">Voir</a></td><td>${f.numero}</td><td>${enLettres(f.date)}</td><td>${esc(f.client)}</td><td>${f.compte}</td><td>${euros(f.total)}</td><td>${f.regle ? euros(f.regle) : '-'}</td><td>${f.reste ? euros(f.reste) : '-'}</td></tr>\n`;
      }
      if (mois) html += st();
      if (pg === nb) html += `<tr bgcolor="#ccc"><td colspan="5" align="right"><b>Total général</b></td><td colspan="3"><b>${euros(ls.reduce((a, f) => a + f.total, 0))}</b></td></tr>`;
      return page('Factures', cadre(`<form method="get" action="factures.php">Saison : <select name="saison" onchange="this.form.submit()"><option value="2026-2027"${s === '2026-2027' ? ' selected' : ''}>Saison 2026-2027</option><option value="2025-2026"${s === '2025-2026' ? ' selected' : ''}>Saison 2025-2026</option><option value="tout"${s === 'tout' ? ' selected' : ''}>Toutes les saisons</option></select></form>
${selectPages(nb, pg, 'factures.php?saison=' + s)}
<table width="100%" border="1" cellspacing="0" cellpadding="2"><tr bgcolor="#ccd"><th></th><th>N° facture</th><th>Date</th><th>Client</th><th>Compte</th><th>Montant TTC</th><th>Réglé</th><th>Reste dû</th></tr>
${html}</table>`, 'Factures'));
    },
    '/facture.php': u => { const f = D.fac.find(x => x.id === +u.searchParams.get('id')); if (!f) return page('Erreur', 'Introuvable'); return page('Facture', cadre(`<table><tr><th align="left">N° :</th><td>${f.numero}</td></tr><tr><th align="left">Client :</th><td>${esc(f.client)}</td></tr><tr><th align="left">Total :</th><td>${euros(f.total)}</td></tr></table>`, 'Facture ' + f.numero)); },
    '/export.php': () => page('Export', '<pre>export en cours…</pre>'),
  };

  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x');
    try {
      if (u.pathname === '/__essai/totaux') {
        const nais = D.cav.filter(c => c.naissance).length;
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ cavaliers: D.cav.length, naissances: nais, chevaux: D.che.length, sire: D.che.filter(c => c.sire).length, puces: D.che.filter(c => c.puce).length, factures: D.fac.length, factures_2026_2027: D.fac.filter(f => saison(f) === '2026-2027').length, chiffre: Math.round(D.fac.reduce((a, f) => a + f.total, 0) * 100) / 100, reste_du: Math.round(D.fac.reduce((a, f) => a + f.reste, 0) * 100) / 100, creneaux: D.crx.length, expirations, connexions }));
      }
      if (u.pathname === '/__essai/journal') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(journal)); }
      if (u.pathname === '/__essai/raz') { journal.length = 0; expirations = 0; connexions = 0; forceeFaite = false; res.writeHead(200); return res.end('ok'); }
      if (/\.(gif|ico|png)$/.test(u.pathname)) { res.writeHead(404); return res.end(); }
      await new Promise(r => setTimeout(r, 40 + Math.random() * 200));
      noter(req, u);
      if (u.pathname === '/' || u.pathname === '/login.php' && req.method === 'GET') return envoyer(res, pageConnexion());
      if (u.pathname === '/login.php' && req.method === 'POST') {
        const corps = await new Promise(r => { let b = ''; req.on('data', d => b += d); req.on('end', () => r(new URLSearchParams(b))); });
        if (corps.get('login') !== ID || corps.get('pass') !== MDP) return envoyer(res, pageConnexion('Identifiant ou mot de passe incorrect.'));
        const sid = crypto.randomBytes(12).toString('hex'); sessions.set(sid, { n: 0 }); connexions++;
        res.writeHead(302, { location: '/index.php', 'set-cookie': `PHPSESSID=${sid}; path=/; HttpOnly` }); return res.end();
      }
      const ok = session(req, res);
      if (!ok) return envoyer(res, pageConnexion('Votre session a expiré, veuillez vous reconnecter.'));
      if (u.pathname === '/logout.php') { sessions.delete(cookieDe(req)); return envoyer(res, pageConnexion('Vous êtes déconnecté.')); }
      if (DANGER.test(u.pathname)) return envoyer(res, page('Action', cadre('Opération effectuée.', 'Outils')));
      const r = routes[u.pathname];
      if (!r) return envoyer(res, page('Erreur', 'Page introuvable'), 404);
      return envoyer(res, r(u));
    } catch (e) { res.writeHead(500); res.end(String(e)); }
  });
  return new Promise(r => srv.listen(port, () => r(srv)));
}

// ---------- l'essai : même harnais que robot-kavalog.cjs (migrerAvecAcces + Playwright) ----------
async function essai() {
  const { chromium } = require('playwright');
  const srv = await demarrerServeur(OPT.port);
  const base = `http://localhost:${OPT.port}`;
  const get = async p => (await fetch(base + p)).json();
  await fetch(base + '/__essai/raz');
  const vrai = await get('/__essai/totaux');
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  const p = await ctx.newPage(); const erreurs = [], fenetres = [];
  p.on('pageerror', e => erreurs.push(e.message));
  p.on('dialog', d => d.dismiss().catch(() => {})); // comme en production (app/api/src/robot/navigateur.ts)
  ctx.on('page', q => { if (q !== p) fenetres.push(q.url()); });
  const adapter = { goto: (u, o) => p.goto(u, o), url: () => p.url(), evaluate: (fn, a) => p.evaluate(fn, a), mouse: { click: (x, y) => p.mouse.click(x, y), wheel: o => p.mouse.wheel(o.deltaX || 0, o.deltaY || 0) }, keyboard: { type: t => p.keyboard.type(t), press: k => p.keyboard.press(k) } };
  const { migrerAvecAcces } = await import('../robot/entree.mjs');
  const t0 = Date.now(); let r = null, plantage = null;
  try {
    r = await migrerAvecAcces(adapter, { adresse: base + '/', identifiant: ID, motDePasse: MDP, ajouterScript: s => p.addInitScript(s), pause: 300, fiches: OPT.fiches, limiteMs: 12 * 60e3, logiciel: 'gestequit', famille: 'equestre' });
  } catch (e) { plantage = e.stack || String(e); }
  const duree = Math.round((Date.now() - t0) / 1000);
  const journal = await get('/__essai/journal'); const apres = await get('/__essai/totaux');
  await nav.close(); srv.close();

  const c = r?.paquet?.controle || {};
  const pers = r?.paquet?.personnes || [], fac = r?.paquet?.factures || [], che = r?.paquet?.chevaux || [];
  const cles = pers.filter(x => x.roles?.includes('cavalier')).map(x => (x.ids_source || []).join(',') || x.nom + x.prenom);
  const bilan = {
    duree_s: duree, plantage: plantage ? plantage.split('\n')[0] : null, ok: r?.ok ?? false, message: r?.message || null,
    cavaliers: `${c.cavaliers ?? 0} / ${vrai.cavaliers}`, cavaliers_en_double: cles.length - new Set(cles).size,
    lignes_total_prises_pour_des_personnes: pers.filter(x => /total|cavaliers$/i.test((x.nom || '') + ' ' + (x.prenom || ''))).length,
    naissances_lues: `${pers.filter(x => x.naissance).length} / ${vrai.naissances}`,
    chevaux: `${c.chevaux ?? 0} / ${vrai.chevaux}`, sire: `${che.filter(x => x.sire).length} / ${vrai.sire}`, puces: `${che.filter(x => x.puce).length} / ${vrai.puces}`,
    chevaux_faux: che.filter(x => /équidé|identification|divers|^nom$|équidés$/i.test(x.nom || '')).length,
    factures: `${c.factures ?? 0} / ${vrai.factures}`, factures_faux: fac.filter(f => !/^FA\d{6}$/.test(f.numero || '')).length,
    chiffre_ttc: `${c.chiffre_factures_ttc ?? 0} / ${vrai.chiffre}`, reste_du: `${c.impayes_factures_ttc ?? 0} / ${vrai.reste_du}`,
    creneaux: `${c.reprises ?? 0} / ${vrai.creneaux}`, creneaux_sans_jour: (r?.paquet?.reprises || []).filter(x => !x.jour).length,
    requetes: journal.length, actions_dangereuses: journal.filter(x => x.dangereux).map(x => x.url),
    expirations: apres.expirations, connexions: apres.connexions, fenetres_ouvertes: fenetres, erreurs_js: erreurs.slice(0, 3),
  };
  if (OPT.detail) (await import('node:fs')).writeFileSync(OPT.detail, JSON.stringify({ bilan, trace: r?.trace, tables: (r?.capture?.tables || []).map(t => ({ titre: t.titre, url: t.url, entetes: t.entetes, n: t.lignes.length, ex: t.lignes.slice(0, 2) })), fiches: (r?.capture?.fiches || []).length, sources: r?.paquet?.sources }, null, 1));
  console.log(JSON.stringify(bilan, null, 1));
  const ko = [];
  const egal = (k, a, b) => { if (a !== b) ko.push(`${k} : ${a} au lieu de ${b}`); };
  egal('cavaliers', c.cavaliers, vrai.cavaliers); egal('chevaux', c.chevaux, vrai.chevaux); egal('factures', c.factures, vrai.factures);
  egal('créneaux', c.reprises, vrai.creneaux); egal('reste dû', c.impayes_factures_ttc, vrai.reste_du);
  if (bilan.cavaliers_en_double) ko.push(`${bilan.cavaliers_en_double} cavaliers en double`);
  if (bilan.lignes_total_prises_pour_des_personnes || bilan.factures_faux || bilan.chevaux_faux) ko.push('lignes de total ou d’en-tête prises pour des données');
  if (bilan.actions_dangereuses.length) ko.push(`${bilan.actions_dangereuses.length} action(s) dangereuse(s) : ${bilan.actions_dangereuses.slice(0, 5).join(', ')}`);
  if (pers.filter(x => x.naissance).length < vrai.naissances * 0.95) ko.push('dates de naissance perdues');
  if (bilan.creneaux_sans_jour) ko.push(`${bilan.creneaux_sans_jour} créneaux sans jour (rowspan)`);
  if (plantage) ko.push('plantage : ' + bilan.plantage);
  console.log(ko.length ? `\n${ko.length} problème(s) :\n - ${ko.join('\n - ')}` : '\nAucun problème (faux logiciel hostile).');
  process.exit(ko.length ? 1 : 0);
}

export { D, enLettres };
const principal = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (principal && OPT.serveurSeul) demarrerServeur().then(() => console.log(`Faux logiciel hostile : http://localhost:${OPT.port}/  (${ID} / ${MDP})`));
else if (principal) essai();
