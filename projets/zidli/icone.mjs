// L'icône de la carte sur l'écran d'accueil : le store du magasin, dans ses deux couleurs. Dessinée point par point, sans bibliothèque.
import { crc32, deflateSync } from 'node:zlib';

const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mele = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const bloc = (type, d) => { const t = Buffer.concat([Buffer.from(type), d]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(d.length); c.writeUInt32BE(crc32(t)); return Buffer.concat([n, t, c]); };
export function icone({ c1, c2 }, n = 192) {
  const A = rvb(c1), B = rvb(c2), blanc = [255, 255, 255], large = n / 5, haut = n * 0.34, bas = n * 0.62, r = large / 2, pli = mele(A, [0, 0, 0], 0.14);
  const point = (x, y) => { if (y < haut) return A; const k = Math.floor(x / large), dx = x - (k + 0.5) * large, teinte = k % 2 ? B : pli; if (y < bas) return teinte; return dx * dx + (y - bas) ** 2 < r * r ? teinte : blanc; };
  const l = Buffer.alloc(n * (n * 3 + 1)); let p = 0; const E = [0.17, 0.5, 0.83];
  for (let y = 0; y < n; y++) { l[p++] = 0; for (let x = 0; x < n; x++) { const s = [0, 0, 0]; for (const a of E) for (const b of E) { const q = point(x + a, y + b); s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; } for (const v of s) l[p++] = Math.round(v / 9); } }
  const t = Buffer.alloc(13); t.writeUInt32BE(n, 0); t.writeUInt32BE(n, 4); t[8] = 8; t[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', t), bloc('IDAT', deflateSync(l)), bloc('IEND', Buffer.alloc(0))]);
}
