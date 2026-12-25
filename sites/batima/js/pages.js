/* Pages de texte : logo, barre de démonstration, simulateur, recherche dans l'aide, impression. */
import { $, $$, poserLogos, barreDemo, calme } from './ui.js';
import { simulateur } from './simulateur.js';
poserLogos(); barreDemo(''); simulateur();
$('#imprimer')?.addEventListener('click', () => print());
const v = $('.ens-hero video'); if (v && calme) { v.removeAttribute('autoplay'); v.pause(); }
const q = $('#cherche'), nu = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
q?.addEventListener('input', () => {
  const m = nu(q.value).split(/\s+/).filter((x) => x.length > 1); let n = 0;
  for (const d of $$('.aide details')) { const ok = m.every((x) => nu(d.textContent).includes(x)); d.classList.toggle('hors', !ok); d.open = ok && m.length > 0 && q.value.length > 3; n += ok; }
  for (const s of $$('.aide')) s.classList.toggle('hors', !$('details:not(.hors)', s));
  $('#trouve').textContent = !m.length ? '' : n ? `${n} réponse${n > 1 ? 's' : ''}` : 'Rien là-dessus. Écris-nous, plus bas.';
});
