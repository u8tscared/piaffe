/* Stabl · site vitrine. node site/build.js
   Assemble la page d’accueil (src/landing.html + landing.css + commun.css + landing.js + commun.js) et toutes les pages
   statiques décrites dans contenu.js (fonctionnalités, profils, structures, tarifs, changer de logiciel, questions, contact).
   Sorties :
   - dist/www/           : le site complet pour stablapp.fr (copié par tools-pages.sh à la racine de gh-pages),
                           avec balises SEO, données structurées, sitemap.xml, robots.txt et 404.html ;
   - dist/index.html     : la page d’accueil seule (compatibilité) ;
   - dist/landing.html   : la page d’accueil sans en-tête de document (artifact) ;
   - dist/preview.html   : aperçu local, images en ../shots/…
   PIAFFE_DEMO=pages : liens relatifs à la racine (/demo/, /passerelle/…) pour GitHub Pages. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const S = path.join(__dirname, 'src'), CORE = path.join(__dirname, '../demo/core'), BRAND = path.join(__dirname, '../brand/stabl');
const rd = f => fs.readFileSync(f, 'utf8');
const C = require('./contenu');
const SITE = 'https://stablapp.fr/';
const PAGES = process.env.PIAFFE_DEMO === 'pages';
const R = PAGES ? '/' : SITE;                                     /* racine des liens internes */
const DEMO = PAGES ? '/demo/' : 'https://claude.ai/artifact/Vdt6ti3FA1Nii45Y42nRKN';
const PASS = R + 'passerelle/';
const APP_URL = process.env.STABL_APP_URL || 'https://app.stablapp.fr/inscription';
const TODAY = new Date().toISOString().slice(0, 10);
const DESC = 'Logiciel de gestion pour centres équestres, poney-clubs et écuries : planning, chevaux, cavaliers, pensions, factures et équipe au même endroit. Essai gratuit 14 jours.';

/* icônes et logo */
const ctx = { window: {} }; vm.runInNewContext(rd(path.join(CORE, 'brand.js')) + '\n;\n' + rd(path.join(CORE, 'icons.js')), ctx);
const I = n => { if (!ctx.window.ICONS[n]) throw new Error('Icône inconnue : ' + n); return ctx.window.ICON(n); };
const LOGO = n => ctx.window.LOGO(n, 'currentColor', 'currentColor');
const lockup = rd(path.join(BRAND, 'logo/stabl-logo-marine.svg')).replace(/<\?xml[^>]*>/, '').replace(/fill="#0a1636"/gi, '').replace('<svg ', '<svg class="lockup" aria-hidden="true" focusable="false" ').replace(/\s*xmlns="[^"]*"/, '').trim();
if (!/viewBox/.test(lockup)) throw new Error('Logo officiel illisible');
const NOMS = { '{E}': C.FORMULES[0].n, '{C}': C.FORMULES[1].n, '{D}': C.FORMULES[2].n };
const F = s => String(s).replace(/\{[ECD]\}/g, m => NOMS[m]);
const demo = r => 'href="' + DEMO + '#' + r + '" target="_blank" rel="noopener"';
/* démo d’un type de club : simple, poney, pension, domaine */
const democlub = c => 'href="' + (PAGES ? DEMO + '?club=' + c + '#cockpit' : DEMO + '#club=' + c) + '" target="_blank" rel="noopener"';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const txt = s => String(s).replace(/<[^>]+>/g, '');

/* appareils (même rendu que landing.js) */
const IOS = '<svg viewBox="0 0 78 13" aria-hidden="true"><rect x="0" y="8" width="3.2" height="4.6" rx=".9"/><rect x="4.9" y="5.6" width="3.2" height="7" rx=".9"/><rect x="9.8" y="3" width="3.2" height="9.6" rx=".9"/><rect x="14.7" y=".4" width="3.2" height="12.2" rx=".9"/><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M24.4 4.7a11.2 11.2 0 0 1 15.6 0"/><path d="M27.4 7.7a7 7 0 0 1 9.6 0"/></g><circle cx="32.2" cy="10.8" r="1.6"/><rect x="48.5" y=".9" width="24.5" height="11.6" rx="3.6" fill="none" stroke="currentColor" stroke-opacity=".4"/><rect x="50.2" y="2.6" width="21.1" height="8.2" rx="2.2"/><path d="M74.6 4.8v3.8c.8-.3 1.4-1 1.4-1.9s-.6-1.6-1.4-1.9z" opacity=".45"/></svg>';
const SH = R + 'shots/';
const tel = (n, alt = '', k = '', vite) => `<figure class="ip${k ? ' ' + k : ''}"><i class="ip-b b1"></i><i class="ip-b b2"></i><i class="ip-b b3"></i><i class="ip-b b4"></i><div class="ip-c"><div class="ip-f"><div class="ip-s"><img src="${SH}${n}.webp" width="786" height="1704" alt="${esc(alt)}"${vite ? '' : ' loading="lazy"'}><div class="ip-st"><span>9:41</span>${IOS}</div><i class="ip-di"></i><i class="ip-h"></i><i class="ip-gl"></i></div></div></div></figure>`;
const barre = () => `<div class="nf-bar"><i></i><i></i><i></i><span>${I('lock')}app.stablapp.fr</span></div>`;
const fen = (n, alt, vite, dx = 0, dw = 1440, dh = 900) => `<figure class="nav-frame">${barre()}<div class="crop" style="--dx:${dx};--dy:0;--dw:${dw};--dh:${dh}"><img src="${SH}${n}.webp" width="2160" height="1350" alt="${esc(alt)}"${vite ? ' fetchpriority="high"' : ' loading="lazy"'}></div></figure>`;
const tab = (n, alt) => `<figure class="tab"><div class="tab-c"><div class="crop" style="--dx:0;--dy:0;--dw:1180;--dh:820"><img src="${SH}${n}.webp" width="1770" height="1230" loading="lazy" alt="${esc(alt)}" style="--iw:1180"></div></div></figure>`;

const G = require('./gabarits')({ I, r: R, demo, democlub, app: APP_URL, pass: PASS, marque: lockup, F });

/* espaces insécables dans le texte (hors style et script) */
const nb = html => html.replace(/(<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>)|>([^<]+)</g, (m, blk, t) => blk ? blk : '>' + t.replace(/(\d) (\d{3})(?!\d)/g, '$1 $2').replace(/ ([:;?!%€»])/g, ' $1').replace(/« /g, '« ') + '<');

/* bouton secondaire : l’icône de tête (lecture) dans une pastille */
const bi = html => html.replace(/(<a class="btn (?:sec|pd-ghost)[^"]*"[^>]*>)(<svg[\s\S]*?<\/svg>)(?=[^<])/g, '$1<span class="bi">$2</span>');

/* ---------- En-tête de document : SEO ---------- */
const CSS = rd(path.join(S, 'landing.css')) + '\n' + rd(path.join(S, 'commun.css'));
const FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Inter:wght@400;500;600;700&display=swap">';
const ORG = { '@type': 'Organization', '@id': SITE + '#org', name: 'Stabl', url: SITE, email: 'contact@stablapp.fr', logo: SITE + 'icons/pwa-512.png',
  description: 'Éditeur de Stabl, logiciel de gestion pour centres équestres, poney-clubs et écuries.',
  address: { '@type': 'PostalAddress', streetAddress: '36 rue Jacques-Louis Hénon', postalCode: '69004', addressLocality: 'Lyon', addressCountry: 'FR' },
  founder: { '@type': 'Person', name: 'Marceau Ruis' }, areaServed: 'FR' };
const APPLD = { '@type': 'SoftwareApplication', '@id': SITE + '#app', name: 'Stabl', alternateName: ['Stabl app', 'Stablapp'], url: SITE, image: SITE + 'shots/og-stabl.jpg',
  applicationCategory: 'BusinessApplication', applicationSubCategory: 'Logiciel de gestion de centre équestre', operatingSystem: 'Web, iOS, Android, Windows, macOS', inLanguage: 'fr-FR', description: DESC,
  featureList: C.FONCTIONS.map(f => f.nom).join(', '),
  offers: { '@type': 'AggregateOffer', priceCurrency: 'EUR', lowPrice: '59', highPrice: '289', offerCount: 3,
    offers: C.FORMULES.map(f => ({ '@type': 'Offer', name: f.n, price: String(f.p), priceCurrency: 'EUR', url: SITE + 'tarifs/',
      priceSpecification: { '@type': 'UnitPriceSpecification', price: String(f.p), priceCurrency: 'EUR', unitText: 'MONTH', valueAddedTaxIncluded: false } })) },
  publisher: { '@id': SITE + '#org' } };
const faqLD = l => ({ '@type': 'FAQPage', mainEntity: l.map(q => ({ '@type': 'Question', name: txt(F(q[0])), acceptedAnswer: { '@type': 'Answer', text: txt(F(q[1])) } })) });
const crumbLD = c => ({ '@type': 'BreadcrumbList', itemListElement: c.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x[0], item: SITE + x[1].replace(/^\//, '') })) });

function head(p) {
  const url = SITE + p.path.replace(/^\//, '');
  const title = p.titleFull || (/^Stabl/.test(p.title) ? p.title : p.title + ' · Stabl');
  const ld = { '@context': 'https://schema.org', '@graph': [ORG].concat(p.ld || []) };
  return ['<!doctype html>', '<html lang="fr">', '<head>', '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">',
    '<title>' + esc(title) + '</title>', '<meta name="description" content="' + esc(p.desc) + '">', '<link rel="canonical" href="' + url + '">',
    '<meta name="robots" content="' + (p.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large') + '">', '<meta name="theme-color" content="#0a1636">',
    '<meta name="application-name" content="Stabl"><meta name="apple-mobile-web-app-title" content="Stabl">',
    '<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml"><link rel="icon" href="/icons/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/icons/apple-touch-icon-180.png"><link rel="manifest" href="/manifest.webmanifest">',
    '<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Stabl">',
    '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(p.desc) + '"><meta property="og:url" content="' + url + '">',
    '<meta property="og:image" content="' + SITE + 'shots/og-stabl.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Stabl, tout votre centre équestre au même endroit">',
    '<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="' + esc(title) + '"><meta name="twitter:description" content="' + esc(p.desc) + '"><meta name="twitter:image" content="' + SITE + 'shots/og-stabl.jpg">',
    p.preload ? '<link rel="preload" as="image" href="' + SH + p.preload + '.webp" fetchpriority="high">' : '',
    FONTS,
    '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>'].filter(Boolean).join('\n');
}

/* ---------- Pages ---------- */
const pages = []; /* { path, html, prio, freq } */
const JSC = rd(path.join(S, 'commun.js'));
function page(p, corps) {
  const html = head(p) + '\n<style>\n' + CSS + '\n</style>\n</head>\n<body>\n<div class="pg page" id="top" data-demo="' + DEMO + '" data-app="' + APP_URL + '">\n' + G.entete(p.cur) + '\n<main>\n' + corps + '\n</main>\n' + G.pied + '\n</div>\n<script>\n' + JSC + '\n</script>\n</body>\n</html>\n';
  pages.push({ path: p.path, html: bi(nb(html)), prio: p.prio || 0.7, freq: p.freq || 'monthly', noindex: p.noindex });
}
const fil = c => `<nav class="fil" aria-label="Fil d’Ariane"><ol>${c.map((x, i) => i < c.length - 1 ? `<li><a href="${R}${x[1].replace(/^\//, '')}">${x[0]}</a>${I('right')}</li>` : `<li aria-current="page">${x[0]}</li>`).join('')}</ol></nav>`;
const ctaBande = (t = 'Essayez Stabl sur votre écurie.', s = '14 jours gratuits avec toutes les fonctions Club, sans carte bancaire, sans engagement.') => `<section class="sec"><div class="w"><div class="bande" data-r><div><p class="bande-t">${t}</p><p class="bande-s">${s}</p></div><div class="bande-b"><a class="btn blanc lg" href="${APP_URL}">Créer un compte${I('arrow')}</a><a class="btn pd-ghost lg" ${demo('cockpit')}>${I('play')}Voir la démo</a></div><i class="mm-st" aria-hidden="true"></i><i class="mm-st s2" aria-hidden="true"></i></div></div></section>`;
const faqSec = (l, k, titre = 'Questions fréquentes') => `<section class="sec sec-alt" aria-labelledby="h-${k}"><div class="w faq-in"><div class="faq-t" data-r><p class="sur2">Questions</p><h2 id="h-${k}">${titre}</h2><p>Une autre question ? Demandez à être rappelé.</p><a class="btn sec" href="${R}contact/">Nous contacter${I('arrow')}</a></div><div class="faq-l">${G.faqL(l, k)}</div></div></section>`;
const visuel = (x, alt) => {
  if (x.v && !x.tab) return `<div class="pv${x.t ? '' : ' seul'}">${fen(x.v, alt, true, x.dx || 0)}${x.t ? tel(x.t, '', 'pv-ip', true) : ''}</div>`;
  if (x.v && x.tab) return `<div class="pv tabv">${tab(x.v, alt)}${x.t ? tel(x.t, '', 'pv-ip') : ''}</div>`;
  return `<div class="pv duo">${tel(x.t, alt, 'pv-ip1', true)}${x.t2 ? tel(x.t2, '', 'pv-ip2') : ''}</div>`;
};
const cartes = l => `<ul class="pk">${l.map((c, i) => `<li data-r style="--i:${i}"><span class="pk-i">${I(c[0])}</span><b>${F(c[1])}</b><p>${F(c[2])}</p></li>`).join('')}</ul>`;
const liste = (l, d) => `<ol class="pl">${l.map((x, i) => `<li data-r style="--i:${i % 4}"><span class="pl-n">${String(i + 1).padStart(2, '0')}</span><div><h3>${F(x[0])}</h3><p>${F(x[1])}</p></div>${x[2] ? `<span class="pl-f">${x[2] === '{E}' ? 'Dès ' + F(x[2]) : x[2] === '{C}' ? 'Dès ' + F(x[2]) : F(x[2])}</span>` : ''}</li>`).join('')}</ol>`;
const carteLien = (href, d, ic, nom, sous) => `<a class="pc d-${d}" href="${href}" data-r><span class="pc-i">${I(ic)}</span><b>${nom}</b><small>${sous}</small><span class="pc-f">${I('arrow')}</span></a>`;
const urlF = f => R + 'fonctionnalites/' + f.slug + '/';

/* gabarit commun : fonction, profil, structure */
function detail(x, o) {
  const crumbs = o.crumbs;
  const ld = [crumbLD(crumbs), x.faq ? faqLD(x.faq) : null, Object.assign({ '@type': 'WebPage', name: F(x.title), url: SITE + o.path.replace(/^\//, ''), about: { '@id': SITE + '#app' }, inLanguage: 'fr-FR' })].filter(Boolean);
  if (o.app) ld.push(APPLD);
  const liees = (x.liees || []).map(s => C.FONCTIONS.find(f => f.slug === s)).filter(Boolean);
  const corps = `<section class="ph d-${x.d}"><div class="ph-fond" aria-hidden="true"></div><div class="w">${fil(crumbs)}<div class="ph-g">
<div class="ph-t"><p class="ph-k"><span class="ph-ki">${I(x.ic)}</span>${o.kicker || x.nom}</p><h1>${F(x.h1)}</h1><p class="chapo">${F(x.chapo)}</p>
<div class="hero-cta"><a class="btn pri lg" href="${APP_URL}">Essayer 14 jours gratuits${I('arrow')}</a><a class="btn sec lg" ${demo(x.demo)}>${I('play')}Voir dans la démo</a></div>
${x.formule ? `<p class="ph-f">${I('tag')}${F(x.formule)} · <a href="${R}tarifs/">voir les tarifs</a></p>` : '<p class="ph-f">' + I('check') + 'Sur ordinateur, tablette et téléphone · rien à installer</p>'}</div>
${visuel(x, F(x.nom) + ' dans Stabl')}</div></div></section>
${x.cles ? `<section class="sec sec-s"><div class="w">${cartes(x.cles)}</div></section>` : ''}
${x.pourquoi ? `<section class="sec sec-s"><div class="w"><div class="tete" data-r><p class="sur2">Pourquoi Stabl</p><h2>Ce qui change dans votre ${x.nom.toLowerCase()}.</h2></div>${cartes(x.pourquoi.map((p, i) => [['checkc', 'horse', 'euro', 'members'][i % 4], p[0], p[1]]))}</div></section>` : ''}
${x.points ? `<section class="sec${x.cles ? ' sec-alt' : ''}"><div class="w"><div class="tete" data-r><p class="sur2">${o.ptitre || 'En détail'}</p><h2>${o.ph2 || x.nom + ', en détail.'}</h2></div>${liste(x.points, x.d)}</div></section>` : ''}
${o.blocs || ''}
${x.zoom ? `<section class="sec"><div class="w"><div class="pz d-${x.d}" data-r><div class="pz-t"><h2>${F(x.zoom.h2)}</h2><p>${F(x.zoom.p)}</p><a class="lien" ${demo(x.demo)}>Ouvrir dans la démo${I('arrow')}</a></div><div class="pz-v">${x.zoom.tab ? tab(x.zoom.v, '') : fen(x.zoom.v, F(x.zoom.h2), false)}</div></div></div></section>` : ''}
${x.faq ? faqSec(x.faq, 'fq') : ''}
${liees.length ? `<section class="sec"><div class="w"><div class="tete" data-r><p class="sur2">Aussi dans Stabl</p><h2>Les mêmes données, partout.</h2><p>Ce qui est saisi dans un bloc apparaît aussitôt dans les autres.</p></div><div class="pcs">${liees.map(f => carteLien(urlF(f), f.d, f.ic, f.nom, f.sous)).join('')}</div></div></section>` : ''}
${ctaBande()}`;
  page({ path: o.path, title: F(x.title), titleFull: o.titleFull, desc: F(x.desc), ld, cur: o.cur, prio: o.prio, preload: x.v || x.t }, corps);
}

C.FONCTIONS.forEach(f => detail(f, { path: '/fonctionnalites/' + f.slug + '/', crumbs: [['Accueil', '/'], ['Fonctionnalités', '/fonctionnalites/'], [f.nom, '/fonctionnalites/' + f.slug + '/']], prio: 0.8 }));
C.PROFILS.forEach(p => detail(p, { path: '/pour/' + p.slug + '/', crumbs: [['Accueil', '/'], ['Pour qui', '/fonctionnalites/#pour-qui'], [p.nom, '/pour/' + p.slug + '/']], ptitre: 'Son espace', ph2: 'Ce qu’il trouve dans Stabl.', prio: 0.6 }));
C.STRUCTURES.forEach(s => {
  const fo = C.FORMULES.find(f => f.k === s.fk);
  const blocs = `<section class="sec sec-alt"><div class="w"><div class="tete" data-r><p class="sur2">Le logiciel</p><h2>Tout votre centre équestre au même endroit.</h2><p>Chaque bloc partage les mêmes données : rien ne se saisit deux fois.</p></div><div class="pcs">${C.FONCTIONS.map(f => carteLien(urlF(f), f.d, f.ic, f.nom, f.sous)).join('')}</div></div></section>
<section class="sec"><div class="w"><div class="reco" data-r><span class="reco-i">${I(fo.ic)}</span><div><p class="reco-k">La formule conseillée</p><p class="reco-t">${fo.n}, ${fo.p} € HT par mois</p><p class="reco-s">14 jours d’essai gratuit avec toutes les fonctions, sans carte bancaire.</p></div><a class="btn pri" href="${R}tarifs/">Voir les tarifs${I('arrow')}</a></div></div></section>`;
  detail(s, { path: '/' + s.slug + '/', crumbs: [['Accueil', '/'], [s.nom, '/' + s.slug + '/']], kicker: 'Logiciel · ' + s.nom, titleFull: s.title, blocs, prio: 0.9, app: true });
});

/* index des fonctionnalités */
page({ path: '/fonctionnalites/', title: 'Fonctionnalités du logiciel de gestion de centre équestre', desc: 'Toutes les fonctionnalités de Stabl : planning et réservations, chevaux et soins, adhérents, pensions, facturation, équipe, concours, Stabl AI et connecteurs. Pour le gérant, les salariés, les cavaliers et les coachs.', prio: 0.9,
  ld: [crumbLD([['Accueil', '/'], ['Fonctionnalités', '/fonctionnalites/']]), APPLD] },
  `<section class="ph d-acc"><div class="ph-fond" aria-hidden="true"></div><div class="w">${fil([['Accueil', '/'], ['Fonctionnalités', '/fonctionnalites/']])}<div class="ph-c"><p class="ph-k"><span class="ph-ki">${I('layers')}</span>Fonctionnalités</p><h1>Tout votre centre équestre <span class="hl">au même endroit.</span></h1><p class="chapo">Neuf blocs qui partagent les mêmes données, pour le gérant, les salariés, les cavaliers, les coachs, le vétérinaire et le maréchal. Sur ordinateur, tablette et téléphone.</p><div class="hero-cta"><a class="btn pri lg" href="${APP_URL}">Essayer 14 jours gratuits${I('arrow')}</a><a class="btn sec lg" ${demo('cockpit')}>${I('play')}Voir la démo</a></div></div></div></section>
<section class="sec sec-s"><div class="w"><div class="pcs grand">${C.FONCTIONS.map(f => `<a class="pc d-${f.d}" href="${urlF(f)}" data-r><span class="pc-i">${I(f.ic)}</span><b>${f.nom}</b><small>${f.sous}</small><ul>${f.points.slice(0, 3).map(p => `<li>${I('check')}${F(p[0])}</li>`).join('')}</ul><span class="pc-f">${I('arrow')}</span></a>`).join('')}</div></div></section>
<section class="sec sec-alt" id="pour-qui"><div class="w"><div class="tete" data-r><p class="sur2">Pour qui</p><h2>Chacun son espace, les mêmes données.</h2></div><div class="pcs">${C.PROFILS.map(p => carteLien(R + 'pour/' + p.slug + '/', p.d, p.ic, p.nom, p.sous)).join('')}</div>
<div class="tete" data-r style="margin-top:56px"><h2>Pour chaque structure.</h2></div><div class="pcs">${C.STRUCTURES.map(s => carteLien(R + s.slug + '/', s.d, s.ic, s.nom, s.sous)).join('')}</div></div></section>
${ctaBande()}`);

/* tarifs */
page({ path: '/tarifs/', cur: 'tarifs', title: 'Tarifs du logiciel de centre équestre', desc: 'Les tarifs de Stabl : Essentiel 59 € HT, Club 149 € HT, Domaine 289 € HT par mois. 14 jours d’essai gratuit, sans engagement, sans frais d’entrée.', prio: 0.9,
  ld: [crumbLD([['Accueil', '/'], ['Tarifs', '/tarifs/']]), APPLD, faqLD(C.FAQ.slice(2, 5))] },
  `<section class="sec ph-tarifs" id="tarifs" aria-labelledby="h-tarifs"><div class="w">${fil([['Accueil', '/'], ['Tarifs', '/tarifs/']])}${G.tarifs('h1')}</div></section>${faqSec(C.FAQ.slice(2, 5).concat([C.FAQ[0], C.FAQ[1]]), 'ft')}${ctaBande()}`);

/* changer de logiciel */
const SOURCES = [['Kavalog', 'cavaliers, forfaits, chevaux, factures'], ['Equimondo', 'adhérents, planning, chevaux'], ['Excel ou Google Sheets', 'tous vos tableaux'], ['Logiciel de comptabilité', 'clients, factures, règlements'], ['Export CSV', 'de n’importe quel logiciel'], ['Autre logiciel', 'le robot s’adapte à l’écran']];
detail({ d: 'cr', ic: 'robot', nom: 'Changer de logiciel', title: 'Changer de logiciel de centre équestre sans rien ressaisir',
  desc: 'Quittez Kavalog, Equimondo ou Excel pour Stabl en une après-midi : le robot de la passerelle reprend cavaliers, familles, chevaux, forfaits, factures et planning, en lecture seule. Reprise offerte.',
  h1: 'Changez de logiciel sans rien ressaisir.', chapo: 'Choisissez votre ancien outil et connectez-vous comme d’habitude : notre robot copie tout, en lecture seule. Vous comparez les totaux, puis vous importez. Et si vous préférez, nous le faisons avec vous, gratuitement.',
  demo: 'import', v: 'g-import', formule: 'Reprise offerte, faite avec vous à partir de {C}',
  cles: [['eye', 'En lecture seule', 'Le robot ne modifie rien dans votre ancien logiciel.'], ['checkc', 'Des totaux vérifiés', 'Rien n’est importé avant que vous ayez comparé.'], ['refresh', 'Annulable', 'L’import se défait en un geste si besoin.']],
  points: [['Choisissez votre ancien logiciel', 'Kavalog, Equimondo, un tableur, votre logiciel de compta, ou n’importe quel autre.'], ['Connectez-vous comme d’habitude', 'Vos identifiants servent une seule fois, le temps de la copie ; ils ne sont pas conservés.'], ['Le robot récupère tout', 'Cavaliers, familles, chevaux, forfaits, factures, planning et soins. Il reconnaît les colonnes et fusionne les doublons.'], ['Vérifiez les totaux', 'Nombre de cavaliers, de chevaux, montants facturés : comparez avec l’ancien logiciel.'], ['Validez l’import', 'Tout arrive dans Stabl, relié : la famille, le cavalier, son forfait, son cheval, ses factures.'], ['Invitez votre équipe et vos cavaliers', 'Un e-mail d’invitation, et chacun retrouve son espace.']],
  faq: [['Combien de temps dure une reprise ?', 'Une après-midi pour un centre équestre classique : la copie prend quelques minutes, la vérification un peu plus.'], ['Mes identifiants sont-ils conservés ?', 'Non. Ils servent le temps de la copie, en lecture seule, puis sont oubliés.'], ['Puis-je changer en pleine saison ?', 'Oui. Les forfaits en cours, les crédits de séance et les factures sont repris : rien ne se voit pour les cavaliers.'], ['Et si mon logiciel n’est pas dans la liste ?', 'Un export Excel ou CSV suffit. Sinon, envoyez-nous un message : nous regardons avec vous.']],
  liees: ['adherents', 'facturation', 'connecteurs'] },
  { path: '/changer-de-logiciel/', cur: 'changer', crumbs: [['Accueil', '/'], ['Changer de logiciel', '/changer-de-logiciel/']], ptitre: 'Comment ça marche', ph2: 'Six étapes, une après-midi.', prio: 0.9,
    blocs: `<section class="sec"><div class="w"><div class="tete" data-r><p class="sur2">Depuis</p><h2>Votre ancien outil, quel qu’il soit.</h2></div><div class="pcs">${SOURCES.map(s => `<div class="pc d-cr" data-r><span class="pc-i">${I('import')}</span><b>${s[0]}</b><small>${s[1]}</small></div>`).join('')}</div><p class="c mt"><a class="btn pri lg" href="${PASS}">Essayer la passerelle${I('arrow')}</a></p></div></section>` });

/* questions fréquentes */
page({ path: '/questions-frequentes/', title: 'Questions fréquentes', desc: 'Les réponses aux questions des centres équestres sur Stabl : essai gratuit, prix, formules, reprise des données, appareils, sécurité et RGPD.', prio: 0.6,
  ld: [crumbLD([['Accueil', '/'], ['Questions fréquentes', '/questions-frequentes/']]), faqLD(C.FAQ.concat(C.FONCTIONS.flatMap(f => f.faq || [])))] },
  `<section class="ph d-acc"><div class="ph-fond" aria-hidden="true"></div><div class="w">${fil([['Accueil', '/'], ['Questions fréquentes', '/questions-frequentes/']])}<div class="ph-c"><p class="ph-k"><span class="ph-ki">${I('info')}</span>Questions fréquentes</p><h1>Vos questions, nos réponses.</h1><p class="chapo">Essai, prix, reprise des données, appareils, sécurité. Une autre question ? Nous vous rappelons.</p></div></div></section>
<section class="sec sec-s"><div class="w"><div class="faq-blocs">${[['Démarrer avec Stabl', C.FAQ, 'g']].concat(C.FONCTIONS.filter(f => f.faq).map(f => [f.nom, f.faq, f.slug.slice(0, 3)])).map(([t, l, k], i) => `<div class="faq-b" data-r><h2>${t}</h2><div class="faq-l">${G.faqL(l, 'f' + i)}</div></div>`).join('')}</div></div></section>${ctaBande()}`);

/* contact */
page({ path: '/contact/', title: 'Contact et demande de rappel', desc: 'Contactez Stabl : laissez votre numéro et nous vous rappelons pour vous montrer le logiciel et préparer la reprise de vos données. contact@stablapp.fr', prio: 0.5,
  ld: [crumbLD([['Accueil', '/'], ['Contact', '/contact/']])] },
  `<section class="ph d-hz"><div class="ph-fond" aria-hidden="true"></div><div class="w">${fil([['Accueil', '/'], ['Contact', '/contact/']])}<div class="ph-c"><p class="ph-k"><span class="ph-ki">${I('phone')}</span>Contact</p><h1>Une question ? On vous rappelle.</h1><p class="chapo">Démonstration, reprise de vos données, choix de la formule : laissez votre numéro, nous vous rappelons au moment qui vous arrange.</p></div></div></section>${G.contact.replace('<section class="sec" id="contact"', '<section class="sec sec-s" id="contact"')}`);

/* 404 */
page({ path: '/404.html', title: 'Page introuvable', desc: 'Cette page n’existe pas ou plus.', noindex: true },
  `<section class="ph d-acc"><div class="ph-fond" aria-hidden="true"></div><div class="w"><div class="ph-c"><p class="ph-k"><span class="ph-ki">${I('search')}</span>Erreur 404</p><h1>Cette page s’est échappée du paddock.</h1><p class="chapo">Elle n’existe pas ou plus. Repartez de l’accueil ou ouvrez la démo.</p><div class="hero-cta"><a class="btn pri lg" href="${R}">Revenir à l’accueil${I('arrow')}</a><a class="btn sec lg" ${demo('cockpit')}>${I('play')}Voir la démo</a></div></div></div></section>`);

/* ---------- Page d’accueil ---------- */
let html = rd(path.join(S, 'landing.html'));
const parts = { '/*__CSS__*/': CSS, '/*__ICONS__*/': rd(path.join(CORE, 'brand.js')) + '\n;\n' + rd(path.join(CORE, 'icons.js')), '/*__JS__*/': rd(path.join(S, 'landing.js')) + '\n;\n' + JSC };
html = html.replace('{{>entete}}', () => G.entete('accueil')).replace('{{>contact}}', () => G.contact).replace('{{>pied}}', () => G.pied)
  .replace('{{>tarifs}}', () => G.tarifs('h2')).replace('{{>faq}}', () => G.faqL(C.FAQ));
html = html.replace(/\{\{demo:([a-z0-9-]+)\}\}/g, (m, r) => demo(r)).replace(/\{\{democlub:([a-z]+)\}\}/g, (m, c) => democlub(c));
html = html.replace(/\{\{app\}\}/g, APP_URL).replace(/\{\{demobase\}\}/g, DEMO).replace(/\{\{passerelle\}\}/g, PASS).replace(/\{\{r\}\}/g, R).replace(/\{\{description\}\}/g, DESC);
html = html.replace(/\{\{marque\}\}/g, () => lockup);
html = html.replace(/\{\{i:([a-z_]+)\}\}/g, (m, n) => I(n));
html = html.replace(/\{\{logo:(\d+)\}\}/g, (m, n) => LOGO(+n));
html = bi(nb(html));
for (const k in parts) { if (!html.includes(k)) throw new Error('Marqueur absent : ' + k); html = html.replace(k, () => parts[k]); }
if (/<\/script>/i.test(parts['/*__JS__*/'])) throw new Error('landing.js ne doit pas contenir de balise de fermeture de script');
if (/\{\{[a-z>]/.test(html)) throw new Error('Jeton non remplacé : ' + html.match(/\{\{[^}]*\}\}/)[0]);
const D = path.join(__dirname, 'dist'); fs.mkdirSync(D, { recursive: true });

const TITLE = 'Stabl · Logiciel de gestion de centre équestre, poney-club et écurie';
const ldHome = [APPLD, { '@type': 'WebSite', '@id': SITE + '#site', name: 'Stabl', alternateName: 'Stablapp', url: SITE, inLanguage: 'fr-FR', publisher: { '@id': SITE + '#org' } }, faqLD(C.FAQ)];
const hd = head({ path: '/', titleFull: TITLE, desc: DESC, ld: ldHome, preload: 'g-cockpit' });
const body = html.replace(/^<title>[^<]*<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '').replace(/<meta name="claude:[^>]*>\s*/, '').replace(/<link rel="pre(connect|load)"[^>]*>\s*/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\s*/, '');
const m = body.match(/^([\s\S]*?<\/style>)\s*/);
const index = hd + '\n' + m[1] + '\n</head>\n<body>\n' + body.slice(m[0].length) + '\n</body>\n</html>\n';
fs.writeFileSync(path.join(D, 'index.html'), index);
fs.writeFileSync(path.join(D, 'landing.html'), html);
pages.unshift({ path: '/', html: index, prio: 1, freq: 'weekly' });

/* ---------- Aperçu de l’accueil v2 : /apercu-accueil-v2/, hors index et hors plan du site ----------
   L’en-tête, le pied et le bloc « Changer de logiciel » viennent de l’accueil ; tout le reste de src/v2.html, v2.css et v2.js. */
(function () {
  const src = rd(path.join(S, 'landing.html')), v2 = rd(path.join(S, 'v2.html')).replace(/^<!--[\s\S]*?-->\s*/, '');
  const a = src.indexOf('<main>'), b = src.indexOf('</main>'), c = src.indexOf('<!-- ================= CHANGER DE LOGICIEL'), d = src.indexOf('<!-- ================= TARIFS');
  if ([a, b, c, d].some(x => x < 0) || !(a < c && c < d && d < b)) throw new Error('Accueil v2 : repères de landing.html introuvables');
  const frn = n => n.toLocaleString('fr-FR'), virg = n => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const TK = '<svg class="tk" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const offres2 = C.OFFRES.map((o, i) => `<article class="tf-c${o.v ? ' ved' : ''}" data-r style="--i:${i}">${o.v ? '<span class="tf-tag">Recommandée</span>' : ''}
<p class="tf-pour">${o.pour}</p><h3>${o.n}</h3><p class="tf-qui">${o.qui}</p>
<p class="tf-prix"><b><span class="m">${frn(o.p)}</span><span class="a">${frn(o.p * 10)}</span></b><span>€ HT<br><span class="m">par mois</span><span class="a">par an</span></span></p>
<p class="tf-an"><span class="m">Sans engagement, résiliable en un clic</span><span class="a">Soit ${virg(o.p * 10 / 12)} € HT par mois, 2 mois offerts</span></p>
<a class="btn ${o.v ? 'blanc' : 'sec'}" href="${APP_URL}?formule=${o.n.toLowerCase()}">Essayer 14 jours gratuits${I('arrow')}</a>
<p class="tf-base">${o.base}</p><ul>${o.l.map(l => `<li>${TK}<span>${l}</span></li>`).join('')}</ul></article>`).join('');
  const cell = v => v === 1 ? `<td class="oui">${TK}<span class="sr">Inclus</span></td>` : v === 0 ? '<td class="non"><span aria-hidden="true">–</span><span class="sr">Non inclus</span></td>' : `<td class="val">${v}</td>`;
  const detail2 = `<table><caption class="sr">Détail des formules Essentiel, Club et Domaine</caption><colgroup><col><col><col class="v"><col></colgroup><thead><tr><th scope="col"><span class="sr">Fonction</span></th>${C.OFFRES.map(o => `<th scope="col"${o.v ? ' class="v"' : ''}><b>${o.n}</b><small>${o.p} € HT/mois</small></th>`).join('')}</tr></thead>` +
    C.DETAIL.map(g => `<tbody><tr class="g"><th colspan="4" scope="colgroup">${g[0]}</th></tr>${g[2].map(rw => `<tr><th scope="row">${rw[0]}</th>${cell(rw[1])}${cell(rw[2])}${cell(rw[3])}</tr>`).join('')}</tbody>`).join('') + '</table>';
  let h = src.slice(0, a) + '<main>\n' + v2.replace('{{>changer}}', () => src.slice(c, d)).replace('{{>offres2}}', () => offres2).replace('{{>detail2}}', () => detail2) + '\n' + src.slice(b);
  h = h.replace('<div class="pg" id="top"', '<div class="pg nx" id="top"');
  const parts2 = { '/*__CSS__*/': CSS + '\n' + rd(path.join(S, 'v2.css')), '/*__ICONS__*/': parts['/*__ICONS__*/'], '/*__JS__*/': parts['/*__JS__*/'] + '\n;\n' + rd(path.join(S, 'v2.js')) };
  h = h.replace('{{>entete}}', () => G.entete('accueil')).replace('{{>pied}}', () => G.pied).replace('{{>faq}}', () => G.faqL(C.FAQ));
  h = h.replace(/\{\{tel:([a-z0-9-]+)(?::([a-z0-9-]*))?(?::(1))?\}\}/g, (m, n, k, vite) => tel(n, '', k || '', !!vite));
  h = h.replace(/\{\{demo:([a-z0-9-]+)\}\}/g, (m, r) => demo(r)).replace(/\{\{democlub:([a-z]+)\}\}/g, (m, k) => democlub(k));
  h = h.replace(/\{\{app\}\}/g, APP_URL).replace(/\{\{demobase\}\}/g, DEMO).replace(/\{\{passerelle\}\}/g, PASS).replace(/\{\{r\}\}/g, R).replace(/\{\{description\}\}/g, DESC).replace(/\{\{marque\}\}/g, () => lockup);
  h = h.replace(/\{\{i:([a-z_]+)\}\}/g, (m, n) => I(n)).replace(/\{\{logo:(\d+)\}\}/g, (m, n) => LOGO(+n));
  h = nb(h);
  for (const k in parts2) h = h.replace(k, () => parts2[k]);
  if (/\{\{[a-z>]/.test(h)) throw new Error('Accueil v2, jeton non remplacé : ' + h.match(/\{\{[^}]*\}\}/)[0]);
  const corps = h.replace(/^<title>[^<]*<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '').replace(/<meta name="claude:[^>]*>\s*/, '').replace(/<link rel="pre(connect|load)"[^>]*>\s*/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\s*/, '');
  const mm = corps.match(/^([\s\S]*?<\/style>)\s*/);
  const doc = head({ path: '/apercu-accueil-v2/', titleFull: 'Stabl · aperçu de la nouvelle page d’accueil', desc: DESC, noindex: true, preload: 'hd-cockpit' }).replace('noindex,follow', 'noindex,nofollow') + '\n' + mm[1] + '\n</head>\n<body>\n' + corps.slice(mm[0].length) + '\n</body>\n</html>\n';
  /* la page vit dans un sous-dossier : les captures se chargent depuis la racine du site */
  pages.push({ path: '/apercu-accueil-v2/', html: doc.replace(/(["'(])shots\//g, '$1' + SH), prio: 0, freq: 'never', noindex: true });
  /* depuis le 02/12, cette version EST la page d’accueil : même corps, en-tête indexable de l’accueil. L’aperçu reste en place pour les liens déjà partagés. */
  const accueil = head({ path: '/', titleFull: TITLE, desc: DESC, ld: ldHome, preload: 'hd-cockpit' }) + '\n' + mm[1] + '\n</head>\n<body>\n' + corps.slice(mm[0].length) + '\n</body>\n</html>\n';
  pages[0].html = accueil; fs.writeFileSync(path.join(D, 'index.html'), accueil);
})();

/* ---------- Site complet : dist/www ---------- */
const W = path.join(D, 'www'); fs.rmSync(W, { recursive: true, force: true });
for (const p of pages) { const f = p.path.endsWith('.html') ? path.join(W, p.path) : path.join(W, p.path, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, p.html); }
/* liens internes : chaque page citée doit exister (hors démo, passerelle, textes légaux, ancres) */
if (PAGES) { const ok = new Set(pages.map(p => p.path)), ext = /^\/(demo|passerelle|cgu|cgv|confidentialite|sous-traitance|essai|mentions-legales|icons|shots|onboarding)\//;
  for (const p of pages) for (const h of p.html.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/href="(\/[^"#?]*)/g)) { const u = h[1]; if (!ok.has(u) && !ext.test(u) && u !== '/manifest.webmanifest') throw new Error('Lien cassé ' + u + ' dans ' + p.path); } }
/* toute capture citée doit exister */
for (const p of pages) (p.html.match(/shots\/[a-z0-9-]+\.(webp|png|jpg)/g) || []).forEach(f => { if (!fs.existsSync(path.join(__dirname, f))) throw new Error('Capture absente : ' + f + ' (' + p.path + ')'); });
const LEGAL = ['cgu', 'cgv', 'confidentialite', 'sous-traitance', 'essai', 'mentions-legales'];
const urls = pages.filter(p => !p.noindex).map(p => [p.path, p.prio, p.freq]).concat([['/demo/', 0.7, 'weekly'], ['/passerelle/', 0.6, 'monthly']], LEGAL.map(k => ['/' + k + '/', 0.2, 'yearly']));
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(u => `<url><loc>${SITE}${u[0].replace(/^\//, '')}</loc><lastmod>${TODAY}</lastmod><changefreq>${u[2]}</changefreq><priority>${u[1].toFixed(1)}</priority></url>`).join('\n') + '\n</urlset>\n';
const robots = 'User-agent: *\nAllow: /\nDisallow: /onboarding/\n\nSitemap: ' + SITE + 'sitemap.xml\n';
for (const d of [D, W]) { fs.writeFileSync(path.join(d, 'sitemap.xml'), sitemap); fs.writeFileSync(path.join(d, 'robots.txt'), robots); }
const prev = index.replace(/(["'(])\/?shots\//g, '$1../shots/');
fs.writeFileSync(path.join(D, 'preview.html'), prev);
console.log('dist/www', pages.length + ' pages, accueil ' + (index.length / 1024 | 0) + ' Ko');
