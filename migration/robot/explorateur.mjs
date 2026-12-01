// Moteur d'exploration du robot Stabl, indépendant du navigateur qui l'exécute.
// `page` suit l'interface commune à Playwright et Puppeteer : goto(url), url(), evaluate(fn, arg).
// Utilisé par le robot côté serveur (aucune installation chez le club). Mêmes règles que l'extension :
// lecture seule, seul le bouton « suivant » est cliqué, liens dangereux ignorés, pause entre les pages.
import { extrairePage, cliquer, empreinte, choisirPageSuivante } from '../extension/extraire.js';
import { interdit } from './garde-fous.mjs';

const dormir = ms => new Promise(r => setTimeout(r, ms));
const sig = t => t.entetes.map(h => String(h).toLowerCase().trim()).join('|');
// Jetons de session dans l'adresse (WebDev : /CTX_1234-5-abc/PAGE_X/SYNC_12, AWPID=, jsessionid) : retirés, ils changent à chaque page.
const SESSION = /^(CTX_.+|SYNC_\d+|AWP_?CSESSION.*|[\w-]*;jsessionid=.*)$/i;
export const sansSession = url => { const u = new URL(url); for (const k of [...u.searchParams.keys()]) if (/^(awpid|ctx|sync|jsessionid|sid|phpsessid)$/i.test(k)) u.searchParams.delete(k); u.pathname = u.pathname.split('/').filter(x => !SESSION.test(x)).join('/'); return u.href; };
const cheminDe = url => { const u = new URL(sansSession(url)); for (const k of [...u.searchParams.keys()]) if (/^(page|p|pg|np|num_?page|offset|start|debut)$/i.test(k)) u.searchParams.delete(k); return u.pathname + (u.search || ''); };
// Site à « postback » (WebDev, ASP.NET WebForms, JSF) : la page affichée ne correspond pas à l'adresse (le formulaire
// renvoie la page suivante à l'adresse de la précédente). Une liste se reconnaît alors à son titre et à ses colonnes.
// Écran de connexion (session expirée) : champ mot de passe, et rien qui ressemble à une liste (les vieux logiciels
// mettent le formulaire de connexion dans des tableaux de mise en page : « tables » n'est donc pas vide).
const ecranDeConnexion = p => p.connexion && p.tables.reduce((a, t) => a + t.lignes.length, 0) < 5;
const postback = url => /\/CTX_[^/]+\/|\/SYNC_\d+|WD\d+AWP|\.aspx(\?|$)|\.xhtml(\?|$)|\.jsf(\?|$)/i.test(url);

export class Explorateur {
  constructor(page, { pause = 700, maxPages = 150, maxFiches = 3000, fiches = true, signal = { arret: false }, surEtat = () => {}, surPage = null, permis = null, reconnecter = null, tropTard = () => false, avantLecture = null } = {}) {
    // surPage(url) : appelé après la lecture de chaque écran (robot de la page) ; permis(url) : garde-fou des adresses.
    // reconnecter() : reconnexion après une session expirée au milieu de la copie (seulement si on a les codes) ;
    // tropTard() : la limite de durée de la copie (sans elle, 3 000 fiches détaillées dépassent largement la démo).
    // avantLecture() : élargit le filtre de l'écran (« Saison 2026-2027 » -> « Toutes les saisons ») avant de lire.
    Object.assign(this, { page, pause, maxPages, maxFiches, fiches, signal, surEtat, surPage, permis, reconnecter, tropTard, avantLecture });
    this.reconnexions = 0;
    this.tables = []; this.fiches_ = []; this.etapes = []; this.incidents = []; this.journal = []; this.pages = 0;
  }
  noter(m) { this.journal.push(m); this.journal = this.journal.slice(-40); this.surEtat(this.etat()); }
  etat(progression = null) {
    return { progression, journal: this.journal.slice(-6), lignes: this.tables.reduce((a, t) => a + t.lignes.length, 0), listes: this.tables.map(t => ({ titre: t.titre, n: t.lignes.length })), fiches: this.fiches_.length, pages: this.pages };
  }
  async lire() {
    let p = await this.page.evaluate(extrairePage);
    // Écran « Chargement en cours… » : on attend la liste (20 s au plus) au lieu de passer à la suite les mains vides.
    for (let t = Date.now(); p.attente && Date.now() - t < 20000;) {
      await dormir(500);
      try { p = await this.page.evaluate(extrairePage); } catch { /* navigation en cours */ }
    }
    return p;
  }
  // Session expirée au milieu (page de connexion à la place de la liste) : on se reconnecte (3 fois au plus) et on rouvre l'adresse.
  async seReconnecter(url) {
    if (!this.reconnecter || this.reconnexions >= 3) return false;
    this.reconnexions++;
    this.noter('Session expirée : reconnexion…');
    let ok = false; try { ok = !!(await this.reconnecter()); } catch { ok = false; }
    if (ok && url) await this.aller(url);
    return ok;
  }
  async attendreChangement(avant) {
    for (let i = 0; i < 40; i++) {
      await dormir(250);
      try { const e = await this.page.evaluate(empreinte); if (e !== avant) { await dormir(300); return true; } } catch { /* navigation en cours */ }
    }
    return false;
  }
  async aller(url) { await this.page.goto(url, { waitUntil: 'load', timeout: 30000 }).catch(() => {}); await dormir(this.pause); }

  ranger(p, t) {
    const cle = (postback(p.url) ? 'titre:' + (t.titre || '') : cheminDe(p.url)) + '#' + sig(t);
    let x = this.tables.find(y => y.cle === cle);
    if (!x) { x = { cle, titre: t.titre, url: p.url, entetes: t.entetes, lignes: [], pages: 0 }; this.tables.push(x); }
    const vues = new Set(x.lignes.map(l => l.join('\u0001')));
    for (const l of t.lignes) { const k = l.join('\u0001'); if (!vues.has(k)) { vues.add(k); x.lignes.push(l); } }
    x.pages++;
    const chemin = cheminDe(p.url);
    // une adresse de postback ne se rouvre pas telle quelle : pas d'étape de recette (le tour du menu la retrouve)
    if (!postback(p.url) && !this.etapes.some(s => s.chemin === chemin && s.signature === sig(t))) this.etapes.push({ chemin, titre: t.titre, selecteur: t.selecteur, signature: sig(t) });
  }
  rangerFiches(p) { for (const f of p.fiches) { const k = p.url + '#' + f.selecteur; if (!this.fiches_.some(x => x.cle === k)) this.fiches_.push({ cle: k, url: p.url, titre: f.titre, champs: f.champs }); } }

  async copierListe(etiquette = '') {
    let p = await this.lire();
    if (ecranDeConnexion(p) && (await this.seReconnecter(p.url))) p = await this.lire();
    if (ecranDeConnexion(p)) return { connexion: true, page: p, details: [] };
    const details = new Map();
    const noter = q => { for (const t of q.tables) { const k = sig(t); if (!details.has(k)) details.set(k, new Set()); for (const d of t.details || []) details.get(k).add(d); } };
    for (const t of p.tables) this.ranger(p, t);
    this.rangerFiches(p); noter(p);
    let n = 1;
    while ((p.suivant || p.pageSuivante) && n < 300 && !this.signal.arret && !this.tropTard()) {
      const avant = await this.page.evaluate(empreinte);
      if (!(await this.page.evaluate(p.suivant ? cliquer : choisirPageSuivante, p.suivant || p.pageSuivante))) break;
      if (!(await this.attendreChangement(avant))) break;
      await dormir(this.pause);
      p = await this.lire(); n++;
      // session expirée entre deux pages : reconnexion, puis la même page (son adresse la porte souvent : ?pg=12)
      if (ecranDeConnexion(p) && (await this.seReconnecter(p.url))) p = await this.lire();
      noter(p);
      for (const t of p.tables) this.ranger(p, t);
      this.surEtat(this.etat(`${etiquette}page ${n}`));
    }
    const total = p.tables.reduce((a, t) => a + t.lignes.length, 0);
    if (p.tables.length) this.noter(`${p.titre || p.url} : ${n} page(s) lue(s).`);
    return { page: p, details: [...details.values()].map(s => [...s]), total };
  }

  // Part de la page où le gérant est connecté et suit les menus du même site.
  async explorer() {
    const depart = await this.lire();
    const origine = new URL(depart.url).origin;
    // les cadres (<frameset>, <iframe>) d'abord : sur un vieux logiciel, le menu et les listes sont dedans
    const file = [depart.url, ...(depart.cadres || []), ...depart.liens.filter(l => !interdit(l.texte)).map(l => l.href)];
    const vues = new Set(), fiches = [];
    while (file.length && this.pages < this.maxPages && !this.signal.arret && !this.tropTard()) {
      const url = file.shift();
      const cle = cheminDe(url);
      if (vues.has(cle) || !url.startsWith(origine) || (this.permis && !this.permis(url))) continue;
      vues.add(cle); this.pages++;
      this.surEtat(this.etat(`Lecture de ${new URL(url).pathname}`));
      if (this.page.url() !== url) await this.aller(url);
      if (this.avantLecture) await this.avantLecture().catch(() => {});
      const r = await this.copierListe(new URL(url).pathname + ' · ');
      if (r.connexion) { this.noter('Le logiciel a fermé la session : reconnectez-vous, la copie reprendra.'); return { deconnecte: true }; }
      if (this.surPage) await this.surPage(url);
      for (const c of r.page.cadres || []) if (!vues.has(cheminDe(c))) file.unshift(c);
      // Fiches détaillées : APRÈS toutes les listes. Avant, 1 500 fiches cavaliers prenaient tout le temps de la copie et
      // les chevaux, factures et planning n'étaient jamais lus. Une adresse de fiche n'est pas non plus une page de menu.
      if (this.fiches) for (const liste of r.details) for (const d of liste.slice(0, this.maxFiches)) if (!fiches.includes(d)) fiches.push(d);
      const deFiche = new Set(r.details.flat());
      for (const l of r.page.liens || []) if (!vues.has(cheminDe(l.href)) && !interdit(l.texte) && !deFiche.has(l.href)) file.push(l.href);
    }
    for (const [k, d] of fiches.entries()) {
      if (this.signal.arret || this.tropTard()) break;
      if (vues.has(cheminDe(d)) || (this.permis && !this.permis(d))) continue; vues.add(cheminDe(d));
      this.surEtat(this.etat(`Fiches détaillées : ${k + 1}/${fiches.length}`));
      await this.aller(d);
      let f = await this.lire();
      if (ecranDeConnexion(f) && (await this.seReconnecter(d))) f = await this.lire();
      this.rangerFiches(f);
    }
    this.noter(`Terminé : ${this.pages} pages parcourues.`);
    return { termine: true };
  }

  // Rejoue un chemin appris ; signale l'écran qui a changé au lieu de copier n'importe quoi.
  async rejouer(recette) {
    for (const s of recette.etapes) {
      if (this.signal.arret) break;
      await this.aller(recette.origine + s.chemin);
      const p = await this.lire();
      if (!p.tables.some(t => sig(t) === s.signature)) this.incidents.push({ origine: recette.origine, etape: s.chemin, attendu: s.signature, trouve: p.tables.map(sig), le: new Date().toISOString() });
      await this.copierListe((s.titre || s.chemin) + ' · ');
      if (this.surPage) await this.surPage(recette.origine + s.chemin);
    }
  }

  capture(logiciel) {
    const origine = this.tables[0] ? new URL(this.tables[0].url).origin : null;
    return {
      format: 'piaffe-capture', version: '1.0', capture_le: new Date().toISOString(), origine, logiciel: logiciel || null,
      tables: this.tables.map(({ cle, ...t }) => t), fiches: this.fiches_.map(({ cle, ...f }) => f),
      recette: origine ? { origine, etapes: this.etapes, apprise_le: new Date().toISOString() } : null, incidents: this.incidents,
    };
  }
}
