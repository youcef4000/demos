// Réglages communs : offres, liens de paiement, mesure d'audience (après accord), bandeau de saison.
export const REGLAGES = {
  pixel: '1130563756403307',
  offres: {
    affiche: { prix: 12.9, lien: 'https://buy.stripe.com/5kQdRagCP8qTdhD4S2bEA04' },
    complet: { prix: 19, lien: 'https://buy.stripe.com/4gMeVe72f0YrfpLgAKbEA05' }
  },
  whatsapp: '213558678038'
};
// Pages d'accueil : langue de la page. Pages de l'application (data-app) : ?lang=, sinon le dernier choix, sinon la langue du téléphone.
const racineHtml = document.documentElement;
function langue() { const q = new URLSearchParams(location.search).get('lang'); let m = null; try { m = localStorage.getItem('cnl.langue'); } catch (e) { /* stockage bloqué */ } const l = racineHtml.dataset.app == null ? racineHtml.lang : q || m || (/^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en'); return l === 'en' ? 'en' : 'fr'; }
export const lang = langue(); racineHtml.lang = lang; try { localStorage.setItem('cnl.langue', lang); } catch (e) { /* stockage bloqué */ }
export const racine = document.documentElement.dataset.racine || './';
export const doux = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, e = document) => e.querySelector(s);
export const $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const prix = n => lang === 'en' ? '€' + n.toFixed(2).replace('.00', '') : n.toFixed(2).replace('.00', '').replace('.', ',') + ' €';
export const memoire = {
  lis(k) { try { return JSON.parse(localStorage.getItem('cnl.' + k)); } catch (e) { return null; } },
  ecris(k, v) { try { localStorage.setItem('cnl.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
export const appIntegree = /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp/i.test(navigator.userAgent);

export const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function dateVide(i) { if (!ios) return; const f = () => i.classList.toggle('vide', !i.value); i.dataset.ph = lang === 'en' ? 'dd / mm / yyyy' : 'jj / mm / aaaa'; i.addEventListener('input', f); i.addEventListener('change', f); f(); } // iPhone n'affiche rien dans une date vide

// Mesure d'audience Meta : en Europe, rien n'est chargé avant un « oui » ; refuser prend un seul clic.
let pret = false; const attente = [];
function chargerPixel() {
  if (pret) return; pret = true;
  /* eslint-disable */ !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', REGLAGES.pixel); window.fbq('track', 'PageView'); attente.splice(0).forEach(a => window.fbq(...a));
}
export function mesure(nom, donnees, id) { const a = ['track', nom, donnees || {}]; if (id) a.push({ eventID: id }); if (pret) window.fbq(...a); else if (attente.length < 20) attente.push(a); }
export function consentement() {
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') return;
  const c = memoire.lis('mesure'), eu = /^(Europe|Atlantic|Arctic)\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris');
  if (c === 1 || (c === null && !eu)) return chargerPixel(); if (c === 0) return;
  const b = document.createElement('div'); b.className = 'accord'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', lang === 'en' ? 'Cookies' : 'Cookies');
  b.innerHTML = lang === 'en' ? '<p>May we measure which ads bring visitors (Meta pixel)? The site works the same either way.</p><div><button data-v="0">No</button><button data-v="1">Yes</button></div>' : '<p>On peut mesurer quelles annonces amènent des visiteurs (pixel Meta) ? Le site marche pareil dans les deux cas.</p><div><button data-v="0">Non</button><button data-v="1">Oui</button></div>';
  b.addEventListener('click', e => { const v = e.target.dataset && e.target.dataset.v; if (v == null) return; memoire.ecris('mesure', +v); b.remove(); if (+v) chargerPixel(); }); document.body.append(b);
}

// Bandeau de saison : il change tout seul avec la date.
export function saison(maintenant = new Date()) {
  const a = maintenant.getFullYear(), j = new Date(a, maintenant.getMonth(), maintenant.getDate()), en = lang === 'en';
  const J = (m, d, an = a) => Math.round((new Date(an, m - 1, d) - j) / 864e5);
  const nieme = (m, n) => { const d = new Date(a, m - 1, 1); d.setDate(1 + (7 - d.getDay()) % 7 + 7 * (n - 1)); return d.getDate(); };
  const der = m => { const d = new Date(a, m, 0); d.setDate(d.getDate() - d.getDay()); return d.getDate(); };
  const n = x => x === 0 ? (en ? 'today' : "c'est aujourd'hui") : x === 1 ? (en ? 'tomorrow' : "c'est demain") : en ? `in ${x} days` : `dans ${x} jours`;
  const noel = J(12, 25); if (noel >= 0 && noel <= 24) return en ? `Christmas is ${n(noel)}. Ready in 3 minutes, nothing to ship.` : `Noël, ${n(noel)}. Prêt en 3 minutes, rien à livrer.`;
  if (noel < 0 || (maintenant.getMonth() === 0 && maintenant.getDate() < 7)) return en ? 'A late gift? Ready in 3 minutes, nothing to ship.' : 'Un cadeau en retard ? Prêt en 3 minutes, rien à livrer.';
  const f = en ? [["Valentine's Day", J(2, 14)], ["Mother's Day", J(5, nieme(5, 2))], ["Father's Day", J(6, nieme(6, 3))]] : [['La Saint-Valentin', J(2, 14)], ['La fête des mères', J(5, der(5))], ['La fête des pères', J(6, nieme(6, 3))]];
  for (const [nom, x] of f) if (x >= 0 && x <= 38) return en ? `${nom} is ${n(x)}. Ready in 3 minutes, nothing to ship.` : `${nom}, ${n(x)}. Prêt en 3 minutes, rien à livrer.`;
  return en ? 'Ready in 3 minutes, nothing to ship.' : 'Prêt en 3 minutes, rien à livrer.';
}
