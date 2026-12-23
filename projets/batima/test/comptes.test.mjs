import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, cpSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ouvrir, geste, JOUR } from './aide.mjs';

test('entrer avec un code, et seulement avec le bon', async () => {
  const m = await ouvrir();
  assert.equal((await m.appel('/etat')).s, 401);
  assert.equal((await m.appel('/code', { mail: 'pas une adresse' })).s, 400);
  await m.appel('/code', { mail: 'Samia@Exemple.dz' }); const bon = m.lettres[0].sujet.slice(0, 7).replace(' ', '');
  assert.match(bon, /^\d{6}$/); const faux = bon === '000000' ? '111111' : '000000';
  assert.equal((await m.appel('/entrer', { mail: 'samia@exemple.dz', code: faux })).s, 400);
  const r = await m.appel('/entrer', { mail: 'samia@exemple.dz', code: bon, nom: 'Samia' }); assert.equal(r.s, 200); assert.equal(r.d.nom, 'Samia'); assert.equal(r.d.cle, null);
  assert.equal((await m.appel('/entrer', { mail: 'samia@exemple.dz', code: bon })).s, 400, 'un code ne sert qu’une fois');
  assert.equal((await m.appel('/etat', undefined, { cookie: r.cookie })).d.mail, 'samia@exemple.dz');
  await m.appel('/sortir', {}, { cookie: r.cookie }); assert.equal((await m.appel('/etat', undefined, { cookie: r.cookie })).s, 401);
  await m.fermer();
});

test('cinq essais, dix minutes, trois envois par heure', async () => {
  const m = await ouvrir(), mail = 'a@b.dz'; await m.appel('/code', { mail }); const bon = m.lettres[0].sujet.slice(0, 7).replace(' ', ''), faux = bon === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) assert.equal((await m.appel('/entrer', { mail, code: faux })).s, 400);
  assert.equal((await m.appel('/entrer', { mail, code: bon })).s, 429, 'même le bon code ne passe plus');
  await m.appel('/code', { mail }); const b2 = m.lettres[1].sujet.slice(0, 7).replace(' ', ''); m.avance(11 * 6e4); assert.equal((await m.appel('/entrer', { mail, code: b2 })).s, 400, 'expiré');
  await m.appel('/code', { mail }); assert.equal((await m.appel('/code', { mail })).s, 429); m.avance(36e5); assert.equal((await m.appel('/code', { mail })).s, 200);
  await m.fermer();
});

test('la progression suit la personne d’un téléphone à l’autre', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz', 'Samia'), t = m.t;
  const r = await p.a('/etat', { nom: 'Samia', envie: 'vendre', soirs: 5, temps: 15, lang: 'ar', vus: ['photo-0', 'fausse-9'], mem: { 'photo-0': { r: 2, t }, 'xx-1': { r: 1, t } }, log: [geste('photo', 0, t, 4), geste('photo', 0, t + 1, 4), geste('photo', 0, t + 9 * JOUR, 4), geste('son', 0, t, 9999)], pas: { 'photo-0': 4, 'son-0': 2, 'son-1': 99 } });
  assert.deepEqual(r.d.vus, ['photo-0']); assert.deepEqual(Object.keys(r.d.mem), ['photo-0']);
  assert.equal(r.d.log.length, 2, 'une seule fois par leçon et par jour, rien dans le futur'); assert.equal(r.d.log.find((e) => e.k === 'son').min, 15, 'quinze minutes au plus');
  const q = await m.entre('samia@exemple.dz'), e = (await q.a('/etat')).d; assert.equal(e.lang, 'ar'); assert.equal(e.soirs, 5); assert.equal(e.mem['photo-0'].r, 2);
  await q.a('/etat', { mem: { 'photo-0': { r: 0, t: t - JOUR } } }); assert.equal((await p.a('/etat')).d.mem['photo-0'].r, 2, 'le plus récent gagne');
  await m.fermer();
});

test('sans clé, le serveur ne donne que la première leçon de chaque porte', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz'), d = mkdtempSync(join(tmpdir(), 'batima-')), site = fileURLToPath(new URL('../../../sites/batima/js/', import.meta.url));
  mkdirSync(join(d, 'lecons')); for (const f of ['exos.js', 'immeuble.js']) cpSync(join(site, f), join(d, f)); writeFileSync(join(d, 'package.json'), '{"type":"module"}');
  const charge = async (k, cookie, n) => { const x = await (await fetch(`${m.url}/js/lecons/${k}.js?c=${n}`, { headers: cookie ? { Cookie: cookie } : {} })).text(), f = join(d, 'lecons', `${k}-${n}.js`); writeFileSync(f, x); return (await import(pathToFileURL(f))).default; };
  for (const k of ['photo', 'son', 'analyse', 'boutique', 'agents', 'apps', 'psy', 'parole', 'couture', 'barbier', 'patisserie', 'solaire']) { const l = await charge(k, null, 0); assert.equal(l.length, 6, k); assert.ok(l[0].k, k); assert.deepEqual(l.slice(1), [null, null, null, null, null], k); }
  await m.achete(p); const l = await charge('couture', p.cookie, 1); assert.ok(l.every((x) => x?.k)); m.avance(40 * JOUR); assert.equal((await charge('couture', p.cookie, 2))[1], null, 'clé finie, leçons fermées');
  await m.fermer();
});

test('effacer son compte efface la personne, pas la comptabilité', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz', 'Samia'); await m.achete(p); await p.a('/etat', { vus: ['photo-0'], log: [geste('photo', 0, m.t)] }); await p.a('/question', { k: 'photo', i: 0, texte: 'Et la nuit ?' });
  assert.equal((await p.a('/compte', undefined, 'DELETE')).s, 200); assert.equal((await p.a('/etat')).s, 401);
  assert.equal(m.base.un('SELECT COUNT(*) AS n FROM achats').n, 1); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM questions').n, 0);
  const dump = JSON.stringify(['comptes', 'achats', 'gestes', 'codes'].map((x) => m.base.tous(`SELECT * FROM ${x}`))); assert.ok(!/samia/i.test(dump), 'ni nom ni adresse');
  const q = await m.entre('samia@exemple.dz'); assert.equal((await q.a('/etat')).d.cle, null, 'un nouveau compte repart de zéro');
  await m.fermer();
});

test('une autre page ne peut pas agir à la place de quelqu’un, et le site ne livre que ses fichiers', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz');
  assert.equal((await m.appel('/etat', {}, { cookie: p.cookie, entetes: { Origin: 'https://ailleurs.exemple' } })).s, 403);
  assert.equal((await m.appel('/compte', undefined, { cookie: p.cookie, methode: 'DELETE', entetes: { Origin: 'https://ailleurs.exemple' } })).s, 403);
  assert.equal((await fetch(m.url + '/api/etat', { method: 'POST', headers: { Cookie: p.cookie, 'Content-Type': 'text/plain' }, body: '{}' })).status, 415);
  assert.equal((await m.appel('/rien')).s, 404);
  for (const x of ['/..%2f..%2f..%2fprojets/batima/serveur.mjs', '/%2e%2e/%2e%2e/CLAUDE.md', '/.git/config', '/pilotage/', '/nimporte']) assert.equal((await fetch(m.url + x)).status, 404, x);
  const son = await fetch(m.url + '/voix/oeuf.mp3', { headers: { Range: 'bytes=0-99' } }); assert.equal(son.status, 206); assert.equal((await son.arrayBuffer()).byteLength, 100);
  assert.match(await (await fetch(m.url + '/js/config.js')).text(), /'\/api'/);
  const html = await (await fetch(m.url + '/')).text(); assert.ok(!html.includes('demos.bornzstudio.com')); assert.ok(!/démonstration/i.test(html), 'le vrai site ne se présente pas comme une démonstration');
  await m.fermer();
});

test('trois ans sans venir : le compte s’efface tout seul, sauf si une clé court encore', async () => {
  const m = await ouvrir(), p = await m.entre('a@b.dz'); await m.entre('c@d.dz'); await m.achete(p, 'an'); m.avance(2 * 365 * JOUR); await m.entre('a@b.dz').then((x) => x.a('/etat')); m.avance(400 * JOUR); m.s.menage();
  assert.deepEqual(m.base.tous('SELECT mail FROM comptes WHERE mail IS NOT NULL').map((x) => x.mail), ['a@b.dz']); await m.fermer();
});
