import { sceau, mot, cachet } from './sceau.js';
import { choix } from './ambiance.js';
import { TIROIRS, documents, indiceProvenance, ETAPES, CRITERES, TARIF, euros } from './regles.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ─── Contenus tirés des règles ─── */
$$('[data-sceau]').forEach((e) => { e.innerHTML = sceau({ grave: e.dataset.sceau === 'grand' }); });
$$('[data-mot]').forEach((e) => { e.innerHTML = mot(); });
$$('[data-cachet]').forEach((e) => { e.innerHTML = cachet(e.dataset.cachet); });
$('#choix-ambiance').innerHTML = choix();
$('#q-tarif').textContent = `Rien pour l’acheteur, expertise et transport compris. Le vendeur laisse ${TARIF.commission * 100} % du prix, jamais moins de ${euros(TARIF.minimum)}, jamais plus de ${euros(TARIF.plafond)}. La première année d’adhésion est offerte aux membres fondateurs, puis ${euros(TARIF.cotisation)} par an.`;
$('#etapes').innerHTML = ETAPES.map((e) => `<li><h3>${e.nom}</h3><p>${e.dit}</p></li>`).join('');
$('#criteres').innerHTML = CRITERES.map((c) => `<li><h3>${c.nom}</h3><p>${c.dit}</p><b>${c.max}</b></li>`).join('');
const docsSac = documents('sacs');
$('#coches').innerHTML = docsSac.map((d) => `<li><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="none" stroke="currentColor" opacity=".45"/><path d="M6 11.5L9.6 15L16 7.5" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>${d.nom}</span><span>+${d.poids}</span></li>`).join('');

/* ─── La commode ─── */
const IMAGES = { sacs: 'sac', montres: 'montre', joaillerie: 'bague', vetements: 'costume', chaussures: 'escarpins', accessoires: 'lunettes', bagages: 'cartable', ecriture: 'appareils', art: 'livres', automobiles: 'coupe' };
const commode = $('#commode');
commode.innerHTML = Object.entries(TIROIRS).map(([id, t], i) => `<button class="tiroir" type="button" aria-expanded="false" data-t="${id}" style="--px:${(i * 37) % 100}%;--py:${(i * 61) % 100}%"><span>${t.nom}</span><i></i></button>`).join('');
commode.addEventListener('click', (e) => {
  const b = e.target.closest('.tiroir');
  if (!b) return;
  const ouvert = b.getAttribute('aria-expanded') === 'true';
  $$('.tiroir', commode).forEach((x) => x.setAttribute('aria-expanded', 'false'));
  $('.contenu', commode)?.remove();
  if (!ouvert) {
    b.setAttribute('aria-expanded', 'true');
    const tous = $$('.tiroir', commode);
    const colonnes = getComputedStyle(commode).gridTemplateColumns.split(' ').length;
    const i = tous.indexOf(b);
    const dernier = tous[Math.min(tous.length - 1, Math.floor(i / colonnes) * colonnes + colonnes - 1)];
    const t = TIROIRS[b.dataset.t];
    const img = IMAGES[b.dataset.t];
    const c = document.createElement('div');
    c.className = 'contenu';
    c.innerHTML = `${img ? `<img src="img/pieces/${img}-p.webp" alt="" width="480" height="600">` : `<div class="vide">${cachet(t.nom)}</div>`}
<div><h3>À réunir</h3><ul>${documents(b.dataset.t).map((d) => `<li>${d.nom}<small>${d.aide}</small></li>`).join('')}</ul></div>
<div><h3>À photographier</h3><ul>${t.vues.map((v) => `<li>${v}</li>`).join('')}</ul></div>`;
    dernier.after(c);
  }
  window.ScrollTrigger?.refresh();
});

/* ─── Le voile : on maintient, il se lève ─── */
const drap = $('#drap');
{
  let r = 0, vise = 0, boucle = 0;
  const tourne = () => {
    r += (vise - r) * (vise > r ? 0.07 : 0.16);
    drap.style.setProperty('--r', `${r.toFixed(1)}px`);
    boucle = Math.abs(vise - r) > 0.5 ? requestAnimationFrame(tourne) : 0;
  };
  const leve = (oui, x, y) => {
    if (x !== undefined) { const b = drap.getBoundingClientRect(); drap.style.setProperty('--x', `${x - b.left}px`); drap.style.setProperty('--y', `${y - b.top}px`); }
    vise = oui ? Math.hypot(drap.clientWidth, drap.clientHeight) : 0;
    drap.setAttribute('aria-pressed', String(oui));
    if (calme) { r = vise; }
    if (!boucle) boucle = requestAnimationFrame(tourne);
  };
  drap.addEventListener('pointerdown', (e) => leve(true, e.clientX, e.clientY));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => drap.addEventListener(n, () => leve(false)));
  drap.addEventListener('contextmenu', (e) => e.preventDefault());
  drap.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); leve(drap.getAttribute('aria-pressed') !== 'true'); } });
}

/* ─── En-tête ─── */
const tete = $('#tete');
const pose = () => tete.classList.toggle('pose', scrollY > $('#huis').offsetHeight - innerHeight * 1.05);
addEventListener('scroll', pose, { passive: true });
pose();

/* ─── Animations au défilement ─── */
const indice = (n) => {
  const acquis = docsSac.slice(0, n).map((d) => d.id);
  const i = indiceProvenance('sacs', acquis);
  $('#indice-n').textContent = i.indice;
  $('#indice-m').textContent = i.mention;
};

if (window.gsap && window.ScrollTrigger && !calme) {
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  // Le sceau se grave au chargement
  $$('.porte .gravure path').forEach((p) => {
    const l = p.getTotalLength();
    gsap.fromTo(p, { strokeDasharray: l, strokeDashoffset: l }, { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut', onComplete: () => gsap.set(p, { clearProps: 'all' }) });
  });
  gsap.from('.porte .perles circle', { opacity: 0, duration: 0.5, stagger: 0.006, delay: 0.5 });
  gsap.from('.seuil > *', { opacity: 0, y: 18, duration: 1.1, stagger: 0.14, delay: 0.7, ease: 'power3.out' });

  // Les portes
  gsap.set('.dedans > *', { opacity: 0, y: 50 });
  gsap.set('.interieur', { scale: 1.16, filter: 'brightness(.35)' });
  gsap.timeline({ scrollTrigger: { trigger: '#huis', start: 'top top', end: 'bottom bottom', scrub: 0.7 }, defaults: { ease: 'none' } })
    .to('.pousser', { opacity: 0, duration: 0.08 }, 0)
    .to('.seuil', { opacity: 0, y: -40, duration: 0.2, onUpdate() { $('.seuil').style.pointerEvents = this.progress() > 0.6 ? 'none' : ''; } }, 0.04)
    .to('.gauche', { rotateY: -104, duration: 0.62, ease: 'power1.inOut' }, 0.14)
    .to('.droite', { rotateY: 104, duration: 0.62, ease: 'power1.inOut' }, 0.14)
    .to('.interieur', { scale: 1, filter: 'brightness(1)', duration: 0.66, ease: 'power1.out' }, 0.14)
    .to('.dedans > *', { opacity: 1, y: 0, duration: 0.2, stagger: 0.06, ease: 'power2.out' }, 0.62)
    .to({}, { duration: 0.08 });

  // L'aveu : les mots s'allument
  const p = $('[data-mots]');
  p.innerHTML = p.textContent.trim().split(/\s+/).map((m) => `<span>${m}</span>`).join(' ');
  gsap.fromTo($$('span', p), { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } });

  // La boîte et ses mains ; le ticket qui s'imprime et les preuves qui se cochent.
  // Grand écran : la scène reste en place pendant qu'on défile. Téléphone : chaque partie s'anime à son passage.
  const n = docsSac.length;
  const compte = (s, debut, duree) => { const k = Math.round(gsap.utils.clamp(0, 1, (s.progress - debut) / duree) * n); if (k !== compte.vu) { compte.vu = k; indice(k); } };
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '#memoire', start: 'top top', end: 'bottom bottom', scrub: 0.6 }, defaults: { ease: 'none' } })
      .fromTo('.boite img', { scale: 1.42, xPercent: 5 }, { scale: 1, xPercent: 0, duration: 1 }, 0)
      .fromTo('.mains', { '--avance': 0 }, { '--avance': 1, duration: 0.8 }, 0.06)
      .fromTo('.mains li', { opacity: 0, x: 24 }, { opacity: 1, x: 0, duration: 0.09, stagger: 0.1 }, 0.05);
  });
  mm.add('(max-width: 860px)', () => {
    gsap.fromTo('.boite img', { scale: 1.45 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.boite', start: 'top bottom', end: 'bottom 40%', scrub: 0.5 } });
    gsap.timeline({ scrollTrigger: { trigger: '.mains', start: 'top 84%', end: 'bottom 62%', scrub: 0.5 }, defaults: { ease: 'none' } })
      .fromTo('.mains', { '--avance': 0 }, { '--avance': 1, duration: 0.8 }, 0)
      .fromTo('.mains li', { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.12, stagger: 0.1 }, 0);
  });
  mm.add('(min-width: 961px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '#dossier', start: 'top top', end: 'bottom bottom', scrub: 0.5, onUpdate: (s) => compte(s, 0.2, 0.68) }, defaults: { ease: 'none' } })
      .fromTo('.ticket', { yPercent: -92 }, { yPercent: 0, duration: 0.5, ease: 'steps(22)' }, 0)
      .fromTo('.masque', { '--cache': 0 }, { '--cache': 1, duration: 0.1, stagger: 0.05 }, 0.42)
      .fromTo('.coches path', { strokeDashoffset: 24 }, { strokeDashoffset: 0, duration: 0.05, stagger: 0.68 / n }, 0.23)
      .fromTo('.coches li', { opacity: 0.45 }, { opacity: 1, duration: 0.05, stagger: 0.68 / n }, 0.23)
      .fromTo('.i-cachet svg', { rotate: -70, opacity: 0.2 }, { rotate: 0, opacity: 1, duration: 0.7 }, 0.22)
      .to({}, { duration: 0.06 });
  });
  mm.add('(max-width: 960px)', () => {
    gsap.timeline({ scrollTrigger: { trigger: '.coches', start: 'top 80%', end: 'bottom 60%', scrub: 0.4 }, defaults: { ease: 'none' } })
      .fromTo('.coches path', { strokeDashoffset: 24 }, { strokeDashoffset: 0, duration: 0.5, stagger: 1 }, 0)
      .fromTo('.coches li', { opacity: 0.45 }, { opacity: 1, duration: 0.5, stagger: 1 }, 0);
    gsap.timeline({ scrollTrigger: { trigger: '.papier', start: 'top 82%', end: 'top 18%', scrub: 0.4, onUpdate: (s) => compte(s, 0.05, 0.85) }, defaults: { ease: 'none' } })
      .fromTo('.ticket', { yPercent: -92 }, { yPercent: 0, duration: 0.8, ease: 'steps(22)' }, 0)
      .fromTo('.masque', { '--cache': 0 }, { '--cache': 1, duration: 0.1, stagger: 0.05 }, 0.84)
      .fromTo('.i-cachet svg', { rotate: -70, opacity: 0.2 }, { rotate: 0, opacity: 1, duration: 1 }, 0);
  });
  indice(0);

  // La commode, le chemin, l'invitation
  gsap.from('.tiroir', { y: 46, opacity: 0, duration: 0.9, stagger: { each: 0.05, grid: 'auto', from: 'start' }, ease: 'power3.out', scrollTrigger: { trigger: '#commode', start: 'top 82%' }, clearProps: 'transform,opacity' });
  gsap.fromTo('.ligne .trace', { strokeDasharray: '1200', strokeDashoffset: 1200 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.ligne', start: 'top 82%', end: 'top 34%', scrub: 0.4 } });
  gsap.from('.ligne li', { opacity: 0, y: 26, stagger: 0.12, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.ligne', start: 'top 78%' } });
  gsap.fromTo('.invitation', { rotateX: 38, y: 90, opacity: 0.2 }, { rotateX: 0, y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.pli', start: 'top 96%', end: 'top 34%', scrub: 0.6 } });

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
} else {
  // Sans animation : portes ouvertes en retrait, tout est visible
  document.documentElement.classList.add('fixe');
}
