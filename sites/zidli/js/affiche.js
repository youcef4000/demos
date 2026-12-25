// L'affiche du comptoir et les images à partager, dessinées aux couleurs du magasin.
import { trace } from './icones.js';
import { METIERS } from './metiers.js';
import { grille } from './qr.js';
import { lisible, melange, POLICES, sur, tuile } from './theme.js';

export const FORMATS = { a4: [1240, 1754], chevalet: [1240, 1754], story: [1080, 1920], carre: [1080, 1080] };
const image = (src) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => non(new Error('image')); i.src = src; });
const svg = (s) => image(`data:image/svg+xml,${encodeURIComponent(s)}`);
// couper un texte en lignes, en réduisant la taille s'il en faut trop
function bloc(x, texte, police, taille, large, lignesMax) {
  for (let p = taille; ; p *= 0.94) { x.font = police(p); const l = []; let c = ''; for (const m of texte.split(' ')) { const e = c ? `${c} ${m}` : m; if (x.measureText(e).width > large && c) { l.push(c); c = m; } else c = e; } l.push(c); if ((l.length <= lignesMax && l.every((s) => x.measureText(s).width <= large)) || p < 20) return { lignes: l, taille: p }; }
}
export async function dessiner(b, format, lien, mots) {
  // à plier en deux et à poser debout : la même face des deux côtés, celle du haut à l'envers
  if (format === 'chevalet') { const [L, H] = FORMATS.chevalet, face = await dessiner(b, 'face', lien, mots), c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d'); x.drawImage(face, 0, H / 2); x.save(); x.translate(L, H / 2); x.rotate(Math.PI); x.drawImage(face, 0, 0); x.restore(); x.strokeStyle = '#ffffff'; x.setLineDash([14, 12]); x.lineWidth = 2; x.beginPath(); x.moveTo(0, H / 2); x.lineTo(L, H / 2); x.stroke(); return c; }
  if (format === 'face') return facette(b, lien, mots);
  const [L, H] = FORMATS[format], c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d'), t = b.theme, rtl = b.langue === 'ar', arabe = /[\u0600-\u06ff]/, familleNom = arabe.test(b.nom) ? "'Zain'" : POLICES[t.police] || POLICES.ronde, gras = t.police === 'ronde' || arabe.test(b.nom) ? 900 : 400;
  const nom = t.police === 'affiche' ? b.nom.toUpperCase() : b.nom, titre = (p) => `900 ${p}px 'Zain'`, courant = (p) => `500 ${p}px 'Readex'`, enseigne = (p) => `${gras} ${p}px ${familleNom}`;
  await Promise.all([document.fonts.load(enseigne(80), nom), document.fonts.load(titre(80), Object.values(mots).join('')), document.fonts.load(courant(40), Object.values(mots).join(''))]); x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const dire = (bl, y, k, couleur) => { x.fillStyle = couleur; for (const l of bl.lignes) { y += bl.taille * k; x.fillText(l, L / 2, y); } return y; };
  const fond = melange(t.c1, '#ffffff', 0.93), encre = '#2a1033', vif = lisible(t.c1), petit = format === 'carre', u = L / 1080; x.fillStyle = fond; x.fillRect(0, 0, L, H);
  // l'enseigne
  const eH = (format === 'story' ? 520 : petit ? 190 : 372) * u; x.fillStyle = t.c1; x.fillRect(0, 0, L, eH); const s = (petit ? 104 : 150) * u, haut = (format === 'story' ? 170 : petit ? 40 : 46) * u;
  const e = bloc(x, nom, enseigne, (petit ? 88 : 112) * u, L - (petit ? s + 150 * u : 120 * u), petit ? 1 : 2), carre = async (cx, cy) => { x.fillStyle = sur(t.c1); x.beginPath(); x.roundRect(cx, cy, s, s, s * 0.28); x.fill(); x.save(); x.clip(); const k = t.logo ? 1 : 0.6, i = await (t.logo ? image(t.logo) : svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" fill="${t.c1}">${trace(METIERS[b.metier]?.icone || 'storefront')}</svg>`)); x.drawImage(i, cx + (s * (1 - k)) / 2, cy + (s * (1 - k)) / 2, s * k, s * k); x.restore(); };
  if (petit) { x.font = enseigne(e.taille); const w = x.measureText(e.lignes[0]).width, g = (L - w - s - 26 * u) / 2; await carre(rtl ? L - g - s : g, haut); x.fillStyle = sur(t.c1); x.textAlign = 'left'; x.fillText(e.lignes[0], rtl ? g : g + s + 26 * u, haut + s / 2 + e.taille * 0.33); x.textAlign = 'center'; }
  else { await carre((L - s) / 2, haut); dire(e, haut + s + (e.lignes.length > 1 ? 0 : 14) * u, 0.98, sur(t.c1)); }
  const bH = 96 * u, toile = await svg(tuile(t)), bL = (bH * 80) / 60; for (let i = -Math.ceil(L / bL / 2) - 1; i * bL < L; i++) x.drawImage(toile, L / 2 + i * bL - bL / 2, eH - 1, bL + 0.6, bH);
  // le cadeau, puis le code
  let y = eH + bH + (petit ? 0 : format === 'story' ? 40 : 14) * u; const cadeau = bloc(x, mots.cadeau, titre, (petit ? 84 : format === 'story' ? 132 : 104) * u, L - 130 * u, petit ? 2 : 3); y = dire(cadeau, y, rtl ? 1.16 : 1.0, vif); y = dire(bloc(x, mots.quand, courant, (petit ? 34 : 42) * u, L - 140 * u, 2), y + 14 * u, 1.3, encre);
  const pied = (petit ? 78 : format === 'story' ? 250 : 92) * u, reste = H - y - pied, q = Math.min(L * (format === 'story' ? 0.56 : 0.54), reste - (petit ? 96 : 150) * u), qx = (L - q) / 2, qy = y + (petit ? 24 : 40) * u, { n, plein } = grille(lien), m = q * 0.06, k = (q - 2 * m) / n;
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(qx, qy, q, q, 34 * u); x.fill(); x.fillStyle = encre; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (plein(i, j)) x.fillRect(qx + m + i * k, qy + m + j * k, k + 0.6, k + 0.6);
  y = dire(bloc(x, mots.scan, titre, (petit ? 42 : 56) * u, L - 100 * u, 1), qy + q + 6 * u, 1.1, encre); if (!petit) dire(bloc(x, mots.rien, courant, 36 * u, L - 100 * u, 1), y, 1.35, encre);
  const z = await image(new URL('../img/mot.svg', import.meta.url).href), zl = 118 * u, zh = (zl * 580) / 1505; x.globalAlpha = 0.9; x.drawImage(z, (L - zl) / 2, H - (format === 'story' ? 180 : 24) * u - zh, zl, zh); x.globalAlpha = 1; return c;
}
// une face du chevalet, en largeur : le cadeau d'un côté, le code de l'autre
async function facette(b, lien, mots) {
  const L = 1240, H = 877, c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d'), t = b.theme, rtl = b.langue === 'ar', arabe = /[\u0600-\u06ff]/.test(b.nom), gras = t.police === 'ronde' || arabe ? 900 : 400, nom = t.police === 'affiche' ? b.nom.toUpperCase() : b.nom;
  const titre = (p) => `900 ${p}px 'Zain'`, courant = (p) => `500 ${p}px 'Readex'`, enseigne = (p) => `${gras} ${p}px ${arabe ? "'Zain'" : POLICES[t.police] || POLICES.ronde}`, tous = Object.values(mots).join(''); await Promise.all([document.fonts.load(enseigne(80), nom), document.fonts.load(titre(80), tous), document.fonts.load(courant(40), tous)]);
  x.direction = rtl ? 'rtl' : 'ltr'; x.fillStyle = melange(t.c1, '#ffffff', 0.93); x.fillRect(0, 0, L, H); const eH = 176, s = 112, M = 64, encre = '#2a1033'; x.fillStyle = t.c1; x.fillRect(0, 0, L, eH);
  const e = bloc(x, nom, enseigne, 92, L - 2 * M - s - 30, 1); x.font = enseigne(e.taille); const w = x.measureText(e.lignes[0]).width, g = (L - w - s - 28) / 2, lx = rtl ? L - g - s : g; x.fillStyle = sur(t.c1); x.beginPath(); x.roundRect(lx, 32, s, s, s * 0.28); x.fill(); x.save(); x.clip();
  const k = t.logo ? 1 : 0.6, i = await (t.logo ? image(t.logo) : svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256" fill="${t.c1}">${trace(METIERS[b.metier]?.icone || 'storefront')}</svg>`)); x.drawImage(i, lx + (s * (1 - k)) / 2, 32 + (s * (1 - k)) / 2, s * k, s * k); x.restore(); x.fillStyle = sur(t.c1); x.textAlign = 'left'; x.fillText(e.lignes[0], rtl ? g : g + s + 28, 32 + s / 2 + e.taille * 0.33);
  const bH = 76, toile = await svg(tuile(t)), bL = (bH * 80) / 60; for (let j = -Math.ceil(L / bL / 2) - 1; j * bL < L; j++) x.drawImage(toile, L / 2 + j * bL - bL / 2, eH - 1, bL + 0.6, bH);
  const q = 470, qx = rtl ? M : L - M - q, qy = 292, { n, plein } = grille(lien), m = q * 0.06, u = (q - 2 * m) / n; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(qx, qy, q, q, 34); x.fill(); x.fillStyle = encre; for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) if (plein(l, j)) x.fillRect(qx + m + l * u, qy + m + j * u, u + 0.6, u + 0.6);
  x.textAlign = rtl ? 'right' : 'left'; const tx = rtl ? L - M : M, large = L - 3 * M - q, blocs = [[bloc(x, mots.cadeau, titre, 86, large, 3), 1.02, lisible(t.c1), 0], [bloc(x, mots.quand, courant, 33, large, 4), 1.3, encre, 16], [bloc(x, mots.scan, titre, 46, large, 2), 1.1, encre, 26], [bloc(x, mots.rien, courant, 28, large, 2), 1.35, encre, 6]];
  const haut = blocs.reduce((a, [bl, f, , d]) => a + bl.lignes.length * bl.taille * f + d, 0); let y = 262 + Math.max(0, (H - 60 - 262 - haut) / 2); for (const [bl, f, coul, d] of blocs) { y += d; x.fillStyle = coul; x.font = (f === 1.02 || f === 1.1 ? titre : courant)(bl.taille); for (const l of bl.lignes) { y += bl.taille * f; x.fillText(l, tx, y); } }
  const z = await image(new URL('../img/mot.svg', import.meta.url).href), zl = 104, zh = (zl * 580) / 1505; x.globalAlpha = 0.9; x.drawImage(z, qx + (q - zl) / 2, H - 36 - zh, zl, zh); x.globalAlpha = 1; return c;
}
export const enBlob = (c) => new Promise((ok) => c.toBlob(ok, 'image/png'));
