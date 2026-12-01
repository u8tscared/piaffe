// Quand un intitulé de colonne n'est pas dans le dictionnaire (core/champs.mjs), on demande à l'IA de le ranger.
// Ce module ne fait aucun appel lui-même : il prépare la question, vérifie la réponse et l'applique.
// L'appel passe par l'hôte : l'API Stabl (POST /api/v1/migration/colonnes-ia) ou, dans l'artifact, claude.use('sample').
// On n'envoie que les intitulés et au plus 5 valeurs d'exemple par colonne, jamais le fichier entier.
import { TYPES, associer } from './champs.mjs';
import { vide } from './texte.mjs';
import { analyserTable } from './paquet.mjs';

const MAX_EXEMPLES = 5;

/** Champs autorisés, par type : la seule liste dans laquelle l'IA peut choisir. */
export function champsAutorises() {
  return Object.fromEntries(Object.entries(TYPES).map(([t, d]) => [t, Object.keys(d.champs)]));
}

/** Ce qui mérite une question : type introuvable, ou colonnes remplies sans champ. */
export function aDemander(t) {
  const a = analyserTable(t);
  if (!a) return null;
  const colonnesVides = new Set(a.entetes.map((_, i) => i).filter(i => a.corps.every(({ l }) => vide(l[i]))));
  const inconnues = a.entetes.map((e, i) => i).filter(i => a.entetes[i] && !(i in a.colonnes) && !colonnesVides.has(i));
  if (a.source.type && inconnues.length === 0) return null;
  const exemples = i => a.corps.map(({ l }) => l[i]).filter(v => !vide(v)).slice(0, MAX_EXEMPLES).map(v => String(v).slice(0, 60));
  return {
    type_actuel: a.source.type,
    titre: [t.fichier, t.feuille, t.titre].filter(Boolean).join(' › ').slice(0, 120),
    colonnes: a.entetes.map((e, i) => ({ i, entete: e || `Colonne ${i + 1}`, deja: a.colonnes[i] || null, exemples: (i in a.colonnes) ? exemples(i).slice(0, 2) : exemples(i) })),
  };
}

export const CONSIGNE_COLONNES = `Tu ranges les colonnes d'un export de logiciel de centre équestre français (cavaliers, chevaux, tarifs, factures, règlements, planning, équipe, soins, stocks, fournisseurs).
On te donne le titre du tableau, ses intitulés et quelques valeurs. Réponds en JSON :
- "type" : le type du tableau parmi la liste fournie, ou null si ce n'est aucun d'eux ;
- "colonnes" : pour chaque colonne sans champ ("deja" vaut null), le champ exact de ce type qui lui correspond, ou null si aucun ne convient ;
- "confiance" : de 0 à 1.
Règles : un champ ne sert qu'une fois ; ne range une colonne que si les valeurs le confirment (une date pour une date, un montant pour un montant) ; dans le doute, null. Ne recopie aucune valeur.`;

export function schemaReponse() {
  return {
    type: 'object', additionalProperties: false, required: ['type', 'colonnes', 'confiance'],
    properties: {
      type: { anyOf: [{ type: 'string', enum: Object.keys(TYPES) }, { type: 'null' }] },
      colonnes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['i', 'champ'], properties: { i: { type: 'integer' }, champ: { anyOf: [{ type: 'string' }, { type: 'null' }] } } } },
      confiance: { type: 'number' },
    },
  };
}

/** Texte de la question envoyée au modèle. */
export function question(q) {
  return JSON.stringify({ champs_par_type: champsAutorises(), tableau: q });
}

/** Vérifie la réponse (champ existant, une seule fois, colonne inconnue) et l'applique à la table. Renvoie le nombre de colonnes rangées. */
export function appliquer(t, q, rep) {
  if (!rep || typeof rep !== 'object' || (rep.confiance ?? 0) < 0.5) return 0;
  const type = q.type_actuel || (rep.type in TYPES ? rep.type : null);
  if (!type) return 0;
  const permis = new Set(Object.keys(TYPES[type].champs));
  const a = analyserTable({ ...t, type });
  const colonnes = { ...(t.colonnes || associer(type, a.entetes).colonnes) };
  const pris = new Set(Object.values(colonnes));
  const ia = {};
  for (const { i, champ } of Array.isArray(rep.colonnes) ? rep.colonnes : []) {
    if (!champ || !permis.has(champ) || pris.has(champ) || i in colonnes || !a.entetes[i]) continue;
    colonnes[i] = champ; pris.add(champ); ia[a.entetes[i]] = champ;
  }
  if (!Object.keys(ia).length && type === q.type_actuel) return 0;
  t.type = type; t.colonnes = colonnes; t.ia = { ...(t.ia || {}), ...ia };
  return Object.keys(ia).length || 1;
}

/**
 * Passe sur toutes les tables ; `demander(texteQuestion, schema, consigne)` renvoie la réponse JSON (ou null).
 * Une table qui échoue reste comme elle était : l'IA n'est qu'un plus.
 */
export async function rangerAvecIA(tables, demander, { max = 12 } = {}) {
  let n = 0, faites = 0;
  for (const t of tables) {
    if (faites >= max || t.ignorer || t.erreur) continue;
    const q = aDemander(t);
    if (!q) continue;
    faites++;
    try { n += appliquer(t, q, await demander(question(q), schemaReponse(), CONSIGNE_COLONNES)); } catch { /* sans IA, on garde le dictionnaire */ }
  }
  return n;
}

/** Hôtes possibles pour `demander`. */
export function demanderParServeur(base = globalThis.location?.origin || '') {
  return async (texte) => {
    const r = await fetch(base.replace(/\/$/, '') + '/api/v1/migration/colonnes-ia', {
      method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json', 'x-requested-with': 'piaffe' }, body: JSON.stringify({ question: texte }),
    });
    if (!r.ok) return null;
    return (await r.json()).reponse || null;
  };
}
export function demanderParSample(sample) {
  return async (texte, schema, consigne) => {
    const v = await sample.json([{ role: 'user', content: consigne + '\n\nSchéma JSON attendu : ' + JSON.stringify(schema) + '\n\n' + texte }], { modelTier: 'quick' });
    return v && typeof v === 'object' ? v : null;
  };
}
