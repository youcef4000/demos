import test from 'node:test';
import assert from 'node:assert/strict';
import { ouvrir, JOUR } from './aide.mjs';

test('entrer avec un code, et seulement avec le bon', async () => {
  const m = await ouvrir(); assert.equal((await m.appel('/moi')).d, null);
  assert.equal((await m.appel('/code', { courriel: 'pas une adresse' })).s, 400);
  await m.appel('/code', { courriel: 'Samia@Exemple.dz' }); const bon = m.code('samia@exemple.dz'); assert.match(bon, /^\d{6}$/);
  const faux = bon === '000000' ? '111111' : '000000'; assert.equal((await m.appel('/entrer', { courriel: 'samia@exemple.dz', code: faux })).s, 400);
  const r = await m.appel('/entrer', { courriel: 'samia@exemple.dz', code: bon, prenom: 'Samia' }); assert.equal(r.s, 200); assert.equal(r.d.prenom, 'Samia'); assert.equal(r.d.abonne, false); assert.equal(r.d.equipe, false);
  assert.equal((await m.appel('/entrer', { courriel: 'samia@exemple.dz', code: bon })).s, 400, 'un code ne sert qu’une fois');
  assert.equal((await m.appel('/moi', undefined, { cookie: r.cookie })).d.courriel, 'samia@exemple.dz');
  await m.appel('/sortir', {}, { cookie: r.cookie }); assert.equal((await m.appel('/moi', undefined, { cookie: r.cookie })).d, null); await m.fermer();
});

test('cinq essais, dix minutes, trois envois par heure', async () => {
  const m = await ouvrir(), courriel = 'a@b.dz'; await m.appel('/code', { courriel }); const bon = m.code(courriel), faux = bon === '123456' ? '654321' : '123456';
  for (let i = 0; i < 5; i++) assert.equal((await m.appel('/entrer', { courriel, code: faux })).s, 400);
  assert.equal((await m.appel('/entrer', { courriel, code: bon })).s, 429, 'même le bon code ne passe plus');
  await m.appel('/code', { courriel }); const b2 = m.code(courriel); m.avance(11 * 6e4); assert.equal((await m.appel('/entrer', { courriel, code: b2 })).s, 400, 'expiré');
  await m.appel('/code', { courriel }); assert.equal((await m.appel('/code', { courriel })).s, 429); m.avance(36e5); assert.equal((await m.appel('/code', { courriel })).s, 200); await m.fermer();
});

test('la progression, les notes et les favoris suivent la personne d’un téléphone à l’autre', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), p = await m.entre('samia@exemple.dz', 'Samia');
  await p.a('/avancer', { cours: c.id, lecon: 'lecon1', plus: 30, position: 30 }); assert.equal((await p.a('/noter', { cours: c.id, lecon: 'lecon1', t: 30, texte: 'Colle à bois' })).d.t, 30); assert.equal((await p.a('/favori', { cours: c.id })).d.garde, true);
  const q = await m.entre('samia@exemple.dz'); assert.equal((await q.a('/progres')).d[c.id].lecon1.position, 30); const notes = (await q.a(`/notes?cours=${c.id}`)).d; assert.equal(notes[0].texte, 'Colle à bois'); assert.deepEqual((await q.a('/favoris')).d, [c.id]);
  const autre = await m.entre('x@y.dz'); assert.deepEqual((await autre.a('/notes')).d, []); await autre.a('/notes/effacer', { id: notes[0].id }); assert.equal((await q.a('/notes')).d.length, 1, 'on n’efface pas la note d’un autre'); await q.a('/notes/effacer', { id: notes[0].id }); assert.equal((await q.a('/notes')).d.length, 0);
  assert.equal((await q.a('/favori', { cours: c.id })).d.garde, false); await m.fermer();
});

test('effacer son compte efface la personne, pas la comptabilité', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), p = await m.entre('samia@exemple.dz', 'Samia'); await m.achete(p); await m.regarde(p, c, 'lecon2', 60); await p.a('/demander', { cours: c.id, lecon: 'lecon1', t: 5, texte: 'Quelle colle ?' });
  assert.equal((await p.a('/compte', undefined, 'DELETE')).s, 200); assert.equal((await p.a('/moi')).d, null);
  assert.equal(m.base.un('SELECT COUNT(*) AS n FROM achats').n, 1); assert.equal(m.base.un('SELECT SUM(payees) AS n FROM minutes').n, 60, 'les minutes restent dues au formateur'); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM questions').n, 0);
  const tout = JSON.stringify(['comptes', 'achats', 'minutes', 'progres', 'codes'].map((x) => m.base.tous(`SELECT * FROM ${x}`))); assert.ok(!/samia/i.test(tout), 'ni nom ni adresse');
  assert.equal((await (await m.entre('samia@exemple.dz')).a('/moi')).d.abonne, false, 'un nouveau compte repart de zéro'); await m.fermer();
});

test('un formateur qui s’en va reste payable, puis ses coordonnées s’effacent', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), p = await m.entre('a@b.dz'); await m.achete(p); await m.regarde(p, c, 'lecon2', 120);
  assert.equal((await f.a('/compte', undefined, 'DELETE')).s, 200); assert.equal((await p.a(`/cours?x=${c.id}`)).s, 404); assert.equal(m.base.un('SELECT rib FROM formateurs').rib, '007 0001', 'on lui doit encore de l’argent');
  m.fixe(Date.UTC(2027, 1, 9, 9)); m.s.menage(); const a = (await m.equipe.a('/equipe/argent')).d; assert.equal(a.aVerser.length, 1, 'même sous le seuil, on solde'); await m.equipe.a('/equipe/verser', { id: a.aVerser[0].id });
  assert.deepEqual({ ...m.base.un('SELECT nom, rib FROM formateurs') }, { nom: 'Compte effacé', rib: '' }); await m.fermer();
});

test('une autre page ne peut pas agir à la place de quelqu’un, et le site ne livre que ses fichiers', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz'), ailleurs = { Origin: 'https://ailleurs.exemple' };
  assert.equal((await m.appel('/profil', { prenom: 'X' }, { cookie: p.cookie, entetes: ailleurs })).s, 403); assert.equal((await m.appel('/compte', undefined, { cookie: p.cookie, methode: 'DELETE', entetes: ailleurs })).s, 403);
  assert.equal((await fetch(m.url + '/api/profil', { method: 'POST', headers: { Cookie: p.cookie, 'Content-Type': 'text/plain' }, body: '{}' })).status, 415); assert.equal((await m.appel('/rien')).s, 404);
  for (const x of ['/..%2f..%2f..%2fprojets/batima/serveur.mjs', '/%2e%2e/%2e%2e/CLAUDE.md', '/.git/config', '/pilotage/', '/nimporte']) assert.equal((await fetch(m.url + x)).status, 404, x);
  const v = await fetch(m.url + '/videos/cuir-1.mp4', { headers: { Range: 'bytes=0-99' } }); assert.equal(v.status, 206); assert.equal((await v.arrayBuffer()).byteLength, 100);
  assert.match(await (await fetch(m.url + '/js/config.js')).text(), /'\/api'/); assert.equal((await fetch(m.url + '/pilotage/', { headers: { Cookie: (await m.entre('equipe@exemple.dz')).cookie } })).status, 200);
  for (const x of ['/', '/app/', '/studio/', '/admin/', '/enseigner/', '/enseigner/contrat.html', '/legal/', '/aide/']) { const h = await (await fetch(m.url + x)).text(); assert.ok(!h.includes('demos.bornzstudio.com'), x); assert.ok(!/démonstration/i.test(h), `${x} ne se présente pas comme une démonstration`); } await m.fermer();
});

test('trois ans sans venir : le compte s’efface tout seul', async () => {
  const m = await ouvrir(); await m.entre('a@b.dz'); await m.entre('c@d.dz'); m.avance(2 * 365 * JOUR); await (await m.entre('a@b.dz')).a('/moi'); m.avance(400 * JOUR); m.s.menage();
  assert.deepEqual(m.base.tous('SELECT courriel FROM comptes WHERE courriel IS NOT NULL').map((x) => x.courriel), ['a@b.dz']); await m.fermer();
});
