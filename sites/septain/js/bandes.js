// Une bande change d'animal comme on tourne la languette d'un livre méli-mélo : la nouvelle glisse sur l'ancienne.
export const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
const nom = li => (li.className.match(/a-(\w+)/) || [])[1];
export function tourner(li, animal, retard = 0, sens = 1) {
  if (nom(li) === animal) return;
  const b = li.querySelector('.bande'), vieux = [...b.children], n = document.createElement('i');
  vieux.forEach(v => { if (!v.className) v.className = 'a-' + nom(li); });          // l'ancienne garde sa couleur pendant le passage
  n.className = 'a-' + animal; b.append(n); li.className = li.className.replace(/a-\w+/, 'a-' + animal);
  const fin = () => vieux.forEach(v => v.remove());
  if (calme || !n.animate) return fin();
  n.animate([{ transform: `translateX(${100 * sens}%)` }, { transform: 'none' }], { duration: 460, delay: retard, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }).onfinish = fin;
}
