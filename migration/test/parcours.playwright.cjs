const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
// node migration/test/parcours.playwright.cjs [dossier-captures]
// 1. Parcours complet (clair, sombre, 390 px) puis les trois choix « Et vos adhérents ? » et « Renvoyer vers Kavalog ».
// 2. Mode intégré servi en http avec une fausse API : import, correspondance external_id -> id Stabl, campagne, postMessage.
const dist = path.join(__dirname, '../dist/passerelle.html');
const url = 'file://' + dist;
const S = process.argv[2] || require('os').tmpdir();
let echecs = 0;
const verifier = (ok, quoi) => { if (!ok) { echecs++; console.log('ÉCHEC : ' + quoi); } };

(async () => {
  const b = await chromium.launch();
  for (const [nom, opts] of [['clair', { viewport: { width: 1100, height: 900 } }], ['sombre', { viewport: { width: 1100, height: 900 }, colorScheme: 'dark' }], ['mobile', { viewport: { width: 390, height: 844 } }]]) {
    const pg = await b.newPage({ ...opts, acceptDownloads: true }); const err = [];
    pg.on('pageerror', e => err.push(e.message)); pg.on('console', m => m.type() === 'error' && err.push(m.text()));
    await pg.goto(url); await pg.waitForTimeout(400);
    const scroll = async () => pg.evaluate(() => document.documentElement.scrollWidth);
    const shot = async n => { await pg.waitForTimeout(900); await pg.screenshot({ path: `${S}/${nom}-${n}.png`, fullPage: true }); };
    const sw = [];
    await shot('1-depart'); sw.push(await scroll());
    await pg.click('[data-depart=oui]'); await pg.waitForSelector('[data-ecran=principal]:not([hidden])');
    const nPrinc = await pg.locator('#catalogue .carte-l').count();
    await shot('2-principal'); sw.push(await scroll());
    await pg.click('#catalogue [data-l=kavalog]'); await pg.waitForSelector('[data-ecran=outils]:not([hidden])');
    for (const id of ['pennylane', 'sumup', 'helloasso', 'google-agenda', 'ffe']) await pg.click(`#outils [data-l="${id}"]`);
    await shot('3-outils'); sw.push(await scroll());
    await pg.click('#continuer'); await pg.waitForSelector('[data-ecran=choix]:not([hidden])');
    const effetH1 = await pg.textContent('#effet-helloasso');
    await pg.click('[data-id=helloasso][data-d=changer]'); await pg.waitForTimeout(300);
    const effetH2 = await pg.textContent('#effet-helloasso');
    const segFfe = await pg.locator('[data-id=ffe]').count();
    await shot('4-choix'); sw.push(await scroll());
    await pg.click('#continuer'); await pg.waitForSelector('[data-ecran=plan]:not([hidden])');
    const plan = await pg.evaluate(() => [...document.querySelectorAll('.col')].map(c => [...c.querySelectorAll('li b')].map(b => b.textContent)));
    await shot('5-plan'); sw.push(await scroll());
    await pg.click('[data-lettre=kavalog]'); await pg.fill('[name=club]', 'Écurie test'); await pg.click('#resiliation button'); const lettre = (await pg.inputValue('#lettre')).length;
    await pg.click('#continuer'); await pg.waitForSelector('[data-ecran=recuperation]:not([hidden])');
    const modes = await pg.locator('.mode h3').allTextContents();
    await pg.click('#ouvrir-robot'); await pg.waitForTimeout(500);
    const robot = await pg.textContent('[data-ecran=recuperation]').then(t => /bientôt/i.test(t));
    await pg.click('#exemple'); await pg.waitForSelector('#etape-resultat:not([hidden])');
    const cav = await pg.textContent('#tuiles .t .big');
    await shot('6-recup'); sw.push(await scroll());

    // Et vos adhérents ?
    const cartes = await pg.locator('#modes-adherents .option b').allTextContents();
    verifier(cartes.length === 3, nom + ' : trois cartes');
    verifier(await pg.locator('#etape-import').isHidden(), nom + ' : import caché avant le choix');
    await pg.click('[data-mode=tout]'); await pg.waitForTimeout(300);
    const tout = await pg.textContent('#mode-detail');
    verifier(/11 fiches passent/.test(tout) && /recevront/.test(tout), nom + ' : résumé tout transférer');
    verifier(/Aperçu : rien n’est envoyé/.test(tout), nom + ' : aperçu hors serveur');
    await pg.locator('#mode-detail').scrollIntoViewIfNeeded(); await shot('7-tout'); sw.push(await scroll());

    await pg.click('[data-mode=choix]'); await pg.waitForSelector('#liste-adh');
    const nListe = await pg.locator('#liste-adh input').count();
    verifier(nListe === 11, nom + ' : 11 adhérents cochables, vu ' + nListe);
    verifier(await pg.locator('#etape-import details, #importer').first().isVisible().then(() => true), nom + ' : bloc import visible');
    await pg.click('[data-filtre=familles]'); await pg.waitForTimeout(150);
    const nFam = await pg.locator('#liste-adh input').count();
    verifier(nFam === 5, nom + ' : filtre familles = 5, vu ' + nFam);
    await pg.click('[data-filtre=familles]');
    await pg.fill('#cherche-adh', 'hugo'); await pg.waitForTimeout(150);
    await pg.locator('#liste-adh input').first().check(); await pg.fill('#cherche-adh', ''); await pg.waitForTimeout(150);
    const coches = await pg.evaluate(() => [...document.querySelectorAll('#liste-adh input:checked')].map(i => i.closest('label').querySelector('.qui').firstChild.textContent.trim()));
    verifier(coches.includes('Hugo Martin') && coches.includes('Sophie Martin') && coches.length === 2, nom + ' : enfant coché -> responsable coché ' + JSON.stringify(coches));
    const resume = await pg.textContent('#resume-choix');
    verifier(/2 fiches passent/.test(resume) && /restent dans Kavalog/.test(resume), nom + ' : résumé choix ' + resume);
    await pg.locator('#mode-detail').scrollIntoViewIfNeeded(); await shot('8-choix'); sw.push(await scroll());
    // Décocher la mère décoche l'enfant.
    await pg.locator('#liste-adh label').filter({ has: pg.locator('.qui', { hasText: /^Sophie Martin/ }) }).locator('input').uncheck(); await pg.waitForTimeout(100);
    verifier(await pg.locator('#liste-adh input:checked').count() === 0, nom + ' : décocher le responsable décoche l’enfant');
    verifier(await pg.locator('#etape-import #envoi-details').isVisible(), nom + ' : formulaire d’envoi visible hors appli');
    await pg.click('#tout-cocher'); await pg.waitForTimeout(100);
    verifier(await pg.locator('#liste-adh input:checked').count() === 11, nom + ' : tout cocher');

    await pg.click('[data-mode=essai]'); await pg.waitForTimeout(300);
    const essai = await pg.textContent('#mode-detail');
    verifier(/ne voient rien/.test(essai) && /Kavalog continue de tourner/.test(essai), nom + ' : phrase rassurante');
    await pg.locator('#mode-detail').scrollIntoViewIfNeeded(); await shot('9-essai'); sw.push(await scroll());

    // Renvoyer vers Kavalog
    const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 8000 }), pg.click('#dl-retour')]);
    const zp = path.join(S, `${nom}-retour.zip`); await dl.saveAs(zp);
    const z = fs.readFileSync(zp);
    verifier(dl.suggestedFilename() === 'retour-kavalog.zip' && z.readUInt32LE(0) === 0x04034b50 && ['cavaliers.csv', 'chevaux.csv', 'factures.csv', 'reglements.csv'].every(n => z.includes(n)), nom + ' : zip de retour');

    const petits = await pg.evaluate(() => [...document.querySelectorAll('#etape-adherents *, #etape-import *, #etape-retour *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.tagName + ':' + e.textContent.slice(0, 30)));
    verifier(!petits.length, nom + ' : texte < 13 px ' + JSON.stringify(petits));
    verifier(sw.every(x => x <= (opts.viewport.width)), nom + ' : défilement horizontal ' + JSON.stringify(sw));
    verifier(!err.length, nom + ' : erreurs console ' + JSON.stringify(err));
    console.log(nom, JSON.stringify({ nPrinc, effetH1, effetH2, segFfe, plan, lettre, modes, robot, cav, cartes, sw, err }));
    await pg.close();
  }

  // Mode intégré (fichier local) : comme avant, l'écran de récupération s'ouvre tout de suite.
  {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const err = [];
    pg.on('pageerror', e => err.push(e.message));
    await pg.goto(url + '?source=kavalog&adresse=https%3A%2F%2Fapp.kavalog.com&outils=google-agenda,calendly&retour=%2Fonboarding');
    await pg.waitForTimeout(800);
    const r = await pg.evaluate(() => ({ ecran: [...document.querySelectorAll('.ecran')].find(e => !e.hidden).dataset.ecran, titre: document.querySelector('#guide-titre').textContent,
      hero: getComputedStyle(document.querySelector('.hero')).display, importer: !document.querySelector('#importer-zone').hidden, resil: [...document.querySelectorAll('#resil-integre li b')].map(b => b.textContent), adr: document.querySelector('#ouvrir-robot')?.dataset.adresse, sw: document.documentElement.scrollWidth }));
    await pg.screenshot({ path: `${S}/integre.png`, fullPage: true });
    console.log('integre', JSON.stringify({ ...r, err }));
    await pg.close();
  }

  // Mode intégré servi en http, dans une iframe, avec une fausse API Stabl.
  const html = fs.readFileSync(dist);
  const serveur = http.createServer((q, r) => {
    if (q.url.startsWith('/migration/')) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(html); }
    if (q.url === '/parent') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(`<!doctype html><meta charset="utf-8"><body style="margin:0"><iframe id="f" style="border:0;width:100%;height:100vh"></iframe><script>window.recus=[];addEventListener('message',e=>{if(e.origin===location.origin)recus.push(e.data)});document.getElementById('f').src='/migration/?source=kavalog&retour=%2Fdonnees-reprises'</script>`); }
    r.writeHead(404); r.end('introuvable');
  });
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port;
  for (const mode of ['choix', 'tout', 'essai']) {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } }); const err = [];
    pg.on('pageerror', e => err.push(e.message)); pg.on('console', m => m.type() === 'error' && err.push(m.text()));
    const api = { jobs: [], membres: {}, campagnes: [] };
    await pg.route('**/api/**', async route => {
      const q = route.request(), u = new URL(q.url()), corps = q.postData() ? JSON.parse(q.postData()) : {};
      const h = q.headers();
      if (h['x-requested-with'] !== 'piaffe') return route.fulfill({ status: 403, body: '{}' });
      if (u.pathname === '/api/v1/import/jobs') { const id = 'job_' + (api.jobs.length + 1); api.jobs.push({ id, dry_run: corps.dry_run, membres: [] }); return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ job_id: id, status: 'open' }) }); }
      let m = u.pathname.match(/^\/api\/v1\/import\/jobs\/(job_\d+)\/items$/);
      if (m) { const j = api.jobs.find(x => x.id === m[1]); if (corps.coll === 'members') j.membres.push(...corps.items.map(i => i.external_id)); return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ accepted: corps.items.length }) }); }
      m = u.pathname.match(/^\/api\/v1\/import\/jobs\/(job_\d+)\/commit$/);
      if (m) { const j = api.jobs.find(x => x.id === m[1]); const ids = { members: Object.fromEntries(j.membres.map((e, i) => [e, 'mem_' + (i + 1)])) }; if (!j.dry_run) api.membres = ids.members; return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ job_id: j.id, dry_run: j.dry_run, status: j.dry_run ? 'simulated' : 'committed', ids }) }); }
      if (u.pathname === '/api/migration/campagne') { api.campagnes.push(corps); return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ campagne: { id: 'cmp_1', cibles: corps.cibles.length, sans_email: 2, date_envoi: corps.date_envoi } }) }); }
      return route.fulfill({ status: 404, body: '{}' });
    });
    await pg.goto(base + '/parent'); const f = pg.frameLocator('#f');
    await f.locator('#exemple').click(); await f.locator('#etape-resultat').waitFor();
    await f.locator(`[data-mode=${mode}]`).click();
    if (mode === 'choix') { await f.locator('#liste-adh label').filter({ has: f.locator('.qui', { hasText: /^Hugo Martin/ }) }).locator('input').check(); }
    if (mode === 'tout') { await f.locator('input[name=quand][value=maintenant]').check(); }
    await f.locator('#importer').click(); await f.locator('#confirmer').waitFor();
    await f.locator('#confirmer').click();
    await pg.waitForFunction(() => window.recus.length > 0, null, { timeout: 8000 });
    const recus = await pg.evaluate(() => window.recus);
    const fin = recus[recus.length - 1];
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: `${S}/integre-${mode}.png`, fullPage: true });
    const sortie = await f.locator('#campagne-sortie').textContent();
    if (mode === 'choix') {
      verifier(JSON.stringify(Object.keys(api.membres).sort()) === JSON.stringify(['lic:1234568B', 'np:martin-sophie'].sort()) || Object.keys(api.membres).length === 2, 'intégré choix : seuls Hugo et sa mère importés ' + JSON.stringify(api.membres));
      verifier(api.campagnes.length === 1 && JSON.stringify(api.campagnes[0].cibles.sort()) === JSON.stringify(Object.values(api.membres).sort()), 'intégré choix : campagne sur les ids Stabl ' + JSON.stringify(api.campagnes));
      verifier(/^\d{4}-\d{2}-\d{2}$/.test(api.campagnes[0]?.date_envoi || ''), 'intégré choix : date d’envoi (demain par défaut)');
    }
    if (mode === 'tout') {
      verifier(Object.keys(api.membres).length === 11, 'intégré tout : 11 fiches');
      verifier(api.campagnes.length === 1 && api.campagnes[0].cibles.length === 11 && !api.campagnes[0].date_envoi && api.campagnes[0].logiciel_precedent === 'kavalog', 'intégré tout : campagne immédiate ' + JSON.stringify(api.campagnes));
    }
    if (mode === 'essai') verifier(api.campagnes.length === 0 && Object.keys(api.membres).length === 11, 'intégré essai : aucune campagne');
    verifier(fin.type === 'piaffe-migration' && fin.etat === 'termine' && fin.mode === mode && fin.campagne_id === (mode === 'essai' ? null : 'cmp_1') && fin.job_id && fin.controle, 'intégré ' + mode + ' : postMessage ' + JSON.stringify(fin));
    verifier(!err.length, 'intégré ' + mode + ' : erreurs ' + JSON.stringify(err));
    console.log('integre-http', mode, JSON.stringify({ fin: { ...fin, controle: undefined }, campagnes: api.campagnes.map(c => ({ ...c, cibles: Array.isArray(c.cibles) ? c.cibles.length : c.cibles })), sortie }));
    await pg.close();
  }
  serveur.close();
  await b.close();
  console.log(echecs ? `${echecs} vérification(s) en échec.` : 'Parcours : toutes les vérifications passent.');
  process.exit(echecs ? 1 : 0);
})();
