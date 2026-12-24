// Une fausse banque et une fausse boîte mail : les tests n'appellent personne et ne dépensent rien.
import { createHmac } from 'node:crypto';
import { Base } from '../base.mjs';
import { Paiement } from '../paiement.mjs';
import { creerServeur } from '../serveur.mjs';

export const SECRET = 'x'.repeat(40), SIGNATURE = 'whsec_essai', CHARGILY = 'test_sk_essai', JOUR = 864e5;
export async function ouvrir(options = {}) {
  const h = { t: Date.UTC(2027, 2, 1, 9) }, lettres = [], banque = [], base = new Base();
  const chercher = async (url, o) => { const corps = o.body instanceof URLSearchParams ? Object.fromEntries(o.body) : JSON.parse(o.body); banque.push({ url, corps }); const n = banque.length; return { ok: true, status: 200, json: async () => (url.includes('billing_portal') ? { url: 'https://billing.stripe.com/p/1' } : url.includes('chargily') ? { id: `ch_${n}`, checkout_url: `https://pay.chargily.net/${n}` } : { id: `cs_${n}`, url: `https://checkout.stripe.com/${n}` }) }; };
  const s = creerServeur({ base, secret: SECRET, courriel: async (m) => { lettres.push(m); }, paiement: new Paiement({ chargily: CHARGILY, stripe: 'sk_test', stripeSignature: SIGNATURE, chercher }), admins: ['patron@exemple.fr'], maintenant: () => h.t, ...options });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const racine = `http://127.0.0.1:${s.address().port}`;
  const appareil = (entetes = {}) => {
    let biscuit = '';
    const a = async (action, d = {}, plus = {}) => { const r = await fetch(`${racine}/api/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(biscuit ? { Cookie: biscuit } : {}), ...entetes, ...plus }, body: JSON.stringify(d) }), c = r.headers.get('set-cookie'); if (c) biscuit = c.split(';')[0]; const x = await r.json(); return { statut: r.status, code: x.code, d: x, cookie: c }; };
    a.entrer = async (mail, langue = 'fr') => { await a('entrer', { mail, langue }); return a('code', { mail, code: /(\d{3}) (\d{3})/.exec(lettres.findLast((l) => l.a === mail).sujet).slice(1).join('') }); };
    a.magasin = async (o = {}) => (await a('creer', { nom: 'Café du Port', metier: 'cafe', pays: 'DZ', langue: 'fr', ...o })).d;
    return a;
  };
  const stripe = async (type, objet, signature = SIGNATURE) => { const brut = JSON.stringify({ type, data: { object: objet } }), t = Math.floor(h.t / 1000); return (await fetch(`${racine}/api/stripe`, { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', signature).update(`${t}.${brut}`).digest('hex')}` }, body: brut })).status; };
  const chargily = async (type, data, cle = CHARGILY) => { const brut = JSON.stringify({ type, data }); return (await fetch(`${racine}/api/chargily`, { method: 'POST', headers: { signature: createHmac('sha256', cle).update(brut).digest('hex') }, body: brut })).status; };
  return { s, base, h, lettres, banque, racine, appareil, stripe, chargily, fermer: () => new Promise((ok) => { s.closeAllConnections(); s.close(() => { base.fermer(); ok(); }); }) };
}
