// Sans photo : une maquette vierge (rendue en 3D pour Ça tourne) reçoit la couleur et le nom. C'est présenté comme une maquette, pas comme le vrai produit.
import { nouvelleToile, lisImage } from './tournage.js';
import { chargePolices } from './texte.js';
import { lisible, hexVersLch, lch } from './couleurs.js';
// corps / capot : bandes horizontales (0 = haut) ; zone : emplacement du nom, en fractions de l'image ; papier : étiquette blanche
export const MAQUETTES = {
  parfum: { nom: 'Flacon de parfum', corps: [.36, 1], zone: [.23, .53, .54, .27], papier: 1, couleur: '#e6a24a', force: 1.5 },
  huile: { nom: 'Bouteille', corps: [.105, 1], capot: [0, .105], zone: [.05, .55, .90, .30], papier: 1, couleur: '#6f9a4b', force: 1.6 },
  creme: { nom: 'Pot', corps: [.42, 1], capot: [0, .39], zone: [.12, .50, .76, .34], couleur: '#f7f1ea' },
  canette: { nom: 'Canette', corps: [.115, .925], zone: [.14, .24, .72, .52], couleur: '#ff5a3c' },
  cafe: { nom: 'Sachet', corps: [0, 1], zone: [.14, .28, .72, .42], couleur: '#1f3a5f' },
  casque: { nom: 'Casque', corps: [0, 1], couleur: '#e9e6e1' },
  coffret: { nom: 'Coffret', corps: [.18, 1], zone: [.07, .52, .36, .36], couleur: '#7c1f33' },
  telephone: { nom: 'Téléphone', ecran: [.045, .022, .91, .956], couleur: '#2f6fd6' },
  tasse: { nom: 'Tasse', corps: [0, 1], zone: [.10, .28, .50, .44], couleur: '#2f6f73' },
  tube: { nom: 'Tube', corps: [0, .85], capot: [.85, 1], zone: [.18, .16, .64, .52], couleur: '#dfeee9' },
  bougie: { nom: 'Bougie', corps: [.24, 1], zone: [.16, .42, .68, .36], couleur: '#efe6da' }
};
export async function maquette(cle, { nom = '', couleur, police = 'Archivo', poids = 700, casse = '', base, ecran = null } = {}) {
  const Q = MAQUETTES[cle] ? cle : 'creme', D = MAQUETTES[Q], im = await lisImage(new URL(`img/maquettes/${Q}.webp`, base).href), W = im.width, H = im.height, o = nouvelleToile(W, H), x = o.getContext('2d', { willReadFrequently: true }), c = couleur || D.couleur; if (nom) await chargePolices({ police, poids, arabe: 'Alexandria' }); x.drawImage(im, 0, 0);
  if (D.ecran) { const [a, b, w, h] = D.ecran, X = a * W, Y = b * H, LW = w * W, LH = h * H; x.save(); x.beginPath(); x.roundRect(X, Y, LW, LH, W * .09); x.clip(); if (ecran) { const k = Math.max(LW / ecran.width, LH / ecran.height); x.drawImage(ecran, X + (LW - ecran.width * k) / 2, Y, ecran.width * k, ecran.height * k); } else { const [, C, T] = hexVersLch(c), g = x.createLinearGradient(X, Y, X + LW * .4, Y + LH); g.addColorStop(0, lch(.72, Math.min(.16, C), T)); g.addColorStop(1, lch(.38, Math.min(.16, C), T + 24)); x.fillStyle = g; x.fillRect(X, Y, LW, LH); ecrit(x, nom, [X + LW * .1, Y + LH * .34, LW * .8, LH * .3], police, poids, casse, '#ffffff'); } x.restore(); return o; }
  const teinte = (b, col, f = 1) => { if (!b) return; const t = nouvelleToile(W, H), q = t.getContext('2d'); q.drawImage(im, 0, 0); if (f > 1) { q.globalCompositeOperation = 'color-dodge'; q.fillStyle = '#6a6a6a'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0); } q.globalCompositeOperation = 'multiply'; q.fillStyle = col; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'destination-in'; q.drawImage(im, 0, 0); x.save(); x.beginPath(); x.rect(0, b[0] * H, W, (b[1] - b[0]) * H); x.clip(); x.clearRect(0, b[0] * H, W, (b[1] - b[0]) * H); x.drawImage(t, 0, 0); x.restore(); };
  teinte(D.corps, c, D.force); if (D.capot) { const [L, C, T] = hexVersLch(c); teinte(D.capot, lch(L > .6 ? L - .28 : .82, Math.min(.09, C + .02), L > .85 && C < .03 ? 60 : T)); }
  if (D.zone && nom) { const [a, b, w, h] = D.zone, Z = [a * W, b * H, w * W, h * H]; let enc = lisible(c, undefined, 4.5); if (D.papier) { x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(Z[0], 0, Z[0] + Z[2], 0); const bord = Q === 'huile' ? '#cfc6b2' : '#efe7d8'; g.addColorStop(0, bord); g.addColorStop(.3, '#fbf6ea'); g.addColorStop(.62, '#f7f0e1'); g.addColorStop(1, bord); x.fillStyle = g; x.fillRect(...Z); x.restore(); enc = lisible('#f7f0e1', c, 4.5); }
    const p = Q === 'huile' ? .12 : D.papier ? .1 : 0; ecrit(x, nom, [Z[0] + Z[2] * p, Z[1] + Z[3] * p, Z[2] * (1 - 2 * p), Z[3] * (1 - 2 * p)], police, poids, casse, enc); }
  return o;
}
function ecrit(x, texte, [X, Y, W, H], police, poids, casse, couleur) {
  let t = texte.trim(); if (!t) return; if (casse === 'haut') t = t.toLocaleUpperCase('fr'); const mots = t.split(/\s+/); let best = { px: 0 }; x.font = `${poids} 100px "${police}", "Alexandria", sans-serif`; const l = s => x.measureText(s).width;
  for (let n = 1; n <= Math.min(3, mots.length); n++) { const L = Array(n).fill(''), cible = l(t) / n; let k = 0; for (const m of mots) { if (L[k] && k < n - 1 && l(L[k] + ' ' + m) > cible * 1.08) k++; L[k] = (L[k] + ' ' + m).trim(); } const px = Math.min(W / Math.max(...L.map(l)) * 100, H / (n * 1.08), W * .30); if (px > best.px) best = { px, L }; }
  x.font = `${poids} ${best.px}px "${police}", "Alexandria", sans-serif`; x.fillStyle = couleur; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const hl = best.px * 1.06, y0 = Y + (H - best.L.length * hl) / 2; x.globalAlpha = .94; best.L.forEach((s, i) => x.fillText(s, X + W / 2, y0 + (i + .5) * hl + best.px * .345)); x.globalAlpha = 1;
}
