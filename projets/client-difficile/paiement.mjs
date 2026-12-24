// Encaisser avec Stripe Checkout : un paiement unique, ou un abonnement au mois. Le numéro de carte ne passe jamais par ce serveur.
import { createHmac, timingSafeEqual } from 'node:crypto';

const memes = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export class Paiement {
  constructor({ cle = '', signature = '', chercher = fetch } = {}) { Object.assign(this, { cle, signature, chercher }); }
  get pret() { return !!(this.cle && this.signature); }
  async #appel(chemin, champs, marque) {
    let r; try { r = await this.chercher(`https://api.stripe.com/v1${chemin}`, { method: 'POST', headers: { Authorization: `Bearer ${this.cle}`, 'Content-Type': 'application/x-www-form-urlencoded', ...(marque ? { 'Idempotency-Key': marque } : {}) }, body: new URLSearchParams(champs), signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Error(`Stripe ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(`Stripe a refusé (${r.status}) : ${JSON.stringify(d).slice(0, 400)}`); return d;
  }
  async ouvrir(achat, offre, { mail, client, adresse }) {
    const d = await this.#appel('/checkout/sessions', {
      mode: offre.mois ? 'subscription' : 'payment', success_url: `${adresse}/app/#merci`, cancel_url: `${adresse}/app/#compte`, client_reference_id: achat.id, locale: 'fr', 'metadata[achat]': achat.id,
      ...(client ? { customer: client } : { customer_email: mail, ...(offre.mois ? {} : { customer_creation: 'always' }) }),
      ...(offre.mois ? { 'subscription_data[metadata][compte]': achat.compte } : { 'payment_intent_data[metadata][achat]': achat.id, 'invoice_creation[enabled]': 'true' }),
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(offre.prix * 100), 'line_items[0][price_data][product_data][name]': `Client Difficile · ${offre.nom}`,
      ...(offre.mois ? { 'line_items[0][price_data][recurring][interval]': 'month' } : {}),
    }, achat.id);
    return { url: d.url, ref: d.id };
  }
  // La page de Stripe où l'abonné change de carte, prend ses factures ou arrête.
  async portail(client, adresse) { return (await this.#appel('/billing_portal/sessions', { customer: client, return_url: `${adresse}/app/#compte` })).url; }

  // Stripe prévient le serveur. Sans signature exacte, le message est ignoré (null).
  lire(brut, entete, maintenant = Date.now()) {
    if (!this.signature || !entete) return null;
    const p = String(entete).split(',').map((x) => x.split('=')), t = p.find(([k]) => k === 't')?.[1];
    if (!t || Math.abs(maintenant / 1000 - Number(t)) > 300 || !p.some(([k, v]) => k === 'v1' && memes(createHmac('sha256', this.signature).update(`${t}.${brut}`).digest('hex'), v))) return null;
    const e = JSON.parse(brut), d = e.data?.object || {}, id = (x) => (typeof x === 'string' ? x : x?.id || null);
    if (e.type === 'checkout.session.completed' || e.type === 'checkout.session.async_payment_succeeded') return { quoi: d.payment_status === 'paid' ? 'achat' : '', achat: d.metadata?.achat || d.client_reference_id, ref: d.id, montant: Number(d.amount_total) / 100, monnaie: d.currency, client: id(d.customer), abonnement: id(d.subscription) };
    if (['checkout.session.expired', 'checkout.session.async_payment_failed'].includes(e.type)) return { quoi: 'echec', achat: d.metadata?.achat || d.client_reference_id };
    // La place de l'abonnement dans une facture a changé selon les versions de l'API : on lit les deux.
    if (e.type === 'invoice.paid') return { quoi: 'mois', facture: d.id, motif: d.billing_reason, client: id(d.customer), abonnement: id(d.subscription) || id(d.parent?.subscription_details?.subscription), fin: Math.max(0, ...(d.lines?.data || []).map((l) => Number(l.period?.end) || 0)) * 1000 };
    if (e.type === 'customer.subscription.deleted') return { quoi: 'fin', abonnement: d.id, client: id(d.customer) };
    return { quoi: '' };
  }
}
