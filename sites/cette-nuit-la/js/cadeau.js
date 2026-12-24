// Le cadeau tient tout entier dans son lien : rien n'est envoyé ni stocké sur un serveur.
// Format : v1.<données compressées>.<signature>. La clé de signature est chiffrée dans data/coffre.json ;
// elle ne s'ouvre qu'avec la clé remise par Stripe après paiement.
import { deflateSync, inflateSync } from '../vendor/fflate.js';
import { normaliser } from './sons.js';
const PUB = { kty: 'EC', crv: 'P-256', x: 'K1YayCDgx8b4tnosMYEZsUG8eaDgVe9PlsA3GJm2amQ', y: 'x4tiV5srMzuae1gR4w8ztWAgPgdFDD47xlvIq9o4tzY', ext: true };
const CHAMPS = ['titre', 'prenoms', 'message', 'de', 'date', 'heure', 'lieu', 'pays', 'lat', 'lon', 'min', 'theme', 'forme', 'lignes', 'noms', 'langue', 'occasion', 'son', 'son2', 'dose']; // toujours ajouter à la fin : les anciens liens doivent s'ouvrir
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deb64 = s => { const t = atob(s.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };

export function encoder(d) { return b64(deflateSync(new TextEncoder().encode(JSON.stringify(CHAMPS.map(k => d[k] === true ? 1 : d[k] === false ? 0 : d[k] == null ? '' : d[k]))), { level: 9 })); }
export function decoder(s) {
  const a = JSON.parse(new TextDecoder().decode(inflateSync(deb64(s)))), d = {}; CHAMPS.forEach((k, i) => { d[k] = a[i]; });
  const txt = (v, n) => String(v == null ? '' : v).slice(0, n);
  d.titre = txt(d.titre, 60); d.prenoms = txt(d.prenoms, 60); d.message = txt(d.message, 600); d.de = txt(d.de, 40); d.lieu = txt(d.lieu, 80);
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || !/^\d\d:\d\d$/.test(d.heure)) throw new Error('date');
  d.lat = +d.lat; d.lon = +d.lon; d.min = +d.min; if (!isFinite(d.lat + d.lon + d.min) || Math.abs(d.lat) > 90 || Math.abs(d.lon) > 180) throw new Error('lieu');
  d.lignes = !!d.lignes; d.noms = !!d.noms; d.langue = d.langue === 'en' ? 'en' : 'fr'; return Object.assign(d, normaliser(d));
}
export async function signer(d, jwk) {
  const p = encoder(d), k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const s = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode('1.' + p)); return `1.${p}.${b64(new Uint8Array(s))}`;
}
export async function lire(frag) {
  const [v, p, s] = frag.split('.'); if (v !== '1' || !p) throw new Error('lien'); const d = decoder(p); let valide = false;
  if (s) try { const k = await crypto.subtle.importKey('jwk', PUB, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); valide = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, deb64(s), new TextEncoder().encode('1.' + p)); } catch (e) { valide = false; }
  return { d, valide };
}
export async function ouvrirCoffre(url, cle) { // → { offre, signature } ou null
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(cle || '')) return null;
  const c = await (await fetch(url)).json(), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cle)), k = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['decrypt']);
  for (const b of c.b) try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(b.i) }, k, deb64(b.c)))); } catch (e) { /* autre offre */ }
  return null;
}
