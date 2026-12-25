import { api } from './api.js';
import { RUBRIQUES, ORDRE, chrono, environ, s } from './regles.js';
import { $, $$, esc, ic, carte, teinte, poserLogos, tarifs, barreDemo, calme, lien } from './ui.js';
import { simulateur } from './simulateur.js';
poserLogos(); barreDemo('');
const cat = await api.catalogue(), ex = cat.filter((c) => c.boucle), par = (k) => ex.find((c) => c.boucle.includes(`boucle-${k}.`));

/* l'étagère : une cassette ouverte, les autres montrent leur tranche */
const et = $('#etagere'), eco = calme || navigator.connection?.saveData;
const rangees = [...cat.filter((c) => !c.exemple && c.boucle), ...['cuir', 'dessin', 'pain', 'marketing', 'meca', 'poterie', 'podcast', '3d', 'tableur', 'bois'].map(par).filter(Boolean)].slice(0, 10);
et.innerHTML = rangees.map((c) => `<li style="${teinte(c.cat)}"><a href="${esc(lien(c))}"><span class="dos"><i>${ic('lire')}</i><b>${esc(c.titre.replace(/ :.*$/, ''))}</b></span><span class="cassette"><img src="${esc(c.image)}" alt="" loading="lazy"><video muted loop playsinline preload="none" data-src="${esc(c.boucle)}"></video><span><em><strong>${esc(c.formateur.nom)}</strong>${s(c.lecons, 'leçon')}, ${environ(c.duree)}</em><b class="va-voir">${ic('lire')}Voir le cours</b></span></span></a></li>`).join('');
const L = $$('li', et); et.style.setProperty('--n', L.length); et.hidden = !L.length;
let ici = -1, minuterie, vu = true;
function ouvrir(i) {
  if (i === ici || !L[i]) return; ici = i;
  L.forEach((x, j) => { const v = $('video', x), o = i === j; x.classList.toggle('ouvert', o); if (o && !eco) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('va')).catch(() => {}); } else v.pause(); });
  $('.entete').style.cssText = teinte(rangees[i].cat);
}
const suivre = () => { clearInterval(minuterie); if (!calme) minuterie = setInterval(() => { if (vu && !document.hidden) ouvrir((ici + 1) % L.length); }, 5200); };
ouvrir(0); suivre();
et.addEventListener('pointerover', (e) => { const x = e.pointerType === 'mouse' && e.target.closest('li'); if (x) { clearInterval(minuterie); ouvrir(L.indexOf(x)); } });
et.addEventListener('pointerleave', suivre);
et.addEventListener('focusin', (e) => { if (!e.target.matches(':focus-visible')) return; clearInterval(minuterie); ouvrir(L.indexOf(e.target.closest('li'))); });
et.addEventListener('click', (e) => { const x = e.target.closest('li'); if (x && !x.classList.contains('ouvert')) { e.preventDefault(); clearInterval(minuterie); ouvrir(L.indexOf(x)); } });
new IntersectionObserver(([e]) => { vu = e.isIntersecting; const v = L[ici] && $('video', L[ici]); if (v?.src) { if (vu) v.play().catch(() => {}); else v.pause(); } }).observe(et);
$('#chercher').addEventListener('submit', (e) => { e.preventDefault(); location.href = `app/#/recherche?q=${encodeURIComponent($('#q').value.trim())}`; });

/* les cours, les catégories, les prix */
const choix = ['meca', 'pain', 'poterie', 'tableur', 'podcast', '3d', 'marketing', 'bois'].map(par).filter(Boolean);
$('#grille').innerHTML = [...cat.filter((c) => !c.exemple).slice(0, 4), ...choix].slice(0, 8).map((c) => carte(c)).join('');
$('#mur').innerHTML = ORDRE.map((k) => { const n = cat.filter((c) => c.cat === k).length, r = RUBRIQUES[k]; return `<li style="${teinte(k)}"><a href="${n ? `app/#/recherche?cat=${k}` : 'enseigner/'}"><strong>${r.nom}</strong><em>${r.ex}</em><b>${n ? s(n, 'cours', 'cours') : 'Place à prendre'}</b></a></li>`; }).join('');
tarifs($('#tarifs')); $('#tarifs').addEventListener('paye', () => { location.href = 'app/#/mes-cours'; }); simulateur();
$('#film').innerHTML = ['cuir-1', 'poterie-1', 'meca-2', 'pain-3', 'dessin-3', 'bois-3', 'marketing-1', 'cuir-2', '3d-3', 'meca-4', 'podcast-3', 'tableur-1', 'poterie-2', 'pain-1'].map((n) => `<img src="videos/${n}.webp" alt="" width="960" height="540" loading="lazy">`).join('');

/* le défilement */
const ve = $('#appareil video');
new IntersectionObserver(([e]) => { if (e.isIntersecting && !eco) { if (!ve.src) ve.src = ve.dataset.src; ve.play().catch(() => {}); } else ve.pause(); }).observe(ve);
let monte = false;
function monter() {
  if (monte) return; monte = true; const T = $('#apptemps');
  if (calme || !window.gsap) { $('#ecran').classList.add('pose'); T.textContent = '0:52'; return; }
  const { gsap, ScrollTrigger } = window; gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
  const A = $$('#textes article'), h = { t: 0 }, large = innerWidth > 900, cote = Math.max(230, Math.min(300, innerWidth * .19));
  gsap.set(A.slice(1), { autoAlpha: 0, y: 60 }); gsap.set('.app-ligne', { autoAlpha: 0, y: 30 }); gsap.set(T, { autoAlpha: 0 }); gsap.set('.app-ligne i', { scaleX: 0 }); gsap.set('.rep-n,.rep-q', { scaleY: 0 });
  gsap.set('.app-note', { autoAlpha: 0, x: -160, y: 40, rotate: -5 }); gsap.set('.app-question', { autoAlpha: 0, x: -200, y: 60, rotate: 5 });
  if (large) { gsap.set('#appareil', { gridTemplateColumns: 'minmax(0px,1fr) 0px' }); gsap.set('.app-cote', { autoAlpha: 0, x: 80, width: cote }); }
  const t = gsap.timeline({ defaults: { ease: 'power2.out' }, scrollTrigger: { trigger: '#ecran', start: 'top top', end: 'bottom bottom', scrub: .6 } });
  const temps = (x, q) => t.to(h, { t: x, duration: .9, ease: 'none', onUpdate: () => { T.textContent = chrono(h.t); } }, q).to('.app-ligne i', { scaleX: x / 97, duration: .9, ease: 'none' }, q);
  const passe = (i, q) => t.to(A[i - 1], { autoAlpha: 0, y: -60, duration: .35 }, q).to(A[i], { autoAlpha: 1, y: 0, duration: .45 }, q + .25);
  if (large) t.from('#appareil', { yPercent: 14, scale: .9, duration: .8 }, 0); else t.to({}, { duration: .8 }, 0);
  passe(1, 1); t.to('.app-ligne', { autoAlpha: 1, y: 0, duration: .4 }, 1.1).to(T, { autoAlpha: 1, duration: .4 }, 1.1); temps(26, 1.2);
  passe(2, 2.3); if (large) t.to('#appareil', { gridTemplateColumns: `minmax(0px,1fr) ${cote}px`, duration: .6 }, 2.2).to('.app-cote', { autoAlpha: 1, x: 0, duration: .5 }, 2.4);
  t.to('.rep-n', { scaleY: 1, duration: .25 }, 2.7).to('.app-note', { autoAlpha: 1, x: 0, y: 0, rotate: 0, duration: .6 }, 2.7);
  temps(52, 3.4); passe(3, 3.7); t.to('.rep-q', { scaleY: 1, duration: .25 }, 4.3).to('.app-question', { autoAlpha: 1, x: 0, y: 0, rotate: 0, duration: .6 }, 4.3).to({}, { duration: .5 });
  /* les tranches glissent en place, la pellicule avance avec la page */
  $$('#mur li').forEach((x, i) => gsap.from(x, { xPercent: i % 2 ? 60 : -60, ease: 'power2.out', scrollTrigger: { trigger: x, start: 'top 100%', end: 'top 62%', scrub: .5 } }));
  gsap.to('#film', { x: () => -Math.max(0, $('#film').scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '#bobine', start: 'top bottom', end: 'bottom top', scrub: .4, invalidateOnRefresh: true } });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
if (document.readyState === 'complete') monter(); else addEventListener('load', monter);
