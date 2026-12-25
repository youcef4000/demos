// Les couleurs d'un magasin. Deux teintes suffisent : tout le reste (textes lisibles, fonds, store) en découle.
import { ico } from './icones.js';
import { METIERS } from './metiers.js';

const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c) => `#${c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
export const melange = (a, b, p) => { const x = rvb(a), y = rvb(b); return hex(x.map((v, i) => v + (y[i] - v) * p)); };
const lum = (h) => { const [r, g, b] = rvb(h).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const NUIT = '#1d1024';
export const sur = (c) => (contraste('#ffffff', c) >= 4.5 || contraste('#ffffff', c) > contraste(NUIT, c) ? '#ffffff' : NUIT);
// la même teinte, assez foncée pour s'écrire sur du blanc
export const lisible = (c, min = 4.8) => { let x = c; for (let i = 0; contraste(x, '#ffffff') < min && i < 40; i++) x = melange(x, '#000000', 0.06); return x; };
export const POLICES = { ronde: "'Zain', sans-serif", elegante: "'Marcellus', 'Zain', serif", affiche: "'Anton', 'Zain', sans-serif", main: "'Lobster', 'Zain', cursive" };

// Le store en toile : le même pour tous, à la couleur de chacun. Une tuile de deux bandes, répétée.
export function tuile({ c1, c2, motif = 'rond' }) {
  const b = motif === 'uni' ? melange(c1, sur(c1) === '#ffffff' ? '#ffffff' : '#000000', 0.13) : c2;
  const bout = motif === 'pointe' ? (x) => `M${x} 0H${x + 40}V40L${x + 20} 58L${x} 40Z` : (x) => `M${x} 0H${x + 40}V38A20 20 0 0 1 ${x} 38Z`;
  const corps = motif === 'fin' ? `<path d="M0 0H80V46Q60 58 40 46T0 46Z" fill="${c1}"/>${[6, 26, 46, 66].map((x) => `<path d="M${x} 0H${x + 8}V48H${x}Z" fill="${c2}"/>`).join('')}` : `<path d="${bout(0)}" fill="${c1}"/><path d="${bout(40)}" fill="${b}"/><path d="M0 30H80" stroke="#000" stroke-opacity=".13" stroke-width="2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60" width="80" height="60">${corps}</svg>`;
}
export const banne = (t) => `url("data:image/svg+xml,${encodeURIComponent(tuile(t))}")`;
export function habiller(el, t) {
  const v = lisible(t.c1), s = el.style; s.setProperty('--c1', t.c1); s.setProperty('--c2', t.c2); s.setProperty('--sur1', sur(t.c1)); s.setProperty('--sur2', sur(t.c2)); s.setProperty('--vif', v); s.setProperty('--fond', melange(t.c1, '#ffffff', 0.94)); s.setProperty('--fond2', melange(t.c1, '#ffffff', 0.86)); s.setProperty('--banne', banne(t)); s.setProperty('--police', POLICES[t.police] || POLICES.ronde); el.dataset.police = t.police || 'ronde';
}
export const styleDe = (t) => `--c1:${t.c1};--c2:${t.c2};--sur1:${sur(t.c1)};--sur2:${sur(t.c2)};--vif:${lisible(t.c1)};--fond:${melange(t.c1, '#ffffff', 0.94)};--fond2:${melange(t.c1, '#ffffff', 0.86)};--banne:${banne(t).replaceAll('"', "'")};--police:${(POLICES[t.police] || POLICES.ronde).replaceAll('"', "'")}`;
// le logo du magasin, ou le dessin de son métier
export const embleme = (b, c = '') => `<span class="embleme ${c}">${b.theme.logo ? `<img src="${b.theme.logo}" alt="">` : ico(METIERS[b.metier]?.icone || 'storefront')}</span>`;

const charger = (f) => new Promise((ok, non) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => { URL.revokeObjectURL(u); non(new Error('image')); }; i.src = u; });
// Un logo donné par le commerçant : on le réduit, et on y lit ses deux couleurs.
export async function lireLogo(fichier) {
  const i = await charger(fichier), n = 192, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), k = Math.min(n / i.width, n / i.height), l = i.width * k, h = i.height * k; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(i, (n - l) / 2, (n - h) / 2, l, h);
  const d = x.getImageData(0, 0, n, n).data, bacs = new Map();
  for (let p = 0; p < d.length; p += 16) { if (d[p + 3] < 200) continue; const [r, g, b] = [d[p], d[p + 1], d[p + 2]], max = Math.max(r, g, b), min = Math.min(r, g, b), sat = max ? (max - min) / max : 0; if (min > 236) continue; const cle = `${r >> 5}-${g >> 5}-${b >> 5}`, o = bacs.get(cle) || { n: 0, r: 0, g: 0, b: 0 }; o.n += 0.25 + sat * 1.6; o.r += r * (0.25 + sat * 1.6); o.g += g * (0.25 + sat * 1.6); o.b += b * (0.25 + sat * 1.6); bacs.set(cle, o); }
  const tri = [...bacs.values()].sort((a, b) => b.n - a.n).map((o) => [o.r / o.n, o.g / o.n, o.b / o.n]), loin = (a, b) => Math.hypot(...a.map((v, j) => v - b[j]));
  let logo = c.toDataURL('image/png'); if (logo.length > 85000) logo = c.toDataURL('image/webp', 0.86); if (logo.length > 85000) logo = c.toDataURL('image/jpeg', 0.8); // Apple Wallet ne lit que le PNG
  if (!tri.length) return { logo }; const c1 = hex(tri[0]), autre = tri.find((o) => loin(o, tri[0]) > 110); return { logo, c1, c2: autre ? hex(autre) : melange(c1, '#ffffff', 0.85) };
}
