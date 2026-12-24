// Lecture d'une vidéo modèle : coupes, mouvements de caméra, couleurs, lumière et tempo. La vidéo reste sur l'appareil.
// On reprend un rythme et une ambiance, jamais ses images, ses textes, ses visages ni sa musique.
import { palette, hexVersLch, lch } from './couleurs.js';
import { tempo } from './scenario.js';
const { abs, max, min, round, floor, sqrt, hypot } = Math, moy = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
export const LARG = 48, CADENCE = 10;

/* ——— Mesures d'une petite image ——— */
export function mesure(px, w, h) {
  const n = w * h, Y = new Float32Array(n), hist = new Float32Array(48); let s = 0, s2 = 0, sat = 0;
  for (let i = 0; i < n; i++) { const r = px[4 * i], g = px[4 * i + 1], b = px[4 * i + 2], y = (.299 * r + .587 * g + .114 * b) / 255; Y[i] = y; s += y; s2 += y * y; const M = max(r, g, b), m = min(r, g, b); sat += M ? (M - m) / M : 0; hist[r >> 4]++; hist[16 + (g >> 4)]++; hist[32 + (b >> 4)]++; }
  for (let i = 0; i < 48; i++) hist[i] /= n; const m = s / n; return { Y, hist, lum: m, contraste: sqrt(max(0, s2 / n - m * m)), sat: sat / n };
}
export const ecartHist = (a, b) => { let s = 0; for (let i = 0; i < 48; i++) s += abs(a[i] - b[i]); return s / 6; }; // 0..1
export const ecartImage = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += abs(a[i] - b[i]); return s / a.length; };

/* ——— Mouvement global entre deux images : appariement de blocs, puis translation + zoom ——— */
export function mouvement(A, B, w, h) {
  const T = 8, R = 5, V = []; for (let by = 2; by + T < h - 2; by += T) for (let bx = 2; bx + T < w - 2; bx += T) {
    let m = 0, v = 0; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const q = A[(by + y) * w + bx + x]; m += q; v += q * q; } v = v / 64 - (m / 64) ** 2; if (v < .0012) continue; // bloc sans détail : pas fiable
    let best = 1e9, dx = 0, dy = 0; for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) { if (by + oy < 0 || bx + ox < 0 || by + oy + T > h || bx + ox + T > w) continue; let s = .0006 * 64 * hypot(ox, oy); for (let y = 0; y < T && s < best; y++) for (let x = 0; x < T; x++) s += abs(A[(by + y) * w + bx + x] - B[(by + oy + y) * w + bx + ox + x]); if (s < best) { best = s; dx = ox; dy = oy; } }
    V.push([(bx + T / 2 - w / 2) / w, (by + T / 2 - h / 2) / h, dx / w, dy / h, best / 64]);
  }
  if (V.length < 4) return { x: 0, y: 0, z: 0, f: 0, r: 0 }; const r = moy(V.map(v => v[4])); const x = med(V.map(v => v[2])), y = med(V.map(v => v[3])); let a = 0, b = 0; for (const v of V) { a += v[0] * (v[2] - x) + v[1] * (v[3] - y); b += v[0] ** 2 + v[1] ** 2; } return { x, y, z: a / (b || 1), f: moy(V.map(v => hypot(v[2] - x, v[3] - y))), r };
}

/* ——— Des mesures au profil ——— */
export function profil(im, { duree, w, h, largeur, hauteur, pal = [], son = null }) {
  const N = im.length, dt = duree / N, H = [], D = []; for (let i = 1; i < N; i++) { H.push(ecartHist(im[i - 1].hist, im[i].hist)); D.push(ecartImage(im[i - 1].Y, im[i].Y)); }
  // Une coupe : l'image suivante ne s'explique plus par un simple déplacement de la précédente.
  const G = im.slice(1).map((m, i) => mouvement(im[i].Y, m.Y, w, h)), r = G.map(m => m.r), cand = []; for (let i = 0; i < r.length; i++) { const t = (i + 1) * dt, v = r.slice(max(0, i - 6), i).concat(r.slice(i + 1, i + 7)); if (t < .25 || duree - t < .2 || (H[i] < .3 && (r[i] < (r[i - 1] || 0) || r[i] <= (r[i + 1] || 0) && r[i + 1] !== undefined)) || H[i] < (H[i - 1] || 0) && H[i] >= .3 && r[i] < (r[i - 1] || 0)) continue; const hv = H.slice(max(0, i - 6), i).concat(H.slice(i + 1, i + 7)); if (r[i] > .045 && H[i] + D[i] > .13 && r[i] > med(v) * 2.3 + .02 || H[i] > .3 && H[i] > med(hv) * 4 + .1) cand.push(i); }
  const gard = []; for (const i of cand) { const j = gard[gard.length - 1]; if (j !== undefined) { const creux = min(...r.slice(j, i + 1)); if (creux > .5 * min(r[i], r[j])) { if (r[i] > r[j]) gard[gard.length - 1] = i; continue; } } gard.push(i); } const coupes = gard.map(i => (i + 1) * dt);
  let fondus = 0, flashs = 0; for (let i = 1; i < N - 1; i++) { if (im[i].lum < .04 && (im[i - 1].lum > .08 || im[i + 1].lum > .08)) fondus++; if (im[i].lum > .9 && im[i - 1].lum < .7 && im[min(N - 1, i + 2)].lum < .75) flashs++; }
  const bornes = [0, ...coupes, duree], plans = []; for (let k = 0; k < bornes.length - 1; k++) {
    const a = round(bornes[k] / dt), b = min(N, max(a + 1, round(bornes[k + 1] / dt))), e = max(1, min(5, floor((b - a) / 3))), M = []; for (let i = a + (b - a > 6 ? 1 : 0); i + e < b; i += max(1, e >> 1)) M.push(mouvement(im[i].Y, im[i + e].Y, w, h)); const s = 1 / (dt * e), // écart assez long pour voir un zoom lent
      x = moy(M.map(m => m.x)) * s, y = moy(M.map(m => m.y)) * s, z = moy(M.map(m => m.z)) * s, f = moy(M.map(m => m.f)) * s; const fort = max(abs(x), abs(y), abs(z) * .5); let mvt = 'fixe';
    if (fort > .035) mvt = abs(z) * .5 >= max(abs(x), abs(y)) ? (z > 0 ? 'avance' : 'recul') : abs(x) >= abs(y) ? (x > 0 ? 'gauche' : 'droite') : y > 0 ? 'haut' : 'bas'; else if (f > .16) mvt = 'agite'; plans.push({ t0: bornes[k], t1: bornes[k + 1], mvt, force: fort, lum: moy(im.slice(a, b).map(m => m.lum)) }); }
  const nb = plans.length; for (let i = 0; i < plans.length; i++) { let j = i; while (j < plans.length && plans[j].t1 - plans[j].t0 < .5) j++; if (j - i >= 3) plans.splice(i, j - i, { ...plans[i], t1: plans[j - 1].t1, mvt: 'rafale', nb: j - i }); }
  const lum = moy(im.map(m => m.lum)), contraste = moy(im.map(m => m.contraste)), sat = moy(im.map(m => m.sat)), dm = duree / nb, vit = min(1, max(0, (3.4 - dm) / 2.8)), asp = largeur / hauteur;
  const energie = son?.bpm ? min(1, max(.2, vit * .6 + (son.energie ?? .5) * .4)) : max(.25, min(1, .25 + vit * .75)); const cols = couleursFond(pal), style = styleProche({ lum, contraste, sat, energie, pal, cols });
  return { duree, format: asp < .7 ? '9:16' : asp < .92 ? '4:5' : asp < 1.2 ? '1:1' : '16:9', plans, nb, coupes, lum, contraste, sat, energie, bpm: son?.bpm || null, aSon: !!son, fondus: fondus > 0 && coupes.length < duree / 2, flashs: flashs > 1, palette: pal, couleurs: cols, style, moyenne: dm };
}
export function couleursFond(pal) { if (!pal.length) return []; const f = pal[0], a = pal.slice(1).filter(c => abs(c.L - f.L) > .18 || c.C > .08).sort((x, y) => y.C * sqrt(y.part) - x.C * sqrt(x.part))[0]; return [f.hex, ...(a ? [a.hex] : [])]; }
export function styleProche({ lum, contraste, sat, energie, pal, cols }) {
  const f = cols[0] ? hexVersLch(cols[0]) : [lum, 0, 0], vif = pal.filter(c => c.C > .13).reduce((s, c) => s + c.part, 0); if (lum < .27) return vif > .07 && energie > .5 ? 'neon' : 'luxe'; if (energie > .82 && vif > .3) return 'promo'; if (vif > .32 && f[0] > .5) return f[2] > 170 && f[2] < 260 && energie < .8 ? 'fraicheur' : 'pop'; if (f[2] > 35 && f[2] < 100 && f[1] > .035 && f[0] > .5) return f[1] > .08 ? 'dunes' : 'nature'; if (f[2] > 100 && f[2] < 165 && f[1] > .04) return 'nature'; if (f[2] > 190 && f[2] < 255 && f[1] > .05 && f[0] > .55) return 'fraicheur'; return energie > .8 ? 'pop' : 'studio';
}

/* ——— Tempo : attaques du son, puis autocorrélation avec préférence autour de 110 ——— */
export function lisTempo(x, fs) {
  const H = 512, n = floor(x.length / H); if (n < 80) return null; const F = new Float32Array(n); let lp = 0, eg = 0, eb = 0; let pg = 0, ph = 0, tot = 0; for (let i = 0; i < n; i++) { eg = 0; eb = 0; for (let k = 0; k < H; k++) { const v = x[i * H + k]; lp += (v - lp) * .02; eg += lp * lp; const h = v - lp; eb += h * h; tot += v * v; } eg = Math.log(1 + 900 * eg / H); eb = Math.log(1 + 900 * eb / H); F[i] = max(0, eg - pg) + .7 * max(0, eb - ph); pg = eg; ph = eb; }
  const eff = sqrt(tot / x.length); if (eff < .003) return null; const m = moy([...F]); for (let i = 0; i < n; i++) F[i] = max(0, F[i] - m); const t = fs / H; let b = 0, bb = 0, z = 0; for (let i = 0; i < n; i++) z += F[i] * F[i];
  for (let bpm = 66; bpm <= 172; bpm += .5) { const L = 60 * t / bpm; let s = 0; for (const [k, p] of [[1, 1], [2, .6], [4, .35]]) { const l = L * k, i0 = floor(l), f = l - i0; let c = 0; for (let i = 0; i + i0 + 1 < n; i++) c += F[i] * (F[i + i0] * (1 - f) + F[i + i0 + 1] * f); s += p * c / (n - i0) * n; } s *= Math.exp(-.5 * (Math.log2(bpm / 112) / .55) ** 2); if (s > b) { b = s; bb = bpm; } }
  const net = b / (z * 1.95 || 1); return { bpm: net > .12 ? bb : null, nettete: net, energie: min(1, eff * 4.5) };
}

/* ——— Lecture du fichier ——— */
export async function lisModele(fichier, base, dit = () => {}) {
  const M = await import(new URL('vendor/mediabunny.min.mjs', base).href), max_ = 90; let w, h, duree, L, HT; const im = [], coul = []; const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  const garde = (src, i) => { x.drawImage(src, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data; im.push(mesure(d, w, h)); if (i % 4 === 0) coul.push(new Uint8ClampedArray(d)); };
  let ok = false; try {
    const inp = new M.Input({ source: new M.BlobSource(fichier), formats: M.ALL_FORMATS }), v = await inp.getPrimaryVideoTrack(); if (v && await v.canDecode()) { duree = min(max_, await v.computeDuration()); L = await v.getDisplayWidth?.() ?? v.displayWidth; HT = await v.getDisplayHeight?.() ?? v.displayHeight; w = L >= HT ? round(LARG * L / HT) : LARG; h = L >= HT ? LARG : round(LARG * HT / L); w = min(w, 110); h = min(h, 110); c.width = w; c.height = h; const N = max(8, floor(duree * CADENCE)), S = new M.CanvasSink(v, { width: w * 2, height: h * 2, fit: 'fill', poolSize: 2 }), T = Array.from({ length: N }, (_, i) => (i + .5) / CADENCE); let i = 0; for await (const q of S.canvasesAtTimestamps(T)) { if (q) garde(q.canvas, i); i++; if (i % 8 === 0) dit(i / N); } ok = im.length > 7; }
  } catch (e) { console.warn('Lecture directe impossible :', e.message); im.length = 0; coul.length = 0; }
  if (!ok) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(fichier); await new Promise((o, n) => { v.onloadeddata = o; v.onerror = () => n(new Error('illisible')); setTimeout(() => n(new Error('illisible')), 15000); }); duree = min(max_, v.duration); L = v.videoWidth; HT = v.videoHeight; w = L >= HT ? min(110, round(LARG * L / HT)) : LARG; h = L >= HT ? LARG : min(110, round(LARG * HT / L)); c.width = w; c.height = h; const N = max(8, floor(duree * CADENCE)); for (let i = 0; i < N; i++) { v.currentTime = (i + .5) / CADENCE; await new Promise(o => { const f = () => { clearTimeout(z); v.onseeked = null; o(); }, z = setTimeout(f, 1500); v.onseeked = f; }); garde(v, i); if (i % 8 === 0) dit(i / N); } URL.revokeObjectURL(v.src); }
  const tout = new Uint8ClampedArray(coul.reduce((a, b) => a + b.length, 0)); let o = 0; for (const b of coul) { tout.set(b, o); o += b.length; } const pal = palette(tout, 5, 0);
  let son = null; try { const A = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 22050, 22050), b = await A.decodeAudioData(await fichier.arrayBuffer()), n = min(b.length, floor(max_ * b.sampleRate)), m = new Float32Array(n); for (let k = 0; k < b.numberOfChannels; k++) { const q = b.getChannelData(k); for (let i = 0; i < n; i++) m[i] += q[i] / b.numberOfChannels; } son = lisTempo(m, b.sampleRate); } catch { }
  dit(1); return profil(im, { duree, w, h, largeur: L, hauteur: HT, pal, son });
}
const NMV = { avance: 'la caméra avance', recul: 'la caméra recule', gauche: 'glissé vers la gauche', droite: 'glissé vers la droite', haut: 'la caméra monte', bas: 'la caméra descend', fixe: 'plan posé', agite: 'mouvement vif', rafale: 'rafale de coupes' };
export const resume = m => { const c = {}; for (const p of m.plans) c[p.mvt] = (c[p.mvt] || 0) + 1; return { plans: m.nb, moyenne: m.moyenne, tempo: m.bpm ? round(m.bpm) : null, mouvements: Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => NMV[k]), lumiere: m.lum < .28 ? 'sombre' : m.lum > .62 ? 'claire' : 'moyenne', couleurs: m.palette.slice(0, 5).map(p => p.hex) }; };
