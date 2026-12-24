// Fil à part : mélange les boucles, avec les mêmes fondus que le lecteur, et encode en MP3.
/* global lamejs */
importScripts('../vendor/lame.min.js');
onmessage = ({ data: { voix, duree, raccord, hz } }) => {
  const enc = new lamejs.Mp3Encoder(2, hz, 128), N = duree * hz, B = 1152 * 32, R = raccord * hz, bouts = [], entree = 2 * hz, sortie = 8 * hz, G = new Float32Array(B), D = new Float32Array(B), g = new Int16Array(B), d = new Int16Array(B);
  const mur = x => Math.max(-32767, Math.min(32767, x * 32767));
  for (let i = 0; i < N; i += B) {
    G.fill(0); D.fill(0); const n = Math.min(B, N - i);
    for (const v of voix) { const L = v.G.length, P = L - R; // une boucle repart toutes les P mesures ; la précédente finit pendant ce temps
      for (let j = 0; j < n; j++) { const t = i + j, q = t % P, deb = t >= P && q < R; let a = v.part; if (deb) a *= Math.sin(q / R * Math.PI / 2); G[j] += v.G[q] * a; D[j] += v.D[q] * a; if (deb) { const b = v.part * Math.cos(q / R * Math.PI / 2); G[j] += v.G[P + q] * b; D[j] += v.D[P + q] * b; } }
    }
    for (let j = 0; j < n; j++) { const t = i + j, e = Math.min(1, t / entree, (N - t) / sortie); g[j] = mur(G[j] * e); d[j] = mur(D[j] * e); }
    const m = enc.encodeBuffer(g.subarray(0, n), d.subarray(0, n)); if (m.length) bouts.push(m); postMessage({ part: (i + n) / N });
  }
  const f = enc.flush(); if (f.length) bouts.push(f); postMessage({ blob: new Blob(bouts, { type: 'audio/mpeg' }) });
};
