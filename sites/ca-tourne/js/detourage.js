// Détourage et relief : tout se passe sur l'appareil, la photo n'est envoyée nulle part.
// Fonctions de calcul sur tableaux (testables avec Node) + chargement du réseau u2netp pour les fonds compliqués.
const borne = (x, a, b) => x < a ? a : x > b ? b : x;

/* ——— Flou « boîte » en temps constant (3 passages ≈ gaussien) ——— */
export function flouBoite(src, w, h, r) {
  if (r < 1) return Float32Array.from(src);
  const t = new Float32Array(src.length), o = new Float32Array(src.length), n = 2 * r + 1;
  for (let y = 0; y < h; y++) { let s = 0; const L = y * w; for (let x = -r; x <= r; x++) s += src[L + borne(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[L + x] = s / n; s += src[L + Math.min(w - 1, x + r + 1)] - src[L + Math.max(0, x - r)]; } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[borne(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
  return o;
}
export const flou = (s, w, h, sigma) => { const r = Math.max(1, Math.round(sigma * .95)); return flouBoite(flouBoite(flouBoite(s, w, h, r), w, h, r), w, h, r); };

/* ——— Filtre guidé : recolle le masque sur les vrais contours de la photo ——— */
export function filtreGuide(I, p, w, h, r, eps) {
  const n = I.length, f = a => flouBoite(a, w, h, r), Ip = new Float32Array(n), II = new Float32Array(n);
  for (let i = 0; i < n; i++) { Ip[i] = I[i] * p[i]; II[i] = I[i] * I[i]; }
  const mI = f(I), mp = f(p), mIp = f(Ip), mII = f(II), a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) { a[i] = (mIp[i] - mI[i] * mp[i]) / (mII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i]; }
  const ma = f(a), mb = f(b), o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = borne(ma[i] * I[i] + mb[i], 0, 1);
  return o;
}

/* ——— Fond uni ? On regarde le bord de l'image. ——— */
export function etudeBord(px, w, h) {
  const e = Math.max(2, Math.round(Math.min(w, h) * .015)), L = [];
  let transp = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x >= e && x < w - e && y >= e && y < h - e) { x = w - e - 1; continue; } const i = 4 * (y * w + x); n++; if (px[i + 3] < 20) transp++; else L.push([px[i], px[i + 1], px[i + 2]]); }
  if (transp > n * .5) return { type: 'transparent' };
  const med = k => { const a = L.map(c => c[k]).sort((a, b) => a - b); return a[a.length >> 1]; }, m = [med(0), med(1), med(2)];
  const d = L.map(c => Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2])).sort((a, b) => a - b);
  const d80 = d[Math.floor(d.length * .8)];
  return { type: d80 < 20 ? 'uni' : 'complexe', couleur: m, ecart: d80 };
}

/* ——— Fond uni : on « verse » depuis les bords, en suivant le dégradé du fond de proche en proche ——— */
export function masqueUni(px, w, h, ecart = 8) {
  const n = w * h, m = new Uint8Array(n), file = new Int32Array(n); let a = 0, b = 0;
  const loc = 9 + ecart * .35, etude = etudeBord(px, w, h).couleur || [255, 255, 255], loin = 46 + ecart * 2.2;
  const dg = i => Math.hypot(px[4 * i] - etude[0], px[4 * i + 1] - etude[1], px[4 * i + 2] - etude[2]);
  const pousse = i => { if (!m[i] && dg(i) < loin) { m[i] = 1; file[b++] = i; } };
  for (let x = 0; x < w; x++) { pousse(x); pousse((h - 1) * w + x); } for (let y = 0; y < h; y++) { pousse(y * w); pousse(y * w + w - 1); }
  while (a < b) {
    const i = file[a++], x = i % w, y = (i / w) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (j < 0 || m[j]) continue;
      const d = Math.hypot(px[4 * i] - px[4 * j], px[4 * i + 1] - px[4 * j + 1], px[4 * i + 2] - px[4 * j + 2]);
      if (d < loc && dg(j) < loin) { m[j] = 1; file[b++] = j; }
    }
  }
  const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = m[i] ? 0 : 1; return o;
}

/* ——— Ne garde que les gros morceaux (les miettes et reflets isolés partent), bouche les petits trous ——— */
export function nettoie(m, w, h, part = .06) {
  const n = w * h, lab = new Int32Array(n).fill(-1), file = new Int32Array(n), tailles = [];
  const etiquette = (test, act) => {
    for (let s = 0; s < n; s++) {
      if (lab[s] !== -1 || !test(s)) continue; const id = tailles.length; let a = 0, b = 0, bord = false; file[b++] = s; lab[s] = id;
      while (a < b) { const i = file[a++], x = i % w, y = (i / w) | 0; if (!x || !y || x === w - 1 || y === h - 1) bord = true; for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && lab[j] === -1 && test(j)) { lab[j] = id; file[b++] = j; } }
      tailles.push(b); act && act(id, b, bord, file);
    }
  };
  etiquette(i => m[i] > .5);
  const max = tailles.reduce((x, y) => Math.max(x, y), 0), ok = tailles.map(t => t >= max * part), o = Float32Array.from(m);
  for (let i = 0; i < n; i++) if (lab[i] >= 0 && !ok[lab[i]]) o[i] = 0;
  for (let i = 0; i < n; i++) if (m[i] <= .5 && m[i] > 0) { const x = i % w, y = (i / w) | 0; let v = false; for (let dy = -2; dy <= 2 && !v; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < w && Y < h) { const j = Y * w + X; if (lab[j] >= 0 && ok[lab[j]]) { v = true; break; } } } if (!v) o[i] = 0; }
  lab.fill(-1); tailles.length = 0;
  etiquette(i => o[i] <= .5, (id, t, bord, f) => { if (!bord && t < max * .004) for (let k = 0; k < t; k++) o[f[k]] = 1; });
  return o;
}

/* ——— Affine le masque et retire la couleur de l'ancien fond sur les bords ——— */
export function affine(px, w, h, m, { rayon = 3, eps = 1e-3 } = {}) {
  const n = w * h, I = new Float32Array(n); for (let i = 0; i < n; i++) I[i] = (px[4 * i] * .3 + px[4 * i + 1] * .59 + px[4 * i + 2] * .11) / 255;
  const a = filtreGuide(I, m, w, h, rayon, eps); for (let i = 0; i < n; i++) a[i] = borne((a[i] - .12) / .76, 0, 1);
  return a;
}
export function applique(px, w, h, a) {
  const n = w * h, o = new Uint8ClampedArray(px.length), C = [new Float32Array(n), new Float32Array(n), new Float32Array(n)], P = new Float32Array(n);
  // Couleur propre : celle des pixels sûrs, étendue vers l'extérieur.
  for (let i = 0; i < n; i++) { const s = a[i] > .97 ? 1 : a[i] > .9 ? .25 : 0; P[i] = s; for (let k = 0; k < 3; k++) C[k][i] = px[4 * i + k] * s; }
  const couches = [2, 6, 18, 60].map(r => { const p = flouBoite(P, w, h, r), c = C.map(z => flouBoite(z, w, h, r)); return { p, c }; });
  for (let i = 0; i < n; i++) {
    let r = px[4 * i], g = px[4 * i + 1], b = px[4 * i + 2];
    if (a[i] < .97) { const q = couches.find(z => z.p[i] > .004) || couches[3], p = q.p[i] || 1, k = borne((a[i] - .6) / .37, 0, 1); r = r * k + q.c[0][i] / p * (1 - k); g = g * k + q.c[1][i] / p * (1 - k); b = b * k + q.c[2][i] / p * (1 - k); }
    o[4 * i] = r; o[4 * i + 1] = g; o[4 * i + 2] = b; o[4 * i + 3] = Math.round(a[i] * 255);
  }
  return o;
}
export function cadre(px, w, h, seuil = 24) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[4 * (y * w + x) + 3] > seuil) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/* ——— Forme : rond (bouteille, pot, canette), plat (boîte, livre, carte) ou libre (casque, sac…) ——— */
export function etudeForme(A, w, h) {
  let aire = 0, sym = 0, tot = 0, simple = 0, lignes = 0, sommeC = 0; const g = new Float32Array(h).fill(-1), d = new Float32Array(h).fill(-1);
  for (let y = 0; y < h; y++) {
    let a = -1, b = -1, k = 0, avant = false; for (let x = 0; x < w; x++) { const v = A[y * w + x] > .5; if (v) { if (a < 0) a = x; b = x; aire++; if (!avant) k++; } avant = v; }
    if (a >= 0) { g[y] = a; d[y] = b; lignes++; sommeC += (a + b) / 2; if (k === 1) simple++; }
  }
  if (!lignes) return { forme: 'plat', axe: w / 2, g, d, remplissage: 0, symetrie: 0 };
  const axe = sommeC / lignes; let ec = 0, larg = 0;
  for (let y = 0; y < h; y++) if (g[y] >= 0) { ec += Math.abs((g[y] + d[y]) / 2 - axe); larg = Math.max(larg, d[y] - g[y]); }
  sym = 1 - ec / lignes / (larg || 1) * 4; tot = aire / (w * h);
  const y0 = g.findIndex(v => v >= 0), y1 = h - 1 - [...g].reverse().findIndex(v => v >= 0);
  // Coins : une boîte vue de face garde toute sa largeur jusqu'en haut et en bas.
  const large = y => (d[y] - g[y]) / larg, haut = large(Math.min(y1, y0 + Math.round((y1 - y0) * .02))), bas = large(Math.max(y0, y1 - Math.round((y1 - y0) * .02)));
  const droit = lignes && [...g].filter((v, y) => v >= 0 && (d[y] - v) > larg * .95).length / lignes, presque = [...g].filter((v, y) => v >= 0 && (d[y] - v) > larg * .9).length / lignes;
  const S = simple / lignes, elance = (y1 - y0 + 1) / larg; let forme;
  if (S < .8 || sym < .86) forme = 'libre'; else if (droit > .93 && haut > .93 && bas > .93 && elance < 1.75) forme = 'plat'; else if (haut > .96 && bas > .75 && presque > .9 && elance < 1.75) forme = 'plat'; /* sachet ou boîte photographiés d'un peu haut : bord supérieur net, base arrondie par la perspective */ else if (elance > 1.05 && elance < 1.9 && haut < .72 && droit > .4) forme = 'carre'; else forme = 'rond'; // flacon à goulot, plutôt trapu : section carrée
  const yb = Math.max(y0, Math.round(y1 - (y1 - y0) * .03));
  return { forme, axe, g, d, remplissage: tot, symetrie: sym, base: [(g[yb] + d[yb]) / 2 / w, (d[yb] - g[yb]) / w] };
}

/* ——— Relief : hauteur et normales. A = alpha 0..1 ; rapport = largeur/hauteur réelle ; unités : largeur du cadre = 1 ——— */
export function relief(A, w, h, forme) {
  const n = w * h, H = new Float32Array(n), e = etudeForme(A, w, h); forme = !forme || forme === 'auto' ? e.forme : forme;
  if (forme === 'rond' || forme === 'carre') { const carre = forme === 'carre';
    // Solide de révolution : demi-largeur de chaque ligne, lissée, puis cercle.
    const R = new Float32Array(h), C = new Float32Array(h); for (let y = 0; y < h; y++) if (e.g[y] >= 0) { R[y] = (e.d[y] - e.g[y] + 1) / 2; C[y] = (e.d[y] + e.g[y]) / 2; }
    const lisse = Z => { const o = new Float32Array(h); for (let y = 0; y < h; y++) { let s = 0, p = 0; for (let k = -3; k <= 3; k++) { const j = y + k; if (j >= 0 && j < h && R[j] > 0) { s += Z[j]; p++; } } o[y] = p ? s / p : 0; } return o; }, Rl = lisse(R), Cl = lisse(C);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Rl[y] + .5, dx = x - Cl[y]; H[y * w + x] = r > 1 ? (carre ? r * .52 * Math.max(0, 1 - Math.abs(dx / r) ** 7) ** (1 / 3.2) : Math.sqrt(Math.max(0, r * r - dx * dx))) / w : 0; }
  } else {
    // Gonflage : Δu = −4 dans la silhouette, hauteur = √u (une sphère redonne une sphère). Résolu grossier → fin.
    const dedans = new Uint8Array(n); for (let i = 0; i < n; i++) dedans[i] = A[i] > .5 ? 1 : 0;
    let u = null, pw = 0, ph = 0;
    for (const f of [16, 8, 4, 2]) {
      const W = Math.max(4, Math.ceil(w / f)), Hh = Math.max(4, Math.ceil(h / f)), M = new Uint8Array(W * Hh), U = new Float32Array(W * Hh);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const X = Math.min(w - 1, x * f + (f >> 1)), Y = Math.min(h - 1, y * f + (f >> 1)); M[y * W + x] = dedans[Y * w + X]; if (u) U[y * W + x] = u[Math.min(ph - 1, y >> 1) * pw + Math.min(pw - 1, x >> 1)]; }
      const g2 = 4 * f * f; for (let it = 0; it < (u ? 60 : 220); it++) for (let c = 0; c < 2; c++) for (let y = 1; y < Hh - 1; y++) for (let x = 1 + ((y + c) & 1); x < W - 1; x += 2) { const i = y * W + x; if (M[i]) { const v = (U[i - 1] + U[i + 1] + U[i - W] + U[i + W] + g2) / 4; U[i] += 1.7 * (v - U[i]); if (U[i] < 0) U[i] = 0; } else U[i] = 0; }
      u = U; pw = W; ph = Hh;
    }
    let max = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = Math.max(0, x / 2 - .25), Y = Math.max(0, y / 2 - .25), x0 = Math.min(pw - 1, X | 0), y0 = Math.min(ph - 1, Y | 0), x1 = Math.min(pw - 1, x0 + 1), y1 = Math.min(ph - 1, y0 + 1), fx = X - x0, fy = Y - y0; const v = (u[y0 * pw + x0] * (1 - fx) + u[y0 * pw + x1] * fx) * (1 - fy) + (u[y1 * pw + x0] * (1 - fx) + u[y1 * pw + x1] * fx) * fy; const z = Math.sqrt(Math.max(0, v)); H[y * w + x] = z; if (z > max) max = z; }
    if (forme === 'plat') { const ep = Math.min(w, h * 1.1) * .075, q = Math.max(3, Math.min(w, h) * .03); for (let i = 0; i < n; i++) { const d = Math.min(1, H[i] * H[i] / (max * q * 2 + 1e-6)); H[i] = ep * Math.sqrt(d * (2 - d)) / w; } }
    else { const k = Math.min(.9, w * .26 / (max || 1)); for (let i = 0; i < n; i++) H[i] = H[i] * k / w; }
  }
  if (forme === 'plat' || forme === 'libre') { const L = flou(H, w, h, 1.6); for (let i = 0; i < n; i++) H[i] = L[i] * Math.min(1, A[i] * 1.4); }
  // Normales, et marge : la pente au bord est forte mais finie.
  const N = new Uint8ClampedArray(n * 4); let hm = 0; for (let i = 0; i < n; i++) if (H[i] > hm) hm = H[i];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, gx = (H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)]) * w / 2, gy = (H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x]) * w / 2;
    const l = 1 / Math.hypot(gx, gy, 1); N[4 * i] = 127.5 + 127.5 * -gx * l; N[4 * i + 1] = 127.5 + 127.5 * gy * l; N[4 * i + 2] = 255 * H[i] / (hm || 1); N[4 * i + 3] = 255;
  }
  return { N, prof: hm, forme, etude: e };
}

/* ——— Réseau de neurones u2netp (fonds compliqués), chargé seulement si besoin ——— */
const ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
let session = null;
// Le réseau oublie parfois une pièce fine entre deux morceaux (col d'un flacon) : on la retrouve par sa couleur, différente du fond de chaque côté.
export function recolle(m, px, w, h) {
  const n = w * h, lab = new Int32Array(n), file = new Int32Array(n), B = []; let id = 0;
  for (let s = 0; s < n; s++) { if (lab[s] || m[s] <= .5) continue; id++; let a = 0, b = 0; const q = { id, x0: w, x1: 0, y0: h, y1: 0 }; file[b++] = s; lab[s] = id; while (a < b) { const i = file[a++], x = i % w, y = (i / w) | 0; q.x0 = Math.min(q.x0, x); q.x1 = Math.max(q.x1, x); q.y0 = Math.min(q.y0, y); q.y1 = Math.max(q.y1, y); for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) if (j >= 0 && !lab[j] && m[j] > .5) { lab[j] = id; file[b++] = j; } } q.t = b; if (b > n * .002) B.push(q); }
  B.sort((a, b) => a.y0 - b.y0); const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (let k = 0; k + 1 < B.length; k++) {
    const a = B[k], b = B[k + 1], x0 = Math.max(a.x0, b.x0), x1 = Math.min(a.x1, b.x1), L = x1 - x0; if (L < 8 || b.y0 <= a.y1 - h * .02 || b.y0 - a.y1 > h * .12) continue;
    const y0 = Math.max(0, a.y1 - 3), y1 = Math.min(h - 1, b.y0 + 3), g = [], d = [], bord = (y, X) => { const o = [0, 0, 0]; let c = 0; for (let x = X - 2; x <= X + 2; x++) if (x >= 0 && x < w) { const i = 4 * (y * w + x); o[0] += px[i]; o[1] += px[i + 1]; o[2] += px[i + 2]; c++; } return o.map(v => v / (c || 1)); };
    for (let y = a.y1 + 1; y < b.y0; y++) { const G = bord(y, x0 - 6), D = bord(y, x1 + 6); let deb = -1, trou = 0, best = [0, 0]; for (let x = x0; x <= x1 + 1; x++) { const f = (x - x0) / L, i = 4 * (y * w + x), e = x <= x1 ? Math.hypot(...[0, 1, 2].map(c => px[i + c] - G[c] - (D[c] - G[c]) * f)) : 0; if (e > 26) { if (deb < 0) deb = x; trou = 0; } else if (deb >= 0 && (++trou > 4 || x > x1)) { if (x - trou - deb > best[1] - best[0]) best = [deb, x - trou]; deb = -1; trou = 0; } } if (best[1] - best[0] > L * .12) { g.push(best[0]); d.push(best[1]); } }
    if (g.length < Math.max(1, (b.y0 - a.y1) * .4)) continue; const G = med(g), D = med(d); for (let y = y0; y <= y1; y++) for (let x = G; x <= D; x++) m[y * w + x] = 1;
  }
  return m;
}

export async function masqueIA(source, sw, sh, base, dit = () => {}) {
  const ort = await import(ORT + 'ort.wasm.min.mjs');
  if (!session) {
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = ORT; dit('Chargement du détourage intelligent…');
    session = await ort.InferenceSession.create(new URL('modeles/u2netp.onnx', base).href, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  }
  dit('Découpe du produit…');
  const T = 320, c = Object.assign(document.createElement('canvas'), { width: T, height: T }), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(source, 0, 0, T, T);
  const d = x.getImageData(0, 0, T, T).data, t = new Float32Array(3 * T * T), moy = [.485, .456, .406], et = [.229, .224, .225]; let max = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > max) max = d[i];
  for (let i = 0; i < T * T; i++) for (let k = 0; k < 3; k++) t[k * T * T + i] = (d[4 * i + k] / max - moy[k]) / et[k];
  const r = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, T, T]) }), y = r[session.outputNames[0]].data;
  let a = 1e9, b = -1e9; for (let i = 0; i < T * T; i++) { a = Math.min(a, y[i]); b = Math.max(b, y[i]); }
  const im = new ImageData(T, T); for (let i = 0; i < T * T; i++) { im.data[4 * i] = im.data[4 * i + 1] = im.data[4 * i + 2] = 255 * (y[i] - a) / (b - a || 1); im.data[4 * i + 3] = 255; } x.putImageData(im, 0, 0);
  const g = Object.assign(document.createElement('canvas'), { width: sw, height: sh }), gx = g.getContext('2d', { willReadFrequently: true }); gx.imageSmoothingQuality = 'high'; gx.drawImage(c, 0, 0, sw, sh);
  const q = gx.getImageData(0, 0, sw, sh).data, o = new Float32Array(sw * sh); for (let i = 0; i < o.length; i++) o[i] = borne((q[4 * i] / 255 - .25) / .5, 0, 1);
  return { masque: o, force: b };
}

/* ——— Coins intéressants à filmer de près : contraste local + couleur, loin du bord ——— */
export function pointsForts(px, w, h, n = 2) {
  const G = 18, W = Math.max(4, Math.round(G * Math.min(1, w / h))), H = Math.max(4, Math.round(G * Math.min(1, h / w))), S = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let c = 0, g = 0, m = 0, m2 = 0, sat = 0, plein = 0, tot = 0; const x0 = Math.floor(i * w / W), x1 = Math.floor((i + 1) * w / W), y0 = Math.floor(j * h / H), y1 = Math.floor((j + 1) * h / H), px_ = Math.max(1, Math.floor((x1 - x0) / 10));
    for (let y = y0; y < y1; y += px_) for (let x = x0; x < x1; x += px_) { const k = 4 * (y * w + x); tot++; if (px[k + 3] < 200) continue; plein++; const l = (.3 * px[k] + .59 * px[k + 1] + .11 * px[k + 2]) / 255, d = 4 * (y * w + Math.min(w - 1, x + 2)), b = 4 * (Math.min(h - 1, y + 2) * w + x); m += l; m2 += l * l; if (px[d + 3] > 200 && px[b + 3] > 200) g += Math.abs(px[d + 1] - px[k + 1]) + Math.abs(px[b + 1] - px[k + 1]); sat += (Math.max(px[k], px[k + 1], px[k + 2]) - Math.min(px[k], px[k + 1], px[k + 2])) / 255; }
    if (plein < tot * .8) continue; m /= plein; const v = Math.sqrt(Math.max(0, m2 / plein - m * m)); c = v * .4 + g / plein / 255 * 2.2 + .12 * sat / plein; const u = (i + .5) / W, z = 1 - (j + .5) / H; S.push({ u, v: z, s: c * (1 - 1.3 * Math.abs(u - .5)) * (z > .06 && z < .95 ? 1 : .5) });
  }
  S.sort((a, b) => b.s - a.s); const o = []; for (const p of S) { if (o.every(q => Math.hypot(q[0] - p.u, q[1] - p.v) > .26)) o.push([Math.min(.66, Math.max(.34, .5 + (p.u - .5) * .8)), Math.min(.86, Math.max(.14, p.v))]); if (o.length === n) break; }
  while (o.length < n) o.push([.5, o.length ? .3 : .6]); return o;
}
