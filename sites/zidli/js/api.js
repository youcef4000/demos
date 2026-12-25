// Parler au moteur : dans ce navigateur (démonstration) ou sur le serveur. Les écrans ne voient pas la différence.
import { API } from './config.js';
import { Refus } from './moteur.js';

// l'essai guidé reste une démonstration, même sur le site installé
export const DEMO = !API || new URLSearchParams(location.search).has('essai'); export const CLE = 'zidli-demo';
let local = null;
async function enLocal() {
  if (local) return local; const [{ Depot }, { Moteur }, { traiter }] = await Promise.all([import('./depot.js'), import('./moteur.js'), import('./actions.js')]);
  let contenu = ''; try { contenu = localStorage.getItem(CLE) || ''; } catch { /* navigation privée */ } let depot; const garder = (t) => { try { localStorage.setItem(CLE, t); } catch { /* plein ou privé */ } };
  try { depot = new Depot({ contenu, garder }); } catch { depot = new Depot({ garder }); }
  // l'autre écran (la carte à côté du comptoir) a changé quelque chose
  addEventListener('storage', (e) => { if (e.key === CLE) { depot.lire(e.newValue || ''); dispatchEvent(new CustomEvent('zidli-change')); } });
  return (local = { depot, moteur: new Moteur(depot), traiter });
}
export const demo = enLocal;
export const equipier = () => { try { return localStorage.getItem('zidli-equipe') || ''; } catch { return ''; } };
export async function appeler(action, d = {}) {
  if (DEMO) { const { moteur, traiter } = await enLocal(); return structuredClone(traiter(moteur, { compte: 'demo' }, action, d)); }
  let r; try { r = await fetch(`${API}/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(equipier() ? { 'X-Equipe': equipier() } : {}) }, body: JSON.stringify(d) }); } catch { throw new Refus('reseau'); }
  const x = await r.json().catch(() => null); if (!r.ok) throw new Refus(x?.code || 'serveur', x?.infos || {}, r.status); return x;
}
