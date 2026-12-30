// Après le paiement : Stripe renvoie ici avec le code dans l'adresse (#k=…). On vérifie, on débloque, on explique.
import { activer, aVie, monCode } from '../app/js/acces.js';

const $ = (id) => document.getElementById(id);
function montrer() {
  const ok = aVie();
  $('ouvert').hidden = !ok;
  $('ferme').hidden = ok;
  if (ok) $('code').textContent = monCode();
}
async function depuisAdresse() {
  if (location.hash.includes('k=')) {
    const ok = await activer(location.hash);
    if (!ok && !aVie()) $('erreur').hidden = false;
  }
  montrer();
}
$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('erreur').hidden = await activer($('saisie').value);
  if (aVie()) { montrer(); scrollTo(0, 0); }
});
$('copier').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(monCode()); $('copier').textContent = 'Copié'; }
  catch { getSelection().selectAllChildren($('code')); $('copier').textContent = 'Sélectionné'; }
});
window.addEventListener('hashchange', depuisAdresse);
depuisAdresse();
