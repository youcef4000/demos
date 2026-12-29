// Tout ce qui glisse : défilement, reflet du verre sous le curseur, rangées de pièces, passage d'une page à l'autre.
import Lenis from '../vendor/lenis.js';
import { ondule } from './fond.js';
export { ondule };
export const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const souris = matchMedia('(hover:hover) and (pointer:fine)').matches;

/* Défilement à inertie, à la souris seulement : au doigt, celui du téléphone est déjà le meilleur. */
const lenis = !calme && souris ? new Lenis({ autoRaf: true, lerp: .1, prevent: (n) => n.closest?.('dialog, textarea, .rail') }) : null;
// Un lien vers un endroit de la page y glisse. Les liens qui changent de vue (espace membre, bureau) ne sont pas concernés.
if (lenis) document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="#"]'), u = a && new URL(a.href), n = u?.pathname === location.pathname && u.hash && document.getElementById(decodeURIComponent(u.hash.slice(1))); if (n) lenis.scrollTo(n); });
export const enHaut = (y = 0) => { if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else scrollTo({ top: y, behavior: 'instant' }); };
new MutationObserver(() => { if (document.querySelector('dialog[open]')) lenis?.stop(); else lenis?.start(); }).observe(document.body, { childList: true });

/* Le reflet du verre suit le curseur */
if (souris && !calme) addEventListener('pointermove', (e) => { const v = e.target.closest?.('.carton, .verre, .vue, .b'); if (!v) return; const b = v.getBoundingClientRect(); v.style.setProperty('--x', `${e.clientX - b.left}px`); v.style.setProperty('--y', `${e.clientY - b.top}px`); v.style.setProperty('--k', ((e.clientX - b.left) / b.width).toFixed(3)); v.style.setProperty('--kv', ((e.clientY - b.top) / b.height).toFixed(3)); }, { passive: true });

/* Une rangée qu'on tire à la souris et qui continue sur son élan */
export function glissiere(z) {
  if (!z || z.dataset.tire) return; z.dataset.tire = '1';
  const boite = z.closest('[data-rangee]'), pas = (s) => z.scrollBy({ left: s * z.clientWidth * .8, behavior: calme ? 'instant' : 'smooth' });
  boite?.querySelectorAll('[data-pas]').forEach((b) => { b.onclick = () => pas(Number(b.dataset.pas)); });
  const bouts = () => boite?.querySelectorAll('[data-pas]').forEach((b) => { b.disabled = b.dataset.pas < 0 ? z.scrollLeft < 4 : z.scrollLeft > z.scrollWidth - z.clientWidth - 4; }); z.addEventListener('scroll', bouts, { passive: true }); requestAnimationFrame(bouts);
  if (!souris) return; let x0 = null, s0 = 0, v = 0, x1 = 0, tire = false;
  z.addEventListener('pointerdown', (e) => { if (e.button) return; x0 = x1 = e.clientX; s0 = z.scrollLeft; v = 0; tire = false; });
  addEventListener('pointermove', (e) => { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 6) { tire = true; z.classList.add('tire'); } if (tire) { z.scrollLeft = s0 - (e.clientX - x0); v = v * .6 + (x1 - e.clientX) * .4; x1 = e.clientX; } });
  const lache = () => { if (x0 === null) return; x0 = null; const elan = () => { if (Math.abs(v) < .4 || x0 !== null) { z.classList.remove('tire'); return; } z.scrollLeft += v; v *= .94; requestAnimationFrame(elan); }; if (tire) elan(); };
  addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
  z.addEventListener('click', (e) => { if (tire) { e.preventDefault(); e.stopPropagation(); tire = false; } }, true); z.addEventListener('dragstart', (e) => e.preventDefault());
}

/* La pastille qui glisse sous l'onglet choisi, même quand le menu vient d'être redessiné */
const places = {}, suivies = new WeakSet(), cale = new ResizeObserver((l) => l.forEach((x) => replace(x.target)));
const boite = (a) => ({ x: a.offsetLeft, y: a.offsetTop, l: a.offsetWidth, h: a.offsetHeight }), pose = (i, r) => { i.style.width = `${r.l}px`; i.style.height = `${r.h}px`; i.style.transform = `translate(${r.x}px,${r.y}px)`; };
const choisi = (nav) => nav.querySelector('[aria-current=page], [aria-pressed=true]');
// Menu redimensionné ou caractères arrivés : la pastille se recale sans bouger
function replace(nav) { const a = choisi(nav), i = nav.querySelector('.pastille'); if (!a || !i || !a.offsetWidth) return; const r = boite(a); places[nav.dataset.cle] = r; if (Math.abs(r.x - (i.r?.x ?? r.x)) + Math.abs(r.l - (i.r?.l ?? 0)) < 1) return; i.style.transition = 'none'; pose(i, i.r = r); requestAnimationFrame(() => { i.style.transition = ''; }); }
export function pastille(nav, cle) {
  if (!nav) return; if (!suivies.has(nav)) { suivies.add(nav); nav.dataset.cle = cle; cale.observe(nav); document.fonts?.ready.then(() => replace(nav)); } const a = choisi(nav); let i = nav.querySelector('.pastille');
  if (!a) { i?.remove(); return; } if (!i) { i = document.createElement('i'); i.className = 'pastille'; i.setAttribute('aria-hidden', 'true'); nav.prepend(i); }
  const r = boite(a), avant = places[cle];
  if (avant && avant.l && !calme) { i.style.transition = 'none'; pose(i, avant); void i.offsetWidth; i.style.transition = ''; } else i.style.transition = 'none';
  pose(i, i.r = r); places[cle] = r; if (!avant) requestAnimationFrame(() => { i.style.transition = ''; });
}

/* Passage d'une page à l'autre dans l'espace membre : la pièce touchée grandit jusqu'à sa fiche, et revient à sa place. */
export function passe(change, { avant, apres } = {}) {
  if (calme || !document.startViewTransition) return change();
  const nomme = (n) => { if (n) { document.querySelectorAll('.galerie img').forEach((x) => { x.style.viewTransitionName = 'none'; }); n.style.viewTransitionName = 'piece'; } return n; }, a = nomme(avant?.()); let b;
  const t = document.startViewTransition(() => { change(); if (a) a.style.viewTransitionName = ''; b = nomme(apres?.()); });
  t.finished.catch(() => {}).then(() => { if (b) b.style.viewTransitionName = ''; }); t.ready.catch(() => {}); t.updateCallbackDone.catch((x) => { throw x; });
}
// Entre les pages publiques, le navigateur fait le passage lui-même : il suffit de nommer l'image touchée.
const sansBruit = (t) => { t?.ready?.catch(() => {}); t?.finished?.catch(() => {}); t?.updateCallbackDone?.catch?.(() => {}); }; // un passage interrompu n'est pas une panne
addEventListener('pagereveal', (e) => sansBruit(e.viewTransition));
addEventListener('pageswap', (e) => { if (!e.viewTransition) return; sansBruit(e.viewTransition); const l = document.activeElement?.closest?.('a[href*="piece/"]'), i = l?.querySelector('.vue img, img'); if (i) i.style.viewTransitionName = 'piece'; });
