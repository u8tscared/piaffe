// Essai de bout en bout du robot sur le FAUX Kavalog (imitation WebDev, voir essais/faux-kavalog/LISEZMOI.md).
//   node migration/essais/robot-kavalog.cjs                      (3 variantes × connexion par codes et assistée, + espace cavalier)
//   node migration/essais/robot-kavalog.cjs --variantes 2 --modes codes --rapide
// Modes : codes (identifiant et mot de passe confiés, migrerAvecAcces), assistee (serveur-local.mjs + vue en direct :
// le « gérant » clique et tape dans l'image), cavalier (espace cavalier d'une famille), refus (mauvais mot de passe).
// Pour chaque essai : mêmes chiffres que le faux Kavalog (cavaliers, familles, chevaux, factures, reste dû, règlements,
// créneaux), aucune action dangereuse dans le journal du faux Kavalog, aucun mot de passe dans les journaux, durée.
const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const VARIANTES = String(arg('variantes', '1,2,3')).split(',').map(Number);
const MODES = String(arg('modes', 'codes,assistee,cavalier,refus')).split(',');
const RAPIDE = process.argv.includes('--rapide');
const DETAIL = arg('detail', '');
const CODE = 'ECURIES_DES_TILLEULS', MDP_BO = 'Tilleuls-2026', MDP_CAV = 'Cavalier-2026';
const attendre = ms => new Promise(r => setTimeout(r, ms));
const ok = [], ko = [], bilan = [];
const verifier = (c, m) => { (c ? ok : ko).push(m); console.log(c ? '  ✓' : '  ✗', m); };

function lancer(fichier, args, env = {}) {
  const p = spawn(process.execPath, [path.join(__dirname, fichier), ...args], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  p.journal = ''; p.stdout.on('data', d => p.journal += d); p.stderr.on('data', d => p.journal += d);
  return p;
}
function requete(url, { methode = 'GET', corps = null } = {}) {
  return new Promise((r, j) => {
    const q = http.request(url, { method: methode, headers: corps ? { 'content-type': 'application/json' } : {} }, res => { const b = []; res.on('data', d => b.push(d)); res.on('end', () => { const t = Buffer.concat(b).toString('utf8'); try { r({ code: res.statusCode, json: JSON.parse(t) }); } catch { r({ code: res.statusCode, texte: t }); } }); });
    q.on('error', j); if (corps) q.write(JSON.stringify(corps)); q.end();
  });
}
function adapter(p) {
  return { goto: (u, o) => p.goto(u, o), url: () => p.url(), evaluate: (fn, a) => p.evaluate(fn, a), mouse: { click: (x, y) => p.mouse.click(x, y), wheel: o => p.mouse.wheel(o.deltaX || 0, o.deltaY || 0) }, keyboard: { type: t => p.keyboard.type(t), press: k => p.keyboard.press(k) } };
}

// Compare le paquet du robot aux vrais totaux du faux Kavalog.
function comparer(etiquette, paquet, vrai, { cavalier = false } = {}) {
  const c = paquet.controle || {};
  const ligne = { essai: etiquette, cavaliers: `${c.cavaliers}/${vrai.cavaliers}`, familles: `${c.foyers}/${vrai.familles}`, chevaux: `${c.chevaux}/${vrai.chevaux}`, factures: `${c.factures}/${vrai.factures}`, reste_du: `${c.impayes_factures_ttc}/${vrai.reste_du}`, reglements: `${c.reglements}/${vrai.reglements}`, reprises: `${c.reprises}/${vrai.reprises ?? '-'}` };
  bilan.push(ligne);
  if (cavalier) {
    verifier(c.factures === vrai.factures, `${etiquette} : factures de la famille (${c.factures} / ${vrai.factures})`);
    verifier(Math.abs((c.impayes_factures_ttc || 0) - vrai.reste_du) < 0.01, `${etiquette} : reste dû de la famille (${c.impayes_factures_ttc} / ${vrai.reste_du})`);
    verifier(c.cavaliers >= 1, `${etiquette} : fiche du cavalier lue (${c.cavaliers})`);
    verifier(c.reprises >= 1, `${etiquette} : reprises du cavalier lues (${c.reprises})`);
    return;
  }
  verifier(c.cavaliers === vrai.cavaliers, `${etiquette} : cavaliers (${c.cavaliers} / ${vrai.cavaliers})`);
  verifier(c.foyers === vrai.familles, `${etiquette} : familles (${c.foyers} / ${vrai.familles})`);
  verifier(c.chevaux === vrai.chevaux, `${etiquette} : chevaux (${c.chevaux} / ${vrai.chevaux})`);
  verifier(c.factures === vrai.factures, `${etiquette} : factures et avoirs, deux saisons (${c.factures} / ${vrai.factures})`);
  verifier(Math.abs((c.impayes_factures_ttc || 0) - vrai.reste_du) < 0.01, `${etiquette} : reste dû (${c.impayes_factures_ttc} € / ${vrai.reste_du} €)`);
  verifier(c.reglements === vrai.reglements, `${etiquette} : règlements (${c.reglements} / ${vrai.reglements})`);
  verifier(c.reprises === vrai.reprises, `${etiquette} : créneaux du planning (${c.reprises} / ${vrai.reprises})`);
  const ch = paquet.chevaux || [];
  verifier(ch.filter(x => x.sire).length >= 44 && ch.filter(x => x.puce).length >= 38 && ch.filter(x => x.ueln).length >= 44, `${etiquette} : SIRE, UELN et puces repris (${ch.filter(x => x.sire).length} SIRE, ${ch.filter(x => x.ueln).length} UELN, ${ch.filter(x => x.puce).length} puces)`);
  verifier(ch.filter(x => x.proprietaire).length === vrai.chevaux_proprietaires, `${etiquette} : chevaux reliés à leur propriétaire (${ch.filter(x => x.proprietaire).length} / ${vrai.chevaux_proprietaires})`);
  const p = paquet.personnes || [];
  verifier(p.filter(x => x.prenom === 'Léa' && x.nom === 'Martin' && x.roles.includes('cavalier')).length === 2, `${etiquette} : homonymes « MARTIN Léa » gardés distincts`);
  verifier(p.some(x => /[éèëïôæ]/i.test(x.prenom || '')), `${etiquette} : accents conservés`);
}

async function journalDangereux(base) {
  const j = (await requete(base + '/__essai/journal')).json || [];
  return { dangereux: j.filter(x => x.dangereux), expirees: j.filter(x => x.action === 'EXPIREE'), n: j.length };
}

async function essaiCodes(nav, base, vrai, V, { cavalier = false } = {}) {
  const { migrerAvecAcces } = await import('../robot/entree.mjs');
  const ctx = await nav.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  const p = await ctx.newPage(); const erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  const etats = [];
  await requete(base + '/__essai/raz', { methode: 'POST' });
  const t0 = Date.now();
  const id = cavalier ? vrai.compte_cavalier.identifiant : 'secretariat', mdp = cavalier ? MDP_CAV : MDP_BO;
  const r = await migrerAvecAcces(adapter(p), { adresse: `${base}/${CODE}/`, identifiant: id, motDePasse: mdp, ajouterScript: s => p.addInitScript(s), pause: RAPIDE ? 150 : 300, fiches: false, limiteMs: 12 * 60e3, logiciel: 'kavalog', famille: 'equestre', surEtat: e => etats.push(JSON.stringify(e)) });
  const duree = Math.round((Date.now() - t0) / 1000);
  const etiquette = `variante ${V} · ${cavalier ? 'espace cavalier' : 'codes'}`;
  console.log(`  ${etiquette} : ${duree} s · ${r.message || ''} · par type : ${(r.resume || []).map(x => x.genre + ' ' + x.lignes).join(', ')}`);
  if (DETAIL) fs.writeFileSync(`${DETAIL}-v${V}-${cavalier ? 'cav' : 'codes'}.json`, JSON.stringify({ trace: r.trace, tables: (r.capture?.tables || []).map(t => ({ titre: t.titre, url: t.url, entetes: t.entetes, n: t.lignes.length })), sources: r.paquet?.sources, controle: r.paquet?.controle, avert: (r.paquet?.avertissements || []).slice(0, 80) }, null, 1));
  verifier(r.ok, `${etiquette} : copie réussie`);
  if (r.ok) comparer(etiquette, r.paquet, cavalier ? (await requete(`${base}/__essai/totaux?compte=${vrai.compte_cavalier.code}`)).json : vrai, { cavalier });
  const j = await journalDangereux(base);
  verifier(!j.dangereux.length, `${etiquette} : aucune action dangereuse (${j.dangereux.map(x => x.action).join(', ') || 'aucune'}) sur ${j.n} requêtes`);
  verifier(!j.expirees.length, `${etiquette} : session jamais perdue`);
  verifier(!JSON.stringify(r).includes(mdp) && !etats.join('').includes(mdp), `${etiquette} : mot de passe absent du résultat et des états`);
  verifier(!erreurs.length, `${etiquette} : aucune erreur JavaScript dans la page (${erreurs.slice(0, 2).join(' | ')})`);
  verifier(duree < 12 * 60, `${etiquette} : durée raisonnable (${duree} s)`);
  bilan[bilan.length - 1] && (bilan[bilan.length - 1].duree = duree + ' s');
  if (r.recette) verifier(!/MARTIN|Léa|@gmail|FA2026|C00\d\d|Tilleuls-2026|Cavalier-2026/.test(JSON.stringify(r.recette)), `${etiquette} : la recette apprise ne contient aucune donnée du club`);
  await ctx.close();
  return r;
}

async function essaiAssiste(nav, base, vrai, V) {
  const PORT_ROBOT = 4870 + V;
  const robot = lancer('../robot/serveur-local.mjs', [], { PIAFFE_ROBOT_LOCAL: '1', PORT: String(PORT_ROBOT) });
  const R = `http://localhost:${PORT_ROBOT}/api/v1/migration/robot`;
  for (let k = 0; k < 60; k++) { await attendre(500); if (await requete(`http://localhost:${PORT_ROBOT}/api/v1/migration/robot/x/flux`).then(() => true, () => false)) break; }
  await requete(base + '/__essai/raz', { methode: 'POST' });
  const etiquette = `variante ${V} · connexion assistée`;
  const t0 = Date.now();
  try {
    // où sont les champs sur l'écran (même taille d'écran que le robot), comme le gérant les voit dans l'image
    const ctx = await nav.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
    await p.goto(`${base}/${CODE}/`); const boite = await p.locator('#A1').boundingBox(); await ctx.close();
    await requete(base + '/__essai/raz', { methode: 'POST' });
    const s = (await requete(R, { methode: 'POST', corps: { adresse: `${base}/${CODE}/` } })).json;
    verifier(!!s?.id, `${etiquette} : session ouverte`);
    // le flux d'état (SSE)
    let phase = 'connexion', controle = null, dernier = '';
    const flux = http.get(`${R}/${s.id}/flux`, res => { let tampon = ''; res.on('data', d => { tampon += d; let i; while ((i = tampon.indexOf('\n\n')) >= 0) { const bloc = tampon.slice(0, i); tampon = tampon.slice(i + 2); if (!/^event: etat/m.test(bloc)) continue; try { const e = JSON.parse(/^data: (.*)$/m.exec(bloc)[1]); if (e.phase) phase = e.phase; if (e.controle) controle = e.controle; dernier = e.progression || dernier; } catch { /* rien */ } } }); });
    await attendre(2500);
    const entree = e => requete(`${R}/${s.id}/entree`, { methode: 'POST', corps: e });
    await entree({ type: 'clic', x: boite.x + boite.width / 2, y: boite.y + boite.height / 2 });
    await entree({ type: 'texte', texte: 'secretariat' }); await entree({ type: 'touche', touche: 'Tab' });
    await entree({ type: 'texte', texte: MDP_BO }); await entree({ type: 'touche', touche: 'Enter' });
    const fin = Date.now() + 14 * 60e3;
    while (Date.now() < fin && !['termine', 'erreur'].includes(phase)) { await attendre(2000); }
    flux.destroy();
    verifier(phase === 'termine', `${etiquette} : copie terminée (${phase}${dernier ? ', ' + dernier : ''})`);
    const duree = Math.round((Date.now() - t0) / 1000);
    const cap = (await requete(`${R}/${s.id}/capture`)).json;
    const { tablesDeCapture } = await import('../core/capture.mjs');
    const { construirePaquet } = await import('../core/paquet.mjs');
    const paquet = construirePaquet(tablesDeCapture(cap));
    console.log(`  ${etiquette} : ${duree} s · tables : ${(cap.tables || []).map(t => t.titre + ' ' + t.lignes.length).join(', ').slice(0, 300)}`);
    if (DETAIL) fs.writeFileSync(`${DETAIL}-v${V}-assistee.json`, JSON.stringify({ tables: (cap.tables || []).map(t => ({ titre: t.titre, url: t.url, entetes: t.entetes, n: t.lignes.length })), controle: paquet.controle, sources: paquet.sources }, null, 1));
    comparer(etiquette, paquet, vrai);
    bilan[bilan.length - 1].duree = duree + ' s';
    const j = await journalDangereux(base);
    verifier(!j.dangereux.length, `${etiquette} : aucune action dangereuse (${j.dangereux.map(x => x.action).join(', ') || 'aucune'}) sur ${j.n} requêtes`);
    verifier(!j.expirees.length, `${etiquette} : session jamais perdue`);
    verifier(!robot.journal.includes(MDP_BO) && !JSON.stringify(cap).includes(MDP_BO), `${etiquette} : mot de passe absent du journal du robot et de la capture`);
    verifier(duree < 14 * 60, `${etiquette} : durée raisonnable (${duree} s)`);
  } catch (e) { verifier(false, `${etiquette} : ${e.stack || e.message}`); }
  finally { robot.kill(); }
}

async function essaiRefus(nav, base, V) {
  const { migrerAvecAcces } = await import('../robot/entree.mjs');
  const ctx = await nav.newContext(); const p = await ctx.newPage();
  const r = await migrerAvecAcces(adapter(p), { adresse: `${base}/${CODE}/`, identifiant: 'secretariat', motDePasse: 'pas-le-bon', ajouterScript: s => p.addInitScript(s) });
  verifier(!r.ok && r.pourquoi === 'codes', `variante ${V} · mauvais mot de passe : refus signalé simplement (${r.message})`);
  await ctx.close();
}

(async () => {
  const nav = await chromium.launch();
  const t0 = Date.now();
  try {
    for (const V of VARIANTES) {
      const PORT = 4860 + V, base = `http://localhost:${PORT}`;
      const faux = lancer('faux-kavalog/serveur.mjs', ['--port', String(PORT), '--variante', String(V), '--unite', V === 2 ? 'heures' : 'FERS', ...(RAPIDE ? ['--delai', '50-250'] : [])]);
      for (let k = 0; k < 60; k++) { await attendre(300); if (await requete(base + '/__essai/totaux').then(() => true, () => false)) break; }
      try {
        const vrai = (await requete(base + '/__essai/totaux')).json;
        console.log(`\nVariante ${V} (${vrai.unite}) : ${vrai.cavaliers} cavaliers, ${vrai.familles} familles, ${vrai.chevaux} chevaux, ${vrai.factures} factures, reste dû ${vrai.reste_du} €`);
        if (MODES.includes('refus')) await essaiRefus(nav, base, V);
        if (MODES.includes('codes')) await essaiCodes(nav, base, vrai, V);
        if (MODES.includes('assistee')) await essaiAssiste(nav, base, vrai, V);
        if (MODES.includes('cavalier') && V === 1) await essaiCodes(nav, base, vrai, V, { cavalier: true });
      } finally { faux.kill(); }
    }
  } catch (e) { ko.push('Échec : ' + (e.stack || e.message)); console.log(e); }
  finally { await nav.close(); }
  console.log('\nBilan (robot / faux Kavalog) :');
  console.table(bilan);
  console.log(`Durée totale : ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(ko.length ? `${ko.length} contrôle(s) en échec sur ${ok.length + ko.length}.` : `${ok.length} contrôles réussis (faux Kavalog).`);
  process.exit(ko.length ? 1 : 0);
})();
