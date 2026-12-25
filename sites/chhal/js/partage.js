// Une promo tient dans un lien : on l'envoie par WhatsApp, elle s'ouvre chez l'autre sans compte et sans serveur.
import { PAR_ID } from './catalogue.js';
import { WILAYA } from './wilayas.js';
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), un64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
export const adresseSure = (u) => (/^https:\/\/[^\s"'<>]{4,480}$/.test(u || '') ? u : '');
// Tout ce qui vient d'un lien ou du serveur est vérifié avant d'être affiché.
export function promoPropre(x) {
  if (!x || typeof x !== 'object' || !Array.isArray(x.lignes)) return null; const lignes = x.lignes.slice(0, 40).filter((l) => l && PAR_ID[l.id] && l.q > 0 && l.q < 1000 && l.prix > 0 && l.prix < 1e6).map((l) => ({ id: l.id, q: Number(l.q), prix: Number(l.prix), ancien: l.ancien > l.prix && l.ancien < 1e6 ? Number(l.ancien) : null })); if (!lignes.length) return null;
  return { magasin: String(x.magasin || '').slice(0, 60), ou: String(x.ou || '').slice(0, 60), w: WILAYA[x.w] ? Number(x.w) : null, fin: /^20\d\d-\d\d-\d\d$/.test(x.fin || '') ? x.fin : null, lien: adresseSure(x.lien), lignes };
}
export const enLien = (p) => b64(JSON.stringify([p.magasin, p.ou, p.w, p.fin, p.lien, p.lignes.map((l) => [l.id, l.q, l.prix, l.ancien || 0])]));
export function duLien(s) { try { const [magasin, ou, w, fin, lien, l] = JSON.parse(un64(s)); return promoPropre({ magasin, ou, w, fin, lien, lignes: l.map(([id, q, prix, ancien]) => ({ id, q, prix, ancien })) }); } catch { return null; } }
