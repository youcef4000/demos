// La page d'accueil : la rue, les trois langues, les recettes par métier, le calcul du prix.
import { apercu } from './app/apercu.js';
import { API } from './config.js';
import { ico } from './icones.js';
import { deviner, dico, langue, LANGUES, mot, nombre, parler, retenir, somme } from './langues.js';
import { METIERS, preparer } from './metiers.js';
import { SITE, VIVANT } from './mots-site.js';
import { MARQUE, PRIX } from './offres.js';
import { $, $$, html, lienMessage } from './outils.js';
import { facade, magasin, rue } from './rue.js';
import { embleme, styleDe } from './theme.js';

const t = dico(VIVANT), FR = new Map($$('[data-m]').map((e) => [e, e.textContent])), f = $('#moi'), PAYS_DE = { dz: 'DZ', eu: 'FR', us: 'US' };
const fuseau = Intl.DateTimeFormat().resolvedOptions().timeZone; let zone = /^America\//.test(fuseau) ? 'us' : /^Europe\//.test(fuseau) ? 'eu' : 'dz', metier = 'cafe', choisi = 'resto', laRue = null;
const noms = () => ({ a: { fr: 'Karima', ar: 'كريمة', en: 'Karima' }[langue()], b: { fr: 'Rafik', ar: 'رفيق', en: 'Rafik' }[langue()], c: { fr: 'Nadia', ar: 'نادية', en: 'Nadia' }[langue()] }), nom = () => f.nom.value.trim() || t('placeholder');
const boutique = (m = metier, n = nom()) => ({ nom: n, metier: m, langue: langue(), ...preparer(m, PAYS_DE[zone], langue()) });

function textes() {
  for (const [e, fr] of FR) { const x = SITE[e.dataset.m]; e.textContent = langue() === 'fr' ? fr : x[langue() === 'ar' ? 0 : 1]; } document.title = t('titre'); f.nom.placeholder = t('placeholder');
  $('#langues').innerHTML = Object.keys(LANGUES).map((l) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}" aria-label="${LANGUES[l]}">${l === 'ar' ? 'ع' : l.toUpperCase()}</button>`).join(''); for (const b of $$('[data-langue]')) b.onclick = () => { parler(b.dataset.langue); retenir(b.dataset.langue); tout(); };
  f.metier.innerHTML = Object.entries(METIERS).map(([k, m]) => `<option value="${k}"${k === metier ? ' selected' : ''}>${mot(m.noms)}</option>`).join(''); for (const a of [$('#ecrire'), $('#ecrire2')]) a.href = lienMessage('whatsapp', MARQUE.whatsapp, t('aide')); for (const a of $$('a[href^="app/"], a[href^="essai/"]')) a.href = `${a.getAttribute('href').split('?')[0]}?l=${langue()}`;
}
// de vrais morceaux de l'application, au nom du magasin écrit en haut
function pieces() {
  const b = boutique(), n = noms(), r = b.regles, w = magasin(metier === 'coiffure' ? 'patisserie' : 'coiffure', { fr: 'Salon Rif', ar: 'صالون الريف', en: 'Fade & Co.' }[langue()], langue()), cadeau = (haut, quoi, bas = '') => `<div class="bon" style="${styleDe(b.theme)}">${ico('gift')}<span><small>${haut}</small><b>${html(quoi)}</b>${bas ? `<small>${bas}</small>` : ''}</span></div>`; if (metier === 'coiffure') w.nom = { fr: 'Pâtisserie Zohra', ar: 'حلويات زهرة', en: 'Corner Crumb' }[langue()];
  const P = { carte: apercu(b), retour: `${cadeau(t('piece.prochaine'), r.retour.cadeau, t('piece.demain'))}<div class="conseil"><span class="signe">${ico('bell')}</span><h3>${t('piece.loin', n)}</h3><p>${t('piece.loin.t')}</p><span class="bouton nuit" aria-hidden="true">${ico('whatsapp-logo')}${t('piece.ecrire')}</span></div>`,
    ami: `<div class="offre-ami" style="${styleDe(b.theme)}"><p>${t('piece.offre', n)}</p><strong>${html(r.ami.cadeau)}</strong></div>${cadeau(t('piece.merci', n), r.ami.merci)}`, voisin: `<div class="apercu cote" style="${styleDe(w.theme)}"><div class="banne"></div><div class="fond"><p>${t('piece.cote')}</p><div class="quiest">${embleme(w)}<b>${html(w.nom)}</b></div><strong>${html(preparer(w.metier, 'DZ', langue()).regles.voisin.cadeau)}</strong><span class="bouton magasin" aria-hidden="true">${t('piece.prendre')}</span></div></div>` };
  for (const e of $$('[data-piece]')) e.innerHTML = P[e.dataset.piece];
}
function metiers() {
  const z = $('#enfilade'); z.innerHTML = Object.keys(METIERS).map((k) => `<button type="button" data-metier="${k}" aria-pressed="${k === choisi}">${facade({ nom: mot(METIERS[k].noms).split(/[,،]/)[0], metier: k, theme: preparer(k, 'DZ', langue()).theme })}</button>`).join('');
  for (const b of $$('[data-metier]', z)) b.onclick = () => { choisi = b.dataset.metier; for (const x of $$('[data-metier]', z)) x.setAttribute('aria-pressed', x === b); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); recette(); }; recette();
}
function recette() {
  const b = boutique(choisi, mot(METIERS[choisi].noms).split(/[,،]/)[0]), r = b.regles, l = (h, x, p = '') => `<div><dt>${h}</dt><dd>${html(x)}</dd>${p ? `<p>${p}</p>` : ''}</div>`;
  $('#recette').innerHTML = `<dl>${l(t('rec.carte'), r.cadeau, t(`rec.${r.mode}`, { n: r.objectif, a: r.avance }))}${l(t('rec.retour'), r.retour.cadeau, t('rec.jours', { n: r.retour.jours }))}${l(t('rec.ami'), r.ami.cadeau, t('rec.merci', { x: html(r.ami.merci) }))}${l(t('rec.voisin'), r.voisin.cadeau)}</dl><a class="bouton" href="app/?${new URLSearchParams({ ...(API ? {} : { nom: b.nom }), metier: choisi, pays: PAYS_DE[zone], l: langue() })}">${t(API ? 'rec.creer' : 'rec.essayer')}</a>`;
}
const BORNES = { dz: [200, 12000, 100, 800], eu: [2, 150, 1, 14], us: [2, 150, 1, 16] };
function prix(neuf = false) {
  const p = PRIX[zone], dire = (n) => somme(n * 100, p.monnaie), c = $('#calcul'); $('#zones').innerHTML = Object.keys(PRIX).map((z) => `<button type="button" data-zone="${z}" aria-pressed="${z === zone}">${t(`pays.${z}`)}</button>`).join(''); for (const b of $$('[data-zone]')) b.onclick = () => { zone = b.dataset.zone; prix(true); pieces(); recette(); };
  $('#mois').textContent = t('mois', { x: dire(p.mois) }); $('#an').textContent = t('an', { x: dire(p.an) }); if (neuf) { const [min, max, step, value] = BORNES[zone]; Object.assign(c.panier, { min, max, step }); c.panier.value = value; }
  const calculer = () => { const n = Math.ceil(p.mois / (c.panier.value * (c.marge.value / 100))); $('#o-panier').textContent = dire(Number(c.panier.value)); $('#o-marge').textContent = `${c.marge.value} %`; $('#verdict').innerHTML = `<b>${t('verdict', { n: nombre(n) })}</b> ${n < 26 ? t('verdict.jour') : t('verdict.jours', { n: nombre(Math.round((n / 26) * 10) / 10) })}`; }; c.oninput = calculer; c.onsubmit = (e) => e.preventDefault(); calculer();
}
function tout() { textes(); laRue?.fin(); laRue = rue($('#rue'), { t, langue: langue(), noms }); laRue.poser(magasin(metier, nom(), langue())); laRue.demarrer(); pieces(); metiers(); prix(true); }
for (const e of $$('[data-foule]')) { const n = Number(e.dataset.foule); e.innerHTML = Array.from({ length: 100 }, (_, i) => `<i${i < n ? ' class="oui"' : ''}></i>`).join(''); }
f.nom.oninput = () => { laRue.poser(magasin(metier, nom(), langue())); pieces(); }; f.metier.onchange = () => { metier = f.metier.value; laRue.poser(magasin(metier, nom(), langue())); pieces(); };
f.onsubmit = (e) => { e.preventDefault(); location.href = `app/?${new URLSearchParams({ nom: nom(), metier, pays: PAYS_DE[zone], l: langue() })}`; };
parler(deviner()); tout();
