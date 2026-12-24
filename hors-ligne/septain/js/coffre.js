// Le coffre : la clé remise à l'acheteur ouvre une entrée de coffre.json, qui donne la clé de chaque kit acheté.
const enc = new TextEncoder(), dec = new TextDecoder(), b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const aes = (k, d) => crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']).then(c => crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, c, d.slice(12)));
export const normaliser = c => (c || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
export async function ouvrir(code) {
  const c = normaliser(code); if (c.length < 20) return null;
  const k = await crypto.subtle.digest('SHA-256', enc.encode(c)), r = await fetch('../data/coffre.json'); if (!r.ok) throw Error('coffre');
  for (const e of await r.json()) { try { return JSON.parse(dec.decode(await aes(k, b64(e)))); } catch { /* pas cette offre */ } }
  return null;
}
export async function dechiffrer(fichier, cle) {
  const r = await fetch('../data/' + fichier); if (!r.ok) throw Error(fichier);
  return aes(b64(cle), new Uint8Array(await r.arrayBuffer()));
}
export const journees = async (slug, cle) => JSON.parse(dec.decode(await dechiffrer(slug + '.bin', cle)));
