import { createHmac } from 'node:crypto';
import { Base } from '../base.mjs';
import { Paiement } from '../paiement.mjs';
import { creerServeur } from '../serveur.mjs';

export const JOUR = 864e5, CHARGILY = 'test_sk_essai', SIGNE = 'whsec_essai';
/* Un immeuble d'essai : horloge réglable, courrier gardé en mémoire, banques factices. */
export async function ouvrir(o = {}) {
  let t = Date.UTC(2027, 0, 10, 19), n = 0; const lettres = [], banque = [];
  const chercher = async (url, init) => { const refus = m.panne; banque.push({ url, ...init }); n++; const d = url.includes('chargily') ? { id: `chk_${n}`, checkout_url: `https://pay.chargily.dz/test/${n}` } : url.includes('refunds') ? { id: `re_${n}` } : { id: `cs_${n}`, url: `https://checkout.stripe.com/${n}` }; return { ok: !refus, status: refus ? 500 : 200, json: async () => d }; };
  const base = new Base(), s = creerServeur({ base, secret: 's'.repeat(40), admins: ['maison@exemple.dz'], maintenant: () => t, courriel: async (l) => { lettres.push(l); }, paiement: new Paiement({ chargily: CHARGILY, stripe: 'sk_test_x', stripeSignature: SIGNE, chercher }), ...o });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); s.unref(); // un test raté ne bloque pas la suite
  const url = `http://127.0.0.1:${s.address().port}`;
  const m = {
    url, base, lettres, banque, s, panne: false, get t() { return t; }, avance(ms) { t += ms; }, fixe(x) { t = x; }, fermer: () => new Promise((r) => { s.close(r); s.closeAllConnections(); }),
    async appel(chemin, corps, { cookie, methode = corps ? 'POST' : 'GET', entetes = {} } = {}) { const r = await fetch(url + '/api' + chemin, { method: methode, headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...entetes }, body: corps ? JSON.stringify(corps) : undefined }); return { s: r.status, d: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }; },
    async entre(mail, nom = '') { await m.appel('/code', { mail }); const code = lettres.filter((l) => l.a === mail && /code/.test(l.sujet)).at(-1).sujet.slice(0, 7).replace(' ', ''); const r = await m.appel('/entrer', { mail, code, nom }); if (r.s !== 200) throw new Error(r.d.message); const c = r.cookie; return { mail, cookie: c, a: (chemin, corps, methode) => m.appel(chemin, corps, { cookie: c, methode }) }; },
    async chargily(ref, montant, type = 'checkout.paid', cle = CHARGILY) { const b = JSON.stringify({ id: 'ev', entity: 'event', type, data: { id: ref, status: 'paid', amount: montant, currency: 'dzd', metadata: null } }); const r = await fetch(url + '/api/chargily', { method: 'POST', headers: { signature: createHmac('sha256', cle).update(b).digest('hex') }, body: b }); return r.status; },
    async stripe(ref, centimes, type = 'checkout.session.completed', decale = 0) { const b = JSON.stringify({ type, data: { object: { id: ref, amount_total: centimes, currency: 'eur', payment_status: 'paid', payment_intent: 'pi_1' } } }), ts = Math.floor(t / 1000) - decale; const r = await fetch(url + '/api/stripe', { method: 'POST', headers: { 'stripe-signature': `t=${ts},v1=${createHmac('sha256', SIGNE).update(`${ts}.${b}`).digest('hex')}` }, body: b }); return r.status; },
    async achete(p, cle = 'mois', monnaie = 'da', de) { const r = await p.a('/payer', { cle, monnaie, moyen: 'edahabia', de }); if (r.s !== 200) return r; const ref = base.un('SELECT ref, montant FROM achats ORDER BY rowid DESC LIMIT 1'); await (monnaie === 'eur' ? m.stripe(ref.ref, ref.montant * 100) : m.chargily(ref.ref, ref.montant)); return r; },
  };
  return m;
}
export const geste = (k, i, t, min = 4, ok = 1) => ({ k, i, t, min, ok, g: 1 });
