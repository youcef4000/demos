import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { Base } from '../base.mjs';
import { Lecture } from '../lecture.mjs';
import { creerServeur } from '../serveur.mjs';
import { DONNEES, LE } from './aide.mjs';

let ouverts = []; after(() => ouverts.forEach((s) => s.close()));
// Un serveur neuf, derrière un faux Caddy : chaque téléphone choisit son adresse IP.
async function ouvrir(o = {}) {
  let t = LE; const base = new Base(), s = creerServeur({ base, secret: 's'.repeat(40), releve: structuredClone(DONNEES), proxy: true, maintenant: () => t, ...o, ...(o.lecture ? { lecture: o.lecture(base, () => t) } : {}) }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); ouverts.push(s); const u = `http://127.0.0.1:${s.address().port}`;
  const tel = (n, ip = `10.0.0.${n}`) => async (quoi, corps, plus = {}) => { const r = await fetch(`${u}/api/${quoi}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip, ...plus }, body: typeof corps === 'string' ? corps : JSON.stringify({ appareil: String(n).padStart(24, '0'), langue: 'fr', ...corps }) }); return { s: r.status, ...(await r.json()) }; };
  return { u, base, s, tel, avancer: (j) => { t += j * 864e5; }, etat: async (w) => (await fetch(`${u}/api/etat?w=${w}`)).json() };
}
const PROMO = { magasin: 'Supérette Essai', ou: 'Centre', w: 31, fin: '2027-01-10', lien: 'https://www.facebook.com/p/1', lignes: [{ id: 'huile', q: 5, prix: 620, ancien: 650 }] };

test('un prix se confirme à trois téléphones, sur deux connexions', async () => {
  const x = await ouvrir(); for (const [n, prix] of [[1, 90], [2, 95]]) assert.equal((await x.tel(n)('prix', { p: 'pomme-de-terre', prix, w: 31 })).s, 200); assert.deepEqual((await x.etat(31)).prix, []);
  assert.equal((await x.tel(1)('prix', { p: 'pomme-de-terre', prix: 88, w: 31 })).s, 200); assert.deepEqual((await x.etat(31)).prix, [], 'le même téléphone ne compte qu’une fois');
  await x.tel(3)('prix', { p: 'pomme-de-terre', prix: 100, w: 31 }); assert.deepEqual((await x.etat(31)).prix, [{ p: 'pomme-de-terre', w: 31, prix: 95, min: 88, max: 100, n: 3, date: '2026-12-25' }]); assert.deepEqual((await x.etat(16)).prix, []); x.avancer(15); assert.deepEqual((await x.etat(31)).prix, [], 'deux semaines plus tard, il ne vaut plus');
});
test('une seule connexion ne fabrique pas un prix', async () => { const x = await ouvrir(); for (let n = 1; n <= 9; n++) await x.tel(n, '10.9.9.9')('prix', { p: 'tomate', prix: 60, w: 31 }); assert.deepEqual((await x.etat(31)).prix, []); });
test('les prix absurdes sont refusés, les désaccords écartés', async () => {
  const x = await ouvrir(), r = await x.tel(1)('prix', { p: 'poulet', prix: 4100, w: 31 }); assert.equal(r.s, 400); assert.match(r.erreur, /trop loin/); assert.match((await x.tel(1)('prix', { p: 'poulet', prix: 4100, w: 31, langue: 'ar' })).erreur, /بعيد/); for (const c of [{ p: 'x', prix: 5, w: 31 }, { p: 'poulet', prix: 'a', w: 31 }, { p: 'poulet', prix: 400, w: 400 }]) assert.equal((await x.tel(1)('prix', c)).s, 400);
  for (const [n, prix] of [[1, 200], [2, 420], [3, 900]]) await x.tel(n)('prix', { p: 'poulet', prix, w: 31 }); assert.deepEqual((await x.etat(31)).prix, []);
});
test('promo : publiée, confirmée, puis effacée quand c’est fini', async () => {
  const x = await ouvrir(), a = await x.tel(1)('promos', PROMO); assert.equal(a.s, 200); let [p] = (await x.etat(31)).promos; assert.equal(p.magasin, 'Supérette Essai'); assert.equal(p.vrai, 0); assert.equal(p.verifie, false); assert.equal(p.appareil, undefined);
  assert.equal((await x.tel(2)('promos', PROMO)).i, a.i, 'la même promo ne se répète pas'); [p] = (await x.etat(31)).promos; assert.equal(p.vrai, 1); assert.equal((await x.tel(1)('vote', { id: a.i, v: 'vrai' })).s, 400); for (const n of [3, 4]) await x.tel(n)('vote', { id: a.i, v: 'fini' }); assert.equal((await x.etat(31)).promos.length, 1); await x.tel(5)('vote', { id: a.i, v: 'fini' }); assert.equal((await x.etat(31)).promos.length, 0); assert.deepEqual((await x.etat(16)).promos, []);
});
test('promo : retirée par la personne qui l’a publiée, ou à sa date de fin', async () => { const x = await ouvrir(), a = await x.tel(1)('promos', PROMO); await x.tel(1)('vote', { id: a.i, v: 'fini' }); assert.equal((await x.etat(31)).promos.length, 0); await x.tel(2)('promos', PROMO); assert.equal((await x.etat(31)).promos.length, 1); x.avancer(17); assert.equal((await x.etat(31)).promos.length, 0); });
test('promo : ni numéro, ni lien inconnu, ni prix absurde', async () => {
  const x = await ouvrir(), f = x.tel(1); for (const m of ['Appelle 0555 12 34 56', 'www.gagne.com', 'moi@x.dz']) assert.equal((await f('promos', { ...PROMO, magasin: m })).s, 400, m); assert.equal((await f('promos', { ...PROMO, w: null })).s, 400); assert.equal((await f('promos', { ...PROMO, fin: '2026-12-01' })).s, 400); assert.equal((await f('promos', { ...PROMO, lignes: [{ id: 'huile', q: 5, prix: 60 }] })).s, 400);
  await f('promos', { ...PROMO, lien: 'https://piege.example/facebook.com' }); assert.equal((await x.etat(31)).promos[0].lien, ''); await f('promos', { ...PROMO, magasin: 'Autre', lien: 'https://facebook.com.piege.example/x' }); assert.ok((await x.etat(31)).promos.every((p) => p.lien === '')); for (let k = 0; k < 6; k++) await f('promos', { ...PROMO, magasin: `M${'abcdef'[k]}` }); assert.equal((await f('promos', { ...PROMO, magasin: 'Encore' })).s, 429);
});
test('un commerçant vérifié publie sous son nom, et un faux code ne passe pas', async () => {
  const x = await ouvrir(), { code } = x.s.commun.magasin('Supérette du Port', 31); assert.equal(JSON.stringify(x.base.tous('SELECT * FROM magasins')).includes(code), false); assert.equal((await x.tel(1)('promos', { ...PROMO, code: 'FAUXCODE22' })).s, 400);
  await x.tel(2)('promos', PROMO); await x.tel(1)('promos', { ...PROMO, magasin: 'Un autre nom', w: 16, code: code.toLowerCase() }); const l = (await x.etat(31)).promos; assert.equal(l.length, 2); assert.equal(l[0].magasin, 'Supérette du Port'); assert.equal(l[0].verifie, true); assert.equal(l[1].verifie, false);
});
test('rien de personnel n’est gardé', async () => { const x = await ouvrir(); await x.tel(7, '41.200.1.2')('prix', { p: 'poulet', prix: 400, w: 31 }); await x.tel(7, '41.200.1.2')('promos', PROMO); const tout = JSON.stringify([x.base.tous('SELECT * FROM prix'), x.base.tous('SELECT * FROM promos')]); assert.ok(!tout.includes('41.200')); assert.ok(!tout.includes('000000000000000000000007')); });
test('seul le site peut écrire, et seulement du JSON', async () => {
  const x = await ouvrir(), f = x.tel(1), c = { p: 'poulet', prix: 400, w: 31 }; assert.equal((await f('prix', c, { Origin: 'https://ailleurs.example' })).s, 403); assert.equal((await f('prix', c, { Origin: x.u })).s, 200); assert.equal((await f('prix', c, { 'Content-Type': 'text/plain' })).s, 415); assert.equal((await f('prix', '{')).s, 400); assert.equal((await f('prix', '[]')).s, 400); assert.equal((await f('prix', { ...c, appareil: 'x' })).s, 400); assert.equal((await f('prix', { ...c, x: 'a'.repeat(3e4) })).s, 413); assert.equal((await f('inconnu', c)).s, 404); assert.equal((await fetch(`${x.u}/api/prix`)).status, 405);
});
const IMAGE = `data:image/jpeg;base64,${Buffer.from('fausse image').toString('base64')}`;
test('lecture d’une affiche : fermée sans clé, plafonnée avec', async () => {
  assert.equal((await (await ouvrir()).tel(1)('lire', { image: IMAGE })).s, 503); const vus = []; const x = await ouvrir({ lecture: (base, maintenant) => new Lecture({ base, maintenant, cle: 'cle-secrete', parJour: 2, chercher: async (u, o) => { vus.push({ u, o }); return Response.json({ choices: [{ message: { content: 'Huile 5L 620 DA au lieu de 650\n<b>Sucre</b> 1kg 90 DA' } }] }); } }) });
  const r = await x.tel(1)('lire', { image: IMAGE }); assert.equal(r.s, 200); assert.match(r.texte, /^Huile 5L 620 DA/); assert.ok(!r.texte.includes('<')); assert.equal(vus[0].u, 'https://openrouter.ai/api/v1/chat/completions'); assert.equal(JSON.parse(vus[0].o.body).messages[1].content[0].image_url.url, IMAGE); assert.equal(JSON.parse(vus[0].o.body).provider.data_collection, 'deny');
  assert.equal((await x.tel(1)('lire', { image: 'https://x/y.jpg' })).s, 400); assert.equal((await x.tel(2)('lire', { image: IMAGE })).s, 200); assert.equal((await x.tel(3)('lire', { image: IMAGE })).s, 429); assert.equal(vus.length, 2);
});
test('lecture en panne : un message clair, jamais la clé ni le détail', async () => { const dit = console.error; console.error = () => {}; try { const x = await ouvrir({ lecture: (base, maintenant) => new Lecture({ base, maintenant, cle: 'cle-secrete', chercher: async () => Response.json({ error: { code: 402, message: 'cle-secrete sans crédit' } }, { status: 402 }) }) }), r = await x.tel(1)('lire', { image: IMAGE }); assert.equal(r.s, 502); assert.ok(!JSON.stringify(r).includes('secrete')); } finally { console.error = dit; } });
test('le site est servi avec ses propres adresses, et rien d’autre', async () => {
  const x = await ouvrir({ adresse: 'https://chhal.example' }), lire = async (p, o) => { const r = await fetch(x.u + p, { redirect: 'manual', ...o }); return { s: r.status, t: await r.text(), h: r.headers }; }; const a = await lire('/'); assert.equal(a.s, 200); assert.ok(!a.t.includes('bornzstudio')); assert.ok(!a.t.includes('démonstration')); assert.match(a.t, /<link rel="canonical" href="https:\/\/chhal\.example\/">/); assert.equal(a.h.get('x-content-type-options'), 'nosniff');
  assert.match((await lire('/js/config.js')).t, /API = '\/api'/); assert.equal(JSON.parse((await lire('/data/prix.json')).t).releves.length, 3); assert.equal((await lire('/app')).s, 301); assert.equal((await lire('/app/')).s, 200); assert.equal((await lire('/ar/')).s, 200); for (const p of ['/../../projets/chhal/serveur.mjs', '/%2e%2e/%2e%2e/CLAUDE.md', '/..%2f..%2fCLAUDE.md', '/.git/config', '/rien']) assert.equal((await lire(p)).s, 404, p); assert.equal((await lire('/', { headers: { 'If-None-Match': a.h.get('etag') } })).s, 304);
  const neuf = structuredClone(DONNEES); neuf.maj = '2026-12-31'; x.s.nouveauReleve(neuf); assert.equal(JSON.parse((await lire('/data/prix.json')).t).maj, '2026-12-31'); assert.equal((await (await fetch(`${x.u}/api/sante`)).json()).prix, '2026-12-31');
});
test('un relevé officiel de la semaine passe avant la communauté', async () => { const { prix } = await import('./aide.mjs'), p = prix({ publics: [{ p: 'tomate', w: 43, prix: 500, min: 1, max: 900, n: 5, date: '2026-12-25' }, { p: 'tomate', w: 31, prix: 75, min: 70, max: 80, n: 5, date: '2026-12-25' }] }); assert.equal(p.de('tomate', 43).origine, 'releve'); assert.equal(p.de('tomate', 31).prix, 75); });
