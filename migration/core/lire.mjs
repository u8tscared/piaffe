// Point d'entrée commun : un fichier (nom + octets) -> liste de tables.
import { decoder } from './texte.mjs';
import { lireCSV } from './csv.mjs';
import { lireXLSX } from './xlsx.mjs';
import { estCapture, tablesDeCapture } from './capture.mjs';
import { estICS, tableDeICS } from './ics.mjs';
import { estFEC, analyserFEC, COLONNES_FEC } from './fec.mjs';
import { tablesHelloAsso } from './helloasso.mjs';

export async function lireFichier(nom, octets, { inflate } = {}) {
  const ext = (nom.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  const b = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  if (ext === 'xlsx' || ext === 'xlsm' || (b[0] === 0x50 && b[1] === 0x4b)) {
    const feuilles = await lireXLSX(b, inflate);
    return feuilles.flatMap(f => tablesHelloAsso(f.lignes, nom)?.tables || [{ fichier: nom, feuille: feuilles.length > 1 ? f.nom : null, lignes: f.lignes }]);
  }
  if (ext === 'xls' && b[0] === 0xd0 && b[1] === 0xcf) {
    return [{ fichier: nom, lignes: [], erreur: 'Ancien format Excel (.xls) : ouvrez-le dans Excel ou LibreOffice et enregistrez-le en .xlsx ou .csv.' }];
  }
  const { texte, encodage } = decoder(b);
  if (estCapture(texte)) return tablesDeCapture(JSON.parse(texte), nom);
  if (estFEC(texte)) return analyserFEC(texte, nom).tables;
  if (estICS(texte)) return [{ fichier: nom, lignes: tableDeICS(texte), encodage, type: 'reprises' }];
  if (ext === 'json') return [{ fichier: nom, lignes: [], erreur: 'Fichier JSON qui ne vient pas du robot Stabl : ignoré.' }];
  if (/^\s*<(\?xml|html|table)/i.test(texte) && /<table/i.test(texte)) return [{ fichier: nom, lignes: tableauHTML(texte), encodage }];
  const { lignes, separateur } = lireCSV(texte);
  const journal = journalVersFEC(lignes);
  if (journal) return analyserFEC(journal, nom).tables.map(t => ({ ...t, encodage, separateur }));
  const ha = tablesHelloAsso(lignes, nom);
  if (ha) return ha.tables.map(t => ({ ...t, encodage, separateur }));
  return [{ fichier: nom, lignes, encodage, separateur }];
}

// « Export comptable » d'un logiciel de gestion (Kavalog, logiciels de caisse…) : un journal avec des intitulés français
// (Code journal, Date, N° pièce, N° compte, Débit, Crédit) au lieu des noms légaux du FEC. Même lecture que le FEC.
function journalVersFEC(lignes) {
  const h = (lignes[0] || []).map(x => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/n°|no\b/g, 'numero').replace(/[^a-z0-9]+/g, ' ').trim());
  const i = re => h.findIndex(x => re.test(x));
  const c = { JournalCode: i(/^(code )?journal$|^jnl$|^code jnl$/), EcritureDate: i(/^date( ecriture| piece)?$/), EcritureNum: i(/^(numero )?(piece|ecriture)( numero)?$|^numero de piece$/),
    CompteNum: i(/^(numero )?(de )?compte( general| numero)?$|^compte$/), CompAuxNum: i(/^(compte )?auxiliaire$|^numero (de )?compte auxiliaire$|^compte tiers$|^code tiers$/), CompAuxLib: i(/^(nom|libelle) (du )?(tiers|compte auxiliaire|auxiliaire)$/),
    EcritureLib: i(/^libelle( ecriture)?$/), Debit: i(/^debit$/), Credit: i(/^credit$/), EcritureLet: i(/^lettrage$|^code lettrage$/) };
  if (c.JournalCode < 0 || c.CompteNum < 0 || c.Debit < 0 || c.Credit < 0) return null;
  const champ = (l, k) => (c[k] >= 0 ? String(l[c[k]] ?? '').replace(/[\t\r\n]/g, ' ').trim() : '');
  const corps = lignes.slice(1).filter(l => l.some(v => String(v).trim())).map((l, n) => COLONNES_FEC.map(k => k === 'PieceRef' ? champ(l, 'EcritureNum') : k === 'EcritureNum' ? (champ(l, 'EcritureNum') || String(n + 1)) : champ(l, k)).join('\t'));
  return [COLONNES_FEC.join('\t'), ...corps].join('\n');
}

// Beaucoup de vieux logiciels « exportent en Excel » un tableau HTML renommé en .xls.
function tableauHTML(t) {
  const lignes = [];
  for (const tr of t.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)) {
    lignes.push([...tr[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim()));
  }
  return lignes;
}
