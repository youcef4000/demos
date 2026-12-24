import { API } from './config.js';
export class Refus extends Error { constructor(statut, message) { super(message); this.statut = statut; } }
export const connecte = !!API;
async function demander(methode, chemin, corps) {
  let r; try { r = await fetch(API + chemin, { method: methode, headers: corps ? { 'Content-Type': 'application/json' } : {}, body: corps ? JSON.stringify(corps) : undefined }); } catch { throw new Refus(0, 'Pas de connexion. Réessayez dans un instant.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Refus(r.status, d.message || 'Le serveur n’a pas répondu.'); return d;
}
export const api = { get: (c) => demander('GET', c), post: (c, d = {}) => demander('POST', c, d), del: (c) => demander('DELETE', c) };
