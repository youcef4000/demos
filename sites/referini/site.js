// Site Référini : le fil d'essai du haut de page, et le tracé du logo en bas.
const lien = document.getElementById('lien');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const puces = [...document.querySelectorAll('.puces button')];

for (const b of puces) b.addEventListener('click', () => {
  for (const x of puces) x.setAttribute('aria-pressed', String(x === b));
  const poser = (sel, nom, detail) => { const p = lien.querySelector(sel); p.querySelector('b').textContent = nom; p.querySelector('small').textContent = detail; };
  poser('.commun', b.dataset.c, b.dataset.cd);
  poser('.cible', b.dataset.p, b.dataset.pd);
  if (calme) return;
  lien.classList.remove('nouer'); void lien.offsetWidth; lien.classList.add('nouer');
});
if (!calme) lien.classList.add('nouer');

const nom = document.getElementById('nom');
if (nom && !calme && 'IntersectionObserver' in window) {
  nom.classList.add('attend');
  new IntersectionObserver((l, o) => { if (l.some((x) => x.isIntersecting)) { nom.classList.remove('attend'); nom.classList.add('trace'); o.disconnect(); } }, { threshold: .4 }).observe(nom);
}
