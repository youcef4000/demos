/* Ce que toutes les pages partagent : logo, en-tête, cartes de cours, connexion, abonnement, petits messages. */
import { api, DEMO } from './api.js';
import { RUBRIQUES, NIVEAUX, LANGUES, ABOS, abo, chrono, environ, da, eur, s, nb } from './regles.js';

export const RACINE = new URL('../', import.meta.url).href;
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const $ = (q, d = document) => d.querySelector(q);
export const $$ = (q, d = document) => [...d.querySelectorAll(q)];
export const calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const teinte = (cat) => { const r = RUBRIQUES[cat] || RUBRIQUES.energie; return `--c:${r.c};--e:${r.e}`; };
export const initiale = (n) => (String(n || '?').trim()[0] || '?').toUpperCase();
export const quand = (t) => { const j = Math.floor((Date.now() - t) / 864e5), h = Math.floor((Date.now() - t) / 36e5), m = Math.floor((Date.now() - t) / 6e4); return m < 2 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : h < 24 ? `il y a ${h} h` : j < 2 ? 'hier' : j < 30 ? `il y a ${j} jours` : new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
export const leJour = (t, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(t).toLocaleDateString('fr-FR', o);

const I = {
  loupe: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>', coeur: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', croix: '<path d="M6 6l12 12M18 6 6 18"/>', coche: '<path d="m5 12 5 5 9-10"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  gauche: '<path d="M15 5l-7 7 7 7"/>', droite: '<path d="m9 5 7 7-7 7"/>', bas: '<path d="m5 9 7 7 7-7"/>', monter: '<path d="M12 20V6M6 11l6-6 6 6"/>', descendre: '<path d="M12 4v14M6 13l6 6 6-6"/>',
  cadenas: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', maison: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 11 5-3v8l-5-3"/>', camera: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.4"/>', ecran: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  livre: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>', stylo: '<path d="m4 20 1-5L16 4l4 4L9 19z"/>', bulle: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', texte: '<path d="M4 6h16M4 11h16M4 16h10"/>', poubelle: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', profil: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4 4-6 8-6s7 2 8 6"/>', courbe: '<path d="M4 19V5M4 19h16M8 15l4-5 3 3 5-7"/>', argent: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
  son: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', muet: '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>', plein: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', mini: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/>', envoyer: '<path d="M4 12h15M13 6l6 6-6 6"/>', sortir: '<path d="M14 5h5v14h-5M4 12h11M11 8l4 4-4 4"/>', drapeau: '<path d="M6 21V4h12l-3 4 3 4H6"/>', fichier: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
};
export const ic = (n, c = '') => n === 'lire' ? `<svg class="i plein ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.500-7.500z"/></svg>` : n === 'pause' ? `<svg class="i plein ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>` : `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const LOGO = '<svg viewBox="0 0 32 40" aria-hidden="true"><path class="m" d="M0 0h11.500v13H23a9 9 0 0 1 9 9v18H0z"/><path class="f" d="M14 33.500V25a4.600 4.600 0 0 1 9.200 0v8.500z"/></svg>';
export const poserLogos = () => $$('[data-logo]').forEach((x) => { x.outerHTML = LOGO; });

export const lien = (c) => `${RACINE}app/#/cours/${encodeURIComponent(c.slug)}`;
/* la carte d'un cours : image, tranche de couleur, durée ; la vidéo joue quand on s'y arrête */
export function carte(c, { avance, href = lien(c), sous } = {}) {
  const r = RUBRIQUES[c.cat];
  return `<a class="carte" style="${teinte(c.cat)}" href="${esc(href)}"><span class="vignette">${c.image ? `<img src="${esc(c.image)}" alt="" width="480" height="270" loading="lazy">` : ''}${c.boucle ? `<video muted loop playsinline preload="none" data-src="${esc(c.boucle)}"></video>` : ''}<span class="tranche"><b>${esc(r.nom)}</b></span><span class="temps">${environ(c.duree)}</span>${avance != null ? `<span class="avance"><i style="width:${Math.round(avance * 100)}%"></i></span>` : ''}</span>
  <h3>${esc(c.titre)}</h3><p class="par">${esc(c.formateur.nom)}</p><p class="meta">${sous || `${NIVEAUX[c.niveau]}, ${LANGUES[c.langue].toLowerCase()}, ${s(c.lecons, 'leçon')}`}</p></a>`;
}
/* une seule écoute pour toutes les cartes de la page */
let survol;
const jouer = (v) => { if (calme || navigator.connection?.saveData) return; const b = v.closest('.vignette'); if (!v.src) v.src = v.dataset.src; v.play().then(() => b.classList.add('joue')).catch(() => {}); };
const arreter = (v) => { v.pause(); v.closest('.vignette').classList.remove('joue'); };
document.addEventListener('pointerover', (e) => { const v = e.pointerType === 'mouse' && e.target.closest?.('.carte')?.querySelector('.vignette>video'); if (v === survol) return; if (survol) arreter(survol); survol = v || null; if (v) jouer(v); });

/* petits messages */
export function dire(t) { $('.avis-court')?.remove(); const d = document.createElement('div'); d.className = 'avis-court'; d.role = 'status'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 3600); }

/* fenêtre : rend une promesse, null si on ferme */
export function fenetre(html, brancher) {
  return new Promise((ok) => {
    const d = document.createElement('dialog'); d.innerHTML = `<div class="fenetre"><button class="rond" type="button" data-fermer aria-label="Fermer">${ic('croix')}</button>${html}</div>`; document.body.append(d);
    let v = null; const fin = (x) => { v = x; d.close(); }; d.addEventListener('close', () => { d.remove(); ok(v); }); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fermer]')) fin(null); }); d.showModal(); brancher?.(d, fin);
  });
}
export const confirmer = (titre, texte, bouton = 'Oui') => fenetre(`<h2>${esc(titre)}</h2><p>${esc(texte)}</p><p class="actions"><button class="btn" data-ok type="button">${esc(bouton)}</button><button class="lien" data-fermer type="button">Annuler</button></p>`, (d, fin) => { $('[data-ok]', d).onclick = () => fin(true); });

/* se connecter. En démonstration, un prénom suffit et rien ne quitte le navigateur. */
export async function connexion(pourquoi = 'Entre dans Batima') {
  const m = await api.moi(); if (m) return m;
  if (DEMO) await fenetre(`<h2>${esc(pourquoi)}</h2><form class="champ" novalidate><label class="champ"><span>Ton prénom</span><input name="p" autocomplete="given-name" maxlength="40" required></label><p class="erreur" hidden>Écris ton prénom.</p><button class="btn">Continuer</button><small>C’est une démonstration : pas de mot de passe, et ton prénom reste dans ce navigateur.</small></form>`, (d, fin) => { $('form', d).onsubmit = async (e) => { e.preventDefault(); const p = e.target.p.value.trim(); if (!p) { $('.erreur', d).hidden = false; e.target.p.focus(); return; } await api.entrer({ prenom: p }); fin(true); }; });
  else await fenetre(`<h2>${esc(pourquoi)}</h2><form class="champ" novalidate><div data-un class="champ"><label class="champ"><span>Ton prénom</span><input name="p" autocomplete="given-name" maxlength="40"></label><label class="champ"><span>Ton adresse e-mail</span><input name="c" type="email" autocomplete="email" required></label></div><label class="champ" data-deux hidden><span>Le code reçu par e-mail</span><input name="k" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><p class="erreur" role="alert"></p><button class="btn">Recevoir mon code</button><small>Pas de mot de passe : on t’envoie un code à six chiffres.</small></form>`, (d, fin) => { const f = $('form', d), er = $('.erreur', d); let etape = 1; f.onsubmit = async (e) => { e.preventDefault(); er.textContent = ''; try { if (etape === 1) { await api.demanderCode(f.c.value); etape = 2; $('[data-un]', d).hidden = true; $('[data-deux]', d).hidden = false; $('.btn', d).textContent = 'Entrer'; f.k.focus(); } else { await api.entrer({ courriel: f.c.value, code: f.k.value, prenom: f.p.value }); fin(true); } } catch (x) { er.textContent = x.message; } }; });
  const n = await api.moi(); if (n) dispatchEvent(new CustomEvent('batima:compte')); return n;
}

/* l'abonnement : un seul contenu, trois durées */
let devise = (() => { try { return localStorage.getItem('batima-devise') || 'da'; } catch { return 'da'; } })();
export const prix = (a, d = devise) => d === 'da' ? da(a.da) : eur(a.eur);
export const parMois = (a, d = devise) => d === 'da' ? da(a.da / a.duree) : eur(a.eur / a.duree);
export function tarifs(el, { bouton = 'M’abonner' } = {}) {
  let choix = 'an';
  const peindre = () => { const a = abo(choix); el.innerHTML = `<div class="tarif-haut"><div class="bascule" role="group" aria-label="Monnaie"><button type="button" data-devise="da" aria-pressed="${devise === 'da'}">Dinars</button><button type="button" data-devise="eur" aria-pressed="${devise === 'eur'}">Euros</button></div></div>
  <div class="durees" role="radiogroup" aria-label="Durée">${ABOS.map((x) => `<button type="button" role="radio" aria-checked="${x.id === choix}" data-duree="${x.id}"><b>${x.nom}</b><span>${prix(x)}</span><small>${x.duree > 1 ? `${parMois(x)} par mois` : 'pour essayer'}</small></button>`).join('')}</div>
  <p class="actions"><button class="btn c" type="button" data-payer>${esc(bouton)} : ${prix(a)}</button></p><p class="tarif-note">Tu paies une fois, pour ${a.duree > 1 ? `${nb(a.duree)} mois` : 'un mois'}. Rien ne se renouvelle tout seul. Remboursé pendant 7 jours.</p>`; };
  el.addEventListener('click', async (e) => {
    const dv = e.target.closest('[data-devise]')?.dataset.devise, du = e.target.closest('[data-duree]')?.dataset.duree;
    if (dv) { devise = dv; try { localStorage.setItem('batima-devise', dv); } catch {} peindre(); $(`[data-devise=${dv}]`, el).focus(); } if (du) { choix = du; peindre(); $(`[data-duree=${du}]`, el).focus(); }
    if (e.target.closest('[data-payer]')) { const m = await connexion('Crée ton compte pour t’abonner'); if (!m) return; try { if (DEMO) { const ok = await fenetre(`<h2>Paiement de démonstration</h2><p>Ici, le vrai site ouvre Chargily (carte Edahabia ou CIB) ou Stripe (carte internationale). Dans cette démonstration, rien n’est payé et aucune carte n’est demandée.</p><p class="actions"><button class="btn" data-ok type="button">Simuler le paiement de ${prix(abo(choix))}</button></p>`, (d, fin) => { $('[data-ok]', d).onclick = () => fin(true); }); if (!ok) return; } const r = await api.abonner(choix, devise); if (r.url) return location.assign(r.url); dire('Tu es abonné. Tous les cours sont ouverts.'); dispatchEvent(new CustomEvent('batima:compte')); el.dispatchEvent(new CustomEvent('paye', { bubbles: true })); } catch (x) { dire(x.message); } }
  });
  el.addEventListener('keydown', (e) => { const i = ABOS.findIndex((a) => a.id === choix), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d && e.target.closest('[data-duree]')) { e.preventDefault(); choix = ABOS[(i + d + 3) % 3].id; peindre(); $(`[data-duree=${choix}]`, el).focus(); } });
  peindre();
}
export const proposerAbo = (titre = 'Cette leçon est dans l’abonnement') => fenetre(`<h2>${esc(titre)}</h2><p>Un seul abonnement ouvre tous les cours, dans toutes les catégories. La moitié revient aux formateurs que tu regardes.</p><div data-tarifs></div>`, (d, fin) => { const t = $('[data-tarifs]', d); tarifs(t); t.addEventListener('paye', () => fin(true)); });

/* barre de démonstration : passer d'un rôle à l'autre */
export function barreDemo(role) {
  if (!DEMO || new URLSearchParams(location.search).has('sansbarre')) return;
  const n = document.createElement('nav'); n.className = 'demo'; n.setAttribute('aria-label', 'Visiter la démonstration comme');
  n.innerHTML = `<span>Démonstration<em>, visite en tant que</em></span>${[['apprendre', 'Élève', 'app/#/mes-cours'], ['enseigner', 'Formateur', 'studio/'], ['equipe', 'Équipe', 'admin/']].map(([r, t, h]) => `<a href="${RACINE}${h}" ${r === role ? 'aria-current="page"' : ''}>${t}</a>`).join('')}`;
  document.body.prepend(n);
}
export { chrono, environ, da, eur, s, nb };
