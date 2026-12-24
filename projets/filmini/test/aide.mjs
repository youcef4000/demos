// Un atelier d'essai : horloge réglable, courrier en mémoire, fournisseur et banques factices. Aucune requête ne sort.
import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Base } from '../base.mjs';
import { Fal } from '../fal.mjs';
import { OpenRouter } from '../openrouter.mjs';
import { Paiement } from '../paiement.mjs';
import { creerServeur } from '../serveur.mjs';

export const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(60, 7)]), MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(80, 3)]);
const CHARGILY = 'test_sk_essai', SIGNE = 'whsec_essai', J = (d, status = 200) => ({ ok: status < 400, status, json: async () => d, headers: new Headers() });
const V = (id, plus = {}) => ({ id, name: id, created: 1797000000, description: 'reference-to-video', required_input_modalities: ['text'], input_modalities: [{ type: 'text' }, { type: 'image' }], supported_durations: Array.from({ length: 29 }, (_, i) => i + 2), supported_aspect_ratios: ['9:16', '1:1', '16:9', '3:4'], supported_resolutions: ['480p', '720p'], output_modalities: [{ supported_parameters: { generate_audio: {} } }], pricing_skus: { duration_seconds: '0.08' }, ...plus });
const I = (id) => ({ id, name: id, created: 1797000000, supported_parameters: { input_references: { min: 0, max: 8 }, resolution: { values: ['1K', '2K'] }, aspect_ratio: { values: ['1:1', '4:5', '9:16', '16:9'] } } });
export const LISTE = { video: () => ['alibaba/wan-3.0', 'meta/muse-video-2', 'bytedance/seedance-2.6-flash', 'a/a', 'b/b'].map((x) => V(x)), image: () => ['meta/muse-image-2', 'google/gemini-nano-banana-3', 'c/c', 'd/d', 'e/e'].map(I), V, I };
export async function ouvrir(o = {}) {
  let t = Date.UTC(2027, 0, 10, 9), n = 0; const lettres = [], recu = [], banque = [], dossier = mkdtempSync(join(tmpdir(), 'filmini-test-'));
  const m = { fidele: [], visage: false, refus: 0, message: '', lent: false, erreur: '', textes: [], t: () => t };
  // les faux fournisseurs : OpenRouter répond, fal.ai aussi si o.secours ; m.refus et m.erreur ne touchent qu'OpenRouter
  const octets = (b) => ({ ok: true, status: 200, headers: new Headers(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) });
  const pensee = (prompt) => (/"fidele"/.test(prompt) ? JSON.stringify({ fidele: m.fidele.length ? m.fidele.shift() : 9, visage: m.visage, note: 'Rien à signaler' }) : m.textes.shift() ?? 'texte'), non = () => { m.refuses = (m.refuses || 0) + 1; return J({ error: { code: m.refus, message: m.message || 'non' } }, m.refus); };
  const orChercher = async (url, init = {}) => {
    const cle = init.headers.Authorization, chemin = url.replace('https://openrouter.ai/api/v1', '');
    if (init.method === 'POST') {
      const e = JSON.parse(init.body); if (chemin === '/chat/completions') { recu.push({ chez: 'openrouter', modele: 'pensee', e }); return J({ choices: [{ message: { content: pensee(e.messages[1].content[0].text) } }], usage: { cost: 0.001 } }); }
      if (m.refus) return non(); recu.push({ chez: 'openrouter', modele: e.model, e, cle, marque: init.headers['Idempotency-Key'] }); if (chemin === '/images') return m.erreur ? J({ data: [] }) : J({ data: [{ b64_json: JPG.toString('base64') }], usage: { cost: 0.05 } });
      const id = ++n; return J({ id: String(id), polling_url: `https://openrouter.ai/api/v1/videos/${id}`, status: 'pending' }, 202);
    }
    if (chemin.includes('/content')) return octets(MP4); const id = chemin.split('/').at(-1);
    return J(m.erreur ? { id, status: 'failed', error: m.erreur } : m.lent ? { id, status: 'in_progress' } : { id, status: 'completed', unsigned_urls: [`https://openrouter.ai/api/v1/videos/${id}/content?index=0`], usage: { cost: m.facture ?? 0.4 } });
  };
  const falChercher = async (url, init = {}) => {
    if (url.startsWith('https://v3.fal.media/')) return octets(url.endsWith('mp4') ? MP4 : JPG);
    if (init.method === 'POST') { const modele = url.replace('https://queue.fal.run/', ''), e = JSON.parse(init.body); recu.push({ chez: 'fal', modele, e, cle: init.headers.Authorization }); return J({ status_url: `https://queue.fal.run/r/${recu.length}/status`, response_url: `https://queue.fal.run/r/${recu.length}` }); }
    if (url.endsWith('/status')) return J({ status: 'COMPLETED' }); const r = recu[Number(/\/r\/(\d+)/.exec(url)[1]) - 1];
    return J(r.modele.includes('openrouter') ? { output: pensee(r.e.prompt), usage: { cost: 0.001 } } : /video|seedance/.test(r.modele) ? { video: { url: 'https://v3.fal.media/f.mp4' } } : { images: [{ url: 'https://v3.fal.media/f.jpg' }] });
  };
  const attendre = async () => {}, sources = { openrouter: new OpenRouter({ cle: 'k', attendre, chercher: orChercher }), fal: new Fal({ cle: o.secours ? 'a:b' : '', attendre, chercher: falChercher }) };
  // la liste publique des modèles, réglable : m.listes.video, m.listes.image
  m.listes = { video: LISTE.video(), image: LISTE.image() }; const lireListes = async (url) => J({ data: m.listes[url.includes('/videos/') ? 'video' : 'image'] });
  const caisse = async (url, init) => { banque.push({ url, ...init }); const k = banque.length; return J(url.includes('chargily') ? { id: `chk_${k}`, checkout_url: `https://pay.chargily.dz/${k}` } : { id: `cs_${k}`, url: `https://checkout.stripe.com/${k}` }); };
  const base = new Base(), s = creerServeur({ base, secret: 's'.repeat(40), dossier, sources, lireListes, admins: ['equipe@exemple.dz'], prive: o.prive, maintenant: () => t, extraire: async () => [JPG, JPG], courriel: async (l) => { lettres.push(l); }, paiement: new Paiement({ chargily: CHARGILY, stripe: 'sk_test_x', stripeSignature: SIGNE, chercher: caisse }), ...o });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); s.unref(); const url = `http://127.0.0.1:${s.address().port}`;
  return Object.assign(m, { url, base, s, sources, lettres, recu, banque, dossier, avance: (ms) => { t += ms; }, fichiers: () => readdirSync(dossier), fermer: async () => { await new Promise((r) => { s.close(r); s.closeAllConnections(); }); rmSync(dossier, { recursive: true, force: true }); },
    async tourne(k = 12, pas = 9000) { for (let i = 0; i < k; i++) { await s.atelier.tour(); t += pas; } },
    async appel(chemin, corps, { cookie, methode = corps ? 'POST' : 'GET', type = 'application/json', entetes = {} } = {}) { const r = await fetch(url + '/api' + chemin, { method: methode, headers: { ...(corps ? { 'Content-Type': type } : {}), ...(cookie ? { Cookie: cookie } : {}), ...entetes }, body: corps ? (Buffer.isBuffer(corps) ? corps : JSON.stringify(corps)) : undefined }); return { s: r.status, d: await r.json().catch(() => ({})), cookie: r.headers.get('set-cookie')?.split(';')[0] }; },
    async entre(mail) { await m.appel('/code', { mail }); const code = lettres.filter((l) => l.a === mail && /code/.test(l.sujet)).at(-1).sujet.slice(0, 7), r = await m.appel('/entrer', { mail, code }); if (r.s !== 200) throw new Error(r.d.message); return { mail, d: r.d, cookie: r.cookie, a: (chemin, corps, plus = {}) => m.appel(chemin, corps, { cookie: r.cookie, ...plus }) }; },
    async client(mail = 'client@exemple.dz', credits = 1000) { const p = await m.entre(mail); if (credits) { const e = await m.entre('equipe@exemple.dz'); await e.a('/gestion/crediter', { mail, credits: credits - 20 }); } p.photo = (await p.a('/photos', JPG, { type: 'image/jpeg' })).d.id; p.solde = async () => (await p.a('/moi')).d.credits; p.creer = (d) => p.a('/creer', { type: 'image', recette: 'blanc', niveau: 'pro', format: '1:1', photos: [p.photo], ...d }); return p; },
    async chargily(ref, montant, type = 'checkout.paid', cle = CHARGILY) { const b = JSON.stringify({ type, data: { id: ref, amount: montant, currency: 'dzd', metadata: null } }); return (await fetch(url + '/api/chargily', { method: 'POST', headers: { signature: createHmac('sha256', cle).update(b).digest('hex') }, body: b })).status; },
    async stripe(ref, centimes) { const b = JSON.stringify({ type: 'checkout.session.completed', data: { object: { id: ref, amount_total: centimes, currency: 'eur', payment_status: 'paid', payment_intent: 'pi_1' } } }), ts = Math.floor(t / 1000); return (await fetch(url + '/api/stripe', { method: 'POST', headers: { 'stripe-signature': `t=${ts},v1=${createHmac('sha256', SIGNE).update(`${ts}.${b}`).digest('hex')}` }, body: b })).status; } });
}
