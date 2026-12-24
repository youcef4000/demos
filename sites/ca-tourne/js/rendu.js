// Le plateau : WebGL2 pur. Reçoit une « scène » (décor, lumière, caméra, produits, textes) et rend une image.
import * as N from './nuanceurs.js';
import { flou, relief } from './detourage.js';
import { linDe } from './couleurs.js';

const D2R = Math.PI / 180;
const toile = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const croix = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norme = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const point = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/* ——— Lumières découpées ——— */
function dessineGobo(type) {
  const T = 512, c = toile(T, T), x = c.getContext('2d', { willReadFrequently: true }); let g = 7; const alea = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  x.fillStyle = '#fff'; x.fillRect(0, 0, T, T); x.fillStyle = '#000'; x.strokeStyle = '#000';
  let s = 5;
  if (type === 'feuilles') {
    const palme = (px, py, a, L) => { x.save(); x.translate(px, py); x.rotate(a); x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * .5, -L * .12, L, L * .05); x.stroke(); for (let i = 3; i < 22; i++) for (const k of [-1, 1]) { const u = i / 22, X = L * u, Y = -L * .24 * u * (1 - u) + L * .05 * u * u, l = L * .40 * Math.sin(Math.PI * (u * .82 + .12)); x.save(); x.translate(X, Y); x.rotate(k * (1.02 - .55 * u) + (alea() - .5) * .14); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -9 - 3 * alea(), l, 0); x.quadraticCurveTo(l * .5, 9, 0, 0); x.fill(); x.restore(); } x.restore(); };
    palme(-30, 120, .35, 330); palme(560, 30, 2.55, 360); palme(120, 560, -1.15, 330); palme(540, 420, 3.5, 270); s = 6;
  } else if (type === 'stores') { x.translate(T / 2, T / 2); x.rotate(-.22); for (let i = -9; i < 10; i++) x.fillRect(-T, i * 46, 2 * T, 21); x.fillRect(-14, -T, 28, 2 * T); s = 4; }
  else if (type === 'fenetre') { x.fillRect(0, 0, T, T); x.fillStyle = '#fff'; x.translate(T / 2, T / 2); x.transform(1, -.18, 0, 1, 0, 0); for (const i of [-1, 0]) for (const j of [-1.5, -.5, .5]) x.fillRect(i * 130 + 8, j * 130 + 8, 114, 114); s = 5; }
  else if (type === 'lanterne') { x.fillRect(0, 0, T, T); x.fillStyle = '#fff'; const p = 64; for (let j = -1; j < 10; j++) for (let i = -1; i < 10; i++) { const X = i * p + (j & 1 ? p / 2 : 0), Y = j * p * .9; x.save(); x.translate(X, Y); for (const r of [0, Math.PI / 4]) { x.save(); x.rotate(r); x.fillRect(-13, -13, 26, 26); x.restore(); } x.restore(); } s = 3; }
  const d = x.getImageData(0, 0, T, T).data, a = new Float32Array(T * T); for (let i = 0; i < a.length; i++) a[i] = d[4 * i]; const b = flou(a, T, T, s), o = new Uint8Array(T * T * 4); for (let i = 0; i < a.length; i++) { o[4 * i] = o[4 * i + 1] = o[4 * i + 2] = b[i]; o[4 * i + 3] = 255; }
  return { o, T };
}

export class Plateau {
  constructor(canvas, { w = 540, h = 960 } = {}) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.flottant = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.format = this.flottant ? gl.RGBA16F : gl.RGBA8;
    const ms = gl.getInternalformatParameter(gl.RENDERBUFFER, this.format, gl.SAMPLES); this.ech = ms && ms.length ? Math.min(4, ms[0]) : 0;
    this.progs = {}; this.gobos = {}; this.images = new Map(); this.vide = gl.createVertexArray();
    const n = 128, m = 176, v = [], id = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) v.push(i / n, j / m); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; id.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); }
    this.grille = this.maille(v, id); this.carre = this.maille([0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 1, 3, 2]);
    this.blanc = this.texture(1, 1, new Uint8Array([255, 255, 255, 255])); this.noir = this.texture(1, 1, new Uint8Array([0, 0, 0, 0]));
    this.taille(w, h);
  }
  maille(v, id) { const gl = this.gl, a = gl.createVertexArray(); gl.bindVertexArray(a); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(id), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: id.length }; }
  prog(nom, vs, fs) {
    if (this.progs[nom]) return this.progs[nom]; const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(nom + ' : ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'aUv'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(nom + ' : ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let unite = 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); u[k] = { l, t: a.type, s: a.type === gl.SAMPLER_2D ? unite++ : -1 }; }
    return this.progs[nom] = { p, u };
  }
  met(P, vals) {
    const gl = this.gl;
    for (const k in vals) { const u = P.u[k], v = vals[k]; if (!u || v === undefined) continue;
      switch (u.t) { case gl.FLOAT: gl.uniform1f(u.l, v); break; case gl.INT: gl.uniform1i(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + u.s); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u.l, u.s); break; } }
  }
  texture(w, h, px, { mip = false, rep = false, int = null, fmt = null, type = null } = {}) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, int || gl.RGBA8, w, h, 0, fmt || gl.RGBA, type || gl.UNSIGNED_BYTE, px); this.filtre(mip, rep); return t;
  }
  filtre(mip, rep) { const gl = this.gl, T = gl.TEXTURE_2D; if (mip) gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); const r = rep ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, r); gl.texParameteri(T, gl.TEXTURE_WRAP_T, r); if (mip && this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  depuis(source, { mip = true, premul = false, rep = false, tex = null } = {}) { const gl = this.gl, t = tex || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); this.filtre(mip, rep); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; }
  cible(w, h, ms = false, prof = false) {
    const gl = this.gl, o = { w, h }; o.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texStorage2D(gl.TEXTURE_2D, 1, this.format, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    o.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (ms) { o.m = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, o.m); o.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.ech, this.format, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.rc); o.rp = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.rp); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.ech, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.rp); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return o;
  }
  libere(o) { const gl = this.gl; if (!o) return; gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.m) { gl.deleteFramebuffer(o.m); gl.deleteRenderbuffer(o.rc); gl.deleteRenderbuffer(o.rp); } }
  taille(w, h) {
    w = Math.round(w / 2) * 2; h = Math.round(h / 2) * 2; if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.canvas.width = w; this.canvas.height = h;
    for (const o of [this.sA, this.sB, this.acc, ...(this.bas || []), ...(this.haut || []), this.fl]) this.libere(o);
    this.sA = this.cible(w, h, true); this.sB = this.cible(w, h); this.acc = this.cible(w, h); this.bas = []; this.haut = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bas.push(this.cible(a, b)); if (i < 5) this.haut.push(this.cible(a, b)); } this.fl = this.cible(this.bas[1].w, this.bas[1].h);
    this.texteT = this.texteT || this.gl.createTexture(); this.texteOk = false;
  }

  /* ——— Produit : une image RVBA déjà détourée (toile), recadrée serrée ——— */
  produit(source, { forme = 'auto' } = {}) {
    const gl = this.gl, W0 = source.width, H0 = source.height, marge = .03, m = Math.round(Math.max(W0, H0) * marge), max = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), k = Math.min(1, max / Math.max(W0 + 2 * m, H0 + 2 * m));
    const w = Math.round((W0 + 2 * m) * k), h = Math.round((H0 + 2 * m) * k), c = toile(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(source, m * k, m * k, W0 * k, H0 * k);
    // Les couleurs sous les pixels transparents viennent d'être perdues par la toile : on les ré-étend pour éviter un liseré.
    const d = x.getImageData(0, 0, w, h), px = d.data, q = 4, bw = Math.ceil(w / q), bh = Math.ceil(h / q), P = new Float32Array(bw * bh), C = [0, 1, 2].map(() => new Float32Array(bw * bh));
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = 4 * (y * w + X), a = px[i + 3] / 255; if (a > .6) { const j = ((y / q) | 0) * bw + ((X / q) | 0); P[j] += a; for (let z = 0; z < 3; z++) C[z][j] += px[i + z] * a; } }
    const nv = [1, 4, 14, 44].map(r => ({ p: flou(P, bw, bh, r), c: C.map(z => flou(z, bw, bh, r)) }));
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = 4 * (y * w + X), a = px[i + 3] / 255; if (a < .6) { const j = ((y / q) | 0) * bw + ((X / q) | 0), n = nv.find(z => z.p[j] > .02) || nv[3], s = n.p[j] || 1, t = a / .6; for (let z = 0; z < 3; z++) px[i + z] = px[i + z] * t * (a > .02 ? 1 : 0) + n.c[z][j] / s * (1 - t * (a > .02 ? 1 : 0)); } }
    this.jette('pr'); const pr = this.pr = { w, h };
    const retourne = (a, w, h) => { const o = new Uint8Array(a.length), L = w * 4; for (let y = 0; y < h; y++) o.set(a.subarray(y * L, y * L + L), (h - 1 - y) * L); return o; };
    pr.tex = this.texture(w, h, retourne(px, w, h), { mip: true });
    const rw = Math.max(8, Math.round(w / Math.max(w, h) * 480)), rh = Math.max(8, Math.round(h / Math.max(w, h) * 480)), rc = toile(rw, rh), rx = rc.getContext('2d', { willReadFrequently: true }); rx.imageSmoothingQuality = 'high'; rx.drawImage(source, m * k * rw / w, m * k * rh / h, W0 * k * rw / w, H0 * k * rh / h); const ra = rx.getImageData(0, 0, rw, rh).data, A = new Float32Array(rw * rh); for (let i = 0; i < A.length; i++) A[i] = ra[4 * i + 3] / 255;
    const R = relief(A, rw, rh, forme); pr.forme = R.forme; pr.relief = this.texture(rw, rh, retourne(R.N, rw, rh));
    // Dimensions dans le décor : 1 de haut, ou 1,15 de large si le produit est plus large que haut.
    const asp = W0 / H0, Hp = asp <= 1.15 ? 1 : 1.15 / asp, Wp = Hp * asp, ke = Hp / (H0 * k); pr.Hp = Hp; pr.Wp = Wp; pr.dim = [w * ke, h * ke]; pr.y0 = m * k * ke; pr.prof = R.prof * pr.dim[0]; pr.rond = R.forme === 'rond' ? 1 : 0;
    const B = R.etude.base || [.5, .5]; pr.base = [(B[0] - .5) * pr.dim[0], Math.max(.03, B[1] * pr.dim[0] / 2)];
    // Ombre : quatre flous de plus en plus larges, un par canal. Reflet : couleur prémultipliée, avec marge.
    const O = 256, oc = toile(O, O), ox = oc.getContext('2d', { willReadFrequently: true }); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, O / 4, O / 4, O / 2, O / 2); const od = ox.getImageData(0, 0, O, O).data, oa = new Float32Array(O * O); for (let i = 0; i < oa.length; i++) oa[i] = od[4 * i + 3]; const pile = [1, 3.2, 8, 19].map(s => flou(oa, O, O, s)), op = new Uint8Array(O * O * 4); for (let i = 0; i < oa.length; i++) for (let z = 0; z < 4; z++) op[4 * i + z] = pile[z][i]; pr.ombre = this.texture(O, O, retourne(op, O, O));
    const F = 512, fc = toile(F, F), fx = fc.getContext('2d', { willReadFrequently: true }); fx.imageSmoothingQuality = 'high'; fx.drawImage(source, F / 4 + F / 2 * m * k / w, F / 4 + F / 2 * m * k / h, F / 2 * W0 * k / w, F / 2 * H0 * k / h); const fd = fx.getImageData(0, 0, F, F).data, fp = new Uint8Array(F * F * 4); for (let i = 0; i < F * F; i++) { const a = fd[4 * i + 3] / 255; for (let z = 0; z < 3; z++) fp[4 * i + z] = 255 * (fd[4 * i + z] / 255) ** 2.2 * a; fp[4 * i + 3] = a * 255; } pr.reflet = this.texture(F, F, retourne(fp, F, F), { mip: true });
    return pr;
  }
  jette(q) { const o = this[q]; if (o) for (const k of ['tex', 'relief', 'ombre', 'reflet']) if (o[k]) this.gl.deleteTexture(o[k]); this[q] = null; }
  image(cle, source) { const v = this.images.get(cle); if (v) this.gl.deleteTexture(v.t); this.images.set(cle, { t: this.depuis(source, { mip: true, premul: false }), w: source.width, h: source.height }); }
  mot(cle, faire) { let v = this.images.get(cle); if (!v) { const c = faire(); v = { t: this.depuis(c, { mip: true, premul: true }), w: c.width, h: c.height }; this.images.set(cle, v); } return v; }
  videMots() { for (const [k, v] of this.images) if (k.startsWith('mot:')) { this.gl.deleteTexture(v.t); this.images.delete(k); } }
  gobo(type) { if (!type) return this.blanc; if (!this.gobos[type]) { const g = dessineGobo(type); this.gobos[type] = this.texture(g.T, g.T, g.o, { mip: true, rep: true }); } return this.gobos[type]; }

  camera(S) {
    const pr = this.pr || { Hp: 1, Wp: .6 }, asp = this.w / this.h, tY = .27 * Math.sqrt(.5625 / asp), tX = tY * asp, c = S.cam, fw = asp < .7 ? .74 : .66, fh = asp < .7 ? .60 : asp < 1.1 ? .66 : .70;
    const dist = Math.max(pr.Hp / (2 * tY * fh), pr.Wp / (2 * tX * fw)) / (c.taille || 1), az = (c.az || 0) * D2R, el = (c.elev || 0) * D2R, V = [(c.cible?.[0] ?? .5) - .5, c.cible?.[1] ?? .5];
    const p0 = S.produits?.[0] || {}, cib = [V[0] * pr.Wp + (c.suit ? (p0.x || 0) : 0) + (c.vise?.[0] || 0), V[1] * pr.Hp + (c.suit ? (p0.y || 0) : 0) + (c.vise?.[1] || 0), (c.vise?.[2] || 0)];
    const dir = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], oeil = cib.map((v, i) => v + dir[i] * dist); if (oeil[1] < .02) oeil[1] = .02;
    const av = norme(cib.map((v, i) => v - oeil[i])); let dr = norme(croix(av, [0, 1, 0])), ht = croix(dr, av); const r = (c.roulis || 0) * D2R; if (r) { const a = dr.map((v, i) => v * Math.cos(r) + ht[i] * Math.sin(r)); ht = ht.map((v, i) => v * Math.cos(r) - dr[i] * Math.sin(r)); dr = a; }
    const dec = [(c.decal?.[0] || 0), (c.decal?.[1] || 0)], n = .05, f = 60, vue = new Float32Array([dr[0], ht[0], -av[0], 0, dr[1], ht[1], -av[1], 0, dr[2], ht[2], -av[2], 0, -point(dr, oeil), -point(ht, oeil), point(av, oeil), 1]);
    const pj = new Float32Array([1 / tX, 0, 0, 0, 0, 1 / tY, 0, 0, -dec[0], -dec[1], -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
    return { oeil, dr, ht, av, tan: [tX, tY], dec, vp: mul(pj, vue), dist };
  }

  scene(S, sortie) {
    const gl = this.gl, pr = this.pr, C = this.camera(S), P = S.pal, L = S.lum, L3 = norme(L.dir), prods = pr ? (S.produits || []) : [], ombres = [...prods].filter(p => p.op !== 0).slice(0, 5);
    const pos = new Float32Array(20), ec = new Float32Array(10); ombres.forEach((p, i) => { pos.set([p.x || 0, p.y || 0, p.z || 0, (p.lacet || 0) * D2R], i * 4); ec.set([p.ech || 1, p.op ?? 1], i * 2); });
    const commun = { uT: S.t, uTemps: S.t, uPulse: S.pulse || 0, uOeil: C.oeil, uDr: C.dr, uHt: C.ht, uAv: C.av, uTan: C.tan, uDecal: C.dec, uFond: linDe(P.fond), uSol: linDe(P.sol), uAccent: linDe(P.accent), uLum: linDe(P.lum), uL: L3, uCle: L.cle, uAmb: L.amb, uBrill: L.brill ?? .5, uDoux: L.doux ?? 1, uGoboF: L.gobo ? (L.goboF ?? .8) : 0, uGoboE: L.goboE ?? .42, uNb: ombres.length, uPos: pos, uEch: ec, uDim: pr?.dim || [1, 1], uBase: pr?.base || [0, .3], uY0: pr?.y0 || 0, uRond: pr?.rond || 0, uProf: pr?.prof || .1, uOmbre: pr?.ombre || this.noir, uReflet: pr?.reflet || this.noir, uGobo: this.gobo(L.gobo), uVP: C.vp };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sA.m); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    if (S.plein) { // photo plein cadre
      const im = this.images.get(S.plein.img); const p = this.prog('plein', N.SOMMET_PLEIN, `#version 300 es
precision highp float; uniform sampler2D uImg; uniform vec4 uCadre; uniform float uGlace,uExpo; in vec2 vUv; out vec4 col; void main(){ vec3 c=pow(texture(uImg,uCadre.xy+vUv*uCadre.zw).rgb,vec3(2.2)); c*=uExpo; c+=vec3(1.,.93,.82)*.22*smoothstep(.34,.0,abs(vUv.x+vUv.y*.3-uGlace)); col=vec4(c,1.); }`);
      gl.useProgram(p.p); this.met(p, { uImg: im?.t || this.blanc, uCadre: couvre(im || { w: 1, h: 1 }, this.w / this.h, S.plein), uGlace: S.plein.glace ?? -9, uExpo: S.plein.expo ?? 1 }); gl.bindVertexArray(this.vide); gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else {
      const p = this.prog('decor-' + S.decor, N.SOMMET_PLEIN, N.nuanceurDecor(S.decor)); gl.useProgram(p.p);
      this.met(p, commun); this.met(p, { uHalo: S.halo || [0, .7, .8, 2.2], uD: S.D ?? 3, uGloss: S.gloss ?? .3, uRug: S.rug ?? .1, uSocle: S.socle || [0, 0], uPierre: linDe(P.pierre || P.sol), uMotif: S.motif || 0, uEclair: S.eclair ?? 1 }); gl.bindVertexArray(this.vide); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const carte = c => { const im = this.images.get(c.img); if (!im) return; const p = this.prog('carte', N.SOMMET_CARTE, N.NUANCEUR_CARTE); gl.useProgram(p.p); this.met(p, commun); this.met(p, { uCp: c.pos, uCt: [c.l, c.h, (c.lacet || 0) * D2R, (c.tang || 0) * D2R], uImg: im.t, uGenre: c.genre === 'photo' ? 1 : 0, uCadre: c.genre === 'photo' ? couvre(im, c.l / c.h, c) : [0, 0, 1, 1], uEncre: linDe(c.encre || '#ffffff'), uLueur: c.lueur || 0, uOpa: c.op ?? 1, uRayon: c.rayon ?? .04, uGlace: c.glace ?? -9, uRevele: c.revele ?? 1.2 }); gl.bindVertexArray(this.carre.a); gl.depthMask(false); gl.drawElements(gl.TRIANGLES, this.carre.n, gl.UNSIGNED_INT, 0); gl.depthMask(true); };
    for (const c of S.cartes || []) if (c.pos[2] < 0) carte(c);
    const grains = av => { for (const g of S.grains || []) { if (!!g.avant !== av) continue; const p = this.prog('grains', N.SOMMET_GRAINS, N.NUANCEUR_GRAINS); gl.useProgram(p.p); this.met(p, commun); this.met(p, { uGrain: g.type, uVie: g.vie ?? 0, uCentre: g.centre || [0, 0, 0], uG1: linDe(g.c?.[0] || P.accent), uG2: linDe(g.c?.[1] || P.lum), uG3: linDe(g.c?.[2] || P.fond) }); gl.bindVertexArray(this.vide); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.n); gl.depthMask(true); } };
    grains(false);
    if (pr && prods.length) {
      const p = this.prog('produit', N.SOMMET_PRODUIT, N.NUANCEUR_PRODUIT); gl.useProgram(p.p); this.met(p, commun); gl.bindVertexArray(this.grille.a);
      const tri = [...prods].filter(q => (q.op ?? 1) > .004).sort((a, b) => ((a.x || 0) - C.oeil[0]) * C.av[0] + ((a.z || 0) - C.oeil[2]) * C.av[2] < ((b.x || 0) - C.oeil[0]) * C.av[0] + ((b.z || 0) - C.oeil[2]) * C.av[2] ? 1 : -1);
      for (const q of tri) for (const face of [-1, 1]) { this.met(p, { uProd: pr.tex, uRelief: pr.relief, uTaille: [pr.w, pr.h], uP: [q.x || 0, q.y || 0, q.z || 0, (q.lacet || 0) * D2R], uQ: [q.ech || 1, (q.tang || 0) * D2R, (q.roul || 0) * D2R, q.etir || 1], uFace: face * (Math.cos((q.lacet || 0) * D2R) < 0 ? -1 : 1), uNuit: S.nuit || 0, uBalai: (S.balai || 0) * D2R, uBalaiF: S.balaiF || 0, uContour: S.contour ?? .25, uExpo: S.expo ?? 1, uGouttes: S.gouttes || 0, uDetail: S.detail ?? .5, uOpa: q.op ?? 1, uTeinteL: L.teinte ?? .25, uC1: linDe(P.c1 || P.accent), uC2: linDe(P.c2 || P.lum) }); gl.drawElements(gl.TRIANGLES, this.grille.n, gl.UNSIGNED_INT, 0); }
    }
    grains(true); for (const c of S.cartes || []) if (c.pos[2] >= 0) carte(c);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.sA.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sortie.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
  }
  passe(p, sortie, vals, melange) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, sortie ? sortie.f : null); gl.viewport(0, 0, sortie ? sortie.w : this.w, sortie ? sortie.h : this.h); if (melange) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(p.p); this.met(p, vals); gl.bindVertexArray(this.vide); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /* ——— Une image du film. vues = [{A, B, tr, k, sens}] : plusieurs vues = flou de mouvement ——— */
  image_(vues, post, texte) { return this.rend(vues, post, texte); }
  rend(vues, post = {}, texte = null) {
    const gl = this.gl, R = this.prog('raccord', N.SOMMET_PLEIN, N.NUANCEUR_RACCORD), n = vues.length; let src;
    if (n === 1 && !vues[0].B) { this.scene(vues[0].A, this.sA); src = this.sA; }
    else { gl.bindFramebuffer(gl.FRAMEBUFFER, this.acc.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const v of vues) { this.scene(v.A, this.sA); if (v.B) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.sA.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.sB.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); this.scene(v.B, this.sA); } this.passe(R, this.acc, { uA: v.B ? this.sB.t : this.sA.t, uB: this.sA.t, uTr: v.B ? v.tr : 0, uK: v.k || 0, uSens: v.sens || [1, 0], uR: this.w / this.h, uPoids: 1 / n, uCoul: linDe(v.coul || '#ffffff'), uCoul2: linDe(v.coul2 || '#ffffff') }, true); } src = this.acc; }
    const rd = this.prog('reduit', N.SOMMET_PLEIN, N.NUANCEUR_REDUIT), rm = this.prog('remonte', N.SOMMET_PLEIN, N.NUANCEUR_REMONTE); let s = src;
    for (const b of this.bas) { this.passe(rd, b, { uA: s.t, uPx: [.75 / b.w, .75 / b.h] }); s = b; }
    let u = this.bas[5]; for (let i = 4; i >= 0; i--) { this.passe(rm, this.haut[i], { uA: u.t, uB: this.bas[i].t, uPx: [1 / u.w, 1 / u.h], uK: .62 }); u = this.haut[i]; }
    this.passe(rm, this.fl, { uA: this.bas[2].t, uB: this.bas[1].t, uPx: [1 / this.bas[2].w, 1 / this.bas[2].h], uK: .85 });
    if (texte && texte.change !== false) { this.depuis(texte.toile, { mip: false, premul: true, tex: this.texteT }); this.texteOk = true; }
    const F = this.prog('final', N.SOMMET_PLEIN, N.NUANCEUR_FINAL);
    this.passe(F, null, { uA: src.t, uLueurs: this.haut[0].t, uFlou: this.fl.t, uTexte: texte && this.texteOk ? this.texteT : this.noir, uAvecTexte: texte && this.texteOk ? 1 : 0, uRes: [this.w, this.h], uHalo: post.halo ?? .35, uBords: post.bords || 0, uVig: post.vig ?? .25, uGrain: post.grain ?? .03, uSat: post.sat ?? 1.04, uContr: post.contr ?? .12, uChaud: post.chaud || 0, uAber: post.aber || 0, uSeed: post.seed || 0, uNoirs: post.noirs || 0, uVoile: post.voile || 0, uFonduN: post.noir || 0, uTeinteB: post.bas || [0, 0, 0], uTeinteH: post.hautT || [0, 0, 0] });
  }
}
// Recadrage « couvrir » : z = zoom, (x, y) = point visé 0..1
export function couvre(im, asp, { z = 1, x = .5, y = .5 } = {}) { const a = im.w / im.h; let l = 1, h = 1; if (a > asp) l = asp / a; else h = a / asp; l /= z; h /= z; return [(1 - l) * x, (1 - h) * (1 - y), l, h]; }
