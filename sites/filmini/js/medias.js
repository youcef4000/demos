// Les images de démonstration : de vraies photos et de vrais clips, libres de droits (Burst, liste dans projets/filmini/PHOTOS.md).
// Ce ne sont pas des créations de l'IA et la page le dit. Dès qu'une vraie création existe dans exemples.js, elle prend leur place.
import { EXEMPLES } from './exemples.js';
const base = new URL('../', import.meta.url).href;
export const photo = (n) => `${base}img/photos/${n}.webp`, mini = (n) => `${base}img/photos/mini/${n}.webp`, clip = (n, e = 'mp4') => `${base}films/${n}.${e}`;
// où regarder quand le cadre coupe la photo, en %
const POINT = { colis: '62% 60%', cadeau: '28% 45%', 'bague-boite': '45% 42%', 'sac-jaune': '61% 60%', 'lunettes-gris': '51% 40%', 'flacon-baume': '40% 50%', 'flacon-serviette': '51% 60%', 'flacon-paume': '64% 50%', 'flacon-salon': '51% 60%', 'flacon-blanc': '50% 50%', rubans: '58% 45%', paquet: '26% 45%', confettis: '48% 45%', 'fleurs-bougie': '84% 30%', bougie: '62% 50%', the: '50% 80%', latte: '60% 42%', 'cafe-creme': '56% 40%', 'cafe-noir': '40% 60%', baskets: '49% 50%', 'cafe-grains': '48% 45%', micro: '55% 80%', lait: '55% 60%', 'lunettes-plage': '50% 45%', 'parfum-main': '55% 65%', 'parfum-table': '40% 80%', montre: '46% 45%', plante: '52% 60%', telephone: '45% 40%', gousset: '50% 35%', brosses: '40% 80%', vacances: '50% 50%' };
export const MEDIAS = {
  video: { deballage: { p: ['colis', 'cadeau', 'bague-boite', 'sac-jaune'] }, main: { p: ['lunettes-jaune', 'lunettes-gris', 'lunettes-noir'] }, ugc: { p: ['telephone', 'creme', 'pipette'] }, demo: { v: 'cafe', s: 9.2, x: '60%', coupes: [2.52, 1.8, 2.48, 2.4] }, explication: { p: ['montre', 'montre@43% 48%@2.4', 'montre@88% 12%@2.2', 'montre'] }, matiere: { v: 'tourbillon', s: 2.48, x: '50%' }, studio: { p: ['micro', 'brosses', 'ananas'] }, ambiance: { v: 'limonade', s: 6, x: '78%' }, avantapres: { p: ['cafe-noir', 'cafe-creme', 'latte'] }, cinema: { p: ['flacon-baume', 'flacon-serviette', 'flacon-serviette@51% 70%@2', 'flacon-paume'] }, stopmotion: { p: ['rubans', 'paquet', 'confettis'] }, ramadan: { p: ['fleurs-bougie', 'bougie', 'the'] } },
  image: { blanc: 'baskets', studio: 'micro', situation: 'flacon-salon', dessus: 'vacances', main: 'parfum-main', macro: 'patchs', luxe: 'gousset', ingredients: 'cafe-grains', mer: 'lunettes-plage', affiche: 'lait', ramadan: 'bougie', colis: 'cadeau' },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), nue = (s) => s.split('@')[0];
export const cree = (type, id) => EXEMPLES.find((x) => x.type === type && x.recette === id);
export const affiche = (type, id) => { const x = cree(type, id), m = MEDIAS[type][id]; return x ? base + (x.affiche || x.fichier) : !m ? '' : typeof m === 'string' ? photo(m) : m.v ? clip(m.v, 'webp') : photo(nue(m.p[0])); };
export const vignette = (type, id) => { const x = cree(type, id), m = MEDIAS[type][id]; return x ? base + (x.affiche || x.fichier) : !m ? '' : typeof m === 'string' ? mini(m) : m.v ? clip(m.v, 'webp') : mini(nue(m.p[0])); };
export const cadre = (type, id) => { const m = MEDIAS[type][id]; return !m ? '' : typeof m === 'string' ? POINT[m] || '' : m.v ? `${m.x} 50%` : POINT[nue(m.p[0])] || ''; };
const vue = (s, i, plein) => { const [n, ou, z] = s.split('@'), p = ou || POINT[n] || '50% 50%'; return `<img class="plan" src="${photo(n)}" alt="" ${plein ? '' : 'loading="lazy" '}decoding="async" style="object-position:${p};transform-origin:${p};--z:${z || 1}"${i ? ' data-suite' : ''}>`; };

/** Un film (vrai clip, ou montage de photos au rythme de la recette) ou une photo. plans : durées relatives. */
export function film(type, id, plans = [1], { plein = false, media } = {}) {
  const x = !media && cree(type, id), m = media || MEDIAS[type][id];
  if (x) return type === 'video' ? `<div class="film" data-s="${x.duree || 8}" data-k="${plans}"><video class="plan" muted loop playsinline preload="none" poster="${esc(base + x.affiche)}" data-src="${esc(base + x.fichier)}"></video></div>` : `<div class="film"><img class="plan" src="${esc(base + x.fichier)}" alt=""></div>`;
  if (typeof m === 'string') return `<div class="film">${vue(m, 0, plein)}</div>`;
  if (m.v) return `<div class="film" data-s="${m.s}" data-k="${m.coupes || plans}"><video class="plan" muted loop playsinline preload="none" poster="${clip(m.v, 'webp')}" data-src="${clip(m.v)}" style="object-position:${m.x} 50%"></video></div>`;
  return `<div class="film" data-s="${1.7 * m.p.length}" data-k="${m.p.length === plans.length ? plans : m.p.map(() => 1)}">${m.p.map((s, i) => vue(s, i, plein)).join('')}</div>`;
}
export const bande = (k) => `<span class="bande" aria-hidden="true">${String(k).split(',').map((n) => `<i style="flex:${n}"><b></b></i>`).join('')}</span>`;

const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const veille = new IntersectionObserver((l) => l.forEach(({ target: f, isIntersecting: ici }) => { const v = f.querySelector('video'); if (ici && v && !v.src) { v.src = v.dataset.src; } if (v) ici ? v.play().catch(() => {}) : v.pause(); f.anime?.forEach((a) => (ici ? a.play() : a.pause())); }), { threshold: 0.15 });
/** Met un film en marche, coupes franches et lent mouvement d'approche ; `ou` contient la bande de plans à remplir. */
export function jouer(f, ou = f.parentElement) {
  if (!f || calme) return; f.anime?.forEach((a) => a.cancel()); const s = Number(f.dataset.s) * 1000, k = (f.dataset.k || '1').split(',').map(Number), t = k.reduce((a, b) => a + b, 0), v = f.querySelector('video'), im = [...f.querySelectorAll('img.plan')], d = { duration: s || 9000, iterations: Infinity }; f.anime = []; let a = 0;
  if (im.length === 1) f.anime.push(im[0].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }], { duration: 9000, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' }));
  else k.forEach((n, i) => { const b = Math.min(1, a + n / t), p = im[i], z = p && Number(getComputedStyle(p).getPropertyValue('--z')) || 1; if (p) { f.anime.push(p.animate([{ transform: `scale(${z * 1.01})`, offset: 0 }, { transform: `scale(${z * 1.01})`, offset: a }, { transform: `scale(${z * 1.13})`, offset: b }, { transform: `scale(${z * 1.13})`, offset: 1 }], d)); if (i) f.anime.push(p.animate([{ opacity: 0, offset: 0 }, { opacity: 0, offset: a }, { opacity: 1, offset: a }, { opacity: 1, offset: b }, { opacity: b < 1 ? 0 : 1, offset: b }, { opacity: b < 1 ? 0 : 1, offset: 1 }], d)); } a = b; });
  a = 0; const barres = [...ou.querySelectorAll('.bande b')]; const lb = barres.length === k.length ? k : barres.map(() => 1), tb = lb.reduce((x, y) => x + y, 0); barres.forEach((b, i) => { const e = Math.min(1, a + lb[i] / tb), an = b.animate([{ transform: 'scaleX(0)', offset: 0 }, { transform: 'scaleX(0)', offset: a }, { transform: 'scaleX(1)', offset: e }, { transform: 'scaleX(1)', offset: 1 }], d); f.anime.push(an); if (v) v.addEventListener('timeupdate', () => { an.currentTime = v.currentTime * 1000; }); a = e; });
  f.anime.forEach((x) => x.pause()); veille.observe(f);
}
export const lacher = (f) => { if (f) { veille.unobserve(f); f.anime?.forEach((a) => a.cancel()); } };
