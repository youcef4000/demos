// Une page écrite en français, qui se lit sans JavaScript. L'arabe et l'anglais viennent d'un dictionnaire [arabe, anglais], repérés par data-m.
import { langue, LANGUES, parler, retenir } from './langues.js';
import { $$ } from './outils.js';

const FR = new Map($$('[data-m]').map((e) => [e, e.textContent]));
export function traduire(D) { for (const [e, fr] of FR) e.textContent = langue() === 'fr' ? fr : D[e.dataset.m][langue() === 'ar' ? 0 : 1]; }
export function choixLangue(zone, apres) {
  zone.innerHTML = Object.keys(LANGUES).map((l) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}" aria-label="${LANGUES[l]}">${l === 'ar' ? 'ع' : l.toUpperCase()}</button>`).join('');
  for (const b of $$('[data-langue]', zone)) b.onclick = () => { parler(b.dataset.langue); retenir(b.dataset.langue); apres(); };
}
