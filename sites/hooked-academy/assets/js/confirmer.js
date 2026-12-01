// Après l'inscription (landing et /ia/) : confirmer sur WhatsApp avec un message déjà écrit.
// Le lien s'ouvre tout seul après `delay` (une fois), le bouton reste là. Au clic ou à l'ouverture : événement
// Contact du pixel et date du clic enregistrée sur l'inscription (whatsapp_clic_at).
import { settings } from './store.js';
import { trackContact, saveWhatsappClick } from './suivi.js';

const WA_DEFAUT = '213784301814';
// Téléphone (et navigateurs intégrés Facebook / Instagram) : même onglet, wa.me ouvre l'application WhatsApp
const tactile = () => matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/** Lien wa.me vers le numéro de l'équipe (réglages ; 213784301814 si vide) avec `msg` déjà écrit. */
export const waLink = (msg) => `https://wa.me/${String(settings().whatsapp || '').replace(/\D/g, '') || WA_DEFAUT}?text=${encodeURIComponent(msg)}`;

/**
 * Branche le bouton `a` (lien wa.me) ; renvoie start(), à appeler quand l'écran s'affiche (ouverture automatique).
 * @param {HTMLAnchorElement} a  @param {{ formation: string, appId?: string, delay?: number }} o
 */
export function armWhatsApp(a, { formation, appId, delay = 4000 }) {
  let timer = 0;
  // l'événement et l'enregistrement partent d'abord, la page change ensuite
  const open = () => {
    clearTimeout(timer);
    if (tactile()) {
      trackContact(formation);
      saveWhatsappClick(appId);
      setTimeout(() => (location.href = a.href), 300);
      return;
    }
    // ordinateur : nouvel onglet (WhatsApp Web) ; si le navigateur bloque l'ouverture automatique, le bouton reste là
    const w = window.open(a.href, '_blank');
    if (!w) return;
    w.opener = null;
    trackContact(formation);
    saveWhatsappClick(appId);
  };
  a.addEventListener('click', (e) => {
    e.preventDefault();
    open();
  });
  let started = false;
  return () => {
    if (started) return;
    started = true;
    // une seule fois, si la page est encore à l'écran
    timer = setTimeout(() => {
      if (document.visibilityState !== 'hidden') open();
    }, delay);
  };
}
