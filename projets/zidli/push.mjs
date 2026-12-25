// Prévenir un téléphone par son navigateur (Web Push), sans service à payer : le message part chiffré vers Google, Mozilla, Apple ou Microsoft, qui ne peuvent pas le lire.
// Le chiffrement suit la norme RFC 8291 et la signature du serveur la RFC 8292 ; les tests les vérifient avec l'exemple de la norme.
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';

const b64 = (x) => Buffer.from(x).toString('base64url'), de = (x) => Buffer.from(String(x), 'base64url'), hkdf = (sel, cle, info, n) => Buffer.from(hkdfSync('sha256', cle, sel, info, n));
// Une adresse d'envoi vient du navigateur du client : on ne parle qu'aux vrais services de notification, jamais à une autre machine.
const SERVICES = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];
export function abonnement(x) {
  if (!x || typeof x.endpoint !== 'string' || x.endpoint.length > 900 || !URL.canParse(x.endpoint)) return null; const u = new URL(x.endpoint), p256dh = de(x.keys?.p256dh || ''), auth = de(x.keys?.auth || '');
  return u.protocol === 'https:' && !u.port && !u.username && SERVICES.some((s) => s.test(u.hostname)) && p256dh.length === 65 && p256dh[0] === 4 && auth.length === 16 ? { adresse: u.href, cles: { p256dh: b64(p256dh), auth: b64(auth) } } : null;
}
// sel et prive : seulement pour rejouer l'exemple de la norme
export function chiffrer(texte, { p256dh, auth }, { sel = randomBytes(16), prive = null } = {}) {
  const e = createECDH('prime256v1'); if (prive) e.setPrivateKey(prive); else e.generateKeys(); const moi = e.getPublicKey(), lui = de(p256dh);
  const cle = hkdf(de(auth), e.computeSecret(lui), Buffer.concat([Buffer.from('WebPush: info\0'), lui, moi]), 32), cek = hkdf(sel, cle, 'Content-Encoding: aes128gcm\0', 16), nonce = hkdf(sel, cle, 'Content-Encoding: nonce\0', 12);
  const c = createCipheriv('aes-128-gcm', cek, nonce), tete = Buffer.alloc(5); tete.writeUInt32BE(4096); tete[4] = moi.length; return Buffer.concat([sel, tete, moi, c.update(Buffer.from(texte)), c.update(Buffer.from([2])), c.final(), c.getAuthTag()]);
}
export const nouvelleCle = () => { const e = createECDH('prime256v1'); e.generateKeys(); return b64(e.getPrivateKey()); };
export class Push {
  // prive : la clé de ce serveur, fabriquée une fois et gardée dans la base ; la changer couperait tous les abonnements
  constructor({ prive, contact, chercher = fetch, maintenant = Date.now }) {
    const e = createECDH('prime256v1'); e.setPrivateKey(de(prive)); const p = e.getPublicKey(); this.publique = b64(p); this.cle = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: b64(de(prive)), x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)) }, format: 'jwk' }); Object.assign(this, { contact, chercher, maintenant }); }
  #carton(adresse) { const t = `${b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(this.maintenant() / 1000) + 12 * 3600, sub: this.contact }))}`; return `vapid t=${t}.${b64(sign('sha256', Buffer.from(t), { key: this.cle, dsaEncoding: 'ieee-p1363' }))}, k=${this.publique}`; }
  // → true : parti ; null : ce téléphone n'existe plus, on l'oublie ; false : à retenter une autre fois
  async envoyer({ adresse, cles }, message, duree = 86400) {
    const r = await this.chercher(adresse, { method: 'POST', redirect: 'error', headers: { Authorization: this.#carton(adresse), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(duree) }, body: chiffrer(JSON.stringify(message), cles), signal: AbortSignal.timeout(15000) }).catch(() => null);
    return !r ? false : r.status === 404 || r.status === 410 ? null : r.ok;
  }
}
