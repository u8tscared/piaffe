// Fonctions injectées dans la page de l'ancien logiciel. Elles LISENT la page et ne modifient rien.
// Elles doivent rester autonomes (aucune variable extérieure) : chrome.scripting les sérialise.

export function extrairePage() {
  // Page sans charset (vieux PHP en ISO-8859-1 / Windows-1252) : Chrome DEVINE l'encodage, et devine parfois le balte
  // (windows-1257) : « Raphaėl », « Reste dū ». Pour un logiciel français, on relit alors les octets en Windows-1252.
  const cs = String(document.characterSet || '').toLowerCase(); let repare = null;
  if (/^(windows-125\d|iso-8859-\d+|koi8-[ru]|ibm866|macintosh|x-mac-cyrillic)$/.test(cs) && !/^(windows-1252|iso-8859-1|iso-8859-15)$/.test(cs)) {
    try { const a = new TextDecoder(cs), w = new TextDecoder('windows-1252'); repare = new Map(); for (let b = 128; b < 256; b++) { const x = a.decode(new Uint8Array([b])), y = w.decode(new Uint8Array([b])); if (x !== y) repare.set(x, y); } } catch (e) { repare = null; }
  }
  const brut = el => (el ? (el.innerText ?? el.textContent ?? '') : '').replace(/\s+/g, ' ').trim();
  const txt = repare ? el => brut(el).replace(/[^\x00-\x7f]/g, c => repare.get(c) ?? c) : brut;
  const chemin = el => {
    if (el.id && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) return '#' + CSS.escape(el.id);
    const p = [];
    for (let e = el; e && e !== document.body; e = e.parentElement) {
      if (e.id && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1) { p.unshift('#' + CSS.escape(e.id)); break; }
      let i = 1; for (let s = e.previousElementSibling; s; s = s.previousElementSibling) if (s.tagName === e.tagName) i++;
      p.unshift(e.tagName.toLowerCase() + ':nth-of-type(' + i + ')');
    }
    return p.join(' > ');
  };
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  const titreProche = el => {
    const cap = el.querySelector?.('caption'); if (cap && txt(cap)) return txt(cap);
    const lab = el.getAttribute?.('aria-label'); if (lab) return lab;
    const hs = [...document.querySelectorAll('h1,h2,h3,h4,legend,[role=heading]')].filter(h => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    return txt(hs[hs.length - 1]) || txt(document.querySelector('h1')) || document.title;
  };
  // Vieux logiciels PHP / WebDev : beaucoup d'actions sont de simples liens GET (« Purger », « Fusionner les doublons »,
  // « Remise à zéro », corbeille « cavalier_suppr.php ») ; on les reconnaît au texte, à l'adresse ou au confirm() du clic.
  const DANGER = /d[ée]connex|logout|sign.?out|suppr|delete|remove|effacer|annul|r[ée]sili|d[ée]sinscri|archiver|payer|valider|envoyer|imprimer|print|export|t[ée]l[ée]charg|download|\.pdf|mailto:|tel:|javascript:|purg|fusion|remise [àa] z[ée]ro|\braz\b|\bvider|cl[oô]tur|g[ée]n[ée]rer|recalcul|relanc|r[ée]initialis|\breset|\bquitter/i;
  const action = a => DANGER.test(a.href || '') || DANGER.test(txt(a) + ' ' + (a.title || '') + ' ' + [...a.querySelectorAll('img')].map(i => i.alt + ' ' + i.title).join(' ')) || /confirm\s*\(/.test(a.getAttribute('onclick') || '');
  const out = { url: location.href, titre: document.title, tables: [], fiches: [], suivant: null, pageSuivante: null, liens: [], cadres: [], attente: false, connexion: false };

  // 1. Tableaux HTML
  const toutes = [...document.querySelectorAll('table')];
  // Grille d'un tableau avec ses cellules fusionnées, pour que chaque valeur reste sous sa colonne : colspan -> cases
  // vides à droite (libellé répété pour un en-tête <th>), rowspan -> valeur recopiée dessous (planning : jour écrit une fois).
  const grille = t => {
    const g = [], R = [...t.rows];
    R.forEach((r, i) => {
      g[i] = g[i] || []; let j = 0;
      for (const c of r.cells) {
        while (g[i][j] !== undefined) j++;
        const v = txt(c), cs = Math.min(Math.max(1, c.colSpan || 1), 50), rs = Math.min(Math.max(1, c.rowSpan || 1), 500);
        for (let a = 0; a < rs && i + a < R.length; a++) { g[i + a] = g[i + a] || []; for (let b = 0; b < cs; b++) g[i + a][j + b] = b === 0 || c.tagName === 'TH' ? v : ''; }
        j += cs;
      }
    });
    return R.map((_, i) => Array.from({ length: (g[i] || []).length }, (_, k) => (g[i][k] ?? '')));
  };
  // Lignes « Sous-total mars 2026 », « Total général », « Total : 1500 cavaliers », « 60 équidés » : pas des données.
  const TOTAL = /^(sous[- ]?totale?s?|totale?s?|totaux|cumul|report)\b/i;
  const ligneDeTotal = (r, l, larg) => {
    const pleines = l.filter(Boolean);
    if (!pleines.length) return false;
    const fus = [...r.cells].some(c => c.colSpan > 1);
    if (fus && (r.cells.length === 1 || pleines.some(v => TOTAL.test(v)))) return true;
    // sans cellule fusionnée, seulement un vrai libellé de total (un cheval s'appelle parfois « Total Recall »)
    return /^(sous[- ]?total|total(\s+g[ée]n[ée]ral)?|totaux)\s*(:|$)/i.test(pleines[0]) && l.indexOf(pleines[0]) < Math.max(2, larg / 2);
  };
  // lien vers la fiche d'une ligne : le premier lien qui n'agit pas (la corbeille est souvent la première icône)
  const lienFiche = r => [...r.querySelectorAll('a[href]')].find(a => !action(a));
  // En-tête figé (WebDev, WinDev, vieux ASP) : les titres de colonnes sont dans une petite table à part, juste au-dessus.
  const enteteAPart = (t, larg) => {
    const i = toutes.indexOf(t);
    for (let k = i - 1; k >= Math.max(0, i - 2); k--) {
      const x = toutes[k]; if (x.contains(t) || x.querySelector('table') || !visible(x)) continue;
      if (x.rows.length !== 1 || ![...x.rows[0].cells].every(c => c.tagName === 'TH' || /\bth|entete|header|titre/i.test(c.className + ' ' + x.className))) return null;
      const n = x.rows[0].cells.length; if (Math.abs(n - larg) > 1) return null;
      let a = t.parentElement; for (let d = 0; a && d < 4 && !a.contains(x); d++) a = a.parentElement;
      return a && a.contains(x) ? [...x.rows[0].cells].map(c => txt(c)) : null;
    }
    return null;
  };
  for (const t of toutes) {
    if (!visible(t) || t.querySelector('table')) continue;
    const lignes = grille(t);
    const larg = Math.max(0, ...lignes.map(l => l.length));
    if (larg < 2) continue;
    const apart = !t.tHead && !(t.rows[0] && [...t.rows[0].cells].every(c => c.tagName === 'TH')) ? enteteAPart(t, larg) : null;
    if (apart) {
      const details = [...t.rows].map(lienFiche).filter(Boolean).map(a => a.href).filter(h => h.startsWith(location.origin) && !DANGER.test(h));
      const corps = lignes.filter((l, i) => l.some(Boolean) && !ligneDeTotal(t.rows[i], l, larg));
      if (corps.length) out.tables.push({ titre: titreProche(t), selecteur: chemin(t), entetes: apart, lignes: corps, details: [...new Set(details)].slice(0, 500) });
      continue;
    }
    if (lignes.length < 2) continue;
    // Tableau « libellé : valeur » sans en-tête = fiche
    // En-tête sur plusieurs lignes (« Identification » au-dessus de « N° SIRE » et « Puce ») : la dernière ligne de <th>.
    let nTh = 0; while (!t.tHead && t.rows[nTh] && t.rows[nTh].cells.length && [...t.rows[nTh].cells].every(c => c.tagName === 'TH')) nTh++;
    const enteteTh = t.tHead ? [...t.tHead.rows].pop() : (nTh ? t.rows[nTh - 1] : null);
    if (!enteteTh && larg === 2 && [...t.rows].every(r => r.cells[0]?.tagName === 'TH' || /:\s*$/.test(txt(r.cells[0])))) {
      out.fiches.push({ titre: titreProche(t), selecteur: chemin(t), champs: Object.fromEntries(lignes.map(l => [l[0].replace(/\s*:\s*$/, ''), l[1] ?? ''])) });
      continue;
    }
    const iE = enteteTh ? [...t.rows].indexOf(enteteTh) : 0;
    // une case vide de la dernière ligne d'en-tête prend le libellé du dessus
    const entetes = lignes[iE].map((h, j) => h || lignes.slice(0, iE).map(l => l[j]).filter(Boolean).pop() || '');
    const corps = lignes.map((l, i) => [l, t.rows[i]]).slice(iE + 1).filter(([l, r]) => l.some(Boolean) && !(t.tFoot && t.tFoot.contains(r)) && !ligneDeTotal(r, l, larg)).map(([l]) => l);
    // liens de détail dans les lignes (fiche cavalier, fiche cheval…)
    const details = [...t.tBodies].flatMap(b => [...b.rows]).map(lienFiche).filter(Boolean).map(a => a.href).filter(h => h.startsWith(location.origin) && !DANGER.test(h));
    out.tables.push({ titre: titreProche(t), selecteur: chemin(t), entetes, lignes: corps, details: [...new Set(details)].slice(0, 500) });
  }
  // 2. Grilles ARIA (applications modernes)
  for (const g of document.querySelectorAll('[role=grid],[role=table],[role=treegrid]')) {
    if (g.tagName === 'TABLE' || !visible(g)) continue;
    const rows = [...g.querySelectorAll('[role=row]')].map(r => [...r.querySelectorAll('[role=columnheader],[role=cell],[role=gridcell],[role=rowheader]')].map(c => txt(c)));
    if (rows.length < 2) continue;
    out.tables.push({ titre: titreProche(g), selecteur: chemin(g), entetes: rows[0], lignes: rows.slice(1).filter(l => l.some(Boolean)), details: [] });
  }
  // 3. Fiches : listes de définitions et formulaires remplis (lecture des valeurs seulement)
  for (const dl of document.querySelectorAll('dl')) {
    const champs = {}; let k = null;
    for (const c of dl.children) { if (c.tagName === 'DT') k = txt(c).replace(/\s*:\s*$/, ''); else if (c.tagName === 'DD' && k) champs[k] = txt(c); }
    if (Object.keys(champs).length >= 2) out.fiches.push({ titre: titreProche(dl), selecteur: chemin(dl), champs });
  }
  for (const f of document.querySelectorAll('form')) {
    const champs = {};
    for (const el of f.querySelectorAll('input,select,textarea')) {
      if (/^(hidden|password|submit|button|file|search)$/i.test(el.type)) continue;
      const lab = (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')) || el.closest('label');
      const k = txt(lab) || el.getAttribute('aria-label') || el.placeholder || el.name; if (!k) continue;
      const v = el.tagName === 'SELECT' ? txt(el.selectedOptions[0]) : el.type === 'checkbox' || el.type === 'radio' ? (el.checked ? 'oui' : (el.type === 'checkbox' ? 'non' : undefined)) : el.value;
      if (v !== undefined && v !== '') champs[k.replace(/\s*[:*]\s*$/, '')] = v;
    }
    if (f.querySelector('input[type=password]')) out.connexion = true;
    else if (Object.keys(champs).length >= 3) out.fiches.push({ titre: titreProche(f), selecteur: chemin(f), champs });
  }
  // 4. Bouton « page suivante » : lien, bouton, <input type="button" value="Suivant"> (WebDev), image « Page suivante »
  const SUIV = /^(suivant[e]?|suiv\.?|page suivante|next|next page|›|»|>|→|▶|►)$/i;
  const libSuiv = e => { const t = (txt(e) || e.value || '').replace(/^[\s<‹«]+|[\s>›»→▶►]+$/g, '').trim() || (txt(e) || e.value || '').trim(); const im = e.querySelector && e.querySelector('img[alt],img[title]'); return [t, e.tagName === 'INPUT' && e.type === 'image' ? (e.alt || '') + ' ' + (e.title || '') : '', im && !txt(e) ? (im.alt || im.title || '') : ''].filter(Boolean); };
  const cands = [...document.querySelectorAll('a,button,input[type=button],input[type=submit],input[type=image],[role=button],[role=link]')].filter(e => visible(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && !/disabled/.test(e.className) && !e.closest('form [type=password]') &&
    (libSuiv(e).some(l => SUIV.test(l.trim()) || /^page suivante$/i.test(l.trim())) || /suivant|next/i.test((e.getAttribute('aria-label') || '') + ' ' + (e.title || '') + ' ' + (e.getAttribute('rel') || ''))));
  if (cands.length) out.suivant = chemin(cands[0]);
  // 4 bis. Pagination par liste déroulante (« Page 3 / 30 », « 1 2 3… ») : la page d'après, si on n'est pas à la dernière.
  if (!out.suivant) for (const s of document.querySelectorAll('select')) {
    if (!visible(s) || s.disabled || s.multiple || s.options.length < 2) continue; // souvent dans un tableau de mise en page
    const opts = [...s.options].map(o => txt(o));
    if (opts.filter(o => /^(page\s*)?\d{1,4}(\s*(\/|sur|of)\s*\d{1,4})?$/i.test(o)).length < opts.length * 0.9) continue;
    // une liste de nombres n'est une pagination que si elle le dit (« Page », name="pg") : pas un filtre « Mois 1 à 12 »
    if (!/page/i.test(opts.join(' ') + ' ' + s.name + ' ' + s.id + ' ' + txt(s.parentElement).slice(0, 80)) && !/^(pg|p|np)$/i.test(s.name)) continue;
    if (s.selectedIndex >= 0 && s.selectedIndex < s.options.length - 1) out.pageSuivante = chemin(s);
    break;
  }
  // 4 ter. Cadres (<frameset>, <iframe>) du même site : le menu et les listes y sont souvent (vieux PHP, WebDev).
  for (const f of document.querySelectorAll('frame[src], iframe[src]')) {
    const h = (f.src || '').split('#')[0];
    if (h.startsWith(location.origin) && !DANGER.test(h) && h !== location.href && !out.cadres.includes(h)) out.cadres.push(h);
  }
  // 4 quater. Écran d'attente (« Chargement en cours, veuillez patienter… ») : la liste arrive après.
  out.attente = !!document.body && !out.tables.length && /chargement|patiente[rz]?|loading|please wait|en cours de/i.test(txt(document.body).slice(0, 400)) && txt(document.body).length < 400;
  // 5. Liens du menu (même site, sans action dangereuse)
  const zones = document.querySelectorAll('nav,[role=navigation],aside,header,[class*=menu],[class*=sidebar],[class*=nav]');
  const vus = new Set();
  for (const z of zones.length ? zones : [document.body]) for (const a of z.querySelectorAll('a[href]')) {
    const h = a.href.split('#')[0];
    if (!h.startsWith(location.origin) || action(a) || vus.has(h)) continue;
    vus.add(h); out.liens.push({ href: h, texte: txt(a).slice(0, 60) });
  }
  out.connexion = out.connexion || !!document.querySelector('input[type=password]');
  return out;
}

// Clique sur un élément (le bouton « suivant ») et renvoie une empreinte pour savoir si la page a changé.
export function cliquer(selecteur) {
  const e = document.querySelector(selecteur);
  if (!e) return false;
  e.click();
  return true;
}
// Pagination par liste déroulante : choisit la page d'après (le logiciel recharge la page au « change »).
export function choisirPageSuivante(selecteur) {
  const s = document.querySelector(selecteur);
  if (!s || s.selectedIndex >= s.options.length - 1) return false;
  s.selectedIndex = s.selectedIndex + 1;
  s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}
// Empreinte de l'écran : l'adresse et la première ligne de chaque tableau (une page tournée en AJAX ne change que son tbody).
export function empreinte() {
  const b = [...document.querySelectorAll('table tbody')].map(x => (x.rows[0] ? x.rows[0].textContent : '').slice(0, 80)).join('|');
  const t = document.querySelector('[role=row]:nth-of-type(2)');
  return location.href + '|' + (b || (t ? t.textContent.slice(0, 200) : document.body.textContent.length)).slice(0, 1200);
}
