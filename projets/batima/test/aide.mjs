import { createHmac } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Base } from '../base.mjs';
import { Paiement } from '../paiement.mjs';
import { creerServeur } from '../serveur.mjs';

export const JOUR = 864e5, CHARGILY = 'test_sk_essai', SIGNE = 'whsec_essai';
/* Un Batima d'essai : horloge réglable, courrier gardé en mémoire, banques imitées. */
export async function ouvrir(o = {}) {
  let t = Date.UTC(2027, 0, 10, 19), n = 0; const lettres = [], banque = [];
  const chercher = async (url, init) => { const refus = m.panne; banque.push({ url, ...init }); n++; const d = url.includes('chargily') ? { id: `chk_${n}`, checkout_url: `https://pay.chargily.dz/test/${n}` } : url.includes('refunds') ? { id: `re_${n}` } : { id: `cs_${n}`, url: `https://checkout.stripe.com/${n}` }; return { ok: !refus, status: refus ? 500 : 200, json: async () => d }; };
  const dossier = mkdtempSync(join(tmpdir(), 'batima-essai-'));
  const base = new Base(), s = creerServeur({ base, dossier, secret: 's'.repeat(40), admins: ['equipe@exemple.dz'], maintenant: () => t, courriel: async (l) => { lettres.push(l); }, paiement: new Paiement({ chargily: CHARGILY, stripe: 'sk_test_x', stripeSignature: SIGNE, chercher }), ...o });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); s.unref(); // un test raté ne bloque pas la suite
  const url = `http://127.0.0.1:${s.address().port}`;
  const m = {
    url, base, lettres, banque, s, dossier, panne: false, get t() { return t; }, avance(ms) { t += ms; }, fixe(x) { t = x; }, fermer: () => new Promise((r) => { s.close(() => { rmSync(dossier, { recursive: true, force: true }); r(); }); s.closeAllConnections(); }),
    async appel(chemin, corps, { cookie, methode = corps ? 'POST' : 'GET', entetes = {} } = {}) { const r = await fetch(url + '/api' + chemin, { method: methode, headers: { ...(corps ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...entetes }, body: corps ? JSON.stringify(corps) : undefined }); return { s: r.status, d: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }; },
    code: (mail) => lettres.filter((l) => l.a === mail && /ton code/.test(l.sujet)).at(-1).sujet.slice(0, 7).replace(' ', ''),
    async entre(mail, prenom = '') { await m.appel('/code', { courriel: mail }); const r = await m.appel('/entrer', { courriel: mail, code: m.code(mail), prenom }); if (r.s !== 200) throw new Error(r.d.message); const c = r.cookie; return { mail, cookie: c, a: (chemin, corps, methode) => m.appel(chemin, corps, { cookie: c, methode }) }; },
    async formateur(mail, nom) { const p = await m.entre(mail, nom), r = await p.a('/enseigner', { nom, metier: 'Métier', rib: '007 0001' }); p.code = r.d.code; p.id = base.un('SELECT id FROM comptes WHERE courriel = ?', mail).id; return p; },
    /* une vidéo déjà convertie, pour les tests qui ne parlent pas de conversion */
    pret(auteur, cours, duree = 600) { const id = String(++n).padStart(24, 'a'); base.faire("INSERT INTO videos (id, auteur, cours, nom, taille, statut, duree, l, h, son, cree_le, maj) VALUES (?, ?, ?, 'v.mp4', 1000, 'pret', ?, 1280, 720, -18, ?, ?)", id, auteur, cours, duree, t, t); return id; },
    remplir(c, videos) { return Object.assign(c, { accroche: 'Tu répares une chaise bancale chez toi.', description: 'Un cours pour apprendre à recoller, serrer et poncer une chaise en bois, avec des outils simples, du début à la fin. On travaille sur une vraie chaise.', acquis: ['Démonter', 'Recoller', 'Poncer'], image: PIXEL, sections: [{ id: 'sect1', titre: 'Pour commencer', lecons: videos.map((v, i) => ({ id: `lecon${i + 1}`, titre: `Leçon ${i + 1}`, gratuit: i === 0, video: v, soustitres: i === 0 ? 'WEBVTT\n\n00:00.000 --> 00:02.000\nBonjour' : null })) }] }); },
    /* un cours en ligne, avec n leçons de `duree` secondes */
    async enLigne(p, titre = 'Réparer une chaise', n2 = 2, duree = 600, equipe) { const e = equipe || (m.equipe ||= await m.entre('equipe@exemple.dz')), c = (await p.a('/studio/creer', { titre, cat: Object.keys(CATS)[0] })).d; m.remplir(c, Array.from({ length: n2 }, () => m.pret(p.id, c.id, duree))); for (const [u, b] of [['/studio/enregistrer', c], ['/studio/envoyer', { id: c.id }]]) { const r = await p.a(u, b); if (r.s !== 200) throw new Error(r.d.message); } const r = await e.a('/equipe/decider', { id: c.id, ok: true }); if (r.s !== 200) throw new Error(r.d.message); return (await m.appel(`/cours?x=${c.id}`)).d; },
    /* regarder `secondes` de vidéo, douze par douze, comme le lecteur */
    async regarde(p, c, lecon, secondes) { for (let s2 = secondes; s2 > 0; s2 -= 60) { m.avance(60e3); const r = await p.a('/avancer', { cours: c.id, lecon, plus: Math.min(60, s2), position: 10 }); if (r.s !== 200) throw new Error(r.d.message); } },
    async chargily(ref, montant, type = 'checkout.paid', cle = CHARGILY) { const b = JSON.stringify({ id: 'ev', entity: 'event', type, data: { id: ref, status: 'paid', amount: montant, currency: 'dzd', metadata: null } }); const r = await fetch(url + '/api/chargily', { method: 'POST', headers: { signature: createHmac('sha256', cle).update(b).digest('hex') }, body: b }); return r.status; },
    async stripe(ref, centimes, type = 'checkout.session.completed', decale = 0) { const b = JSON.stringify({ type, data: { object: { id: ref, amount_total: centimes, currency: 'eur', payment_status: 'paid', payment_intent: 'pi_1' } } }), ts = Math.floor(t / 1000) - decale; const r = await fetch(url + '/api/stripe', { method: 'POST', headers: { 'stripe-signature': `t=${ts},v1=${createHmac('sha256', SIGNE).update(`${ts}.${b}`).digest('hex')}` }, body: b }); return r.status; },
    async achete(p, abo = 'mois', monnaie = 'da', de) { const r = await p.a('/payer', { abo, monnaie, moyen: 'edahabia', de }); if (r.s !== 200) return r; const ref = base.un('SELECT ref, montant FROM achats ORDER BY rowid DESC LIMIT 1'); await (monnaie === 'eur' ? m.stripe(ref.ref, ref.montant * 100) : m.chargily(ref.ref, ref.montant)); return r; },
  };
  return m;
}
export const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const { RUBRIQUES: CATS } = await import('../../../sites/batima/js/regles.js');
