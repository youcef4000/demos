// Encaisser. Dinars : Chargily Pay (Edahabia, CIB). Euros : Stripe Checkout. Le numéro de carte ne passe jamais par ce serveur.
import { createHmac, timingSafeEqual } from 'node:crypto';

const memes = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const hmac = (cle, x) => createHmac('sha256', cle).update(x).digest('hex');

export class Paiement {
  constructor({ chargily = '', stripe = '', stripeSignature = '', chercher = fetch } = {}) {
    Object.assign(this, { chargily, stripe, stripeSignature, chercher });
    // la clé de test et la clé réelle n'ont pas la même adresse
    this.urlChargily = `https://pay.chargily.net/${chargily.startsWith('test_') ? 'test/' : ''}api/v2`;
  }
  pret(monnaie) { return !!(monnaie === 'da' ? this.chargily : this.stripe && this.stripeSignature); }
  async #appel(url, init, qui) {
    let r; try { r = await this.chercher(url, { ...init, signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Error(`${qui} ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`${qui} a refusé (${r.status}) : ${JSON.stringify(d).slice(0, 400)}`); return d;
  }
  // → { url, ref } : où envoyer la personne, et le numéro du paiement chez le prestataire
  async ouvrir(a, { nom, courriel, adresse }) {
    const ok = `${adresse}/app/#/mes-cours`, non = `${adresse}/app/#/abonnement`;
    if (a.monnaie === 'da') {
      const d = await this.#appel(`${this.urlChargily}/checkouts`, { method: 'POST', headers: { Authorization: `Bearer ${this.chargily}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: a.montant, currency: 'dzd', payment_method: a.moyen, success_url: ok, failure_url: non, webhook_endpoint: `${adresse}/api/chargily`, locale: 'fr', description: `Batima, ${nom}`, metadata: { achat: a.id } }) }, 'Chargily');
      return { url: d.checkout_url, ref: d.id };
    }
    const f = new URLSearchParams({ mode: 'payment', success_url: ok, cancel_url: non, client_reference_id: a.id, customer_email: courriel, locale: 'fr', 'metadata[achat]': a.id, 'payment_intent_data[metadata][achat]': a.id,
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(a.montant * 100), 'line_items[0][price_data][product_data][name]': `Batima, ${nom}` });
    const d = await this.#appel('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${this.stripe}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': a.id }, body: f }, 'Stripe');
    return { url: d.url, ref: d.id };
  }
  // Les prestataires préviennent le serveur. Sans signature exacte, le message est ignoré.
  // → null si faux, sinon { ref, achat, etat: 'paye' | 'echec' | '', montant, monnaie, paiement }
  lireChargily(brut, signature) {
    if (!this.chargily || !signature || !memes(hmac(this.chargily, brut), signature)) return null;
    const e = JSON.parse(brut), d = e.data || {};
    return { ref: d.id, achat: d.metadata?.achat, montant: Number(d.amount), monnaie: d.currency === undefined || d.currency === 'dzd' ? 'da' : d.currency, paiement: d.id,
      etat: e.type === 'checkout.paid' ? 'paye' : ['checkout.failed', 'checkout.canceled', 'checkout.expired'].includes(e.type) ? 'echec' : '' };
  }
  lireStripe(brut, entete, maintenant = Date.now()) {
    if (!this.stripeSignature || !entete) return null;
    const p = String(entete).split(',').map((x) => x.split('=')), t = p.find(([k]) => k === 't')?.[1];
    if (!t || Math.abs(maintenant / 1000 - Number(t)) > 300 || !p.some(([k, v]) => k === 'v1' && memes(hmac(this.stripeSignature, `${t}.${brut}`), v))) return null;
    const e = JSON.parse(brut), d = e.data?.object || {};
    return { ref: d.id, achat: d.metadata?.achat || d.client_reference_id, montant: Number(d.amount_total) / 100, monnaie: d.currency, paiement: d.payment_intent || null,
      etat: (e.type === 'checkout.session.completed' && d.payment_status === 'paid') || e.type === 'checkout.session.async_payment_succeeded' ? 'paye' : ['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(e.type) ? 'echec' : '' };
  }
  // Stripe rembourse tout seul. Chargily n'a pas de remboursement dans son API : à faire à la main (→ false).
  async rembourser(a) {
    if (a.monnaie !== 'eur' || !a.paiement) return false;
    await this.#appel('https://api.stripe.com/v1/refunds', { method: 'POST', headers: { Authorization: `Bearer ${this.stripe}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `rendre-${a.id}` }, body: new URLSearchParams({ payment_intent: a.paiement }) }, 'Stripe');
    return true;
  }
}
