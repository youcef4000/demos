// Encaisser Zidli Plus. En Algérie : Chargily Pay (Edahabia, CIB), un paiement qui ouvre un mois ou un an. Ailleurs : un abonnement Stripe.
// Le numéro de carte ne passe jamais par ce serveur.
import { createHmac, timingSafeEqual } from 'node:crypto';

const memes = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); }, hmac = (cle, x) => createHmac('sha256', cle).update(x).digest('hex'), id = (x) => (typeof x === 'string' ? x : x?.id || null);

export class Paiement {
  constructor({ chargily = '', stripe = '', stripeSignature = '', chercher = fetch } = {}) { Object.assign(this, { chargily, stripe, stripeSignature, chercher }); this.urlChargily = `https://pay.chargily.net/${chargily.startsWith('test_') ? 'test/' : ''}api/v2`; } // la clé de test et la clé réelle n'ont pas la même adresse
  pret(monnaie) { return !!(monnaie === 'DZD' ? this.chargily : this.stripe && this.stripeSignature); }
  async #appel(url, init, qui) {
    let r; try { r = await this.chercher(url, { method: 'POST', ...init, signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Error(`${qui} ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${qui} a refusé (${r.status}) : ${JSON.stringify(d).slice(0, 400)}`); return d;
  }
  #stripe(chemin, champs, marque) { return this.#appel(`https://api.stripe.com/v1${chemin}`, { headers: { Authorization: `Bearer ${this.stripe}`, 'Content-Type': 'application/x-www-form-urlencoded', ...(marque ? { 'Idempotency-Key': marque } : {}) }, body: new URLSearchParams(champs) }, 'Stripe'); }
  // → { url, ref } : où envoyer la personne, et le numéro du paiement chez le prestataire
  async ouvrir(a, { nom, mail, client, adresse, langue, moyen }) {
    const ok = `${adresse}/app/?merci=1#magasin`, non = `${adresse}/app/#magasin`, titre = `Zidli Plus · ${nom}`;
    if (a.monnaie === 'DZD') { const d = await this.#appel(`${this.urlChargily}/checkouts`, { headers: { Authorization: `Bearer ${this.chargily}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: a.montant, currency: 'dzd', payment_method: moyen === 'cib' ? 'cib' : 'edahabia', success_url: ok, failure_url: non, webhook_endpoint: `${adresse}/api/chargily`, locale: ['fr', 'ar', 'en'].includes(langue) ? langue : 'fr', description: titre, metadata: { achat: a.id } }) }, 'Chargily'); return { url: d.checkout_url, ref: d.id }; }
    const d = await this.#stripe('/checkout/sessions', { mode: 'subscription', success_url: ok, cancel_url: non, client_reference_id: a.id, 'metadata[achat]': a.id, 'subscription_data[metadata][boutique]': a.boutique, ...(langue === 'fr' || langue === 'en' ? { locale: langue } : {}), ...(client ? { customer: client } : { customer_email: mail }), 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': a.monnaie.toLowerCase(), 'line_items[0][price_data][unit_amount]': String(a.montant * 100), 'line_items[0][price_data][recurring][interval]': a.duree === 'an' ? 'year' : 'month', 'line_items[0][price_data][product_data][name]': titre }, a.id);
    return { url: d.url, ref: d.id };
  }
  // La page de Stripe où l'abonné change de carte, prend ses factures ou arrête.
  async portail(client, adresse) { return (await this.#stripe('/billing_portal/sessions', { customer: client, return_url: `${adresse}/app/#magasin` })).url; }

  // Les prestataires préviennent le serveur. Sans signature exacte, le message est ignoré (null).
  lireChargily(brut, signature) {
    if (!this.chargily || !signature || !memes(hmac(this.chargily, brut), signature)) return null; const e = JSON.parse(brut), d = e.data || {};
    return { quoi: e.type === 'checkout.paid' ? 'achat' : ['checkout.failed', 'checkout.canceled', 'checkout.expired'].includes(e.type) ? 'echec' : '', achat: d.metadata?.achat, ref: d.id, montant: Number(d.amount), monnaie: String(d.currency || 'dzd').toUpperCase() };
  }
  lireStripe(brut, entete, maintenant = Date.now()) {
    if (!this.stripeSignature || !entete) return null; const p = String(entete).split(',').map((x) => x.split('=')), t = p.find(([k]) => k === 't')?.[1];
    if (!t || Math.abs(maintenant / 1000 - Number(t)) > 300 || !p.some(([k, v]) => k === 'v1' && memes(hmac(this.stripeSignature, `${t}.${brut}`), v))) return null;
    const e = JSON.parse(brut), d = e.data?.object || {}, achat = d.metadata?.achat || d.client_reference_id;
    if (e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') return { quoi: d.payment_status === 'paid' ? 'achat' : '', achat, ref: d.id, montant: Number(d.amount_total) / 100, monnaie: String(d.currency).toUpperCase(), client: id(d.customer), abonnement: id(d.subscription) };
    if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(e.type)) return { quoi: 'echec', achat };
    // la place de l'abonnement dans une facture a changé selon les versions de l'API : on lit les deux
    if (e.type === 'invoice.paid') return { quoi: 'suite', facture: d.id, motif: d.billing_reason, abonnement: id(d.subscription) || id(d.parent?.subscription_details?.subscription), fin: Math.max(0, ...(d.lines?.data || []).map((l) => Number(l.period?.end) || 0)) * 1000 };
    if (e.type === 'customer.subscription.deleted') return { quoi: 'fin', abonnement: d.id };
    return { quoi: '' };
  }
}
