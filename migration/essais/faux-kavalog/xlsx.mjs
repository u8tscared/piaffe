// Écrit un vrai classeur .xlsx sans bibliothèque (zip + XML), comme la fonction « Exporter vers Excel »
// des tables WinDev / WebDev : une ligne de titre, la date d'édition, puis les en-têtes de colonnes de la table.
// Cellules : texte (chaînes partagées), nombres, dates (numéro de série Excel + format date), montants (format €).
import zlib from 'node:zlib';

const TABLE_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLE_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

export function zip(fichiers) {
  const locaux = [], central = []; let decalage = 0;
  for (const [nom, contenu] of fichiers) {
    const brut = Buffer.isBuffer(contenu) ? contenu : Buffer.from(contenu, 'utf8');
    const comp = zlib.deflateRawSync(brut); const n = Buffer.from(nom, 'utf8'); const crc = crc32(brut);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x5a21, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(brut.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    locaux.push(h, n, comp);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x5a21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(brut.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(decalage, 42);
    central.push(c, n); decalage += 30 + n.length + comp.length;
  }
  const cd = Buffer.concat(central); const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(fichiers.length, 8); fin.writeUInt16LE(fichiers.length, 10); fin.writeUInt32LE(cd.length, 12); fin.writeUInt32LE(decalage, 16);
  return Buffer.concat([...locaux, cd, fin]);
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colonne = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const serie = iso => (Date.parse(iso + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 864e5;

/**
 * feuilles : [{ nom, titre?, sousTitre?, colonnes: [{ titre, sorte: 'texte'|'nombre'|'date'|'montant' }], lignes: [[...]] }]
 * Les dates arrivent en ISO (AAAA-MM-JJ), les montants en nombres.
 */
export function classeur(feuilles, { application = 'WINDEV' } = {}) {
  const partages = [], index = new Map();
  const ps = s => { s = String(s); if (!index.has(s)) { index.set(s, partages.length); partages.push(s); } return index.get(s); };
  const xmlFeuilles = feuilles.map(f => {
    const rangs = []; let r = 0;
    const cellTexte = (c, v, style = 0) => `<c r="${c}" t="s"${style ? ` s="${style}"` : ''}><v>${ps(v)}</v></c>`;
    if (f.titre) { r++; rangs.push(`<row r="${r}">${cellTexte('A' + r, f.titre, 3)}</row>`); }
    if (f.sousTitre) { r++; rangs.push(`<row r="${r}">${cellTexte('A' + r, f.sousTitre)}</row>`); }
    if (f.titre || f.sousTitre) r++;
    r++; rangs.push(`<row r="${r}">${f.colonnes.map((c, i) => cellTexte(colonne(i) + r, c.titre, 3)).join('')}</row>`);
    for (const l of f.lignes) {
      r++;
      rangs.push(`<row r="${r}">${l.map((v, i) => {
        if (v === null || v === undefined || v === '') return '';
        const ref = colonne(i) + r, s = f.colonnes[i]?.sorte || 'texte';
        if (s === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return `<c r="${ref}" s="1"><v>${serie(v)}</v></c>`;
        if (s === 'montant' && typeof v === 'number') return `<c r="${ref}" s="2"><v>${v}</v></c>`;
        if (s === 'nombre' && typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`;
        return cellTexte(ref, v);
      }).join('')}</row>`);
    }
    const larg = f.colonnes.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(40, Math.max(10, c.titre.length + 4))}" customWidth="1"/>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><cols>${larg}</cols><sheetData>${rangs.join('')}</sheetData></worksheet>`;
  });
  const sst = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${partages.length}" uniqueCount="${partages.length}">${partages.map(s => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join('')}</sst>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00\\ &quot;€&quot;"/></numFmts><fonts count="2"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`;
  const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${feuilles.map((f, i) => `<sheet name="${esc(f.nom.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${feuilles.map((f, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${feuilles.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId${feuilles.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;
  const types = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${feuilles.map((f, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;
  const app = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>${esc(application)}</Application></Properties>`;
  return zip([['[Content_Types].xml', types], ['_rels/.rels', rels], ['docProps/app.xml', app], ['xl/workbook.xml', wb], ['xl/_rels/workbook.xml.rels', wbRels], ['xl/styles.xml', styles], ['xl/sharedStrings.xml', sst], ...xmlFeuilles.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x])]);
}

// Texte en Windows-1252 (ANSI), comme les exports « fichier texte » des logiciels Windows.
const SPECIAUX = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };
export function versAnsi(texte) {
  const b = Buffer.alloc(texte.length); let n = 0;
  for (const ch of texte) { const c = ch.codePointAt(0); b[n++] = SPECIAUX[ch] ?? (c < 256 ? c : 0x3f); }
  return b.subarray(0, n);
}
