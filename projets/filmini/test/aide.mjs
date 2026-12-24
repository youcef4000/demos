// Un atelier d'essai : horloge réglable, courrier en mémoire, fournisseur et banques factices. Aucune requête ne sort.
import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Base } from '../base.mjs';
import { Fal } from '../fal.mjs';
import { Paiement } from '../paiement.mjs';
import { creerServeur } from '../serveur.mjs';

export const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60, 7)]), MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(80, 3)]);
const CHARGILY = 'test_sk_essai', SIGNE = 'whsec_essai', J = (d, status = 200) => ({ ok: status < 400, status, json: async () => d, headers: new Headers() });
export async function ouvrir(o = {}) {
  let t = Date.UTC(2027, 0, 10, 9), n = 0; const lettres = [], recu = [], banque = [], dossier = mkdtempSync(join(tmpdir(), 'filmini-test-'));
  const m = { fidele: [], visage: false, refus: 0, message: '', lent: false, erreur: '', textes: [], t: () => t };
  // le faux fal.ai : dépôt, nouvelles, résultat, fichier
  const chercher = async (url, init = {}) => {
    if (url.startsWith('https://v3.fal.media/')) return { ok: true, status: 200, headers: new Headers(), arrayBuffer: async () => { const b = url.endsWith('mp4') ? MP4 : JPG; return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } };
    if (init.method === 'POST') { const modele = url.replace('https://queue.fal.run/', ''), e = JSON.parse(init.body); recu.push({ modele, e, cle: init.headers.Authorization }); if (m.refus) return J({ detail: m.message || 'non' }, m.refus); const id = ++n; return J({ request_id: String(id), status_url: `https://queue.fal.run/r/${id}/status`, response_url: `https://queue.fal.run/r/${id}?${modele}` }); }
    if (url.endsWith('/status')) return J({ status: m.lent ? 'IN_PROGRESS' : 'COMPLETED', ...(m.erreur ? { error: m.erreur } : {}) });
    const i = Number(/\/r\/(\d+)/.exec(url)[1]) - 1, r = m.depots[i];
    if (r.modele.includes('openrouter')) return J({ output: /"fidele"/.test(r.e.prompt) ? JSON.stringify({ fidele: m.fidele.length ? m.fidele.shift() : 9, visage: m.visage, note: 'Rien à signaler' }) : m.textes.shift() ?? 'texte', usage: { cost: 0.001 } });
    return J(/video|seedance/.test(r.modele) ? { video: { url: 'https://v3.fal.media/f.mp4' } } : { images: [{ url: 'https://v3.fal.media/f.jpg' }] });
  };
  m.depots = new Proxy(recu, {}); // un dépôt refusé ne prend pas de numéro
  const vrai = chercher; const fal = new Fal({ cle: 'k', attendre: async () => {}, chercher: async (u, i) => { const avant = recu.length, r = await vrai(u, i); if (i?.method === 'POST' && !r.ok) recu.length = avant, (m.refuses = (m.refuses || 0) + 1); return r; } });
  const caisse = async (url, init) => { banque.push({ url, ...init }); const k = banque.length; return J(url.includes('chargily') ? { id: `chk_${k}`, checkout_url: `https://pay.chargily.dz/${k}` } : { id: `cs_${k}`, url: `https://checkout.stripe.com/${k}` }); };
  const base = new Base(), s = creerServeur({ base, secret: 's'.repeat(40), dossier, fal, admins: ['equipe@exemple.dz'], prive: o.prive, maintenant: () => t, extraire: async () => [JPG, JPG], courriel: async (l) => { lettres.push(l); }, paiement: new Paiement({ chargily: CHARGILY, stripe: 'sk_test_x', stripeSignature: SIGNE, chercher: caisse }), ...o });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); s.unref(); const url = `http://127.0.0.1:${s.address().port}`;
  return Object.assign(m, { url, base, s, lettres, recu, banque, dossier, avance: (ms) => { t += ms; }, fichiers: () => readdirSync(dossier), fermer: async () => { await new Promise((r) => { s.close(r); s.closeAllConnections(); }); rmSync(dossier, { recursive: true, force: true }); },
    async tourne(k = 12, pas = 9000) { for (let i = 0; i < k; i++) { await s.atelier.tour(); t += pas; } },
    async appel(chemin, corps, { cookie, methode = corps ? 'POST' : 'GET', type = 'application/json', entetes = {} } = {}) { const r = await fetch(url + '/api' + chemin, { method: methode, headers: { ...(corps ? { 'Content-Type': type } : {}), ...(cookie ? { Cookie: cookie } : {}), ...entetes }, body: corps ? (Buffer.isBuffer(corps) ? corps : JSON.stringify(corps)) : undefined }); return { s: r.status, d: await r.json().catch(() => ({})), cookie: r.headers.get('set-cookie')?.split(';')[0] }; },
    async entre(mail) { await m.appel('/code', { mail }); const code = lettres.filter((l) => l.a === mail && /code/.test(l.sujet)).at(-1).sujet.slice(0, 7), r = await m.appel('/entrer', { mail, code }); if (r.s !== 200) throw new Error(r.d.message); return { mail, d: r.d, cookie: r.cookie, a: (chemin, corps, plus = {}) => m.appel(chemin, corps, { cookie: r.cookie, ...plus }) }; },
    async client(mail = 'client@exemple.dz', credits = 1000) { const p = await m.entre(mail); if (credits) { const e = await m.entre('equipe@exemple.dz'); await e.a('/gestion/crediter', { mail, credits: credits - 20 }); } p.photo = (await p.a('/photos', JPG, { type: 'image/jpeg' })).d.id; p.solde = async () => (await p.a('/moi')).d.credits; p.creer = (d) => p.a('/creer', { type: 'image', recette: 'blanc', niveau: 'pro', format: '1:1', photos: [p.photo], ...d }); return p; },
    async chargily(ref, montant, type = 'checkout.paid', cle = CHARGILY) { const b = JSON.stringify({ type, data: { id: ref, amount: montant, currency: 'dzd', metadata: null } }); return (await fetch(url + '/api/chargily', { method: 'POST', headers: { signature: createHmac('sha256', cle).update(b).digest('hex') }, body: b })).status; },
    async stripe(ref, centimes) { const b = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: ref, amount_total: centimes, currency: 'eur', payment_status: 'paid', payment_intent: 'pi_1' } } }), ts = Math.floor(t / 1000); return (await fetch(url + '/api/stripe', { method: 'POST', headers: { 'stripe-signature': `t=${ts},v1=${createHmac('sha256', SIGNE).update(`${ts}.${b}`).digest('hex')}` }, body: b })).status; } });
}
