// Compositeur : écrit et joue la musique du film, note par note, calée sur les coupes. Calcul pur (Float32), sans son enregistré ni service extérieur.
import { alea } from './film.js';
const FS = 48000, TAU = Math.PI * 2, { sin, cos, exp, min, max, floor, round, abs, tanh, pow } = Math;
export const hz = m => 440 * 2 ** ((m - 69) / 12);

class Piste { constructor(n) { this.g = new Float32Array(n); this.d = new Float32Array(n); this.n = n; } }
const pan = p => [cos((p + 1) * Math.PI / 4) * 1.2, sin((p + 1) * Math.PI / 4) * 1.2];
const ech = t => max(0, round(t * FS));

/* ——— Percussions ——— */
function frappe(P, t, dur, f, v, p = 0) { const [a, b] = pan(p), i0 = ech(t), n = min(P.n - i0, floor(dur * FS)); for (let i = 0; i < n; i++) { const s = f(i / FS, i) * v; P.g[i0 + i] += s * a; P.d[i0 + i] += s * b; } }
function bruitF(r) { let x = 0; return () => { x = r() * 2 - 1; return x; }; }
function svf(fc, q) { let a = 0, b = 0; return (x, f = fc) => { const g = Math.tan(Math.PI * min(.45, f / FS)), k = 1 / q, h = (x - (k + g) * a - b) / (1 + g * (g + k)), bp = g * h + a, lp = g * bp + b; a = g * h + bp; b = g * bp + lp; return [lp, bp, h]; }; }
const BAT = {
  kick: (P, t, v, r, o = {}) => { let ph = 0; const f0 = o.f0 || 128, f1 = o.f1 || 47, d = o.d || .34; frappe(P, t, d * 1.6, (s) => { const f = f1 + (f0 - f1) * exp(-s * 34) + 90 * exp(-s * 190); ph += TAU * f / FS; return tanh(sin(ph) * 1.5) * exp(-s / d * 3.1) * min(1, s * 900) + (o.clic ?? .25) * exp(-s * 420) * sin(s * 9000); }, v); },
  caisse: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(o.f || 1900, .8); let ph = 0; frappe(P, t, o.d || .24, s => { ph += TAU * (185 + 60 * exp(-s * 60)) / FS; const b = f(n())[2]; return .5 * sin(ph) * exp(-s * 24) + .55 * b * exp(-s / (o.d || .24) * 5); }, v); },
  clap: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(1300, 1.4); frappe(P, t, .26, s => { const e = s < .033 ? exp(-(s % .011) * 260) : exp(-(s - .033) * 21); return f(n())[1] * e * 1.5; }, v, o.p || 0); },
  charl: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(o.f || 8200, .9), d = o.d || .045; frappe(P, t, d * 5, s => f(n())[2] * exp(-s / d), v * .5, o.p ?? .25); },
  shaker: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(6200, 1.6); frappe(P, t, .11, s => f(n())[1] * min(1, s * 90) * exp(-max(0, s - .02) * 46), v * .9, o.p ?? -.3); },
  snap: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(2300, 5); frappe(P, t, .16, s => f(n())[1] * exp(-s * 48) * 2.4 + .3 * sin(TAU * 1750 * s) * exp(-s * 130), v, o.p ?? .1); },
  rim: (P, t, v, r) => frappe(P, t, .07, s => (sin(TAU * 1690 * s) + .6 * sin(TAU * 830 * s)) * exp(-s * 95), v * .7, -.15),
  doum: (P, t, v, r) => { let ph = 0; const n = bruitF(r); frappe(P, t, .5, s => { ph += TAU * (86 + 34 * exp(-s * 42)) / FS; return tanh(1.3 * sin(ph)) * exp(-s * 9.5) + .12 * n() * exp(-s * 160); }, v, -.08); },
  tek: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(o.f || 3300, 3.2); frappe(P, t, .14, s => f(n())[1] * exp(-s * 60) * 1.7 + .55 * sin(TAU * (o.h || 540) * s) * exp(-s * 62) + .3 * sin(TAU * 1240 * s) * exp(-s * 95), v * .85, o.p ?? .22); },
  bendir: (P, t, v, r) => { const n = bruitF(r); let ph = 0; frappe(P, t, .55, s => { ph += TAU * (98 + 16 * exp(-s * 30)) / FS; return sin(ph) * exp(-s * 8) + .32 * n() * sin(ph * 2) * exp(-s * 6); }, v * .7, .1); },
  taiko: (P, t, v, r) => { const n = bruitF(r), f = svf(420, .8); let ph = 0; frappe(P, t, 1.5, s => { ph += TAU * (58 + 42 * exp(-s * 22)) / FS; return tanh(1.7 * sin(ph)) * exp(-s * 3.6) + .6 * f(n())[0] * exp(-s * 26); }, v); },
  cymbale: (P, t, v, r, o = {}) => { const n = bruitF(r), f = svf(5200, .7), m = bruitF(r), h = svf(5600, .7); const i0 = ech(t), d = o.d || 1.6, N = min(P.n - i0, floor(d * 3 * FS)); for (let i = 0; i < N; i++) { const e = exp(-i / FS / d * 2.4) * v * .34; P.g[i0 + i] += f(n())[2] * e; P.d[i0 + i] += h(m())[2] * e; } },
  tom: (P, t, v, r, o = {}) => { let ph = 0; const f1 = o.f || 110; frappe(P, t, .4, s => { ph += TAU * (f1 + f1 * .6 * exp(-s * 26)) / FS; return tanh(1.4 * sin(ph)) * exp(-s * 10); }, v, o.p || 0); }
};

/* ——— Instruments à notes ——— */
const scie = (ph, dt) => { let x = 2 * ph - 1; if (ph < dt) { const u = ph / dt; x -= u + u - u * u - 1; } else if (ph > 1 - dt) { const u = (ph - 1) / dt; x -= u * u + u + u + 1; } return x; };
const env = (s, d, a, r) => s < a ? s / a : s < d ? 1 : max(0, 1 - (s - d) / r);
const INS = {
  // Cordes pincées (Karplus-Strong) : guitare, harpe, oud.
  corde(P, t, m, d, v, r, o = {}) {
    // Longueur entière + passe-tout pour la fraction : la corde reste juste.
    const f = hz(m), N = FS / f, L = floor(N + .4), fr = N + .5 - L, C = (1 - fr) / (1 + fr), b = new Float32Array(L), i0 = ech(t), n = min(P.n - i0, floor((d + (o.tenue || 1.2)) * FS)), [ga, da] = pan(o.p || 0), dec = pow(.001, 1 / (f * (o.dec || 2.6))); let y = 0, k = 0, x1 = 0, y1 = 0, lp = 0;
    for (let i = 0; i < L; i++) { y += (r() * 2 - 1 - y) * (o.brill || .55); b[i] = y; } const pi = max(1, floor(L * (o.pos || .18))); for (let i = L - 1; i >= pi; i--) b[i] -= b[i - pi] * .75; let my = 0; for (const x of b) my += x / L; for (let i = 0; i < L; i++) b[i] -= my;
    for (let i = 0; i < n; i++) { const a = b[k], c = b[k + 1 === L ? 0 : k + 1]; let s = (a + c) * .5 * dec; if (i > d * FS) s *= .9985; const z = C * s + x1 - C * y1; x1 = s; y1 = z; b[k] = z; if (++k === L) k = 0; lp += (a - lp) * (o.corps || .8); const e = min(1, i / 40) * v * 1.7; P.g[i0 + i] += lp * e * ga; P.d[i0 + i] += lp * e * da; } },
  // Piano électrique (FM)
  rhodes(P, t, m, d, v, r, o = {}) { const f = hz(m), i0 = ech(t), n = min(P.n - i0, floor((d + .5) * FS)), [ga, da] = pan(o.p || 0); for (let i = 0; i < n; i++) { const s = i / FS, e = min(1, s * 300) * exp(-s * (1.1 + m / 90)) * env(s, d, .002, .35); const md = sin(TAU * f * 14 * s) * .28 * exp(-s * 16) + sin(TAU * f * s) * .75 * exp(-s * 2.2) * (.4 + v); const x = sin(TAU * f * s + md) * e * v; const tr = .12 * sin(TAU * 4.6 * s); P.g[i0 + i] += x * ga * (1 + tr); P.d[i0 + i] += x * da * (1 - tr); } },
  marimba(P, t, m, d, v, r, o = {}) { const f = hz(m); frappe(P, t, .9, s => (sin(TAU * f * s) * exp(-s * 6.5) + .32 * sin(TAU * f * 3.93 * s) * exp(-s * 19) + .10 * sin(TAU * f * 9.2 * s) * exp(-s * 42)) * min(1, s * 700), v, o.p || 0); },
  cloche(P, t, m, d, v, r, o = {}) { const f = hz(m); frappe(P, t, 2.6, s => (sin(TAU * f * s) * exp(-s * 2) + .5 * sin(TAU * f * 2.76 * s) * exp(-s * 3.4) + .28 * sin(TAU * f * 5.4 * s) * exp(-s * 6)) * min(1, s * 500), v * .6, o.p || 0); },
  basse(P, t, m, d, v, r, o = {}) { const f = hz(m), dt = f / FS, F = svf(300, o.q || 1.1), i0 = ech(t), n = min(P.n - i0, floor((d + .05) * FS)); let ph = 0; for (let i = 0; i < n; i++) { const s = i / FS; ph += dt; if (ph >= 1) ph -= 1; const fc = (o.f || 240) + (o.e || 900) * exp(-s * (o.de || 14)); const x = tanh((F(scie(ph, dt) * .7 + sin(TAU * f * s) * .8, fc)[0]) * 1.4) * env(s, d, .004, .045) * v * .8; P.g[i0 + i] += x; P.d[i0 + i] += x; } },
  sub(P, t, m, d, v) { const f = hz(m), i0 = ech(t), n = min(P.n - i0, floor((d + .1) * FS)); for (let i = 0; i < n; i++) { const s = i / FS, x = tanh(1.5 * sin(TAU * f * s) + .5 * sin(TAU * 2 * f * s) + .28 * sin(TAU * 3 * f * s)) * env(s, d, .012, .09) * v * .72; P.g[i0 + i] += x; P.d[i0 + i] += x; } },
  nappe(P, t, m, d, v, r, o = {}) { const i0 = ech(t), a = o.a ?? .5, rl = o.r ?? .8, n = min(P.n - i0, floor((d + rl) * FS)); for (let k = 0; k < 4; k++) { const f = hz(m) * 2 ** ((k - 1.5) * (o.des || 7) / 1200), dt = f / FS, F = svf(800, .75), [ga, da] = pan((k - 1.5) * .55); let ph = r(); for (let i = 0; i < n; i++) { const s = i / FS; ph += dt; if (ph >= 1) ph -= 1; const x = F(scie(ph, dt), (o.f || 900) * (1 + .35 * sin(s * .9 + k)) + (o.e || 0) * min(1, s / d))[0] * env(s, d, a, rl) * v * .24; P.g[i0 + i] += x * ga; P.d[i0 + i] += x * da; } } },
  arp(P, t, m, d, v, r, o = {}) { const f = hz(m), dt = f / FS, dt2 = dt * 1.006, F = svf(2000, o.q || 1.8), i0 = ech(t), n = min(P.n - i0, floor((d + .25) * FS)), [ga, da] = pan(o.p || 0); let a = 0, b = .4; for (let i = 0; i < n; i++) { const s = i / FS; a += dt; if (a >= 1) a -= 1; b += dt2; if (b >= 1) b -= 1; const x = F((scie(a, dt) + scie(b, dt2)) * .5, (o.f || 420) + (o.e || 3200) * exp(-s * (o.de || 11)))[0] * env(s, d, .003, .2) * exp(-s * (o.dk || 3)) * v * .55; P.g[i0 + i] += x * ga; P.d[i0 + i] += x * da; } },
  cuivre(P, t, m, d, v, r, o = {}) { const i0 = ech(t), n = min(P.n - i0, floor((d + .14) * FS)); for (let k = 0; k < 3; k++) { const f = hz(m) * 2 ** ((k - 1) * 9 / 1200), dt = f / FS, F = svf(1000, .9), [ga, da] = pan((k - 1) * .5); let ph = r(); for (let i = 0; i < n; i++) { const s = i / FS; ph += dt * (1 + .012 * exp(-s * 30)); if (ph >= 1) ph -= 1; const x = F(scie(ph, dt), 700 + 3300 * min(1, s * 38) * exp(-s * 5))[0] * env(s, d, .008, .12) * v * .34; P.g[i0 + i] += x * ga; P.d[i0 + i] += x * da; } } },
  flute(P, t, m, d, v, r, o = {}) { const f = hz(m), i0 = ech(t), n = min(P.n - i0, floor((d + .22) * FS)), [ga, da] = pan(o.p || 0), B = svf(f * 2, 2.4); let ph = 0; for (let i = 0; i < n; i++) { const s = i / FS, vib = min(1, max(0, s - .25) * 2) * .007 * sin(TAU * 5.1 * s), g = o.de && s < .11 ? (o.de - m) * (1 - s / .11) : 0; ph += TAU * f * (1 + vib) * 2 ** (g / 12) / FS; const e = env(s, d, .07, .2); const x = (sin(ph) + .28 * sin(2 * ph) * (.6 + .4 * sin(s * 7)) + .10 * sin(3 * ph) + B((r() * 2 - 1))[1] * .20) * e * v * .5; P.g[i0 + i] += x * ga; P.d[i0 + i] += x * da; } }
};

/* ——— Bruitages calés sur les coupes ——— */
const FX = {
  souffle(P, t, v, r, o = {}) { const d = o.d || .55, a = t - d * .62, n = bruitF(r), F = svf(900, 1.3), i0 = max(0, ech(a)), N = min(P.n - i0, floor(d * FS)), s0 = o.sens || 1; for (let i = 0; i < N; i++) { const u = i / N, e = pow(sin(Math.PI * pow(u, .85)), 2.2), x = F(n(), 380 + (o.f || 5200) * pow(sin(Math.PI * min(1, u * .86)), 2))[1] * e * v, p = s0 * (2 * u - 1) * .8, [g, h] = pan(p); P.g[i0 + i] += x * g; P.d[i0 + i] += x * h; } },
  impact(P, t, v, r) { BAT.kick(P, t, v * 1.1, r, { f0: 95, f1: 34, d: .85, clic: .1 }); const n = bruitF(r), F = svf(900, .7); frappe(P, t, 1.1, s => F(n(), 260 + 2600 * exp(-s * 13))[0] * exp(-s * 5), v * .55); },
  scintille(P, t, v, r, o = {}) { const g = o.notes || [84, 88, 91, 96, 100, 103]; for (let i = 0; i < 9; i++) INS.cloche(P, t + i * .055 + r() * .02, g[floor(r() * g.length)] + (r() < .3 ? 12 : 0), .2, v * (.20 + .12 * r()), r, { p: r() * 1.6 - .8 }); },
  montee(P, t0, t1, v, r) { const i0 = ech(t0), N = min(P.n - i0, ech(t1) - i0), n = bruitF(r), F = svf(800, 2.2); let ph = 0; for (let i = 0; i < N; i++) { const u = i / N; ph += TAU * (160 + 620 * u * u) / FS; const x = (F(n(), 300 + 6500 * u * u)[1] * .7 + .10 * sin(ph)) * u * u * v * min(1, (N - i) / 900); P.g[i0 + i] += x; P.d[i0 + i] += x; } },
  declic(P, t, v, r) { const n = bruitF(r), F = svf(3600, 2); frappe(P, t, .05, s => F(n())[1] * exp(-s * 150) * 2, v); frappe(P, t + .06, .06, s => F(n())[1] * exp(-s * 110) * 1.5, v); }
};

/* ——— Réverbération (8 peignes + 4 passe-tout, stéréo) ——— */
function reverb(P, taille = .84, clair = .35) { const o = new Piste(P.n), CB = [1214, 1293, 1389, 1475, 1547, 1621, 1694, 1759], AP = [605, 480, 371, 244]; for (const [src, dst, dec] of [[P.g, o.g, 0], [P.d, o.d, 25]]) { const t = new Float32Array(P.n); for (const c of CB) { const L = c + dec, b = new Float32Array(L); let k = 0, f = 0; for (let i = 0; i < P.n; i++) { const y = b[k]; f = y * (1 - clair) + f * clair; b[k] = src[i] * .03 + f * taille; if (++k === L) k = 0; t[i] += y; } } for (const c of AP) { const L = c + dec, b = new Float32Array(L); let k = 0; for (let i = 0; i < P.n; i++) { const z = b[k], x = t[i]; t[i] = z - x; b[k] = x + z * .5; if (++k === L) k = 0; } } dst.set(t); } return o; }
function echo(P, tps, ret = .34) { const o = new Piste(P.n), L = max(1, floor(tps * FS)); for (let i = L; i < P.n; i++) { o.g[i] = (P.d[i - L] + o.d[i - L]) * ret; o.d[i] = (P.g[i - L] + o.g[i - L]) * ret; } return o; }

/* ——— Partitions. Motifs sur 16 doubles-croches : X fort, x moyen, . rien ——— */
const force = c => c === 'X' ? 1 : c === 'x' ? .62 : c === 'o' ? .38 : 0;
const PART = {
  studio: { accords: [[53, 57, 60, 64], [57, 60, 64, 67], [50, 57, 60, 65], [48, 55, 59, 64]], basse: [29, 33, 26, 24], kick: 'X...X...X...X...', kick2: 'X...X...X...X.x.', clap: '....X.......X...', charl: '..x...x...x...xo', shaker: 'o.x.o.x.o.x.o.x.', bl: 'X..x..X...x..x..', harm: 'rhodes', hp: '..X..x....X..x..', lead: 'marimba', lp: 'X..x..x.X...x...', gamme: [0, 3, 5, 7, 10], ton: 69, rev: .22, f: 260 },
  luxe: { accords: [[48, 55, 58, 62, 63], [44, 55, 60, 63, 67], [41, 56, 60, 63, 67], [43, 53, 59, 62, 68]], basse: [36, 32, 29, 31], sub: 1, kick: 'X......x..X.....', clap: '........X.......', capt: 'snap', charl: 'x.o.x.ooxoo.x.ox', bl: 'X.........x.....', harm: 'nappe', hf: 620, lead: 'rhodes', lp: 'X..x..X...x..o..', gamme: [0, 2, 3, 7, 10], ton: 72, rev: .42, lent: 1 },
  pop: { accords: [[60, 64, 67, 72], [59, 62, 67, 74], [57, 60, 64, 72], [53, 60, 65, 69]], basse: [36, 35, 33, 29], kick: 'X...X...X...X...', clap: '....X.......X..x', charl: '..X...X...X...X.', shaker: 'x.o.x.o.x.o.x.o.', bl: 'X.xX..X.x.xX..x.', octave: 1, harm: 'cuivre', hp: 'x..x..x...x.x...', lead: 'marimba', lp: 'X.x.X..x.x..X.x.', gamme: [0, 2, 4, 7, 9], ton: 72, rev: .14, f: 420 },
  nature: { accords: [[50, 57, 62, 66], [49, 57, 61, 64], [47, 54, 59, 62], [43, 50, 59, 62]], basse: [38, 37, 35, 31], kick: 'X.....x.X.......', clap: '....x.......x...', capt: 'snap', shaker: 'x.oox.oox.oox.oo', bl: 'X.....x.X.......', sub: 1, harm: 'corde', hp: 'X.x.xXx.X.x.xXx.', egr: 1, lead: 'marimba', lp: '....x..x....x.x.', gamme: [0, 2, 4, 7, 9], ton: 74, rev: .26 },
  neon: { accords: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]], basse: [33, 29, 36, 31], kick: 'X...X...X...X...', caisse: '....X.......X...', charl: '..x...x...x...x.', bl: 'X.X.X.X.X.X.X.X.', harm: 'nappe', hf: 1300, lead: 'arp', lp: 'XxxxXxxxXxxxXxxx', arp: 1, gamme: [0, 3, 5, 7, 10], ton: 69, rev: .30, f: 300 },
  zellige: { accords: [[50, 57, 62, 66], [50, 57, 62, 66], [55, 58, 62, 67], [51, 55, 58, 63]], basse: [38, 38, 31, 39], derb: ['D.T...T.D...T...', 'D.TkT.T.D.kkT.kk', 'D.T.kkT.D.D.T.kk'], bendir: 'X.......X.......', clap: '....x.......x...', bl: 'X.....x.X.......', harm: 'nappe', hf: 520, lead: 'corde', oud: 1, lp: 'X.xx..x.X.xx.x..', gamme: [0, 1, 4, 5, 7, 8, 10], ton: 62, rev: .24 },
  dunes: { accords: [[50, 57, 62, 65], [48, 55, 60, 64], [46, 53, 62, 65], [45, 57, 61, 64]], basse: [26, 24, 34, 33], sub: 1, taiko: ['X.........x.....', 'X.....x...X.....', 'X.....x.x.X...x.'], shaker: '..o...o...o...o.', bl: 'X...............', harm: 'nappe', hf: 700, lead: 'flute', lp: 'X.....x.X.......', gamme: [0, 2, 3, 5, 7, 9, 10], ton: 74, rev: .46, lent: 1, tenu: 1 },
  fraicheur: { accords: [[53, 60, 64, 69], [55, 59, 62, 67], [57, 60, 64, 67], [52, 59, 62, 67]], basse: [29, 31, 33, 28], kick: 'X...X...X...X...', clap: '....X.......X...', capt: 'snap', charl: '..x...x...x...x.', shaker: 'o.o.o.o.o.o.o.o.', bl: 'X..x...xX..x....', sub: 1, harm: 'marimba', hp: 'X..X..X...X.X...', lead: 'marimba', lp: 'x.X..x.X..x.X..x', gamme: [0, 2, 4, 7, 9], ton: 72, rev: .24 },
  promo: { accords: [[52, 59, 64, 67], [48, 55, 60, 64], [55, 59, 62, 67], [50, 57, 62, 66]], basse: [28, 24, 31, 26], kick: 'X..X..X.X...X...', clap: '....X.......X...', caisse: '....X.......X...', charl: 'x.xxx.xxx.xxx.xX', bl: 'X..X..X.X...X.x.', harm: 'cuivre', hp: 'X..X..X.....X...', lead: 'arp', lp: 'X..x..X..x..X.x.', gamme: [0, 3, 5, 7, 10], ton: 76, rev: .16, f: 460 }
};
export const GENRES = Object.keys(PART);

/* marques : [{t, r (raccord), type}] ; finT = début du plan final ; impacts = [secondes] */
export function compose({ genre = 'studio', bpm = 116, mesures = 8, duree = 15, energie = .6, graine = 1, marques = [], finT = null, impacts = [] }) {
  const Q = PART[genre] || PART.studio, r = alea(graine * 53 + 11), n = floor(duree * FS), dc = 60 / bpm / 4, mk = () => new Piste(n), bat = mk(), bas = mk(), har = mk(), lea = mk(), fx = mk(); finT = finT ?? duree - 240 / bpm; const bFin = finT / (dc * 16), sw = genre === 'luxe' || genre === 'nature' ? .10 : genre === 'pop' ? .06 : 0;
  const T = (b, k) => (b * 16 + k + (k % 2 ? sw : 0)) * dc, transp = [0, 0, 2, -2, 3, -3][graine % 6], coups = [];
  // Mélodie : une phrase de deux mesures tirée au sort dans la gamme, puis variée ; elle retombe sur l'accord.
  const phrase = Array.from({ length: 2 }, () => { let d = floor(r() * 3); return Array.from({ length: 16 }, (_, k) => { if (!force(Q.lp[k])) return null; d += [-1, 1, -2, 2, 1, -1, 0][floor(r() * 7)]; d = max(-3, min(6, d)); return d; }); });
  const note = d => { const L = Q.gamme.length, o = floor(d / L); return Q.ton + transp + 12 * o + Q.gamme[((d % L) + L) % L]; };
  const proche = (m, acc) => { let b = m, e = 99; for (const a of acc) for (const o of [-24, -12, 0, 12, 24, 36]) { const x = a + transp + o; if (abs(x - m) < e) { e = abs(x - m); b = x; } } return e <= 2 ? b : m; };
  for (let b = 0; b < mesures; b++) {
    const acc = Q.accords[b % 4], intro = b === 0, dern = b === mesures - 1, avF = b < bFin && b + 1 >= bFin, fini = b >= bFin, plein = !intro && !fini, niv = (intro ? .55 : fini ? .7 : 1) * (.62 + .38 * energie);
    const stop = k => (avF && b + k / 16 >= bFin - .125 && mesures > 4) || (dern && k > 0) || (b + k / 16 >= mesures - .75 && k > 4); // respiration avant le plan final, puis on laisse sonner
    for (let k = 0; k < 16; k++) {
      const t = T(b, k), h = () => .92 + r() * .16; if (t >= duree - .02) break; const st = stop(k);
      if (!st) {
        let v; if (Q.kick && (v = force((b % 2 && Q.kick2 || Q.kick)[k])) && (!intro || k % 8 === 0 || energie > .7)) { BAT.kick(bat, t, v * .82 * niv, r, genre === 'promo' ? { f0: 150, d: .4 } : genre === 'luxe' ? { f0: 90, f1: 41, d: .5, clic: .1 } : {}); coups.push(t); }
        if (Q.clap && (v = force(Q.clap[k])) && (plein || (fini && energie > .5))) BAT[Q.capt || 'clap'](bat, t, v * .46 * h() * niv, r);
        if (Q.caisse && (v = force(Q.caisse[k])) && plein) BAT.caisse(bat, t, v * .42 * niv, r, { d: genre === 'neon' ? .34 : .2 });
        if (Q.charl && (v = force(Q.charl[k])) && (plein || (intro && k > 7))) BAT.charl(bat, t, v * .30 * h() * niv, r, { d: k % 4 === 2 ? .07 : .035 });
        if (Q.shaker && (v = force(Q.shaker[k])) && !fini) BAT.shaker(bat, t, v * .26 * h() * niv, r);
        if (Q.derb) { const c = Q.derb[intro ? 0 : fini ? 0 : 1 + b % 2][k]; if (c === 'D') { BAT.doum(bat, t, .74 * niv * h(), r); coups.push(t); } else if (c === 'T') BAT.tek(bat, t, .5 * niv * h(), r); else if (c === 'k') BAT.tek(bat, t, .24 * niv * h(), r, { f: 4200, h: 720, p: -.2 }); }
        if (Q.bendir && force(Q.bendir[k]) && !intro) BAT.bendir(bat, t, .5 * niv, r);
        if (Q.taiko && (v = force(Q.taiko[intro ? 0 : 1 + b % 2][k]))) { BAT.taiko(bat, t, v * .62 * niv, r); coups.push(t); }
        if (plein && b + 1 >= bFin - .01 && k >= 12 && energie > .5) BAT.tom(bat, t, .34 * niv, r, { f: 150 - (k - 12) * 18, p: (k - 13.5) * .3 });
        if ((v = force(Q.bl[k])) && !(intro && energie < .7 && k > 0)) { let L = 1; while (k + L < 16 && !force(Q.bl[k + L])) L++; const m = Q.basse[b % 4] + transp + (Q.octave && k % 4 === 3 ? 12 : 0); (Q.sub ? INS.sub : INS.basse)(bas, t, m + (Q.sub ? 0 : 0), min(L, Q.lent ? 7 : 3) * dc * .92, v * .50, r, { f: Q.f }); }
        if (Q.hp && Q.harm !== 'nappe' && (v = force(Q.hp[k])) && !(intro && k < 8 && Q.harm === 'cuivre')) { if (Q.egr) INS.corde(har, t, acc[[0, 2, 1, 3, 2, 1][k % 6]] + transp + (k % 8 === 7 ? 12 : 0), dc * 3, v * .34 * h(), r, { p: (k % 4 - 1.5) * .3, dec: 2.2 }); else acc.forEach((m, i) => INS[Q.harm](har, t + (Q.harm === 'rhodes' ? i * .006 : 0), m + transp + (Q.harm === 'marimba' ? 0 : 0), dc * (Q.harm === 'cuivre' ? 1.3 : 3), v * (Q.harm === 'cuivre' ? .20 : .19) * niv, r, { p: (i - 1.5) * .35 })); }
        const lv = force(Q.lp[k]); if (lv && (plein || (intro && genre !== 'neon' && k > 7) || (fini && Q.lent))) {
          let m; if (Q.arp && genre === 'neon') m = acc[[0, 1, 2, 3, 2, 1, 3, 2][k % 8]] + 12 + transp + (k % 8 === 6 ? 12 : 0); else { const d = phrase[b % 2][k] + (b % 4 === 3 && k > 8 ? 1 : 0); m = note(d); if (k % 8 === 0) m = proche(m, acc); }
          const L = Q.tenu ? (k === 0 ? 5.4 : 6.5) : Q.oud ? 2 : 1.6, vv = lv * (Q.lead === 'arp' ? .30 : Q.lead === 'flute' ? .24 : .30) * h(); if (Q.lead === 'corde') { INS.corde(lea, t, m, dc * L, vv * 1.25, r, { dec: 1.5, brill: .75, pos: .12, tenue: .7, p: -.12 }); if (r() < .22) INS.corde(lea, t + dc * .5, m + (r() < .5 ? 1 : 0), dc, vv * .7, r, { dec: 1, brill: .7, pos: .12, tenue: .4, p: -.12 }); } else INS[Q.lead](lea, t, m, dc * L, vv, r, { p: Q.lead === 'arp' ? (k % 4 - 1.5) * .35 : .12, de: Q.lead === 'flute' ? m - 2 : 0, ...(Q.lead === 'arp' ? { e: 1600 + 2600 * (b / mesures) } : {}) });
        }
      }
    }
    if (Q.harm === 'nappe') { const d = dern ? duree - T(b, 0) : 16 * dc; acc.forEach(m => INS.nappe(har, T(b, 0), m + transp, d * .98, (dern ? .30 : .26) * (intro ? .8 : 1), r, { f: Q.hf, a: intro ? .8 : .22, r: .5, e: plein ? 300 : 0 })); }
  }
  // Dernier accord : il tombe au début de la dernière mesure et s'éteint avec l'image.
  const tf = T(mesures - 1, 0), fa = Q.accords[0]; fa.forEach((m, i) => { INS.rhodes(har, tf + i * .012, m + transp + 12, 2.2, .22, r, { p: (i - 1.5) * .3 }); INS.nappe(har, tf, m + transp, max(.4, duree - tf - .8), .20, r, { f: 700, a: .02, r: .8 }); }); INS.sub(bas, tf, fa[0] + transp - 24 < 24 ? fa[0] + transp - 12 : fa[0] + transp - 24, 1.4, .5); if (energie > .45) BAT.kick(bat, tf, .7, r);
  // Bruitages
  for (const m of marques) { if (m.t <= .05 || m.t > duree - .3) continue; const v = .30 + .16 * energie; if (['fouette', 'glisse', 'rideau', 'volet'].includes(m.r)) FX.souffle(fx, m.t, v * 1.5, r, { sens: m.sens || 1 }); else if (m.r === 'zoom' || m.r === 'iris') FX.souffle(fx, m.t, v * 1.7, r, { d: .7, f: 3600 }); else if (m.r === 'fuite') { FX.souffle(fx, m.t, v * .7, r, { d: 1.1, f: 2500 }); FX.scintille(fx, m.t - .1, v * .8, r); } else if (m.r === 'flash') FX.declic(fx, m.t, v * 1.6, r); if (m.type === 'prix') FX.impact(fx, m.t + .08, .45 + .3 * energie, r); }
  for (const t of impacts) { FX.impact(fx, t, .62, r); if (energie > .6) BAT.cymbale(fx, t, .5, r, { d: .9 }); }
  if (mesures > 4) FX.montee(fx, max(0, finT - 16 * dc * (energie > .6 ? 1 : .75)), finT, .16 + .22 * energie, r); BAT.cymbale(fx, finT, .30 + .3 * energie, r, { d: 1.5 }); if (energie > .5) FX.impact(fx, finT, .5, r); else FX.scintille(fx, finT + .02, .3, r);
  if (genre === 'fraicheur') for (let i = 0; i < duree * 1.4; i++) { const t = r() * (duree - 1), f = 500 + 900 * r(); let ph = 0; frappe(fx, t, .09, s => { ph += TAU * f * (1 + 7 * s) / FS; return sin(ph) * sin(Math.PI * min(1, s / .09)); }, .05, r() * 1.6 - .8); }
  // Mixage : la grosse caisse fait respirer le reste (compression latérale).
  const duck = new Float32Array(n).fill(1), prof = Q.lent ? .22 : .30 + .28 * energie; for (const t of coups) { const i0 = ech(t); for (let i = 0; i < .26 * FS && i0 + i < n; i++) duck[i0 + i] = min(duck[i0 + i], 1 - prof * exp(-i / FS * 13)); }
  const env_ = mk(); for (let i = 0; i < n; i++) { env_.g[i] = har.g[i] * .7 + lea.g[i] * .9 + bat.g[i] * .16 + fx.g[i] * .35; env_.d[i] = har.d[i] * .7 + lea.d[i] * .9 + bat.d[i] * .16 + fx.d[i] * .35; } const rv = reverb(env_, .80 + .1 * Q.rev, .35), ec = echo(lea, dc * 3, .30), L = new Float32Array(n), R = new Float32Array(n);
  for (let i = 0; i < n; i++) { const k = duck[i], w = Q.rev * 3.2; L[i] = bat.g[i] * .92 + bas.g[i] * k * .78 + (har.g[i] * 1.55 + lea.g[i] * 1.5 + ec.g[i] * .7) * (k * .7 + .3) + fx.g[i] + rv.g[i] * w; R[i] = bat.d[i] * .92 + bas.d[i] * k * .78 + (har.d[i] * 1.55 + lea.d[i] * 1.5 + ec.d[i] * .7) * (k * .7 + .3) + fx.d[i] + rv.d[i] * w; }
  return { ...maitrise(L, R, duree), fs: FS };
}
// Passe-haut, niveau visé, limiteur avec anticipation, fondu final.
export function maitrise(L, R, duree, cible = .155) {
  const n = L.length; for (const b of [L, R]) { let a = 0, p = 0; for (let i = 0; i < n; i++) { const x = b[i]; a = .9965 * (a + x - p); p = x; b[i] = a; }
    // Pensé pour les haut-parleurs de téléphone : grave allégé, présence relevée.
    let lo = 0, hi = 0; const kl = 1 - exp(-TAU * 75 / FS), kh = 1 - exp(-TAU * 2400 / FS); for (let i = 0; i < n; i++) { const x = b[i]; lo += (x - lo) * kl; hi += (x - hi) * kh; b[i] = x - .42 * lo + .55 * (x - hi); } }
  let s = 0, c = 0; for (let i = 0; i < n; i += 4) { const e = L[i] * L[i] + R[i] * R[i]; if (e > 1e-5) { s += e / 2; c++; } } const g = min(8, cible / Math.sqrt(s / (c || 1) + 1e-9)), W = floor(.004 * FS), pl = .89; for (let i = 0; i < n; i++) { L[i] *= g; R[i] *= g; }
  const G = new Float32Array(n).fill(1); let q = 1; const pic = new Float32Array(n); for (let i = 0; i < n; i++) pic[i] = max(abs(L[i]), abs(R[i])); let mx = 0; const file = []; for (let i = 0; i < n + W; i++) { if (i < n) { while (file.length && pic[file[file.length - 1]] <= pic[i]) file.pop(); file.push(i); } while (file.length && file[0] < i - W) file.shift(); const j = i - W; if (j >= 0) { mx = pic[file[0]] || 0; const v = mx > pl ? pl / mx : 1; q = v < q ? v : q + (v - q) * .0004; G[j] = q; } }
  let z = 1; for (let i = 0; i < n; i++) { z += (G[i] - z) * .02; const v = min(z, G[i]), t = i / FS, fd = min(1, t * 200) * (t > duree - .55 ? max(0, (duree - t) / .55) ** 1.4 : 1); L[i] = max(-.98, min(.98, L[i] * v)) * fd; R[i] = max(-.98, min(.98, R[i] * v)) * fd; } return { g: L, d: R };
}
// Tout ce que la musique doit savoir du montage
export function partition(film) { const f = film.plans[film.plans.length - 1], P = film.plans; return { genre: film.sc.musique.genre, energie: film.sc.musique.energie, graine: film.sc.musique.graine ?? film.sc.graine, bpm: film.sc.bpm, mesures: film.sc.mesures, duree: film.duree, finT: f.t0, marques: P.slice(1).map(p => ({ t: p.t0, r: p.R, type: p.type, sens: p.x.sens })), impacts: P.filter(p => p.type === 'chute').map(p => p.t0 + p.x.impact) }; }
export function enWav(L, R, fs = FS) { const n = L.length, b = new ArrayBuffer(44 + n * 4), v = new DataView(b), t = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); t(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, fs, true); v.setUint32(28, fs * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); t(36, 'data'); v.setUint32(40, n * 4, true); for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, L[i] * 32767, true); v.setInt16(46 + i * 4, R[i] * 32767, true); } return b; }
