// Rendu des supports : affiche (A3/A4, 30×40), fond d'écran, carte à plier avec QR code, et PDF d'une page.
/* global qrcode */
import { THEMES, rgba, dessiner, cheminCoeur } from './ciel.js';
import { nomSons } from './sons.js';

export async function polices() {
  if (!document.fonts) return;
  await Promise.all(['400 40px "Fell Canon"', 'italic 400 40px "Fell Canon"', 'italic 400 20px "Fell Pica"', '400 20px "Fell Pica"', '500 20px "Familjen"'].map(f => document.fonts.load(f, 'éàç&É').catch(() => 0)));
}

const espace = (g, v) => { if ('letterSpacing' in g) g.letterSpacing = v + 'px'; };
function ajuste(g, texte, police, taille, max, min) { let t = taille; do { g.font = police(t); if (g.measureText(texte).width <= max) break; t *= .95; } while (t > (min || taille * .35)); return t; }
export function lignesTexte(g, texte, max) {
  const out = []; for (const par of String(texte).split('\n')) { let l = ''; for (const m of par.split(/\s+/)) { const e = l ? l + ' ' + m : m; if (g.measureText(e).width > max && l) { out.push(l); l = m; } else l = e; } out.push(l); } return out;
}
export function dateLongue(d, lang) { const [a, m, j] = d.date.split('-').map(Number); return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, j))).replace(/^1 /, lang === 'en' ? '1 ' : '1er '); }
export function heureLongue(d, lang) { const [h, m] = d.heure.split(':'); return lang === 'en' ? `${h}:${m}` : `${+h} h ${m === '00' ? '' : m}`.trim(); }
export function coordonnees(d) { const f = (v, p, n) => `${Math.floor(Math.abs(v))}° ${String(Math.round(Math.abs(v) % 1 * 60) % 60).padStart(2, '0')}′ ${v >= 0 ? p : n}`; const o = d.langue === 'en' ? 'W' : 'O'; return `${f(d.lat, 'N', 'S')}   ${f(d.lon, 'E', o)}`; }

// Couronne : graduations des azimuts, points cardinaux et repères des étoiles les plus brillantes.
export function couronne(g, cx, cy, r, th, pa, lang, o = {}) {
  const e = th.encre; g.save(); g.lineCap = 'butt';
  g.beginPath(); g.arc(cx, cy, r * 1.022, 0, 6.2832); g.lineWidth = r * .003; g.strokeStyle = rgba(e, .85); g.stroke();
  g.lineWidth = r * .0022; g.strokeStyle = rgba(e, .5); g.beginPath();
  for (let i = 0; i < 72; i++) { const a = i * 5 * Math.PI / 180, l = i % 18 === 0 ? .03 : i % 2 ? .008 : .014; g.moveTo(cx + Math.sin(a) * r * 1.03, cy - Math.cos(a) * r * 1.03); g.lineTo(cx + Math.sin(a) * r * (1.03 + l), cy - Math.cos(a) * r * (1.03 + l)); }
  g.stroke();
  if (pa) for (const n of pa.traits) { // plus l'étoile brille, plus le trait est long
    const a = -n.a * Math.PI * 2, k = r * 1.052, L = r * (.022 + .062 * n.v), vif = o.actif && o.actif(n);
    g.lineWidth = r * (n.planete ? .0125 : .0085); g.strokeStyle = vif ? (o.accent || e) : rgba(e, .92); g.beginPath(); g.moveTo(cx + Math.sin(a) * k, cy - Math.cos(a) * k); g.lineTo(cx + Math.sin(a) * (k + L), cy - Math.cos(a) * (k + L)); g.stroke();
  }
  if (!o.sansCardinaux) {
    g.font = `400 ${r * .058}px "Fell Canon", Georgia, serif`; g.fillStyle = e; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['N', 0, -1], ['E', -1, 0], ['S', 0, 1], [lang === 'en' ? 'W' : 'O', 1, 0]].forEach(([c, x, y]) => { const q = r * 1.18; g.fillText(c, cx + x * q, cy + y * q + r * .004); });
  }
  g.restore();
}

function apercu(g, W, H, th, lang) { // filigrane des aperçus non payés
  g.save(); g.beginPath(); g.rect(0, 0, W, H * .69); g.clip(); g.translate(W / 2, H * .4); g.rotate(-.42); g.font = `500 ${W * .034}px "Familjen", sans-serif`; g.fillStyle = rgba(th.astre, .2); g.textAlign = 'center'; espace(g, W * .008);
  const m = lang === 'en' ? 'PREVIEW' : 'APERÇU'; for (let y = -5; y <= 5; y++) for (let x = -3; x <= 3; x++) g.fillText(m, x * W * .33 + (y % 2) * W * .16, y * W * .15); g.restore();
}

// Où se trouve le ciel sur l'affiche : partagé avec l'éditeur, qui y fait tourner l'aiguille. R = rayon de l'horizon.
export function geometrie(d, W, H) {
  const haut = H / W; if (d.forme === 'plein') { const h = haut > 1.8 ? H * .7 : H * .69; return { cx: W / 2, cy: h * .5, r: Math.hypot(W / 2, h / 2), R: Math.hypot(W / 2, h / 2), h }; }
  const r = d.forme === 'coeur' ? W * .37 : W * .356, cy = haut > 1.8 ? H * .36 : W * .5 - (haut < 1.38 ? W * .02 : 0); return { cx: W / 2, cy, r, R: d.forme === 'coeur' ? r * 1.12 : r };
}
const joli = t => String(t || '').replace(/-(?=[lhkbf])/g, '-\u200a'); // la police colle le trait d'union aux hampes

export function affiche(g, W, H, d, c, pa, o = {}) {
  const th = THEMES[d.theme] || THEMES.cyano, u = W / 100, lang = d.langue;
  g.fillStyle = th.fond; g.fillRect(0, 0, W, H);
  const haut = H / W; // ≈1,41 (A) ou 1,33 (30×40) ou 2,16 (téléphone)
  const plein = d.forme === 'plein', coeur = d.forme === 'coeur';
  let yT;
  const opt = { th, lignes: d.lignes ? 1 : 0, noms: d.noms, langue: lang, actif: o.actif };
  const { cx, cy, r, h } = geometrie(d, W, H);
  if (plein) {
    dessiner(g, c, { ...opt, cx, cy, r, forme: 'plein', x0: 0, y0: 0, w0: W, h0: h }); yT = h + (H - h) * .16;
  } else {
    if (coeur) {
      dessiner(g, c, { ...opt, cx, cy, r, forme: 'coeur', zoom: 1.12 });
      cheminCoeur(g, cx, cy, r * 1.035); g.lineWidth = r * .004; g.strokeStyle = rgba(th.encre, .85); g.stroke();
    } else { dessiner(g, c, { ...opt, cx, cy, r }); couronne(g, cx, cy, r, th, pa, lang); }
    yT = haut > 1.8 ? cy + W * .62 : haut < 1.38 ? cy + W * .53 : cy + W * .555;
  }
  // Textes
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = th.encre;
  const titre = joli(d.titre), noms = joli(d.prenoms);
  let y = yT;
  if (titre) { const t = ajuste(g, titre, p => `400 ${p}px "Fell Canon", Georgia, serif`, u * 7.6, W * .82); y += t * .5; g.fillText(titre, W / 2, y); y += u * 1.4; }
  if (noms) { const t = ajuste(g, noms, p => `italic 400 ${p}px "Fell Canon", Georgia, serif`, u * (titre ? 4.6 : 7.6), W * .82); y += t * 1.12; g.fillText(noms, W / 2, y); }
  y += u * 6; g.font = `400 ${u * 2.25}px "Fell Pica", Georgia, serif`; g.fillStyle = rgba(th.encre, .92);
  const quand = `${d.lieu ? d.lieu + ', ' : ''}${lang === 'en' ? '' : 'le '}${dateLongue(d, lang)}${lang === 'en' ? ', ' : ' à '}${heureLongue(d, lang)}`;
  ajuste(g, quand, p => `400 ${p}px "Fell Pica", Georgia, serif`, u * 2.35, W * .84); g.fillText(quand, W / 2, y);
  g.font = `400 ${u * 1.62}px "Fell Pica", Georgia, serif`; g.fillStyle = rgba(th.encre, .66); espace(g, u * .06); g.fillText(coordonnees(d), W / 2, y + u * 3.1); espace(g, 0);
  if (o.apercu) apercu(g, W, H, th, lang);
}

export function toile(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }

export function qr(texte) { // niveau L : le plus léger pour un lien long
  const q = qrcode(0, 'L'); q.addData(texte, 'Byte'); q.make(); return q;
}
export function dessinerQR(g, texte, x, y, cote, encre, fond, marge = 4) {
  const q = qr(texte), n = q.getModuleCount(), m = cote / (n + marge * 2); g.fillStyle = fond; g.fillRect(x, y, cote, cote); g.fillStyle = encre;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(Math.floor(x + (j + marge) * m), Math.floor(y + (i + marge) * m), Math.ceil(m), Math.ceil(m));
  return n;
}

// Carte à plier : A4 paysage, pli au milieu. Extérieur en page 1, intérieur en page 2.
export function carteExterieur(g, W, H, d, c, pa) {
  const th = THEMES[d.theme] || THEMES.cyano, m = W / 2; g.fillStyle = th.fond; g.fillRect(0, 0, W, H);
  const r = m * .345, cx = m * 1.5, cy = H * .43; dessiner(g, c, { cx, cy, r, th, lignes: d.lignes ? 1 : 0 }); couronne(g, cx, cy, r, th, pa, d.langue);
  g.textAlign = 'center'; g.fillStyle = th.encre; g.textBaseline = 'alphabetic';
  const t = joli(d.titre || d.prenoms); ajuste(g, t, p => `400 ${p}px "Fell Canon", Georgia, serif`, m * .075, m * .8); g.fillText(t, cx, H * .87);
  g.font = `italic 400 ${m * .028}px "Fell Pica", Georgia, serif`; g.fillStyle = rgba(th.encre, .7); g.fillText(`${d.lieu ? d.lieu + ', ' : ''}${dateLongue(d, d.langue)}`, m / 2, H * .5);
}
export function carteInterieur(g, W, H, d, lien) {
  const m = W / 2, en = d.langue === 'en', encre = '#16283a'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  g.fillStyle = encre; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const mot = d.message || (en ? 'This is the sky of that night.' : 'Voici le ciel de cette nuit-là.'); let p = m * .05, l;
  do { g.font = `400 ${p}px "Fell Pica", Georgia, serif`; l = lignesTexte(g, mot, m * .74); p *= .95; } while (l.length * p * 1.45 > H * .6 && p > m * .018);
  const ih = p * 1.45; let y = H * .5 - l.length * ih / 2; l.forEach(x => { g.fillText(x, m * .13, y += ih); });
  if (d.de) { g.font = `italic 400 ${m * .05}px "Fell Canon", Georgia, serif`; g.fillText(d.de, m * .13, y + ih * 1.6); }
  const q = m * .56, x0 = m + (m - q) / 2; dessinerQR(g, lien, x0, H * .22, q, encre, '#fff');
  g.textAlign = 'center'; g.fillStyle = encre; g.font = `400 ${m * .058}px "Fell Canon", Georgia, serif`; g.fillText(en ? 'Scan, then turn the sound on' : 'Scannez, puis montez le son', m * 1.5, H * .22 + q + m * .1);
  g.font = `italic 400 ${m * .032}px "Fell Pica", Georgia, serif`; g.fillStyle = '#4b5c6b'; const son = (en ? ['Your sky opens on the phone.', `You will hear ${nomSons(d, 'en')}.`] : ['Le ciel s’ouvre sur le téléphone.', `On y entend ${nomSons(d, 'fr')}.`]).flatMap(x => lignesTexte(g, x, m * .86)); son.forEach((x, i) => g.fillText(x, m * 1.5, H * .22 + q + m * (.16 + i * .043)));
  g.setLineDash([m * .01, m * .012]); g.strokeStyle = '#c9d2d6'; g.lineWidth = 1; g.beginPath(); g.moveTo(m, 0); g.lineTo(m, H * .03); g.moveTo(m, H * .97); g.lineTo(m, H); g.stroke(); g.setLineDash([]);
}

export const enBlob = (c, type = 'image/png', q) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('image')), type, q));

// PDF minimal : une image JPEG par page, aux dimensions demandées (mm).
export async function enPDF(pages) {
  const te = new TextEncoder(), morceaux = [], pos = []; let taille = 0;
  const ajoute = x => { const b = typeof x === 'string' ? te.encode(x) : x; morceaux.push(b); taille += b.length; };
  const objet = (n, fn) => { pos[n] = taille; ajoute(`${n} 0 obj\n`); fn(); ajoute('\nendobj\n'); };
  ajoute('%PDF-1.4\n%âãÏÓ\n'); const N = pages.length;
  objet(1, () => ajoute('<</Type/Catalog/Pages 2 0 R>>'));
  objet(2, () => ajoute(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`));
  for (let i = 0; i < N; i++) {
    const p = pages[i], l = (p.mm[0] / 25.4 * 72).toFixed(2), h = (p.mm[1] / 25.4 * 72).toFixed(2), j = new Uint8Array(await (await enBlob(p.toile, 'image/jpeg', .93)).arrayBuffer()), k = 3 + i * 3, s = `q ${l} 0 0 ${h} 0 0 cm /I Do Q`;
    objet(k, () => ajoute(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${l} ${h}]/Resources<</XObject<</I ${k + 2} 0 R>>>>/Contents ${k + 1} 0 R>>`));
    objet(k + 1, () => ajoute(`<</Length ${s.length}>>stream\n${s}\nendstream`));
    objet(k + 2, () => { ajoute(`<</Type/XObject/Subtype/Image/Width ${p.toile.width}/Height ${p.toile.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); ajoute(j); ajoute('\nendstream'); });
  }
  const x = taille, T = 3 + N * 3; ajoute(`xref\n0 ${T}\n0000000000 65535 f \n${Array.from({ length: T - 1 }, (_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${T}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(morceaux, { type: 'application/pdf' });
}
