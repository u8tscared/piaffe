/* Stabl · morceaux communs du site (en-tête avec méga menu, contact, pied) et gabarits des pages.
   Appelé par site/build.js avec les outils h : { I(nom) icône, r racine du site, demo(route) attributs du lien démo,
   app URL de création de compte, pass URL de la passerelle, marque logo SVG, F(texte) noms des formules, tel(), barre() }. */
const C = require('./contenu');

module.exports = function (h) {
const { I, r, demo, democlub, app, pass, marque, F, ILLU, COCHE } = h;
const CLUBS = [['simple', 'acc', 'stable', 'Petit centre équestre', 'Reprises et quelques pensions'], ['poney', 'rd', 'helmet', 'Poney-club', 'Enfants, parents, stages'], ['pension', 'cr', 'owner', 'Écurie de propriétaires', 'Pensions, soins, propriétaires'], ['domaine', 'mo', 'layers', 'Grand centre équipé', 'Plusieurs activités, grande équipe']];

/* ---------- Méga menu ---------- */
const item = (href, d, ic, nom, sous) => `<li><a class="mm-i d-${d}" href="${href}"><span class="mm-ic">${I(ic)}</span><span><b>${nom}</b><small>${sous}</small></span></a></li>`;
const mmLogiciel = `<div class="mm-g"><button class="mm-b" type="button" aria-expanded="false" aria-controls="mm-log">Logiciel${I('down')}</button>
<div class="mm" id="mm-log"><div class="mm-in">
<div class="mm-c"><p class="mm-t">Fonctionnalités</p><ul class="mm-l c2">${C.FONCTIONS.map(f => item(r + 'fonctionnalites/' + f.slug + '/', f.d, f.ic, f.nom, f.sous)).join('')}</ul>
<div class="mm-pied"><a class="lien" href="${r}fonctionnalites/">Toutes les fonctions${I('arrow')}</a><a href="${r}pour/gerant/">Le tableau de bord</a><a ${demo('cockpit')}>La démo</a></div></div>
<aside class="mm-pro"><p class="mm-pro-k">${I('robot')}Changer de logiciel</p><p class="mm-pro-t">Quittez Kavalog ou Excel en une après-midi.</p><p class="mm-pro-p">Le robot reprend cavaliers, chevaux, forfaits et factures. Vous vérifiez les totaux, puis vous validez.</p><a class="btn blanc sm" href="${r}changer-de-logiciel/">Comment ça marche${I('arrow')}</a><i class="mm-st" aria-hidden="true"></i><i class="mm-st s2" aria-hidden="true"></i></aside>
</div></div></div>`;
const mmPour = `<div class="mm-g"><button class="mm-b" type="button" aria-expanded="false" aria-controls="mm-pour">Pour qui${I('down')}</button>
<div class="mm" id="mm-pour"><div class="mm-in">
<div class="mm-c"><p class="mm-t">Chacun son espace</p><ul class="mm-l">${C.PROFILS.map(p => item(r + 'pour/' + p.slug + '/', p.d, p.ic, p.nom, p.sous)).join('')}</ul></div>
<div class="mm-c"><p class="mm-t">Votre structure</p><ul class="mm-l">${C.STRUCTURES.map(s => item(r + s.slug + '/', s.d, s.ic, s.nom, s.sous)).join('')}</ul></div>
<aside class="mm-pro mm-clubs"><p class="mm-pro-k">${I('sliders')}Votre club</p><p class="mm-pro-t">La démo qui ressemble à votre club.</p><ul>${CLUBS.map(c => `<li><a ${democlub(c[0])}>${I(c[2])}<span>${c[3]}</span>${I('arrow')}</a></li>`).join('')}</ul><a class="mm-pro-l" href="${r}#votreclub">Tout se règle, club par club${I('arrow')}</a><i class="mm-st" aria-hidden="true"></i><i class="mm-st s2" aria-hidden="true"></i></aside>
</div></div></div>`;
const mmRes = `<div class="mm-g mm-petit"><button class="mm-b" type="button" aria-expanded="false" aria-controls="mm-res">Ressources${I('down')}</button>
<div class="mm" id="mm-res"><div class="mm-in"><div class="mm-c"><ul class="mm-l">
${item(r + 'questions-frequentes/', 'acc', 'info', 'Questions fréquentes', 'Essai, prix, données, contrat')}
${item(pass, 'cr', 'robot', 'La passerelle', 'Reprenez vos données')}
${item(r + 'tarifs/#fondateurs', 'mo', 'star', 'Offre fondateurs', '99 € HT à vie, 30 premiers clubs')}
${item(r + 'contact/', 'hz', 'phone', 'Être rappelé', 'On vous rappelle quand vous voulez')}
</ul></div></div></div></div>`;

const entete = (cur) => `<a class="annonce" href="${r}tarifs/#fondateurs"><span class="an-tag">Fondateurs</span><span class="an-t">99 € HT par mois, à vie, pour les 30 premiers clubs</span>${I('arrow')}</a>
<header class="nav" id="nav">
  <div class="w nav-in">
    <a class="marque" href="${r}" aria-label="Stabl, accueil">${marque}</a>
    <nav class="nav-l" id="navL" aria-label="Menu principal">
      ${mmLogiciel}${mmPour}
      <a href="${r}changer-de-logiciel/"${cur === 'changer' ? ' aria-current="page"' : ''}>Changer de logiciel</a>
      <a href="${r}tarifs/"${cur === 'tarifs' ? ' aria-current="page"' : ''}>Tarifs</a>
      ${mmRes}
      <div class="nav-mob"><a class="btn sec" ${demo('cockpit')}>${I('play')}Essayer la démo</a><a class="btn pri" href="${app}">Créer un compte${I('arrow')}</a></div>
    </nav>
    <button class="ibtn" id="theme" type="button" aria-label="Passer en thème sombre">${I('moon')}${I('sun')}</button>
    <a class="btn sec sm nav-demo" ${demo('cockpit')}>Essayer la démo</a>
    <a class="btn pri sm nav-cta" href="${app}">Créer un compte${I('arrow')}</a>
    <button class="ibtn nav-b" id="burger" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="navL">${I('menu')}${I('x')}</button>
  </div>
</header>`;

/* ---------- Contact ---------- */
const contact = `<section class="sec" id="contact" aria-labelledby="h-contact">
  <div class="w">
    <div class="ct" data-r>
      <div class="ct-t">
        <h2 id="h-contact">Parlons de votre écurie.</h2>
        <p>Laissez votre numéro : nous vous rappelons pour répondre à vos questions, vous montrer Stabl et préparer la reprise de vos données.</p>
        <ul class="ct-l">
          <li>${I('mail')}<a href="mailto:contact@stablapp.fr">contact@stablapp.fr</a></li>
          <li>${I('play')}<a ${demo('cockpit')}>Essayer la démo tout de suite</a></li>
        </ul>
        <ul class="ct-g">
          <li>${COCHE}Sans engagement, résiliable en un clic</li>
          <li>${COCHE}Reprise de vos données offerte</li>
          <li>${COCHE}Offre fondateurs : 99 € HT par mois, à vie</li>
        </ul>
      </div>
      <form class="ct-f" id="ctF" novalidate>
        <div class="ch2">
          <label>Votre nom<input name="nom" autocomplete="name" required></label>
          <label>Votre établissement<input name="club" autocomplete="organization"></label>
        </div>
        <div class="ch2">
          <label>Téléphone<input name="tel" type="tel" autocomplete="tel" inputmode="tel" required></label>
          <label>E-mail<input name="mail" type="email" autocomplete="email"></label>
        </div>
        <label>Quand vous rappeler ?<select name="quand"><option>Le matin</option><option>En début d’après-midi</option><option>En fin de journée</option><option>Peu importe</option></select></label>
        <label><span>Votre message <em>(facultatif)</em></span><textarea name="msg" rows="3" placeholder="Nombre de chevaux, logiciel actuel, questions…"></textarea></label>
        <button class="btn pri lg" type="submit">Demander à être rappelé${I('arrow')}</button>
        <p class="ct-n" id="ctN" role="status">Nous vous rappelons au moment choisi. Rien d’autre n’est fait de votre numéro.</p>
      </form>
    </div>
  </div>
</section>`;

/* ---------- Pied ---------- */
const lst = (t, l) => `<nav aria-label="${t}" data-r><b>${t}</b>${l.join('')}</nav>`;
const pied = `<footer class="pied" id="pied">
  <div class="pd-fond" aria-hidden="true"><i class="pd-halo"></i><i class="pd-grille"></i></div>
  <div class="w pd-haut">
    <div class="pd-acc" data-r>
      <p class="pd-titre">Tout votre centre équestre,<br><span>au même endroit.</span></p>
    </div>
    <div class="pd-act" data-r style="--i:1">
      <a class="btn blanc lg" ${demo('cockpit')}>Essayer la démo${I('arrow')}</a>
      <a class="btn pd-ghost lg" href="${r}contact/">Être rappelé</a>
    </div>
  </div>
  <div class="w pied-in">
    <div class="pd-m" data-r>
      <a class="marque" href="${r}" aria-label="Stabl, accueil">${marque}</a>
      <p>Le logiciel de gestion des centres équestres, poney-clubs et écuries. Planning, chevaux, adhérents, finances et équipe, au même endroit, réglé selon votre club.</p>
      <a class="pd-mail" href="mailto:contact@stablapp.fr">${I('mail')}<span>contact@stablapp.fr</span></a>
      <span class="pd-lieu">${I('pin')}Conçu et développé à Lyon</span>
    </div>
    ${lst('Logiciel', C.FONCTIONS.map(f => `<a href="${r}fonctionnalites/${f.slug}/">${f.nom}</a>`))}
    ${lst('Pour qui', C.STRUCTURES.map(s => `<a href="${r}${s.slug}/">${s.nom}</a>`).concat(C.PROFILS.map(p => `<a href="${r}pour/${p.slug}/">${p.nom}</a>`)))}
    ${lst('Essayer', [`<a ${demo('cockpit')}>La démo complète</a>`].concat(CLUBS.map(c => `<a ${democlub(c[0])}>Démo ${c[3].toLowerCase().replace('poney-club', 'poney-club')}</a>`), [`<a href="${pass}">La passerelle de reprise</a>`, `<a href="${r}changer-de-logiciel/">Changer de logiciel</a>`, `<a href="${r}tarifs/">Tarifs</a>`, `<a href="${r}tarifs/#fondateurs">Offre fondateurs</a>`]))}
    ${lst('Aide et légal', [`<a href="${r}questions-frequentes/">Questions fréquentes</a>`, `<a href="${r}contact/">Être rappelé</a>`, `<a href="mailto:contact@stablapp.fr">Nous écrire</a>`, `<a href="${r}mentions-legales/">Mentions légales</a>`, `<a href="${r}cgu/">Conditions d’utilisation</a>`, `<a href="${r}cgv/">Conditions de vente</a>`, `<a href="${r}essai/">Conditions de l’essai</a>`, `<a href="${r}confidentialite/">Confidentialité</a>`, `<a href="${r}sous-traitance/">Sous-traitance RGPD</a>`])}
  </div>
  <div class="w pd-faits" data-r>
    <span>${I('invoice')}Factures électroniques au format Factur‑X</span>
    <span>${I('accounting')}Export FEC pour votre comptable</span>
    <span>${I('lock')}Paiement en ligne et prélèvement SEPA par Stripe</span>
    <span>${I('bell')}Rappels par e-mail et sur le téléphone</span>
    <span>${I('download')}Export complet de vos données à tout moment</span>
    <span>${I('shield')}Données stockées dans l’Union européenne</span>
    <span>${I('check')}Sans engagement, résiliable en un clic</span>
  </div>
  <div class="w">
    <details class="ml" id="mentions">
      <summary>Mentions légales</summary>
      <div class="ml-g">
        <p><b>Éditeur</b>Marceau Ruis, entrepreneur individuel (EI), nom commercial RUIS GLOBAL<br>SIRET 934 733 122 00014<br>36 rue Jacques-Louis Hénon, 69004 Lyon<br>contact@stablapp.fr</p>
        <p><b>Publication</b>Directeur de la publication : Marceau Ruis<br>TVA non applicable, article 293 B du CGI</p>
        <p><b>Hébergement</b>Site : GitHub Pages, GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis<br>Application : Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis (données stockées dans l’Union européenne)</p>
        <p><b>Données personnelles</b>Ce site ne dépose aucun cookie et ne mesure pas l’audience. Le formulaire de rappel transmet votre demande à Stabl, sans autre usage. Les polices sont chargées depuis Google Fonts. Détails dans la <a href="${r}confidentialite/">politique de confidentialité</a>.</p>
        <p><b>Documents</b><a href="${r}cgu/">Conditions d’utilisation</a><br><a href="${r}cgv/">Conditions de vente (clubs)</a><br><a href="${r}essai/">Conditions de l’essai gratuit</a><br><a href="${r}sous-traitance/">Accord de sous-traitance RGPD</a><br><a href="${r}mentions-legales/">Mentions légales complètes</a></p>
      </div>
    </details>
  </div>
  <div class="w pied-b">
    <span>© 2026 Stabl · Marceau Ruis EI</span>
    <a href="#mentions" id="mlLien">Mentions légales</a>
    <a href="${r}cgu/">CGU</a>
    <a href="${r}cgv/">CGV</a>
    <a href="${r}essai/">Essai</a>
    <a href="${r}confidentialite/">Confidentialité</a>
    <a href="${r}sous-traitance/">Contrat RGPD</a>
    <a class="pd-haut-l" href="#top">Revenir en haut<span aria-hidden="true">${I('up')}</span></a>
  </div>
  <div class="pd-geant" id="pdGeant" aria-hidden="true">
    <div class="pd-g-in"><div class="pd-g-base">${marque}</div><div class="pd-g-lum">${marque}</div></div>
  </div>
</footer>`;

/* ---------- Tarifs : cartes (mensuel et annuel déjà écrits, la bascule montre l’un ou l’autre) ---------- */
const fr = n => n.toLocaleString('fr-FR');
const virg = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const icF = { Essentiel: 'fer', Club: 'flot', Domaine: 'laurier' };
const offres = C.OFFRES.map((o, i) => `<article class="of${o.v ? ' vedette' : ''}" data-r style="--i:${i}">${o.v ? '<span class="of-tag"><span>Recommandée</span></span>' : ''}
<div class="of-h"><span class="of-ic">${ILLU(icF[o.n])}</span><div><p class="of-pour">${o.pour}</p><h3>${o.n}</h3></div></div><p class="of-p">${o.qui}</p>
<div class="of-prix"><b><span class="pm">${fr(o.p)}</span><span class="pa">${fr(o.p * 10)}</span></b><span class="of-u">€ HT<br><span class="pm">par mois</span><span class="pa">par an</span></span></div>
<p class="of-an"><span class="pm">Sans engagement, résiliable en un clic</span><span class="pa">Soit ${virg(o.p * 10 / 12)} € HT par mois, 2 mois offerts</span></p>
<a class="btn ${o.v ? 'blanc' : 'sec'}" href="${app}?formule=${o.n.toLowerCase()}">Essayer 30 jours gratuits${I('arrow')}</a>
<ul><li class="t">${o.base}</li>${o.l.map((l, j) => `<li style="--j:${j}">${COCHE}<span>${l}</span></li>`).join('')}</ul><a class="of-det" href="#cmp">Voir tout le détail${I('down')}</a></article>`).join('');
const cell = v => v === 1 ? `<td class="oui">${COCHE}<span class="sr">Inclus</span></td>` : v === 0 ? '<td class="non"><span aria-hidden="true">–</span><span class="sr">Non inclus</span></td>' : `<td class="val">${v}</td>`;
const cmp = `<table><caption class="sr">Détail des formules Essentiel, Club et Domaine</caption><thead><tr><th scope="col"><span class="sr">Fonction</span></th>${C.OFFRES.map(o => `<th scope="col"${o.v ? ' class="v"' : ''}><span class="cmp-ic">${ILLU(icF[o.n])}</span><b>${o.n}</b><small>${o.p} € HT/mois</small></th>`).join('')}</tr></thead>` +
  C.DETAIL.map(g => `<tbody><tr class="g"><th colspan="4" scope="colgroup"><span>${g[1] ? I(g[1]) : ''}${g[0]}</span></th></tr>${g[2].map(rw => `<tr><th scope="row">${rw[0]}</th>${cell(rw[1])}${cell(rw[2])}${cell(rw[3])}</tr>`).join('')}</tbody>`).join('') + '</table>';
const tarifs = (titre = 'h2') => `<div class="tete" data-r>
      <p class="sur2">${I('euro')}Tarifs</p>
      <${titre} id="h-tarifs">Trois formules. <span class="hl">Choisissez selon votre écurie.</span></${titre}>
      <p>Prix hors taxes, sans frais d’entrée ni engagement. 30 jours d’essai gratuit avec toutes les fonctions de la formule Club.</p>
      <div class="bascule" id="bascule" role="group" aria-label="Rythme de facturation">
        <span class="bs-g"></span>
        <button type="button" data-p="m" aria-pressed="true">Mensuel</button>
        <button type="button" data-p="a" aria-pressed="false">Annuel<em>2 mois offerts</em></button>
      </div>
    </div>
    <div class="offres" id="offres">${offres}</div>
    <div class="cmp" id="cmp" data-r>
      <div class="cmp-h"><h3>Tout ce qui est inclus</h3><p>Le détail, bloc par bloc.</p></div>
      <div class="cmp-t" id="cmpT">${cmp}</div>
    </div>
    <div class="fond-o" id="fondateurs" data-r>
      <span class="fo-i">${ILLU('laurier')}</span>
      <div><b>Offre fondateurs : la formule Club à 99 € HT par mois, à vie.</b><small>Réservée aux 30 premiers clubs. Le prix ne bougera jamais tant que vous restez abonné.</small></div>
      <a class="btn blanc sm" href="${r}contact/">Réserver ma place${I('arrow')}</a>
    </div>`;

/* ---------- Questions ---------- */
const faqL = (l, k = 'q') => l.map((f, i) => `<div class="qr${i === 0 ? ' ouvert' : ''}"><button type="button" aria-expanded="${i === 0}" aria-controls="${k}r${i}" id="${k}${i}"><span>${F(f[0])}</span><span class="pm">${I('plus')}</span></button><div class="rep" id="${k}r${i}" role="region" aria-labelledby="${k}${i}"><div><p>${F(f[1])}</p></div></div></div>`).join('');

return { entete, contact, pied, tarifs, faqL, item };
};
