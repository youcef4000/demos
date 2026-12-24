// Vitrine : films qui se lancent quand on les voit, musique composée à la demande, ambiances au choix.
import { STYLES } from './styles.js';
import { tempo } from './scenario.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calme = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

/* Films : muets et en boucle à l'écran, un seul avec le son à la fois. */
const films = $$('.film'); let sonore = null;
const vu = 'IntersectionObserver' in window ? new IntersectionObserver(L => L.forEach(e => { const v = e.target; if (e.isIntersecting) { if (!calme) v.play().catch(() => { }); } else { v.pause(); if (sonore === v) coupe(); } }), { threshold: .45 }) : null;
function coupe() { if (!sonore) return; sonore.muted = true; const b = sonore.parentElement.querySelector('.son'); b.setAttribute('aria-pressed', 'false'); b.textContent = 'Écouter'; sonore = null; }
for (const f of films) { const v = f.querySelector('video'), b = f.querySelector('.son'); vu?.observe(v); b.onclick = () => { if (sonore === v) { coupe(); if (calme) v.pause(); return; } coupe(); arreteMusique(); v.muted = false; v.currentTime = 0; v.play().catch(() => { }); sonore = v; b.setAttribute('aria-pressed', 'true'); b.textContent = 'Couper'; }; }

/* Montage modèle : durées réellement mesurées par l'analyse sur un film d'essai de 15 secondes. */
const D = [1.9, .9, .9, 1.9, 1.9, 1, 1, 1.6, 3.9], M = ['g', 'g', 'b', 'f', 'r', 'h', 'd', 'f', 'f'], AMB = ['pop', 'pop', 'pop', 'pop', 'pop', 'pop', 'pop', 'pop', 'pop'], fl = { g: 'M20 12H5m5-6-6 6 6 6', d: 'M4 12h15m-5-6 6 6-6 6', h: 'M12 20V5M6 11l6-6 6 6', b: 'M12 4v15m-6-6 6 6 6-6', f: 'M8 12h8', r: 'M5 5v14M10 5v14M15 5v14M20 5v14' };
$$('.mont').forEach((m, k) => D.forEach((d, i) => { const e = document.createElement('i'); e.style.flex = d; if (k) { e.style.backgroundImage = `url(img/ambiances/${AMB[i]}.webp)`; e.style.backgroundPosition = `50% ${[52, 62, 40, 50, 66, 34, 58, 48, 52][i]}%`; e.style.backgroundSize = `${[150, 330, 300, 170, 420, 320, 280, 200, 110][i]}px auto`; } else { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', fl[M[i]]); for (const [a, v] of [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', 2.4], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(a, v); s.append(p); e.append(s); } m.append(e); }));

/* Ambiances */
let amb = 'neon'; const G = $$('.nuancier [role=radio]'), im = $('#amb-img');
const prends = b => { amb = b.dataset.k; G.forEach(x => { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); im.src = `./img/ambiances/${amb}.webp`; im.alt = `Le casque d’exemple dans l’ambiance ${b.textContent}`; $('#amb-dit').textContent = b.dataset.dit; if (joue) ecoute(); };
G.forEach((b, i) => { b.onclick = () => prends(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = G[(i + d + G.length) % G.length]; n.focus(); prends(n); } }; });
if ('requestIdleCallback' in window && !navigator.connection?.saveData) new IntersectionObserver((L, o) => { if (L[0].isIntersecting) { o.disconnect(); G.forEach(b => { new Image().src = `./img/ambiances/${b.dataset.k}.webp`; }); } }).observe(im);

/* Musique : composée sur place, dans un ouvrier. */
let ctx = null, src = null, joue = false, ouv = null, n = 0; const bs = $('#amb-son'), faits = new Map();
function arreteMusique() { joue = false; try { src?.stop(); } catch { } src = null; n++; bs.textContent = 'Écouter sa musique'; }
async function ecoute() {
  const id = ++n, k = amb; joue = true; try { src?.stop(); } catch { } src = null; bs.textContent = 'Écriture de la musique…'; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
  if (!faits.has(k)) { ouv ||= new Worker(new URL('./son-ouvrier.js', import.meta.url), { type: 'module' }); const S = STYLES[k], r = await new Promise(o => { const f = e => { if (e.data.id === id) { ouv.removeEventListener('message', f); o(e.data); } }; ouv.addEventListener('message', f); ouv.postMessage({ id, p: { genre: S.musique, ...tempo(S.bpm, 15), duree: 15, energie: S.energie, graine: 2 } }); }); if (r.erreur) { arreteMusique(); return; } const b = ctx.createBuffer(2, r.g.length, 48000); b.copyToChannel(r.g, 0); b.copyToChannel(r.d, 1); faits.set(k, b); }
  if (id !== n) return; src = ctx.createBufferSource(); src.buffer = faits.get(k); src.connect(ctx.destination); src.onended = () => { if (id === n) arreteMusique(); }; src.start(); bs.textContent = 'Arrêter';
}
bs.onclick = () => { coupe(); joue ? arreteMusique() : ecoute(); };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });
