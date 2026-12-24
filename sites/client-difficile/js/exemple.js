import { brancherRapport, rapport } from './rapport.js';
import { $, $$ } from './outils.js';
const zone = $('#rapport'), lire = (n) => fetch(`../data/exemple-${n}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(n))));
try {
  const [avant, apres] = await Promise.all([lire('avant'), lire('apres')]);
  const montrer = (v) => { zone.innerHTML = v === 'apres' ? rapport(apres, { avant }) : rapport(avant); brancherRapport(zone, v === 'apres' ? apres : avant); for (const b of $$('.bascule-rapport button')) b.setAttribute('aria-pressed', String(b.dataset.v === v)); };
  $('.bascule-rapport').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) montrer(b.dataset.v); }); montrer(location.hash === '#apres' ? 'apres' : 'avant');
} catch { zone.innerHTML = '<div class="papier"><p>Le rapport d’exemple ne s’est pas chargé. Rechargez la page.</p></div>'; }
