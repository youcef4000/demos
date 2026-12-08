// Suivi des campagnes sur les pages publiques (landing et /ia/), sans dépendance :
// - événements du pixel Meta (le pixel lui-même et son PageView viennent de /meta-pixel.js, servi par le serveur
//   à partir de META_PIXEL_ID ; sans ID, window.fbq n'existe pas et rien n'est envoyé) ;
// - ?plan=creative|ia|sites|pack2|pack3 : la formule à présélectionner dans le formulaire ;
// - utm_source, utm_campaign, utm_content : lus à l'arrivée, gardés pendant la session (onglet), envoyés avec la demande ;
// - identifiants Meta (cookies _fbp / _fbc du pixel, fbclid de l'adresse d'arrivée) envoyés avec la demande : le serveur
//   renvoie le même Lead à l'API Conversions de Meta (server/plateforme.js, metaSend), avec le même event_id.
import { OFFRES } from '../../data/offres.js';
import { DEV_OPEN } from '../../data/sites-apps.js';
// Nom de la formule dans les événements Meta (le même que celui envoyé par le serveur à l'API Conversions)
import { NOMS_META as NOMS } from '../../data/formules.js';
import { api } from './api.js';

// Stockage du navigateur : peut être bloqué (navigation privée, réglages) ; la page marche sans
const store = (kind) => ({
  get(k) {
    try {
      return window[kind].getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v == null) window[kind].removeItem(k);
      else window[kind].setItem(k, v);
    } catch {}
  },
});
const LS = store('localStorage');
const SS = store('sessionStorage');

const fbq = (...args) => {
  try {
    if (typeof window.fbq === 'function') {
      window.fbq(...args);
      return true;
    }
  } catch {}
  return false;
};

/* ------------------------------------------------------------------ */
/* Formule : ?plan= et noms envoyés à Meta                             */
/* ------------------------------------------------------------------ */

// Valeurs de ?plan= → offre du formulaire (creative, ia, dev, both, all)
// Sites & Apps pas encore ouverte (data/sites-apps.js) : ?plan=sites ne présélectionne rien, pack3 = Pack complet (Créative + IA)
const PLANS = DEV_OPEN ? { creative: 'creative', ia: 'ia', sites: 'dev', pack2: 'both', pack3: 'all' } : { creative: 'creative', ia: 'ia', pack2: 'both', pack3: 'both' };

/** Offre demandée par ?plan= (null si absent ou inconnu : aucune présélection). */
export function planFromUrl() {
  try {
    return PLANS[String(new URLSearchParams(location.search).get('plan') || '').trim().toLowerCase()] || null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* UTM : gardés pendant la session                                     */
/* ------------------------------------------------------------------ */

const UTM_KEY = 'hooked-academy:utm';
const UTM_FIELDS = ['utm_source', 'utm_campaign', 'utm_content'];
const clip = (v) => String(v ?? '').trim().slice(0, 150);

// À l'arrivée : une URL avec des UTM remplace ceux de la session ; sans UTM, on garde ceux déjà vus.
(function captureUtm() {
  try {
    const q = new URLSearchParams(location.search);
    if (!UTM_FIELDS.some((k) => q.get(k))) return;
    sessionStorage.setItem(UTM_KEY, JSON.stringify(Object.fromEntries(UTM_FIELDS.map((k) => [k, clip(q.get(k))]))));
  } catch {}
})();

/** UTM de la session : { utm_source, utm_campaign, utm_content } (chaînes vides si aucun). */
export function utm() {
  let v = {};
  try {
    v = JSON.parse(sessionStorage.getItem(UTM_KEY) || '{}') || {};
  } catch {}
  return Object.fromEntries(UTM_FIELDS.map((k) => [k, clip(v[k])]));
}

/* ------------------------------------------------------------------ */
/* Identifiants Meta (API Conversions)                                 */
/* ------------------------------------------------------------------ */

const FBCLID_KEY = 'hooked-academy:fbclid';
// À l'arrivée par une publicité (?fbclid=…) : le clic et son heure, gardés pendant la session (l'adresse peut changer)
(function captureFbclid() {
  try {
    const id = new URLSearchParams(location.search).get('fbclid');
    if (id && /^[A-Za-z0-9_.-]{1,500}$/.test(id)) sessionStorage.setItem(FBCLID_KEY, JSON.stringify({ id, t: Date.now() }));
  } catch {}
})();

const cookie = (k) => {
  try {
    const m = document.cookie.match(new RegExp(`(?:^|;\\s*)${k}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : '';
  } catch {
    return '';
  }
};

/**
 * Envoyés avec la demande d'inscription : fbp (cookie _fbp), fbc (cookie _fbc, sinon le fbclid de l'arrivée au format
 * fb.1.<heure>.<fbclid>) et l'adresse de la page. Vides si le pixel n'est pas chargé ou les cookies sont bloqués.
 */
export function metaIds() {
  let fbc = cookie('_fbc');
  if (!fbc) {
    try {
      const c = JSON.parse(sessionStorage.getItem(FBCLID_KEY) || 'null');
      if (c?.id && Number.isFinite(c.t)) fbc = `fb.1.${c.t}.${c.id}`;
    } catch {}
  }
  let page = '';
  try {
    page = location.href.split('#')[0];
  } catch {}
  return { fbp: cookie('_fbp').slice(0, 600), fbc: fbc.slice(0, 600), source_url: page.slice(0, 1000) };
}

/* ------------------------------------------------------------------ */
/* Événements Meta                                                     */
/* ------------------------------------------------------------------ */

/**
 * Lead : inscription qualifiée, à appeler seulement après une réponse OK du serveur. Une seule fois par page.
 * eventID : celui que le serveur a envoyé à l'API Conversions avec le même Lead (Meta ne le compte qu'une fois).
 */
let leadSent = false;
export function trackLead(offre, eventID) {
  if (leadSent) return;
  leadSent = true;
  const id = OFFRES[offre] ? offre : 'all';
  const params = { content_name: NOMS[id], value: OFFRES[id], currency: 'DZD' };
  if (eventID) fbq('track', 'Lead', params, { eventID: String(eventID) });
  else fbq('track', 'Lead', params);
}

/** LeadNonQualifie : à la place de Lead, pour une inscription non qualifiée bien enregistrée. Une seule fois par page. */
export function trackLeadNonQualifie() {
  if (leadSent) return;
  leadSent = true;
  fbq('trackCustom', 'LeadNonQualifie');
}

/** QuizStart : la question 1 du questionnaire s'affiche (assets/js/quiz.js). Une seule fois par page. */
let quizSent = false;
export function trackQuizStart() {
  if (quizSent) return;
  quizSent = true;
  fbq('trackCustom', 'QuizStart');
}

let contactSent = false;
/** Contact : la personne ouvre WhatsApp pour confirmer son inscription (bouton ou ouverture automatique), une fois par page. */
export function trackContact(offre) {
  if (contactSent) return;
  contactSent = true;
  const id = OFFRES[offre] ? offre : 'all';
  fbq('track', 'Contact', { content_name: NOMS[id] });
}

const seen = new Set();
/** ViewContent : une fois par contenu et par page (la leçon démo, le compte démo). */
export function trackView(name) {
  if (seen.has(name)) return false;
  seen.add(name);
  return fbq('track', 'ViewContent', { content_name: name });
}

/**
 * ViewContent à l'ouverture d'une leçon démo ou du compte démo.
 * - lien vers le compte démo (app/?demo=1) : l'événement part, puis la page change (léger délai pour qu'il arrive) ;
 * - `lesson` : sélecteur des boutons qui ouvrent la leçon démo de la page (ex. « Voir une leçon », lecture).
 */
export function watchDemo({ lesson = '' } = {}) {
  document.addEventListener(
    'click',
    (e) => {
      const el = e.target.closest?.(`a[href*="demo=1"]${lesson ? `, ${lesson}` : ''}`);
      if (!el) return;
      const demo = el.matches('a[href*="demo=1"]');
      const sent = trackView(demo ? 'Compte démo' : 'Leçon démo');
      // Nouvel onglet, clic avec modificateur, ou pixel absent : la navigation suit son cours
      if (!demo || !sent || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || el.target === '_blank') return;
      e.preventDefault();
      setTimeout(() => location.assign(el.href), 300);
    },
    true,
  );
}

/* ------------------------------------------------------------------ */
/* Test A/B des landings : visiteurs, équipe, variante                 */
/* ------------------------------------------------------------------ */

/**
 * Équipe : ses visites ne comptent pas. Le marqueur est posé par la connexion à admin/ ou par ?equipe=1 sur une
 * landing (?equipe=0 le retire).
 */
export function isTeam() {
  const q = new URLSearchParams(location.search).get('equipe');
  if (q === '1') LS.set('ha-equipe', '1');
  if (q === '0') LS.set('ha-equipe', null);
  return LS.get('ha-equipe') === '1';
}
export const markTeam = () => LS.set('ha-equipe', '1');

/** Identifiant anonyme du navigateur (aucune donnée personnelle) ; null si le stockage est bloqué. */
function visitorId() {
  let v = LS.get('ha-vid');
  if (v && /^[A-Za-z0-9_-]{16,64}$/.test(v)) return v;
  const b = crypto.getRandomValues(new Uint8Array(16));
  v = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  LS.set('ha-vid', v);
  return LS.get('ha-vid') === v ? v : null;
}

/**
 * Variante de la répartition 50/50 (ia/early.js, /ia/?ab=1) pour cet onglet : « A » sur /ia/, « B » sur la landing
 * (page « a ») ; vide hors du test.
 */
export function abVariant(page) {
  const v = SS.get('ha-ab-v');
  return (page === 'ia' && v === 'A') || (page === 'a' && v === 'B') ? v : '';
}

/** Une visite pour le test A/B (« a » = landing, « ia » = /ia/), sauf pour l'équipe. */
export function countVisit(page) {
  if (isTeam() || window.__haLeaving) return;
  api('POST', 'visit', { page, vid: visitorId(), ab: abVariant(page) }).catch(() => {});
}

/** L'inscription `id` a cliqué « Confirmer sur WhatsApp » (envoi gardé même si la page part vers WhatsApp). */
export function saveWhatsappClick(id) {
  if (id) api('POST', `apply/${encodeURIComponent(id)}/wa`, {}, { keepalive: true, timeout: 8000 }).catch(() => {});
}
