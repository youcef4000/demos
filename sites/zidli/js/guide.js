// Le guide du commerçant : les trois langues, le vrai prix d'un cadeau, et le vrai chevalet de l'application.
import { dessiner } from './affiche.js';
import { deviner, dico, langue, nombre, parler, somme } from './langues.js';
import { preparer } from './metiers.js';
import { GUIDE, PAGE } from './mots-pages.js';
import { MARQUE, PRIX } from './offres.js';
import { $, lienMessage, racine } from './outils.js';
import { choixLangue, traduire } from './page.js';

const t = dico(PAGE), f = $('#cout'), fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone, zone = /^America\//.test(fuseau) ? 'us' : /^Europe\//.test(fuseau) ? 'eu' : 'dz', { monnaie } = PRIX[zone], BORNES = { dz: [[200, 12000, 100, 800], [20, 2000, 10, 250]], eu: [[2, 150, 1, 14], [1, 40, 1, 4]], us: [[2, 150, 1, 16], [1, 40, 1, 4]] };
for (const [i, n] of ['panier', 'cout'].entries()) { const [min, max, step, value] = BORNES[zone][i]; Object.assign(f[n], { min, max, step }); f[n].value = value; }
function calculer() {
  const v = (n) => Number(f[n].value), dire = (n, x) => { f[n].nextElementSibling.textContent = x; }; for (const n of ['panier', 'cout']) dire(n, somme(v(n) * 100, monnaie)); for (const n of ['passages', 'mois']) dire(n, t('fois', { n: v(n) }));
  const part = (v('cout') / (v('panier') * v('passages'))) * 100, semaines = Math.max(1, Math.round((v('passages') / v('mois')) * 4.35)); $('#verdict').innerHTML = `<b>${t('part', { n: nombre(part) })}</b> ${t('semaines', { n: semaines })}${semaines > 9 ? ` ${t('trop.loin')}` : ''}`;
}
let tour = 0; async function chevalet() {
  const moi = ++tour, l = langue(), b = { nom: { fr: 'Café Atlas', ar: 'قهوة أطلس', en: 'Moonrise Coffee' }[l], metier: 'cafe', langue: l, ...preparer('cafe', 'DZ', l) }, c = await dessiner(b, 'face', racine(), { cadeau: b.regles.retour.cadeau, quand: t('v.quand'), scan: t('v.scan'), rien: t('v.rien') }); if (moi !== tour) return;
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('chevalet')); $('#chevalet').replaceChildren(c);
}
function tout() { traduire(GUIDE); choixLangue($('#langues'), tout); calculer(); chevalet().catch(console.error); $('#ecrire').href = lienMessage('whatsapp', MARQUE.whatsapp, t('aide')); }
f.oninput = calculer; f.onsubmit = (e) => e.preventDefault(); parler(deviner()); tout();
