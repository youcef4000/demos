// Lettres animées, dessinées sur une toile 2D puis posées sur l'image. Mise en page automatique : la plus grande taille qui tient.
const ARABE = /[\u0600-\u06FF\u0750-\u077F]/;
const borne = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const sortieExpo = x => x >= 1 ? 1 : 1 - 2 ** (-10 * x), sortieCub = x => 1 - (1 - x) ** 3, entreeCub = x => x * x * x;
const ressort = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(9.5 * x);
export const estArabe = t => ARABE.test(t);
const casse = (t, c) => c === 'haut' ? t.toLocaleUpperCase('fr') : t;

export class Lettres {
  constructor() { this.toile = document.createElement('canvas'); this.x = this.toile.getContext('2d'); this.cache = new Map(); this.vide = true; }
  taille(w, h) { if (this.toile.width !== w || this.toile.height !== h) { this.toile.width = w; this.toile.height = h; this.cache.clear(); } this.m = Math.min(w, h); }
  regle(x, P, px, texte) { const ar = estArabe(texte), f = ar ? P.arabe : P.police; x.font = `${ar && P.poids < 500 ? 500 : P.poids} ${px}px "${f}", "Alexandria", sans-serif`; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.direction = ar ? 'rtl' : 'ltr'; return ar; }
  largeur(x, t, P, px, ar) { return x.measureText(t).width + (ar ? 0 : P.approche * px * Math.max(0, [...t].length - 1)); }
  // Coupe en n lignes équilibrées (programmation dynamique sur les mots).
  coupe(mots, larg, n, esp) { const N = mots.length; if (n >= N) return mots.map((_, i) => [i, i + 1]); const w = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += larg[i] + (i > a ? esp : 0); return s; }; const D = Array.from({ length: n + 1 }, () => new Float64Array(N + 1).fill(1e18)), R = Array.from({ length: n + 1 }, () => new Int32Array(N + 1)); D[0][0] = 0; for (let k = 1; k <= n; k++) for (let j = k; j <= N; j++) for (let i = k - 1; i < j; i++) { const v = D[k - 1][i] + w(i, j) ** 2; if (v < D[k][j]) { D[k][j] = v; R[k][j] = i; } } const o = []; let j = N; for (let k = n; k > 0; k--) { const i = R[k][j]; o.unshift([i, j]); j = i; } return o; }
  mise(it, w, h) {
    const P = it.police, cle = JSON.stringify([it.texte, P, it.zone, it.max, it.lignes, w, h, it.align, it.vert]); let g = this.cache.get(cle); if (g) return g;
    const x = this.x, t = casse(it.texte.trim().replace(/\s+/g, ' ').replace(/ ([!?:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d|DA|DZD|€|MAD|TND|FCFA|ml|cl|g|kg)/g, '$1\u00a0'), P.casse), mots = t.split(' '), Z = { x: it.zone.x * w, y: it.zone.y * h, w: it.zone.w * w, h: it.zone.h * h }, ref = 100, ar = this.regle(x, P, ref, t);
    const larg = mots.map(m => this.largeur(x, m, P, ref, ar)), esp = x.measureText(' ').width + (ar ? 0 : P.approche * ref * 2), maxPx = (it.max || .12) * this.m, il = P.interligne * (ar ? 1.25 : 1); let best = null;
    for (let n = 1; n <= Math.min(it.lignes || 4, mots.length); n++) { const L = this.coupe(mots, larg, n, esp), lw = Math.max(...L.map(([a, b]) => { let s = 0; for (let i = a; i < b; i++) s += larg[i] + (i > a ? esp : 0); return s; })); const px = Math.min(maxPx, Z.w / lw * ref * .995, Z.h / (n * il)); if (!best || px > best.px * 1.04) best = { px, L }; }
    const px = best.px; this.regle(x, P, px, t); const e2 = esp * px / ref, hl = px * il, H = best.L.length * hl, y0 = Z.y + (it.vert === 'b' ? Z.h - H : it.vert === 'h' ? 0 : (Z.h - H) / 2);
    let rang = 0; const lignes = best.L.map(([a, b], k) => { const ws = []; let s = 0; for (let i = a; i < b; i++) { ws.push({ t: mots[i], w: larg[i] * px / ref, x: s, rang: rang++ }); s += larg[i] * px / ref + e2; } s -= e2; const X = Z.x + (it.align === 'g' ? 0 : it.align === 'd' ? Z.w - s : (Z.w - s) / 2); if (ar) ws.forEach(m => { m.x = s - m.x - m.w; }); return { X, y: y0 + k * hl + hl * .5 + px * .345, w: s, mots: ws, haut: y0 + k * hl, h: hl }; });
    g = { px, lignes, ar, n: rang, Z }; this.cache.set(cle, g); if (this.cache.size > 200) this.cache.delete(this.cache.keys().next().value); return g;
  }
  ecrit(x, m, X, Y, P, px, ar, i0 = 0, f = null) { // lettre par lettre si besoin (approche ou animation), sinon d'un bloc
    if (ar || (!f && !P.approche)) { x.fillText(m.t, X, Y); return; } // textAlign « left » : l'abscisse est à gauche, même en arabe
    const cs = [...m.t]; let av = '', k = 0; for (const c of cs) { const dx = x.measureText(av + c).width - x.measureText(c).width + k * P.approche * px; if (f) f(c, X + dx, Y, i0 + k); else x.fillText(c, X + dx, Y); av += c; k++; }
  }
  dessine(items, s) {
    const x = this.x, w = this.toile.width, h = this.toile.height; const act = items.filter(i => i.texte && s >= i.t0 - .02 && s <= i.t1 + .01);
    if (!act.length && this.vide) return { toile: this.toile, change: false, vide: true };
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, w, h); this.vide = !act.length; let stable = act.length > 0;
    for (const it of act) {
      const P = it.police, g = this.mise(it, w, h), px = g.px, vif = borne((it.t1 - it.t0) / 1.8, .45, 1), a = (s - it.t0) / vif, r = it.t1 - s, ds = it.sortie === 'coupe' ? 0 : .28 * vif, fin0 = ds ? borne(r / ds) : 1, fin = it.fond ? borne((fin0 - .45) / .55) : fin0, finF = borne(fin0 / .5); // les lettres sortent, puis le cartouche se referme
      const d = it.duree || .6, pas = it.pas ?? .06;
      if (a < d + pas * g.n + .1 || fin0 < 1 || it.anime) stable = false;
      if (it.voile) { const v = borne(a / .4) * fin * it.voile, Z = g.Z, gr = x.createLinearGradient(0, Z.y - Z.h * .5, 0, Z.y + Z.h * 1.5); const c = it.voileC || '0,0,0'; gr.addColorStop(0, `rgba(${c},${it.vert === 'h' || Z.y < h * .35 ? v : 0})`); gr.addColorStop(.5, `rgba(${c},${v})`); gr.addColorStop(1, `rgba(${c},${Z.y > h * .5 ? v : 0})`); x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(0, Z.y < h * .35 ? 0 : Z.y - Z.h * .5, w, Z.y < h * .35 ? Z.y + Z.h * 1.5 : h); }
      this.regle(x, P, px, it.texte);
      if (it.fond) { // pastille ou étiquette : un cartouche par ligne
        const pX = px * (it.padX ?? .42), pY = px * (it.padY ?? .22); g.lignes.forEach((l, i) => { const k = sortieExpo(borne((a - i * .07) / .45)) * (finF < 1 ? sortieCub(finF) : 1), W = (l.w + 2 * pX) * k; if (W < 1) return; x.fillStyle = it.fond; x.globalAlpha = 1; const X = l.X - pX + (it.align === 'g' ? 0 : it.align === 'd' ? (l.w + 2 * pX) - W : (l.w + 2 * pX - W) / 2), Y = l.y - px * .345 - px * .5 - pY, H = px + 2 * pY; x.beginPath(); if (x.roundRect) x.roundRect(X, Y, W, H, it.rond ? H / 2 : px * .08); else x.rect(X, Y, W, H); x.fill(); });
      }
      x.fillStyle = it.couleur; if (it.lueur) { x.shadowColor = it.lueur; x.shadowBlur = px * .35; } else x.shadowBlur = 0;
      g.lignes.forEach((l, li) => {
        for (const m of l.mots) {
          const k0 = a - m.rang * pas - (it.fond ? .12 : 0), X = l.X + m.x, Y = l.y; x.globalAlpha = 1;
          const an = it.entree || 'masque';
          if (an === 'masque') { const k = sortieExpo(borne(k0 / d)); if (k <= 0) continue; const o = fin < 1 ? -entreeCub(1 - fin) : 0; x.save(); x.beginPath(); x.rect(X - px * .25, l.y - px * 1.02, m.w + px * .5, px * 1.36); x.clip(); this.ecrit(x, m, X, Y + (1 - k) * px * 1.25 + o * px * 1.25, P, px, g.ar); x.restore(); }
          else if (an === 'frappe') { const k = borne(k0 / .26); if (k <= 0) continue; const z = 1 + (1 - sortieCub(k)) * 1.1 - Math.sin(Math.min(1, k0 / .5) * Math.PI) * .03; x.globalAlpha = borne(k * 3) * fin; x.save(); x.translate(X + m.w / 2, Y - px * .345); x.scale(z, z); x.rotate((1 - sortieCub(k)) * (m.rang % 2 ? .12 : -.12)); this.ecrit(x, m, -m.w / 2, px * .345, P, px, g.ar); x.restore(); }
          else if (an === 'espace') { const k = sortieExpo(borne(k0 / (d * 1.9))), al = borne(k0 / (d * 1.2)); if (al <= 0) continue; x.globalAlpha = al * al * (3 - 2 * al) * fin; const c = [...m.t].length; if (g.ar) this.ecrit(x, m, X, Y, P, px, true); else { const plus = (1 - k) * px * .16; this.ecrit(x, m, X - plus * (c - 1) / 2, Y, { ...P, approche: P.approche + plus / px + 1e-6 }, px, false); } }
          else if (an === 'neon') { if (k0 < 0) continue; const f = k0 > .55 ? 1 : (Math.sin(k0 * 91) > -.1 ? .9 : .12) * borne(k0 / .1 + .3); x.globalAlpha = f * fin; this.ecrit(x, m, X, Y, P, px, g.ar); }
          else if (an === 'machine') { let n = 0; for (const M of g.lignes.slice(0, li).flatMap(q => q.mots)) n += M.t.length + 1; for (const M of l.mots) { if (M === m) break; n += M.t.length + 1; } const vis = Math.floor(a / .035) - n; if (vis <= 0) continue; x.globalAlpha = fin; this.ecrit(x, g.ar ? m : { ...m, t: [...m.t].slice(0, vis).join('') }, X, Y, P, px, g.ar); }
          else if (an === 'lettres') { let i = 0; for (const M of l.mots) { if (M === m) break; i += M.t.length; } if (g.ar) { x.globalAlpha = borne(k0 / .3) * fin; this.ecrit(x, m, X, Y, P, px, true); } else this.ecrit(x, m, X, Y, P, px, false, i + li * 4, (c, cx, cy, n) => { const k = ressort(borne((a - n * .028) / .6)); if (k <= 0) return; x.globalAlpha = borne((a - n * .028) / .12) * fin; x.fillText(c, cx, cy + (1 - k) * px * .7); }); }
          else { x.globalAlpha = borne(k0 / .35) * fin; this.ecrit(x, m, X, Y, P, px, g.ar); }
        }
        if (it.barre) { const k = sortieExpo(borne((a - .35) / .5)); x.globalAlpha = fin; x.fillStyle = it.barreC || it.couleur; x.fillRect(l.X - px * .06, l.y - px * .38, (l.w + px * .12) * k, px * .075); x.fillStyle = it.couleur; }
      });
      if (it.trait) { const l = g.lignes[g.lignes.length - 1], k = sortieExpo(borne((a - .3) / .7)); x.globalAlpha = fin; x.fillStyle = it.traitC || it.couleur; const W = Math.min(g.Z.w, l.w) * .28 * k; x.fillRect(it.align === 'g' ? l.X : l.X + l.w / 2 - W / 2, l.y + px * .42, W, Math.max(2, px * .035)); }
      x.shadowBlur = 0;
    }
    x.globalAlpha = 1; const sig = stable ? act.map(i => i.cle || i.texte + i.t0).join('|') : ''; const change = !stable || sig !== this.sig; this.sig = stable ? sig : null; return { toile: this.toile, change };
  }
}

// Mot géant pour le décor : toile blanche, la couleur vient de la lumière du plateau.
export function toileMot(L, texte, P, max = 1500) { // un nom long de plusieurs mots s'empile sur deux ou trois lignes
  const c = document.createElement('canvas'), x = c.getContext('2d'), t = casse(texte.trim().replace(/\s+/g, ' ').replace(/([nN]°) /g, '$1\u00a0').replace(/ ([!?:;»%€])/g, '\u00a0$1'), P.casse), mots = t.split(' '); let ar = L.regle(x, P, 200, t); const larg = mots.map(m => L.largeur(x, m, P, 200, ar)), esp = x.measureText(' ').width, larges = q => q.map(([a, b]) => larg.slice(a, b).reduce((s, v) => s + v, 0) + esp * (b - a - 1)); let G = [[0, mots.length]];
  while (G.length < Math.min(3, mots.length) && Math.max(...larges(G)) / (200 * G.length) > 2.6) G = L.coupe(mots, larg, G.length + 1, esp); const lw = larges(G), w = Math.max(...lw), px = Math.min(G.length > 1 ? 400 : 520, 200 * max / (w || 1)), il = px * (ar ? 1.25 : G.length > 1 ? .98 : 1);
  const W = Math.ceil(w * px / 200 + px * .3), H = Math.ceil(px * (ar ? 1.7 : 1.25) + il * (G.length - 1)); c.width = W; c.height = H; c.lignes = G.length; ar = L.regle(x, P, px, t); x.fillStyle = '#fff'; G.forEach(([a, b], k) => { const s = mots.slice(a, b).join(' '), X = (W - lw[k] * px / 200) / 2, Y = H * .5 + px * .345 + (k - (G.length - 1) / 2) * il; if (ar || !P.approche) x.fillText(s, X, Y); else L.ecrit(x, { t: s, w: lw[k] }, X, Y, P, px, false); }); return c;
}
export async function chargePolices(...Ps) { const f = new Set(); for (const P of Ps) if (P) { f.add(`${P.poids} 40px "${P.police}"`); f.add(`500 40px "${P.arabe}"`); } await Promise.all([...f].map(q => document.fonts.load(q, /Alexandria|Reem/.test(q) ? 'abcé مرحبا' : 'abcé').catch(() => { }))); }
