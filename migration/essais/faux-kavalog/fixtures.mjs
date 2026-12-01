// Fixtures « Exporter vers Excel » du faux Kavalog, et leur passage dans la passerelle.
//   node migration/essais/faux-kavalog/fixtures.mjs            écrit migration/fixtures/kavalog-reel/ puis vérifie
//   node migration/essais/faux-kavalog/fixtures.mjs --verifier vérifie seulement
// Vérifie, sans perte : cavaliers, familles, chevaux (SIRE, UELN, puces, propriétaires), factures, reste dû, règlements,
// créneaux du planning ; et pour l'export comptable trimestriel : écritures équilibrées, chiffre d'affaires HT du trimestre.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { creerServeur } from './serveur.mjs';
import { lireFichier } from '../../core/lire.mjs';
import { construirePaquet } from '../../core/paquet.mjs';

const ici = path.dirname(new URL(import.meta.url).pathname);
const dossier = path.join(ici, '../../fixtures/kavalog-reel');
const k = creerServeur({ variante: 1 });
const vrai = k.totaux();
const LISTES = { clients: 'kavalog-clients.xlsx', cavaliers: 'kavalog-cavaliers.xlsx', chevaux: 'kavalog-chevaux.xlsx', factures: 'kavalog-factures.xlsx', reglements: 'kavalog-reglements.xlsx', planning: 'kavalog-planning.xlsx' };
const COMPTA = 'kavalog-export-comptable-2026-T4.csv';

if (!process.argv.includes('--verifier')) {
  fs.mkdirSync(dossier, { recursive: true });
  const s = { etat: { filtres: { saison: 'toutes' }, pages: {}, semaine: 0 }, role: 'bo' };
  for (const [nom, fichier] of Object.entries(LISTES)) fs.writeFileSync(path.join(dossier, fichier), k.exporter(nom, s).corps);
  fs.writeFileSync(path.join(dossier, COMPTA), k.exportCompta('2026-09-01', '2026-11-30').corps);
  console.log('Fixtures écrites dans', path.relative(process.cwd(), dossier));
}

const inflate = async b => new Uint8Array(zlib.inflateRawSync(b));
const tables = [];
for (const f of Object.values(LISTES)) tables.push(...await lireFichier(f, fs.readFileSync(path.join(dossier, f)), { inflate }));
const p = construirePaquet(tables, { aujourdhui: '2026-12-01' });
const c = p.controle; let ko = 0;
const verifier = (ok, m) => { console.log(ok ? '  ✓' : '  ✗', m); if (!ok) ko++; };
verifier(p.sources.every(x => x.type), 'chaque export est reconnu (' + p.sources.map(x => x.fichier + ' → ' + x.type).join(', ') + ')');
verifier(c.cavaliers === vrai.cavaliers, `cavaliers : ${c.cavaliers} / ${vrai.cavaliers}`);
verifier(c.foyers === vrai.familles, `familles : ${c.foyers} / ${vrai.familles}`);
verifier(c.chevaux === vrai.chevaux, `chevaux : ${c.chevaux} / ${vrai.chevaux}`);
verifier(p.chevaux.filter(x => x.sire).length === 44 && p.chevaux.filter(x => x.ueln).length === 44 && p.chevaux.filter(x => x.puce).length === k.D.chevaux.filter(x => x.puce).length, `SIRE ${p.chevaux.filter(x => x.sire).length}, UELN ${p.chevaux.filter(x => x.ueln).length}, puces ${p.chevaux.filter(x => x.puce).length}`);
verifier(p.chevaux.filter(x => x.proprietaire).length === vrai.chevaux_proprietaires, `chevaux reliés à leur propriétaire : ${p.chevaux.filter(x => x.proprietaire).length} / ${vrai.chevaux_proprietaires}`);
verifier(c.factures === vrai.factures, `factures et avoirs : ${c.factures} / ${vrai.factures}`);
verifier(Math.abs(c.impayes_factures_ttc - vrai.reste_du) < 0.01, `reste dû : ${c.impayes_factures_ttc} € / ${vrai.reste_du} €`);
verifier(Math.abs(c.chiffre_factures_ttc - vrai.chiffre_ttc) < 0.01, `chiffre facturé TTC : ${c.chiffre_factures_ttc} € / ${vrai.chiffre_ttc} €`);
verifier(c.reglements === vrai.reglements && Math.abs(c.encaisse_ttc - vrai.encaisse) < 0.01, `règlements : ${c.reglements} / ${vrai.reglements}, encaissé ${c.encaisse_ttc} € / ${vrai.encaisse} €`);
verifier(c.reprises === vrai.reprises, `créneaux du planning : ${c.reprises} / ${vrai.reprises}`);
verifier(p.factures.filter(f => !f.client).length === 0, `chaque facture a son payeur (${p.factures.filter(f => !f.client).length} sans client)`);
verifier(p.personnes.some(x => x.prenom === 'Lætitia' || /é/.test(x.prenom)), 'accents conservés');

// Export comptable trimestriel (Windows-1252, point-virgule) : lu comme une comptabilité, pas comme des listes
const cpt = await lireFichier(COMPTA, fs.readFileSync(path.join(dossier, COMPTA)), { inflate });
const q = construirePaquet(cpt, { aujourdhui: '2026-12-01' });
const fac = k.D.factures.filter(f => f.date >= '2026-09-01' && f.date <= '2026-11-30');
const ht = Math.round(fac.reduce((a, f) => a + f.lignes.reduce((b, l) => b + Math.round(l.prix / (1 + (l.tva || 0) / 100) * 100) / 100, 0), 0) * 100) / 100;
verifier(!!q.comptabilite && q.comptabilite.equilibre, `export comptable lu comme une comptabilité, écritures équilibrées (${q.comptabilite?.ecritures} écritures)`);
verifier(q.comptabilite && Math.abs(q.comptabilite.chiffre_affaires_ht - ht) < 1, `chiffre d'affaires HT du trimestre : ${q.comptabilite?.chiffre_affaires_ht} € / ${ht} €`);
verifier(q.factures.length === fac.length, `pièces de vente du trimestre : ${q.factures.length} / ${fac.length}`);
verifier(q.personnes.some(x => /é|è|ç/.test((x.nom || '') + (x.prenom || ''))), 'accents relus depuis le Windows-1252');
console.log(ko ? `${ko} contrôle(s) en échec.` : 'Fixtures kavalog-reel : tout passe dans la passerelle, sans perte.');
process.exit(ko ? 1 : 0);
