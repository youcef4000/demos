import qrcode from '../lib/qrcode.js';
export function grille(texte, niveau = 'M') { const q = qrcode(0, niveau); q.addData(texte); q.make(); const n = q.getModuleCount(); return { n, plein: (x, y) => q.isDark(y, x) }; }
// Un QR en SVG, fait de points ronds sauf les trois repères : il reste lisible et prend la couleur du magasin.
export function QR(texte, encre = '#2a1033') {
  const { n, plein } = grille(texte), repere = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (plein(x, y) && !repere(x, y)) { let l = 1; while (x + l < n && plein(x + l, y) && !repere(x + l, y)) l++; d += `M${x + 0.5} ${y + 0.5}h${l - 1 || 0.001}`; x += l; }
  const oeil = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.6" fill="none" stroke="${encre}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".9" fill="${encre}"/>`;
  return `<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="QR"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" rx="2" fill="#fff"/><path d="${d}" stroke="${encre}" stroke-width=".94" stroke-linecap="round" fill="none"/>${oeil(0, 0)}${oeil(n - 7, 0)}${oeil(0, n - 7)}</svg>`;
}
