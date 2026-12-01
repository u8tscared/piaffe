/* Stabl · illustrations maison : trait fin (1,5), bouts arrondis, sans cadre,
   une tache bleue douce derrière, un détail en bleu (classe a). Chaque trait se dessine
   à l’apparition (pathLength=1, voir .il dans commun.css). */
const f = n => +n.toFixed(2);
function feston(cx, cy, r, n, b) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = i / n * 2 * Math.PI - Math.PI / 2, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
    d += i ? `A${b} ${b} 0 0 1 ${f(x)} ${f(y)}` : `M${f(x)} ${f(y)}`;
  }
  return d + 'Z';
}
function laurier() {
  const cx = 24, cy = 22, R = 14; let tige = '', feuilles = '';
  for (const s of [-1, 1]) {
    const pt = deg => { const t = deg * Math.PI / 180; return [cx + s * R * Math.cos(t), cy + R * Math.sin(t)]; };
    const pts = []; for (let k = 0; k <= 20; k++) pts.push(pt(70 - k * 6.2));   /* du bas (70°) vers le haut (-80°) */
    tige += 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
    for (let k = 0; k < 4; k++) {
      const deg = 52 - k * 34, [x, y] = pt(deg), t = deg * Math.PI / 180;
      const tx = s * Math.sin(t), ty = -Math.cos(t);                 /* tangente, vers le haut */
      const ox = s * Math.cos(t), oy = Math.sin(t);                  /* vers l’extérieur */
      const ux0 = tx * .5 + ox * .86, uy0 = ty * .5 + oy * .86, l = Math.hypot(ux0, uy0), ux = ux0 / l, uy = uy0 / l;
      const L = 8, w = 2.7, ex = x + ux * L, ey = y + uy * L, mx = (x + ex) / 2, my = (y + ey) / 2;
      feuilles += `M${f(x)} ${f(y)}Q${f(mx - uy * w)} ${f(my + ux * w)} ${f(ex)} ${f(ey)}Q${f(mx + uy * w)} ${f(my - ux * w)} ${f(x)} ${f(y)}Z`;
    }
  }
  return { tige, feuilles };
}
const lw = laurier();
/* nom : [taches, traits encre, traits bleus] */
const ILL = {
  fer: ['<circle cx="31" cy="18" r="10"/>', ['M14 41V24a10 10 0 0 1 20 0v17h-6V24a4 4 0 0 0-8 0v17z'], ['M17 28v.01M31 28v.01M17 35v.01M31 35v.01']],
  flot: ['<circle cx="16" cy="15" r="10"/>', [feston(24, 18, 11, 14, 2.6), 'M19 27.6 15.5 41l4-2.4L22 42l2.2-12.6M29 27.6 32.5 41l-4-2.4L26 42l-2.2-12.6'], ['M24 12.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11z']],
  laurier: ['<circle cx="35" cy="13" r="7"/>', [lw.tige, lw.feuilles], ['M20 39.5 24 42l4-2.5']],
  factures: ['<circle cx="33" cy="16" r="10"/>', ['M18 9h14l5 5v21', 'M11 14h16l5 5v24H11z', 'M27 14v5h5'], ['M15 25h12M15 30h12M15 35h7']],
  envoi: ['<circle cx="30" cy="20" r="10"/>', ['M8 23 41 9 32 39 23 28z', 'M41 9 23 28v9l4.5-5'], ['M5 38c5 2.5 9.5 1 13-3']],
  soleil: ['<circle cx="24" cy="30" r="11"/>', ['M5 34h38', 'M14 34a10 10 0 0 1 20 0'], ['M24 17v-5M12.7 21.7l-3.2-3.2M35.3 21.7l3.2-3.2M9 40h9M27 40h12']],
  cadenas: ['<circle cx="30" cy="31" r="10"/>', ['M13 22h22a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V24a2 2 0 0 1 2-2z', 'M17 22v-6a7 7 0 0 1 13.6-2.3'], ['M24 28.5a2 2 0 1 1 0 4a2 2 0 1 1 0-4zM24 32.5V35']],
};
const ILLU = (n, cls = '') => {
  const x = ILL[n]; if (!x) throw new Error('Illustration inconnue : ' + n);
  let k = 0; const p = (d, a) => `<path pathLength="1" style="--k:${k++}"${a ? ' class="a"' : ''} d="${d}"/>`;
  return `<svg class="il${cls ? ' ' + cls : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g class="il-t">${x[0]}</g>${x[1].map(d => p(d)).join('')}${x[2].map(d => p(d, 1)).join('')}</svg>`;
};
/* la coche maison : un trait fin qui se dessine, sur une pastille douce */
const COCHE = '<svg class="ck" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9"/><path pathLength="1" d="M5.8 10.3l2.8 2.8 5.6-6"/></svg>';
module.exports = { ILLU, COCHE, ILL };
