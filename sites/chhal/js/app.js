// Chhal : l'application. Une adresse par écran (#/prix/tomate), un état gardé dans le téléphone, des prix relus à chaque ouverture.
import * as depot from './depot.js';
import { Prix } from './prix.js';
import { reseau } from './reseau.js';
import { SIGNE, bulle, h, ic, langue, parler, t } from './ui.js';
import { WILAYAS } from './wilayas.js';
import accueil from './vues/accueil.js';
import yekfini from './vues/yekfini.js';
import { fiche, liste, proteines } from './vues/prix.js';
import { depenses, eviter, kridi, projets, reglerMois } from './vues/depenses.js';
import { promo, promos } from './vues/promos.js';
import { caddie, carburant, droits, facilite, format, image, nerbah, outils, petits, reglages } from './vues/outils.js';

const VUES = { '': accueil, yekfini, prix: liste, produit: fiche, proteines, depenses, eviter, kridi, projets, mois: reglerMois, promos, promo, outils, caddie, format, facilite, petits, carburant, nerbah, droits, image, reglages };
const FAMILLE = { produit: 'prix', proteines: 'prix', kridi: 'depenses', projets: 'depenses', eviter: 'depenses', mois: 'depenses', prix: 'prix', depenses: 'depenses', yekfini: 'yekfini', '': '' };
const c = {
  e: depot.lire(), prix: null, donnees: null, publics: [], enLigne: [], args: [], garder: () => { if (!depot.garder()) bulle(t('Ton téléphone refuse d’enregistrer (navigation privée ?)', 'هاتفك يرفض الحفظ (تصفح خاص؟)')); c.prix = c.donnees && new Prix(c.donnees, { miens: c.e.miens, publics: c.publics }); },
  zone: (id, html) => { const z = document.getElementById(id); if (z) z.innerHTML = html; }, rendre: (haut) => rendre(haut), aller: (x) => { if (location.hash === `#/${x}`) rendre(true); else location.hash = `#/${x}`; }, effacer: () => { c.e = depot.effacer(); c.garder(); }, remplacer: (x) => { c.e = depot.remplacer(x); c.garder(); parler(c.e.langue || 'fr'); },
  parler: (l) => { c.e.langue = l; c.garder(); parler(l); rendre(); }, reseau: () => rafraichir(),
};
const route = () => { const [nom, ...args] = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/'); return VUES[nom] ? { nom, args } : { nom: '', args: [] }; };
const nav = (nom) => { const ici = nom in FAMILLE ? FAMILLE[nom] : 'outils', a = (x, texte, i, classe = '') => `<a href="#/${x}" class="${classe}" ${ici === x ? 'aria-current="page"' : ''}>${i}<span>${texte}</span></a>`; return `<a class="logo" href="../" aria-label="Chhal">${`<img src="../img/${langue === 'ar' ? 'mot-ar' : 'mot'}.svg" alt="Chhal" width="160" height="40">`}</a>${a('', t('Accueil', 'الرئيسية'), ic('maison'))}${a('prix', t('Prix', 'الأسعار'), ic('etiquette'))}${a('yekfini', t('Yekfini ?', 'يكفيني؟'), `<i>${SIGNE}</i>`, 'centre')}${a('depenses', t('Dépenses', 'المصاريف'), ic('portefeuille'))}${a('outils', t('Outils', 'الأدوات'), ic('grille'))}`; };
const tete = (v, nom) => `<div class="barre">${nom && !['prix', 'yekfini', 'depenses', 'outils'].includes(nom) ? `<a class="rond" href="#/${nom === 'produit' || nom === 'proteines' ? 'prix' : ['kridi', 'projets', 'eviter', 'mois'].includes(nom) ? 'depenses' : 'outils'}" aria-label="${t('Retour', 'رجوع')}" ${langue === 'ar' ? 'style="transform:scaleX(-1)"' : ''}>${ic('retour')}</a>` : ''}<a href="#/" aria-label="Chhal"><img class="mot" src="../img/${langue === 'ar' ? 'mot-ar-clair' : 'mot-clair'}.svg" alt="Chhal" width="122" height="30"></a><span class="pousse"></span><label class="invisible" for="w">${t('Ta wilaya', 'ولايتك')}</label><select id="w" class="choix-w" data-i="wilaya"><option value="">${t('Ta wilaya', 'ولايتك')}</option>${WILAYAS.map((w) => `<option value="${w.w}" ${c.e.w === w.w ? 'selected' : ''}>${w.no ? `${w.no} ` : ''}${h(t(w.fr, w.ar))}</option>`).join('')}</select><button class="rond" data-g="langue" lang="${langue === 'ar' ? 'fr' : 'ar'}" aria-label="${langue === 'ar' ? 'Français' : 'العربية'}">${langue === 'ar' ? 'Fr' : 'ع'}</button></div>${v.tete(c)}`;
let avant = null;
export function rendre(haut = false) {
  const { nom, args } = route(), v = VUES[nom]; c.args = args; const y = scrollY; document.getElementById('nav').innerHTML = nav(nom);
  if (!c.prix) { document.getElementById('page').innerHTML = `<header class="tete papier-bleu"><h1>Chhal</h1></header><main><p role="status">${t('Lecture des prix…', 'جاري قراءة الأسعار…')}</p></main>`; return; }
  document.getElementById('page').innerHTML = `<header class="tete papier-bleu">${tete(v, nom)}</header><main id="contenu">${v.corps(c)}</main>`; document.title = `${v.titre(c)} · Chhal`; v.apres?.(c);
  const cle = `${nom}/${args.join('/')}`; if (haut || cle !== avant) { scrollTo(0, 0); if (avant !== null && cle !== avant) { const x = document.querySelector('h1'); x?.setAttribute('tabindex', '-1'); x?.focus({ preventScroll: true }); if (x) x.style.outline = 'none'; } } else scrollTo(0, y); avant = cle;
}
const vue = () => VUES[route().nom], gestes = { langue: () => c.parler(langue === 'ar' ? 'fr' : 'ar') };
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-g]'); if (!b || b.closest('dialog')) return; (vue().gestes?.[b.dataset.g] || gestes[b.dataset.g])?.(c, b, ev); });
document.addEventListener('input', (ev) => { const i = ev.target.closest('[data-i]'); if (!i || i.closest('dialog')) return; if (i.dataset.i === 'wilaya') { c.e.w = Number(i.value) || null; c.garder(); rafraichir(); return rendre(); } vue().champs?.[i.dataset.i]?.(c, i); });
document.addEventListener('submit', (ev) => { if (ev.target.closest('dialog')) return; ev.preventDefault(); vue().gestes?.[ev.target.dataset.s || 'valider']?.(c, ev.target, ev); }); addEventListener('hashchange', () => { document.querySelector('dialog')?.close(); rendre(); });
async function rafraichir() { const r = await reseau.etat(c.e.w); if (r) { c.publics = r.prix; c.enLigne = r.promos; c.garder(); rendre(); } }

parler(c.e.langue || (/^ar\b/.test(navigator.language || '') ? 'ar' : 'fr')); rendre();
// Un texte partagé depuis une autre application arrive dans l'adresse : on l'envoie dans « Coller une publication ».
const partage = new URLSearchParams(location.search); if (partage.has('texte') || partage.has('lien') || partage.has('titre')) { sessionStorage.setItem('chhal-colle', JSON.stringify({ texte: [partage.get('titre'), partage.get('texte')].filter(Boolean).join('\n').slice(0, 5000), lien: (partage.get('lien') || '').slice(0, 500) })); history.replaceState(null, '', `${location.pathname}#/promos/coller`); }
const somme = Number(partage.get('somme')); if (somme > 0) { Object.assign(c.e, { somme: Math.min(somme, 1e6), duree: Math.min(30, Math.max(1, Number(partage.get('jours')) || 5)) }); const a = Number(partage.get('a')); if (a > 0) c.e.foyer = { adultes: Math.min(12, a), enfants: Math.min(12, Number(partage.get('k')) || 0) }; c.e.plan = null; history.replaceState(null, '', `${location.pathname}#/yekfini/calcul`); }
try { const r = await fetch('../data/prix.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); c.donnees = await r.json(); c.garder(); rendre(true); rafraichir(); } catch { document.getElementById('page').innerHTML = `<header class="tete papier-bleu"><h1>Chhal</h1></header><main><div class="carte vide"><h2>${t('Les prix n’arrivent pas', 'الأسعار لم تصل')}</h2><p>${t('Vérifie ta connexion : après une première ouverture, l’application marche aussi sans internet.', 'تحقق من الاتصال: بعد أول فتح، التطبيق يعمل أيضا بدون أنترنت.')}</p><p><button class="bouton" onclick="location.reload()">${t('Réessayer', 'إعادة المحاولة')}</button></p></div></main>`; }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
