// Le serveur, comme un navigateur le voit : entrer, tenir le comptoir, payer, et tout ce qui doit être refusé.
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { inflateSync } from 'node:zlib';
import { fabriquer, lireCarte } from '../codes.mjs';
import { icone } from '../icone.mjs';
import { CHARGILY, JOUR, SECRET, ouvrir } from './aide.mjs';

const avec = (nom, f, o) => it(nom, async () => { const x = await ouvrir(o); try { await f(x); } finally { await x.fermer(); } });

avec('on entre avec un code reçu par e-mail, dans sa langue', async ({ appareil, lettres, base }) => {
  const a = appareil(); assert.equal((await a('boutiques')).code, 'entrer'); assert.equal((await a('entrer', { mail: 'pas une adresse' })).code, 'mail'); await a('entrer', { mail: 'Samia@Exemple.fr', langue: 'ar' }); assert.match(lettres[0].texte, /رمزك/); assert.equal(lettres[0].a, 'samia@exemple.fr');
  const code = /(\d{3}) (\d{3})/.exec(lettres[0].sujet).slice(1).join(''), faux = code === '000000' ? '111111' : '000000'; assert.equal((await a('code', { mail: 'samia@exemple.fr', code: faux })).code, 'code-faux');
  const r = await a('code', { mail: 'samia@exemple.fr', code }); assert.equal(r.statut, 200); assert.match(r.cookie, /HttpOnly; SameSite=Lax/); assert.deepEqual((await a('boutiques')).d.boutiques, []); assert.equal((await a('code', { mail: 'samia@exemple.fr', code })).code, 'code-perime', 'un code ne sert qu’une fois');
  assert.ok(!JSON.stringify(base.pre('SELECT * FROM sessions').all()).includes(r.cookie.slice(6, 38)), 'la base ne garde que l’empreinte'); await a('sortir'); assert.equal((await a('boutiques')).code, 'entrer');
});
avec('un code se périme, et ne se devine pas', async ({ appareil, lettres, h }) => {
  const a = appareil(); await a('entrer', { mail: 'a@b.fr' }); const code = /(\d{3}) (\d{3})/.exec(lettres[0].sujet).slice(1).join(''), faux = code === '000000' ? '111111' : '000000'; for (let i = 0; i < 5; i++) await a('code', { mail: 'a@b.fr', code: faux }); assert.equal((await a('code', { mail: 'a@b.fr', code })).code, 'trop');
  await a('entrer', { mail: 'a@b.fr' }); h.t += 11 * 6e4; assert.equal((await a('code', { mail: 'a@b.fr', code: '123456' })).code, 'code-perime'); for (let i = 0; i < 4; i++) await a('entrer', { mail: 'a@b.fr' }); assert.equal((await a('entrer', { mail: 'a@b.fr' })).statut, 429);
});
avec('le trajet entier : la carte, le comptoir, l’ami, le merci', async ({ appareil }) => {
  const p = appareil(), k = appareil(); await p.entrer('patron@exemple.fr'); const b = await p.magasin(); assert.equal(b.slug, 'cafe-du-port'); const lui = { boutique: b.id };
  const { jeton } = (await k('inscrire', { b: b.slug, prenom: 'Karima', tel: '0550 11 22 33', accord: true })).d; let c = (await k('carte', { j: jeton })).d; assert.equal(c.points, 2); const t = (await p('chercher', { ...lui, q: `ZIDLI:${c.code}` })).d.clients[0]; assert.equal(t.prenom, 'Karima');
  const r = await p('passer', { ...lui, client: t.id, montant: 25000, cle: 'k1' }); assert.equal(r.d.client.points, 3); assert.equal((await p('passer', { ...lui, client: t.id, montant: 25000, cle: 'k1' })).d.passage, r.d.passage, 'un double envoi ne compte qu’une fois'); c = (await k('carte', { j: jeton })).d; assert.equal(c.passages, 1); assert.equal(c.cadeaux[0].sorte, 'retour');
  const ami = appareil(), v = (await ami('vitrine', { b: b.slug, a: c.invite })).d; assert.equal(v.par.nom, 'Karima'); const ja = (await ami('inscrire', { b: b.slug, a: c.invite, prenom: 'Rafik', tel: '0660112233', accord: false })).d.jeton; assert.ok(!(await k('carte', { j: jeton })).d.cadeaux.some((g) => g.sorte === 'merci'));
  const ca = (await ami('carte', { j: ja })).d, id = (await p('chercher', { ...lui, q: ca.code })).d.clients[0].id; await p('passer', { ...lui, client: id, cle: 'k2' }); assert.ok((await k('carte', { j: jeton })).d.cadeaux.some((g) => g.sorte === 'merci')); assert.equal((await p('resultats', lui)).d.ami, 1);
  assert.equal((await p('ecrire', { ...lui, client: id, sorte: 'geste' })).code, 'accord', 'on n’écrit pas à quelqu’un qui a dit non');
});
avec('un magasin ne voit rien d’un autre', async ({ appareil, base }) => {
  const a = appareil(), z = appareil(); await a.entrer('a@b.fr'); await z.entrer('z@b.fr'); const b = await a.magasin(), w = await z.magasin({ nom: 'Pizza Nord' }); await a('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233' }); const c = base.un('clients', { boutique: b.id });
  for (const [x, d] of [['clients', {}], ['fiche', { client: c.id }], ['modifier', { nom: 'Volé' }], ['resultats', {}], ['equipe', {}], ['activer', { code: 'ZID-AAAA-AAAA' }], ['payer', { duree: 'mois' }], ['gerer', {}]]) assert.equal((await z(x, { boutique: b.id, ...d })).code, 'boutique', x);
  for (const x of ['fiche', 'passer', 'geste', 'effacer-client']) assert.equal((await z(x, { boutique: w.id, client: c.id, texte: 'x' })).code, 'client', x); assert.equal(base.un('boutiques', { id: b.id }).nom, 'Café du Port'); assert.equal((await appareil()('clients', { boutique: b.id })).code, 'entrer');
});
avec('un vendeur tient le comptoir, sans les numéros ni les chiffres', async ({ appareil }) => {
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(), lui = { boutique: b.id }; await p('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233' }); const [e] = (await p('equipe-ajouter', { ...lui, prenom: 'Yanis' })).d.equipe, y = appareil({ 'X-Equipe': e.jeton });
  assert.equal((await y('caisse')).d.equipier, 'Yanis'); assert.ok(!('amenes' in (await y('caisse')).d.boutique)); const [c] = (await y('chercher', { q: 'lina' })).d.clients; assert.equal(c.tel, '…2233'); assert.equal((await y('passer', { client: c.id, cle: 'y1' })).statut, 200); assert.equal((await p('caisse', lui)).d.derniers[0].qui, 'Yanis');
  for (const x of ['clients', 'fiche', 'resultats', 'modifier', 'equipe', 'equipe-ajouter', 'voisins', 'conseils', 'ecrire', 'geste', 'effacer-client', 'boutiques', 'creer']) assert.equal((await y(x, { client: c.id })).statut, 403, x); for (const x of ['activer', 'payer', 'gerer']) assert.equal((await y(x)).code, 'entrer', x);
  await p('equipe-oter', { ...lui, id: e.id }); assert.equal((await y('caisse')).code, 'entrer');
});
avec('Chargily : le mois s’ouvre après une vraie confirmation, une seule fois', async ({ appareil, banque, chargily, h }) => {
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(), lui = { boutique: b.id }; assert.match((await p('payer', { ...lui, duree: 'mois', moyen: 'cib', langue: 'ar' })).d.url, /^https:\/\/pay\.chargily\.net/); const { url, corps } = banque[0]; assert.match(url, /\/test\/api\/v2\/checkouts$/); assert.deepEqual([corps.amount, corps.currency, corps.payment_method, corps.locale], [2900, 'dzd', 'cib', 'ar']);
  const paye = { id: 'ch_1', amount: 2900, currency: 'dzd', metadata: corps.metadata }, plus = async () => (await p('boutiques')).d.boutiques[0]; assert.equal(await chargily('checkout.paid', paye, 'autre'), 403); assert.equal((await plus()).plus, false); await chargily('checkout.paid', { ...paye, amount: 100 }); assert.equal((await plus()).plus, false);
  assert.equal(await chargily('checkout.paid', paye), 200); await chargily('checkout.paid', paye); const x = await plus(); assert.equal(x.plus, true); assert.equal(Math.round((x.plus_fin - h.t) / JOUR), 31); assert.equal(x.abonne, false); assert.ok(CHARGILY);
});
avec('Stripe : l’abonnement s’ouvre, se renouvelle, puis s’arrête', async ({ appareil, banque, stripe, h }) => {
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin({ pays: 'FR' }), lui = { boutique: b.id }, vue = async () => (await p('boutiques')).d.boutiques[0]; assert.equal((await p('gerer', lui)).code, 'paiement'); await p('payer', { ...lui, duree: 'an' }); const { corps } = banque[0]; assert.equal(corps.mode, 'subscription'); assert.equal(corps['line_items[0][price_data][unit_amount]'], '19000'); assert.equal(corps['line_items[0][price_data][recurring][interval]'], 'year');
  const s = { id: 'cs_1', payment_status: 'paid', amount_total: 19000, currency: 'eur', metadata: { achat: corps['metadata[achat]'] }, customer: 'cus_1', subscription: 'sub_1' }; assert.equal(await stripe('checkout.session.completed', s, 'faux'), 403); await stripe('checkout.session.completed', s); let x = await vue(); assert.equal(x.plus && x.abonne, true); assert.equal((await p('payer', { ...lui, duree: 'mois' })).code, 'paiement', 'pas deux abonnements'); assert.match((await p('gerer', lui)).d.url, /billing/);
  h.t += 366 * JOUR; const fin = h.t + 365 * JOUR, f = { id: 'in_2', billing_reason: 'subscription_cycle', subscription: 'sub_1', lines: { data: [{ period: { end: fin / 1000 } }] } }; await p.entrer('a@b.fr'); await stripe('invoice.paid', f); await stripe('invoice.paid', f); x = await vue(); assert.equal(Math.round((x.plus_fin - fin) / JOUR), 2); await stripe('customer.subscription.deleted', { id: 'sub_1' }); x = await vue(); assert.equal(x.abonne, false); assert.equal(x.plus, true, 'le temps payé reste');
});
avec('un code vendu au comptoir ouvre Zidli Plus une seule fois', async ({ appareil, base, h }) => {
  const [x, y] = fabriquer(base, SECRET, { nombre: 2, jours: 366, note: 'Karim, espèces' }); assert.match(x, /^ZID-[A-Z2-9]{4}-[A-Z2-9]{4}$/); assert.notEqual(x, y); assert.ok(!JSON.stringify(base.pre('SELECT * FROM cartes').all()).includes(lireCarte(x)));
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(), lui = { boutique: b.id }, r = await p('activer', { ...lui, code: x.toLowerCase().replaceAll('-', ' ') }); assert.equal(r.d.plus, true); assert.equal(Math.round((r.d.plus_fin - h.t) / JOUR), 366); assert.equal((await p('activer', { ...lui, code: x })).code, 'carte-plus'); assert.equal((await p('activer', { ...lui, code: 'ZID-AAAA-AAAA' })).code, 'carte-plus');
  assert.equal(Math.round(((await p('activer', { ...lui, code: y })).d.plus_fin - h.t) / JOUR), 732, 'le temps s’ajoute'); for (let i = 0; i < 10; i++) await p('activer', { ...lui, code: 'ZID-BBBB-BBBB' }); assert.equal((await p('activer', { ...lui, code: 'ZID-BBBB-BBBB' })).statut, 429);
});
avec('un autre site ne peut pas faire agir quelqu’un', async ({ appareil, racine }) => {
  const p = appareil(); await p.entrer('a@b.fr'); assert.equal((await p('creer', { nom: 'X' }, { Origin: 'https://ailleurs.exemple' })).statut, 403); assert.equal((await fetch(`${racine}/api/boutiques`)).status, 405); assert.equal((await fetch(`${racine}/api/creer`, { method: 'POST', body: '{}', headers: { 'Content-Type': 'text/plain' } })).status, 415); assert.equal((await p('constructor')).statut, 404); assert.equal((await p('creer', { nom: 'x'.repeat(3e5) })).statut, 413);
});
avec('le site installé : sans les phrases de démonstration, et rien d’autre que le site', async ({ racine }) => {
  const lire = async (c) => { const r = await fetch(racine + c); return [r.status, await r.text(), r.headers]; }; const [s, h, e] = await lire('/'); assert.equal(s, 200); assert.ok(!h.includes('demos.bornzstudio.com') && !h.includes('<!--demo-->') && !h.includes('dans une démonstration')); assert.match(e.get('content-security-policy'), /frame-ancestors 'self'/); assert.match((await lire('/js/config.js'))[1], /API = '\/api'/);
  for (const c of ['/app/', '/c/', '/essai/', '/mentions/', '/app/app.webmanifest', '/img/partage.jpg']) assert.equal((await lire(c))[0], 200, c); for (const c of ['/../../CLAUDE.md', '/%2e%2e/%2e%2e/CLAUDE.md', '/.git/config', '/..%2f..%2fprojets/zidli/serveur.mjs', '/rien']) assert.equal((await lire(c))[0], 404, c);
});
avec('la carte s’installe avec le nom et le store du magasin', async ({ appareil, racine }) => {
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(), { jeton } = (await p('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233' })).d, m = await (await fetch(`${racine}/c/carte.webmanifest?j=${jeton}`)).json(); assert.equal(m.name, 'Café du Port'); assert.equal(m.start_url, `./?j=${jeton}`);
  const r = await fetch(`${racine}/c/${m.icons[0].src}`), i = Buffer.from(await r.arrayBuffer()); assert.equal(r.headers.get('content-type'), 'image/png'); assert.equal(i.readUInt32BE(16), 192); assert.equal((await fetch(`${racine}/c/carte.webmanifest?j=faux`)).status, 404); const n = 64, x = icone({ c1: '#112233', c2: '#ffcc00' }, n), d = x.indexOf('IDAT'), px = inflateSync(x.subarray(d + 4, d + 4 + x.readUInt32BE(d - 4))); assert.equal(px.length, n * (n * 3 + 1)); assert.deepEqual([...px.subarray(1, 4)], [0x11, 0x22, 0x33]);
});
avec('mille téléphones derrière la même adresse gardent leur carte ; deviner un lien, non', async ({ appareil, base }) => {
  const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(), { jeton } = (await p('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233' })).d, serie = (n, j) => Promise.all(Array.from({ length: n }, () => p('carte', { j }))); for (let i = 0; i < 6; i++) await serie(110, 'x'.repeat(24)); assert.equal((await p('carte', { j: 'x'.repeat(24) })).statut, 429); assert.equal((await p('carte', { j: jeton })).statut, 200); assert.equal(base.compter('clients'), 1);
});
avec('sans e-mail branché, seule l’équipe entre', async ({ appareil }) => { const a = appareil(); assert.equal((await a('entrer', { mail: 'a@b.fr' })).code, 'prive'); assert.equal((await a.entrer('patron@exemple.fr')).statut, 200); }, { prive: true });
