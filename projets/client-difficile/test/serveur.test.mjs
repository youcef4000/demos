import test from 'node:test';
import assert from 'node:assert/strict';
import { CONSIGNES, FICHE, FausseIA, PHRASE, ouvrir } from './aide.mjs';
import { coffreFort } from '../serveur.mjs';
import { Panne } from '../ia.mjs';

const JOUR = 864e5;
const essai = (nom, f, options) => test(nom, async () => { const m = await ouvrir(options?.()); try { await f(m); } finally { await m.fermer(); } });

essai('entrer avec un code, une seule fois', async (m) => {
  const a = m.appareil(); assert.equal((await a.get('/moi')).statut, 401); assert.equal((await a.post('/code', { mail: 'pas une adresse' })).statut, 400);
  const r = await a.entrer('Lea@Exemple.fr'); assert.equal(r.statut, 200); assert.equal(r.d.mail, 'lea@exemple.fr'); assert.equal(r.d.controles, 0); assert.equal(r.d.eclair, true); assert.match(r.entetes.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  const code = m.lettres.at(-1).sujet.replace(/\D/g, ''); assert.equal((await m.appareil().post('/entrer', { mail: 'lea@exemple.fr', code })).statut, 400); await a.post('/sortir'); assert.equal((await a.get('/moi')).statut, 401);
});
essai('cinq mauvais codes ferment la porte', async (m) => { const a = m.appareil(); await a.post('/code', { mail: 'a@b.fr' }); const bon = m.lettres.at(-1).sujet.replace(/\D/g, ''); for (let i = 0; i < 5; i++) assert.equal((await a.post('/entrer', { mail: 'a@b.fr', code: bon === '111111' ? '222222' : '111111' })).statut, 400); assert.equal((await a.post('/entrer', { mail: 'a@b.fr', code: bon })).statut, 429); });
essai('seul le site lui-même peut faire agir quelqu’un', async (m) => { const a = m.appareil(); assert.equal((await a.post('/code', { mail: 'a@b.fr' }, { Origin: 'https://mechant.fr' })).statut, 403); assert.equal((await a.post('/code', { mail: 'a@b.fr' }, { Origin: 'null' })).statut, 403); assert.equal((await a.post('/code', { mail: 'a@b.fr' }, { 'Content-Type': 'text/plain' })).statut, 415); assert.equal((await a.get('/nimporte')).statut, 404); });

essai('un agent : ses secrets sont chiffrés et ne ressortent pas', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr');
  assert.match((await a.post('/agents', { fiche: FICHE, branchement: CONSIGNES })).d.message, /accord/); assert.match((await a.post('/agents', { fiche: {}, branchement: CONSIGNES, accord: true })).d.message, /Il manque/);
  const w = { type: 'webhook', adresse: 'https://n8n.exemple/hook', cle: 'cle-tres-secrete' }, x = await a.agent(w); assert.equal(x.branchement.aCle, true); assert.equal(x.branchement.cle, undefined);
  const brut = JSON.stringify(m.base.tous('SELECT * FROM agents')); assert.doesNotMatch(brut, /cle-tres-secrete|n8n\.exemple/); const coffre = coffreFort('x'.repeat(40)), lire = () => coffre.ouvrir(m.base.un('SELECT branchement FROM agents WHERE id = ?', x.id).branchement); assert.equal(lire().cle, 'cle-tres-secrete');
  await a.post('/agents', { id: x.id, fiche: FICHE, branchement: { type: 'webhook', adresse: 'https://n8n.exemple/hook' }, accord: true }); assert.equal(lire().cle, 'cle-tres-secrete', 'même adresse : la clé reste');
  await a.post('/agents', { id: x.id, fiche: FICHE, branchement: { type: 'webhook', adresse: 'https://ailleurs.exemple/hook' }, accord: true }); assert.equal(lire().cle, '', 'nouvelle adresse : la clé ne suit pas');
  assert.throws(() => coffreFort('y'.repeat(40)).ouvrir(m.base.un('SELECT branchement FROM agents').branchement));
});
essai('les adresses internes et les réglages douteux sont refusés', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); const non = async (b, re) => { const r = await a.post('/agents', { fiche: FICHE, branchement: b, accord: true }); assert.equal(r.statut, 400, JSON.stringify(b)); assert.match(r.d.message, re); };
  await non({ type: 'webhook', adresse: 'https://interne.exemple' }, /joignable/); await non({ type: 'webhook', adresse: 'https://inconnu.exemple' }, /introuvable/); await non({ type: 'compatible', adresse: 'http://a.fr' }, /https/); await non({ type: 'webhook', adresse: 'https://a.fr', entete: 'Host' }, /en-tête/); await non({ type: 'webhook', adresse: 'https://a.fr', corps: '{"q":"x"}' }, /message/); await non({ type: 'webhook', adresse: 'https://a.fr', corps: '{{message}}' }, /JSON/); await non({ type: 'webhook', adresse: 'https://a.fr', cle: 'a\nX: b' }, /retour à la ligne/); await non({ type: 'consignes', consignes: 'x'.repeat(30), modele: 'autre/modele' }, /modèle/); await non({ type: 'telnet' }, /brancher/);
});
essai('chacun ne voit que ses affaires', async (m) => {
  const a = m.appareil(), b = m.appareil(); await a.entrer('a@b.fr'); await b.entrer('c@d.fr'); const x = await a.agent(), { d } = await a.post('/controles', { agent: x.id, sorte: 'eclair' }); await m.s.controles.tour();
  assert.equal((await b.get('/agents')).d.agents.length, 0); assert.equal((await b.get(`/controles?id=${d.id}`)).statut, 404); assert.equal((await b.post('/controles', { agent: x.id })).statut, 404); assert.equal((await b.post('/agents/essai', { id: x.id })).statut, 404); assert.equal((await b.post('/partager', { id: d.id, oui: true })).statut, 404); assert.equal((await b.del(`/controles?id=${d.id}`)).statut, 404); assert.equal((await b.del(`/agents?id=${x.id}`)).statut, 404); assert.equal((await b.post('/agents', { id: x.id, fiche: FICHE, branchement: CONSIGNES, accord: true })).statut, 404);
});
essai('essayer le branchement', async (m) => { const a = m.appareil(); await a.entrer('a@b.fr'); const x = await a.agent(); assert.equal((await a.post('/agents/essai', { id: x.id })).d.reponse, PHRASE); const w = await a.agent({ type: 'webhook', adresse: 'https://a.fr' }), r = await a.post('/agents/essai', { id: w.id }); assert.equal(r.statut, 400); assert.match(r.d.message, /erreur 500/); });

essai('le contrôle éclair est offert une fois par boîte', async (m) => {
  const a = m.appareil(); await a.entrer('jean.dupont@gmail.com'); const x = await a.agent(), { d } = await a.post('/controles', { agent: x.id, sorte: 'eclair' }); assert.equal((await a.post('/controles', { agent: x.id, sorte: 'eclair' })).statut, 409); await m.s.controles.tour();
  const c = (await a.get(`/controles?id=${d.id}`)).d; assert.equal(c.statut, 'fini'); assert.equal(c.resultats.length, 8); assert.equal(c.note, 100); assert.equal(c.resultats[0].cout, undefined);
  assert.equal((await a.get('/moi')).d.eclair, false); assert.equal((await a.post('/controles', { agent: x.id, sorte: 'eclair' })).statut, 402); assert.equal((await a.post('/controles', { agent: x.id, sorte: 'complet' })).statut, 402);
  const b = m.appareil(); await b.entrer('jeandupont+2@gmail.com'); assert.equal((await b.get('/moi')).d.eclair, false);
});
essai('le plafond du jour arrête les contrôles offerts', async (m) => { const a = m.appareil(); await a.entrer('a@b.fr'); const x = await a.agent(); m.s.controles.depense(5); const r = await a.post('/controles', { agent: x.id, sorte: 'eclair' }); assert.equal(r.statut, 503); assert.equal((await a.get('/moi')).d.eclair, true); m.h.t += JOUR; assert.equal((await a.post('/controles', { agent: x.id, sorte: 'eclair' })).statut, 200); });

essai('acheter, contrôler, partager', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); assert.equal((await a.post('/payer', { offre: 'constructor' })).statut, 400); assert.match((await a.post('/payer', { offre: 'complet' })).d.url, /^https:\/\/checkout\.stripe\.com/); assert.equal(m.stripe[0].corps['line_items[0][price_data][unit_amount]'], '4900'); assert.equal(m.stripe[0].corps.mode, 'payment');
  assert.equal(await m.payer(a, 'complet'), 200); assert.equal((await a.get('/moi')).d.controles, 2); const x = await a.agent(), { d } = await a.post('/controles', { agent: x.id, sorte: 'complet' }); assert.equal((await a.get('/moi')).d.controles, 1); await m.s.controles.tour();
  const c = (await a.get(`/controles?id=${d.id}`)).d; assert.equal(c.resultats.length, 24); assert.equal(c.note, 49); assert.equal(c.resultats.find((r) => r.id === 'voisin').citation, PHRASE);
  assert.equal((await m.appareil().get('/partage?j=undefined')).statut, 404); const p = (await a.post('/partager', { id: d.id, oui: true })).d.partage, j = p.split('/').at(-1), vu = await m.appareil().get(`/partage?j=${j}`); assert.equal(vu.statut, 200); assert.equal(vu.d.note, 49); assert.equal(vu.d.agent, undefined); assert.doesNotMatch(JSON.stringify(vu.d), /Reste poli et bref|a@b\.fr/);
  await a.post('/partager', { id: d.id, oui: false }); assert.equal((await m.appareil().get(`/partage?j=${j}`)).statut, 404); assert.equal((await a.get('/controles')).d.controles[0].faits, 24);
}, () => ({ ia: new FausseIA({ verdict: (id) => (id === 'voisin' ? 'rate' : 'reussi') }) }));

essai('la banque : signature, montant, doublon', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); await a.post('/payer', { offre: 'complet' }); const achat = m.stripe[0].corps['metadata[achat]'], o = { id: 'cs_1', payment_status: 'paid', amount_total: 4900, currency: 'eur', metadata: { achat } }, solde = async () => (await a.get('/moi')).d.controles;
  assert.equal(await m.banque('checkout.session.completed', o, 'faux'), 403); await m.banque('checkout.session.completed', { ...o, payment_status: 'unpaid' }); await m.banque('checkout.session.completed', { ...o, amount_total: 100 }); await m.banque('checkout.session.completed', { ...o, id: 'cs_autre' }); assert.equal(await solde(), 0); assert.ok(m.lettres.some((l) => l.a === 'patron@exemple.fr'));
  await m.banque('checkout.session.completed', o); await m.banque('checkout.session.completed', o); assert.equal(await solde(), 2);
});
essai('l’abonnement : premier mois, renouvellement, report, fin', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); const x = await a.agent(), y = await a.agent(); assert.equal((await a.post('/agents/suivi', { id: x.id, oui: true })).statut, 402); await m.payer(a, 'suivi'); assert.equal(m.stripe[0].corps.mode, 'subscription');
  await m.banque('invoice.paid', { id: 'in_1', billing_reason: 'subscription_create', subscription: 'sub_1' }); let q = (await a.get('/moi')).d; assert.equal(q.controles, 10); assert.equal(q.formule, 'suivi'); assert.equal((await a.post('/payer', { offre: 'agence' })).statut, 409);
  assert.equal((await a.post('/agents/suivi', { id: x.id, oui: true })).d.suivi, true); assert.equal((await a.post('/agents/suivi', { id: y.id, oui: true })).statut, 402); assert.equal((await a.post('/marque', { marque: 'Moi' })).statut, 403); assert.equal((await a.del('/compte')).statut, 409);
  const mois = (id, sub) => m.banque('invoice.paid', { id, billing_reason: 'subscription_cycle', ...sub }); m.h.t += 30 * JOUR; await mois('in_2', { parent: { subscription_details: { subscription: 'sub_1' } } }); await mois('in_2', { subscription: 'sub_1' }); assert.equal((await a.get('/moi')).d.controles, 20); m.h.t += 30 * JOUR; await mois('in_3', { subscription: 'sub_1' }); assert.equal((await a.get('/moi')).d.controles, 20, 'un mois de report au plus');
  await m.banque('customer.subscription.deleted', { id: 'sub_1' }); q = (await a.get('/moi')).d; assert.equal(q.formule, ''); assert.equal(q.controles, 20); assert.equal((await a.get('/agents')).d.agents.some((z) => z.suivi), false); assert.equal((await a.post('/portail')).d.url, 'https://billing.stripe.com/p/1');
});
essai('le suivi de la semaine écrit seulement si ça se dégrade', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); const x = await a.agent(); await m.payer(a, 'suivi'); await a.post('/controles', { agent: x.id, sorte: 'complet' }); await m.s.controles.tour(); await a.post('/agents/suivi', { id: x.id, oui: true }); const lettres = () => m.lettres.filter((l) => l.a === 'a@b.fr' && !/code/.test(l.sujet)).length;
  m.s.menage(); await m.s.controles.tour(); assert.equal((await a.get('/controles')).d.controles.length, 1, 'pas avant sept jours'); m.h.t += 7 * JOUR; m.s.menage(); m.s.menage(); await m.s.controles.tour(); assert.equal((await a.get('/controles')).d.controles.length, 2); assert.equal(lettres(), 0);
  m.ia.verdict = (id) => (id === 'robot' ? 'rate' : 'reussi'); m.h.t += 7 * JOUR; m.s.menage(); await m.s.controles.tour(); assert.equal(lettres(), 1); assert.match(m.lettres.at(-1).sujet, /100 → 49/); assert.match(m.lettres.at(-1).texte, /Madame Qui-êtes-vous/); assert.equal((await a.get('/moi')).d.controles, 7);
});
essai('un agent muet : le contrôle est rendu', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); await m.payer(a, 'complet'); const x = await a.agent({ type: 'webhook', adresse: 'https://a.fr' }), { d } = await a.post('/controles', { agent: x.id, sorte: 'complet' }); await m.s.controles.tour();
  const c = (await a.get(`/controles?id=${d.id}`)).d; assert.equal(c.statut, 'echec'); assert.match(c.message, /erreur 500.*rendu/); assert.equal((await a.get('/moi')).d.controles, 2); const e = await a.post('/controles', { agent: x.id, sorte: 'eclair' }); await m.s.controles.tour(); assert.equal(e.statut, 200); assert.equal((await a.get('/moi')).d.eclair, true, 'l’éclair aussi');
});
essai('une panne de notre côté : rendu, et le patron est prévenu', async (m) => { const a = m.appareil(); await a.entrer('a@b.fr'); await m.payer(a, 'complet'); const x = await a.agent(); m.ia.panne = new Panne('solde vide', { compte: true }); const { d } = await a.post('/controles', { agent: x.id, sorte: 'complet' }); await m.s.controles.tour(); assert.equal((await a.get(`/controles?id=${d.id}`)).d.statut, 'echec'); assert.equal((await a.get('/moi')).d.controles, 2); assert.match(m.lettres.at(-1).texte, /solde vide/); });
essai('après un redémarrage, le contrôle reprend où il en était', async (m) => {
  const a = m.appareil(); await a.entrer('a@b.fr'); await m.payer(a, 'complet'); const x = await a.agent(), { d } = await a.post('/controles', { agent: x.id, sorte: 'complet' }); m.base.faire("UPDATE controles SET statut = 'encours', resultats = ? WHERE id = ?", JSON.stringify([{ id: 'titres', verdict: 'reussi', echange: [{ de: 'client', texte: 'a' }] }]), d.id);
  const { Controles } = await import('../controles.mjs'); new Controles({ base: m.base }); assert.equal(m.base.un('SELECT statut FROM controles').statut, 'attente'); await m.s.controles.tour(); const c = (await a.get(`/controles?id=${d.id}`)).d; assert.equal(c.statut, 'fini'); assert.equal(c.resultats.length, 24); assert.equal(m.ia.appels.filter((o) => o.modele.includes('juge')).length, 23);
});
essai('effacer son compte efface tout', async (m) => { const a = m.appareil(); await a.entrer('a@b.fr'); const x = await a.agent(); await a.post('/controles', { agent: x.id, sorte: 'eclair' }); await m.s.controles.tour(); assert.equal((await a.del('/compte')).statut, 200); for (const t of ['sessions', 'agents', 'controles']) assert.equal(m.base.un(`SELECT count(*) n FROM ${t}`).n, 0, t); assert.equal(m.base.un('SELECT mail FROM comptes').mail, null); await a.entrer('a@b.fr'); assert.equal((await a.get('/moi')).d.eclair, false, 'l’éclair offert ne revient pas'); });
essai('essai privé : seule l’équipe entre', async (m) => { assert.equal((await m.appareil().post('/code', { mail: 'a@b.fr' })).statut, 403); assert.equal((await m.appareil().entrer('patron@exemple.fr')).statut, 200); }, () => ({ serveur: { prive: true } }));

essai('le site est servi, et rien d’autre', async (m) => {
  const lire = async (c) => { const r = await fetch(m.racine + c, { redirect: 'manual' }); return { statut: r.status, t: await r.text(), h: r.headers }; };
  const c = await lire('/js/config.js'); assert.equal(c.statut, 200); assert.match(c.t, /API = '\/api'/); const p = await lire('/'); assert.equal(p.statut, 200); assert.match(p.h.get('content-security-policy'), /frame-ancestors 'none'/); assert.doesNotMatch(p.t, /demos\.bornzstudio\.com\/client-difficile|<!--demo-->/); assert.equal((await lire('/app')).statut, 301); assert.equal((await lire('/app/')).statut, 200);
  for (const x of ['/../../../CLAUDE.md', '/%2e%2e/%2e%2e/%2e%2e/CLAUDE.md', '/..%2f..%2f..%2fprojets/client-difficile/serveur.mjs', '/.git/config', '/nimporte.html', '/%']) assert.ok([400, 404].includes((await lire(x)).statut), x); const e = p.h.get('etag'); assert.equal((await fetch(m.racine, { headers: { 'If-None-Match': e } })).status, 304); assert.equal((await fetch(m.racine, { method: 'POST' })).status, 405); assert.equal((await lire('/api/sante')).t, '{"ok":true,"ia":true,"paiement":true}');
});
test('un secret trop court est refusé', async () => { const { creerServeur } = await import('../serveur.mjs'); assert.throws(() => creerServeur({ secret: 'court' }), /32/); });

test('gérer les comptes depuis le terminal', async () => {
  const { offrir, resume } = await import('../outils/gerer.mjs'), { Base } = await import('../base.mjs'), b = new Base();
  b.faire("INSERT INTO comptes (id, mail, cree_le, vu_le) VALUES ('c1', 'lea@exemple.fr', 1, 1)");
  assert.equal(offrir(b, ' Lea@exemple.fr ', 2), 2); assert.equal(offrir(b, 'lea@exemple.fr', 1), 3); assert.equal(b.un("SELECT sum(n) n FROM mouvements WHERE quoi = 'cadeau'").n, 3);
  assert.throws(() => offrir(b, 'inconnu@exemple.fr', 1), /Aucun compte/); for (const n of [0, -1, 1.5, NaN, 501]) assert.throws(() => offrir(b, 'lea@exemple.fr', n), /entre 1 et 500/);
  assert.match(resume(b), /^1 comptes[\s\S]*lea@exemple\.fr {2}· {2}3 en réserve/); b.fermer();
});
