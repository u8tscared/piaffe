// Contrôles du rangement des colonnes par l'IA (réponses simulées : aucun appel réseau).
import assert from 'node:assert/strict';
import { aDemander, appliquer, rangerAvecIA, schemaReponse } from '../core/champs-ia.mjs';
import { construirePaquet } from '../core/paquet.mjs';

const table = () => ({ fichier: 'export-maison.csv', lignes: [
  ['Patronyme', 'Petit nom', 'Venu au monde', 'Joignable au', 'Monture préférée', 'Niv.'],
  ['MARTIN', 'Léa', '12/03/2012', '06 12 34 56 78', 'Tonnerre', 'G4'],
  ['DURAND', 'Hugo', '02/11/2010', '07 98 76 54 32', 'Caramel', 'G6'],
  ['PETIT', 'Inès', '21/07/2014', '06 55 44 33 22', '', 'G2'],
] });

// 1. Sans IA, le tableau n'est pas reconnu
const t1 = table();
assert.equal(construirePaquet([t1]).personnes.length, 0);
const q = aDemander(t1);
assert.ok(q && q.type_actuel === null && q.colonnes.length === 6);
assert.ok(q.colonnes[0].exemples.length <= 5);

// 2. Réponse correcte : appliquée
const rep = { type: 'adherents', confiance: 0.9, colonnes: [{ i: 0, champ: 'nom' }, { i: 1, champ: 'prenom' }, { i: 2, champ: 'naissance' }, { i: 3, champ: 'telephone' }, { i: 4, champ: null }, { i: 5, champ: 'galop' }] };
assert.ok(appliquer(t1, q, rep) >= 5);
const p = construirePaquet([t1]);
assert.equal(p.personnes.length, 3);
assert.equal(p.personnes.find(x => x.prenom === 'Léa').naissance, '2012-03-12');
assert.equal(t1.ia['Petit nom'], 'prenom');

// 3. Réponses fausses ou douteuses : refusées
const t2 = table();
assert.equal(appliquer(t2, aDemander(t2), { type: 'adherents', confiance: 0.3, colonnes: rep.colonnes }), 0);
assert.equal(appliquer(t2, aDemander(t2), { type: 'pirate', confiance: 0.9, colonnes: rep.colonnes }), 0);
const t3 = table();
appliquer(t3, aDemander(t3), { type: 'adherents', confiance: 0.9, colonnes: [{ i: 0, champ: 'nom' }, { i: 1, champ: 'nom' }, { i: 2, champ: 'mot_de_passe' }] });
assert.deepEqual(Object.values(t3.ia), ['nom']);

// 4. Boucle complète, IA en panne : rien ne casse
const t4 = table();
assert.equal(await rangerAvecIA([t4], async () => { throw new Error('hors ligne'); }), 0);
assert.equal(await rangerAvecIA([table()], async () => rep), 5);
assert.ok(schemaReponse().properties.type);
console.log('IA colonnes : 4 contrôles réussis.');
