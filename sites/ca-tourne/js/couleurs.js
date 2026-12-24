// Couleurs : conversions OKLab, palette du produit, contrastes. Aucun DOM ici : testable avec Node.
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const versLin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
export const versSrgb = c => Math.round(255 * borne(c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055));
export const hexVersRvb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const rvbVersHex = r => '#' + r.map(c => Math.round(borne(c, 0, 255)).toString(16).padStart(2, '0')).join('');
export const linDe = h => hexVersRvb(h).map(versLin);
export function rvbVersOklab([r, v, b]) {
  const R = versLin(r), G = versLin(v), B = versLin(b);
  const l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), s = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
}
function oklabVersLin([L, a, b]) {
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
}
export const hexVersLch = h => { const [L, a, b] = rvbVersOklab(hexVersRvb(h)); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; };
// Teinte et clarté gardées ; la saturation baisse jusqu'à tenir dans l'écran.
export function lch(L, C, H) {
  L = borne(L); const h = H * Math.PI / 180; let c = Math.max(0, C);
  for (let i = 0; i < 24; i++) {
    const r = oklabVersLin([L, c * Math.cos(h), c * Math.sin(h)]);
    if (r.every(x => x > -.002 && x < 1.002) || c < .002) return rvbVersHex(r.map(versSrgb));
    c *= .9;
  }
  return rvbVersHex(oklabVersLin([L, 0, 0]).map(versSrgb));
}
export const luminance = h => { const [r, g, b] = linDe(h); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const ecartTeinte = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
// Encre lisible sur un fond : garde la teinte demandée si le contraste suffit, sinon clair ou foncé.
export function lisible(fond, voulu, mini = 4.5) {
  if (voulu && contraste(fond, voulu) >= mini) return voulu;
  const [, c, h] = hexVersLch(voulu || fond), clair = lch(.97, Math.min(c, .03), h), fonce = lch(.2, Math.min(c, .05), h);
  return contraste(fond, clair) > contraste(fond, fonce) ? clair : fonce;
}
export const melange = (a, b, k) => { const A = rvbVersOklab(hexVersRvb(a)), B = rvbVersOklab(hexVersRvb(b)); return rvbVersHex(oklabVersLin(A.map((x, i) => x + (B[i] - x) * k)).map(versSrgb)); };

/* Palette : k-moyennes dans OKLab sur des pixels RVBA. Rend [{hex, part, L, C, H}] du plus présent au moins présent. */
export function palette(px, k = 5, alphaMin = 200) {
  const pts = []; const pas = Math.max(1, Math.floor(px.length / 4 / 6000));
  for (let i = 0; i < px.length; i += 4 * pas) if (px[i + 3] >= alphaMin) pts.push(rvbVersOklab([px[i], px[i + 1], px[i + 2]]));
  if (!pts.length) return [];
  const d2 = (a, b) => (a[0] - b[0]) ** 2 * .6 + (a[1] - b[1]) ** 2 * 2.2 + (a[2] - b[2]) ** 2 * 2.2;
  const c = [pts[pts.length >> 1]];
  while (c.length < k) { let m = null, md = -1; for (let i = 0; i < pts.length; i += 3) { const d = Math.min(...c.map(q => d2(q, pts[i]))); if (d > md) { md = d; m = pts[i]; } } if (md < 1e-4) break; c.push(m); }
  let q = [];
  for (let it = 0; it < 12; it++) {
    q = c.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let b = 0, bd = 1e9; for (let j = 0; j < c.length; j++) { const d = d2(p, c[j]); if (d < bd) { bd = d; b = j; } } const s = q[b]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    q.forEach((s, j) => { if (s[3]) c[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  return c.map((p, j) => { const hex = rvbVersHex(oklabVersLin(p).map(versSrgb)), [L, C, H] = hexVersLch(hex); return { hex, part: q[j][3] / pts.length, L, C, H }; }).filter(x => x.part > .01).sort((a, b) => b.part - a.part);
}
// Couleur qui « fait » le produit : présente ET colorée (l'étiquette rouge compte plus que le blanc du pot).
export function dominante(pal) {
  if (!pal.length) return { hex: '#8a8f98', part: 1, L: .64, C: .015, H: 260 };
  return pal.reduce((m, x) => { const s = Math.sqrt(x.part) * (.08 + x.C) * (x.L < .16 ? .35 : 1); return s > m.s ? { s, x } : m; }, { s: -1 }).x;
}
