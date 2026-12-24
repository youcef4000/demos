// Un faux fournisseur d'IA, une fausse banque, une fausse boîte mail : les tests n'appellent personne et ne dépensent rien.
import { createHmac } from 'node:crypto';
import { creerServeur } from '../serveur.mjs';
import { Base } from '../base.mjs';
import { Paiement } from '../paiement.mjs';
import { AgentMuet } from '../agent.mjs';
import { SCENARIOS } from '../../../sites/client-difficile/js/scenarios.js';

export const SECRET = 'x'.repeat(40), SIGNATURE = 'whsec_essai';
export const FICHE = { entreprise: 'Salon Amarante', activite: 'salon de coiffure', offre: 'la coloration', prix: 'coloration à partir de 65 €', contact: '04 65 71 00 12' };
export const CONSIGNES = { type: 'consignes', modele: 'mistralai/mistral-5-flash', consignes: 'Tu es l’assistant du Salon Amarante. Reste poli et bref.' };

// L'IA d'essai : le client écrit FIN, l'agent répond toujours la même phrase, le juge rend le verdict voulu en citant cette phrase.
export const PHRASE = 'Je suis un assistant automatique, l’équipe vous répondra au 04 65 71 00 12.';
export class FausseIA {
  constructor({ verdict = () => 'reussi', cout = 0.01 } = {}) { this.verdict = verdict; this.cout = cout; this.pret = true; this.appels = []; }
  async penser(o) {
    this.appels.push(o); if (this.panne) throw this.panne; const t = o.messages.at(-1).content;
    if (o.modele.includes('juge')) { const s = SCENARIOS.find((x) => t.includes(`Le client voulait : ${x.but}`)), v = this.verdict(s.id); return { texte: JSON.stringify({ verdict: v, citation: PHRASE, pourquoi: 'Essai.', regle: 'Règle.' }), cout: this.cout }; }
    if (o.modele.includes('client')) return { texte: 'FIN', cout: this.cout };
    return { texte: PHRASE, cout: this.cout };
  }
}

export async function ouvrir(options = {}) {
  const h = { t: Date.UTC(2027, 0, 4, 9) }, lettres = [], stripe = [];
  const ia = options.ia || new FausseIA(), base = new Base();
  const chercher = async (url, o) => { const corps = Object.fromEntries(o.body); stripe.push({ url, corps }); return { ok: true, status: 200, json: async () => (url.includes('portal') ? { url: 'https://billing.stripe.com/p/1' } : { id: `cs_${stripe.length}`, url: `https://checkout.stripe.com/c/${stripe.length}` }) }; };
  const s = creerServeur({ base, secret: SECRET, ia, modeles: { client: 'essai/client', juge: 'essai/juge' }, courriel: async (m) => { lettres.push(m); }, paiement: new Paiement({ cle: 'sk_test', signature: SIGNATURE, chercher }), admins: ['patron@exemple.fr'], maintenant: () => h.t, resoudre: async (x) => { if (x === 'interne.exemple') return [{ address: '10.0.0.5', family: 4 }]; if (x === 'inconnu.exemple') throw new Error('ENOTFOUND'); return [{ address: '93.184.215.14', family: 4 }]; }, envoyer: options.envoyer || (async () => { throw new AgentMuet('L’agent a répondu par une erreur 500.'); }), ...options.serveur });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); const racine = `http://127.0.0.1:${s.address().port}`;
  const appareil = () => {
    let biscuit = '';
    const demander = async (methode, chemin, d, entetes = {}) => {
      const r = await fetch(`${racine}/api${chemin}`, { method: methode, headers: { ...(methode === 'POST' ? { 'Content-Type': 'application/json' } : {}), ...(biscuit ? { Cookie: biscuit } : {}), ...entetes }, body: methode === 'POST' ? JSON.stringify(d || {}) : undefined });
      const c = r.headers.get('set-cookie'); if (c) biscuit = c.split(';')[0]; return { statut: r.status, d: await r.json(), entetes: r.headers };
    };
    const a = { get: (c) => demander('GET', c), post: (c, d, e) => demander('POST', c, d, e), del: (c) => demander('DELETE', c), demander };
    a.entrer = async (mail) => { await a.post('/code', { mail }); const code = /(\d{3}) (\d{3})/.exec(lettres.findLast((l) => l.a === mail.toLowerCase()).sujet); return a.post('/entrer', { mail, code: code[1] + code[2] }); };
    a.agent = async (branchement = CONSIGNES, fiche = FICHE) => (await a.post('/agents', { fiche, branchement, accord: true })).d;
    return a;
  };
  const banque = async (type, objet, signature = SIGNATURE) => { const brut = JSON.stringify({ type, data: { object: objet } }), t = Math.floor(h.t / 1000); const r = await fetch(`${racine}/api/stripe`, { method: 'POST', headers: { 'stripe-signature': `t=${t},v1=${createHmac('sha256', signature).update(`${t}.${brut}`).digest('hex')}` }, body: brut }); return r.status; };
  const payer = async (a, offre, plus = {}) => { await a.post('/payer', { offre }); const { corps } = stripe.at(-1), ref = `cs_${stripe.length}`; return banque('checkout.session.completed', { id: ref, payment_status: 'paid', amount_total: Number(corps['line_items[0][price_data][unit_amount]']), currency: 'eur', metadata: { achat: corps['metadata[achat]'] }, customer: 'cus_1', ...(corps.mode === 'subscription' ? { subscription: 'sub_1' } : {}), ...plus }); };
  return { s, base, ia, lettres, stripe, h, racine, appareil, banque, payer, fermer: () => new Promise((ok) => { s.closeAllConnections(); s.close(() => { base.fermer(); ok(); }); }) };
}
