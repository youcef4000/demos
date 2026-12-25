// Le lien avec le serveur, s'il y en a un. Sur la démonstration, API est vide : ces fonctions ne font rien et l'application le dit.
import { API } from './config.js';
import { lire, garder } from './depot.js';
const appareil = () => { const e = lire(); if (!e.appareil) { e.appareil = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join(''); garder(); } return e.appareil; };
async function demander(chemin, corps) { const r = await fetch(API + chemin, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appareil: appareil(), langue: document.documentElement.lang, ...corps }) } : { cache: 'no-store' }), x = await r.json().catch(() => ({})); if (!r.ok) throw new Error(x.erreur || 'reseau'); return x; }
export const enLigne = !!API;
export const reseau = {
  etat: async (w) => { if (!API) return null; try { return await demander(`/etat?w=${w || ''}`); } catch { return null; } },
  prix: (p) => (API ? demander('/prix', p) : Promise.resolve(null)), promo: (p) => demander('/promos', { ...p, code: lire().commerce || undefined }), vote: (id, v) => demander('/vote', { id, v }), affiche: (image) => demander('/lire', { image }),
};
