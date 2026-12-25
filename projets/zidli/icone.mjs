// Les images fabriquées par le serveur, point par point, sans bibliothèque : l'icône de la carte (le store du magasin) et la bande d'Apple Wallet et de Google Wallet (les cases tamponnées).
import { crc32, deflateSync } from 'node:zlib';
import { contraste, melange, sur } from '../../sites/zidli/js/theme.js';

const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mele = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const bloc = (type, d) => { const t = Buffer.concat([Buffer.from(type), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(crc32(t)); return Buffer.concat([n, t, c]); };
function png(large, haut, point) {
  const l = Buffer.alloc(haut * (large * 3 + 1)); let p = 0; for (let y = 0; y < haut; y++) { l[p++] = 0; for (let x = 0; x < large; x++) for (const v of point(x, y)) l[p++] = Math.round(v); }
  const t = Buffer.alloc(13); t.writeUInt32BE(large, 0); t.writeUInt32BE(haut, 4); t[8] = 8; t[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', t), bloc('IDAT', deflateSync(l)), bloc('IEND', Buffer.alloc(0))]);
}
const E = [0.17, 0.5, 0.83];
export function icone({ c1, c2 }, n = 192) {
  const A = rvb(c1), B = rvb(c2), blanc = [255, 255, 255], large = n / 5, haut = n * 0.34, bas = n * 0.62, r = large / 2, pli = mele(A, [0, 0, 0], 0.14);
  const point = (x, y) => { if (y < haut) return A; const k = Math.floor(x / large), dx = x - (k + 0.5) * large, teinte = k % 2 ? B : pli; if (y < bas) return teinte; return dx * dx + (y - bas) ** 2 < r * r ? teinte : blanc; };
  return png(n, n, (x, y) => { const s = [0, 0, 0]; for (const a of E) for (const b of E) { const q = point(x + a, y + b); s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; } return s.map((v) => v / 9); });
}

// La bande : les mêmes cases que sur la carte. Chaque forme est une distance ; son bord se fond sur un point.
const rect = (x, y, l, h) => Math.max(Math.abs(x) - l, Math.abs(y) - h), trait = (x, y, ax, ay, bx, by) => { const k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - k * (bx - ax), y - ay - k * (by - ay)); };
const coche = (x, y, r) => Math.min(trait(x, y, -0.4 * r, 0.04 * r, -0.12 * r, 0.32 * r), trait(x, y, -0.12 * r, 0.32 * r, 0.42 * r, -0.3 * r)) - 0.1 * r;
const paquet = (x, y, r) => Math.max(Math.min(rect(x, y - 0.18 * r, 0.36 * r, 0.27 * r), rect(x, y + 0.2 * r, 0.46 * r, 0.1 * r), Math.abs(Math.hypot(Math.abs(x) - 0.15 * r, y + 0.42 * r) - 0.12 * r) - 0.05 * r), 0.045 * r - Math.abs(x) - (y < -0.3 * r ? r : 0));
// d : { points, total, buts, jauge, rtl } ; buts : les points où attend un cadeau
export function bande({ c1, c2 }, { points, total, buts = [], jauge = false, rtl = false }, L = 750, H = 246) {
  const encre = sur(c1), fond = rvb(c1), plein = rvb(contraste(c2, c1) >= 2.4 ? c2 : encre), vide = rvb(melange(c1, encre, 0.42)), creux = rvb(melange(c1, encre, 0.14)), gagnes = new Set(buts), pose = (s, c, d) => { const a = 0.5 - d; return a <= 0 ? s : mele(s, c, Math.min(1, a)); };
  if (jauge) {
    const m = L * 0.08, e = H * 0.1, y0 = H / 2, l = L - 2 * m, k = Math.min(1, points / (total || 1)), R = H * 0.19, reperes = buts.map((b) => ({ x: Math.min(L - m - R, m + (l * b) / total), pris: points >= b }));
    return png(L, H, (px, y) => { const x = rtl ? L - 1 - px : px, xs = Math.max(m + e, Math.min(L - m - e, x)); let s = pose(fond, creux, Math.hypot(x - xs, y - y0) - e); const f = Math.max(m + e, m + l * k); s = pose(s, plein, Math.hypot(x - Math.max(m + e, Math.min(f - (f > m + e ? e : 0), x)), y - y0) - e); for (const r of reperes) { const dx = x - r.x, dy = y - y0; if (Math.hypot(dx, dy) > R + 2) continue; s = pose(s, r.pris ? plein : fond, Math.hypot(dx, dy) - R); if (!r.pris) s = pose(s, plein, Math.abs(Math.hypot(dx, dy) - R + 3) - 2.5); s = pose(s, r.pris ? fond : plein, paquet(dx, dy, R)); } return s; });
  }
  const rangs = total > 6 ? 2 : 1, col = Math.ceil(total / rangs), pas = Math.min((L * 0.94) / col, (H * 0.96) / rangs), r = pas * 0.42, x0 = (L - pas * col) / 2, yh = (H - pas * rangs) / 2, anneau = Math.max(1, r * 0.045);
  return png(L, H, (px, y) => {
    const x = rtl ? L - 1 - px : px, c = Math.floor((x - x0) / pas), v = Math.floor((y - yh) / pas), i = v * col + c; if (c < 0 || c >= col || v < 0 || v >= rangs || i >= total) return fond;
    const dx = x + 0.5 - x0 - (c + 0.5) * pas, dy = y + 0.5 - yh - (v + 0.5) * pas, d = Math.hypot(dx, dy) - r, fait = i < points, but = gagnes.has(i + 1), gx = rtl ? -dx : dx;
    if (d > 1) return fond; if (fait) return pose(pose(fond, plein, d), fond, but ? paquet(dx, dy, r) : coche(gx, dy, r)); return but ? pose(pose(pose(fond, plein, d), fond, d + 2 * anneau), plein, paquet(dx, dy, r)) : pose(pose(fond, vide, d), creux, d + 1.6 * anneau);
  });
}
