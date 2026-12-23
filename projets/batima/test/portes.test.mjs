import test from 'node:test';
import assert from 'node:assert/strict';
import { ouvrir, geste, JOUR } from './aide.mjs';

test('le studio : sa porte, pas celle du voisin', async () => {
  const m = await ouvrir(), chef = await m.entre('maison@exemple.dz'), y = await m.entre('yasmine@exemple.dz'), s = await m.entre('samia@exemple.dz', 'Samia');
  assert.equal((await y.a('/studio')).s, 403); await chef.a('/loge/porte', { porte: 'couture', mail: 'yasmine@exemple.dz', nom: 'Yasmine' }); assert.ok(m.lettres.some((l) => l.a === 'yasmine@exemple.dz' && l.texte.includes('?de=couture')));
  await m.achete(s); await s.a('/etat', { log: [geste('couture', 0, m.t, 5, 0), geste('couture', 1, m.t, 6)], pas: { 'couture-0': 4, 'couture-1': 4, 'couture-2': 1 } }); await s.a('/question', { k: 'couture', i: 1, texte: 'Mon fil casse, pourquoi ?' });
  const d = (await y.a('/studio')).d; assert.equal(d.porte, 'couture'); assert.deepEqual(d.semaine, { gens: 1, reviennent: 1 }); assert.deepEqual(d.etapes[0], [1, 1, 1, 1, 1]); assert.deepEqual(d.etapes[2], [1, 1, 0, 0, 0]); assert.deepEqual(d.direct.slice(0, 3), [0, 100, null]); assert.equal(d.jours.at(-1), 11); assert.ok(d.paie.da > 0); assert.ok(!JSON.stringify(d).includes('samia@'), 'jamais l’adresse des abonnés');
  assert.equal((await y.a('/studio?porte=photo')).s, 403); assert.equal((await s.a('/studio/repondre', { id: d.questions[0].id, texte: 'x' })).s, 403);
  assert.equal((await y.a('/studio/repondre', { id: d.questions[0].id, texte: 'Change l’aiguille.' })).s, 200); assert.equal((await s.a('/etat')).d.questions[0].reponse, 'Change l’aiguille.'); assert.ok(m.lettres.some((l) => l.a === 'samia@exemple.dz' && /répondu/.test(l.sujet)));
  await y.a('/studio/relu', { porte: 'couture', i: 2, quoi: 'retourner' }); assert.equal((await y.a('/studio')).d.relu[2], 'Demandé'); assert.equal((await y.a('/studio/relu', { porte: 'photo', i: 2 })).s, 403);
  await m.fermer();
});

test('la loge est réservée à la maison', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz'), chef = await m.entre('maison@exemple.dz');
  for (const [c, b] of [['/loge'], ['/loge/porte', { porte: 'photo', mail: 'x@y.dz', nom: 'X' }], ['/loge/offrir', { mail: 'samia@exemple.dz', cle: 'an' }], ['/loge/cloturer', {}], ['/loge/verse', {}], ['/loge/rembourse', {}], ['/loge/candidature', {}]]) { assert.equal((await p.a(c, b)).s, 403, c); assert.equal((await m.appel(c, b)).s, 401, c); }
  assert.equal((await chef.a('/loge/offrir', { mail: 'samia@exemple.dz', cle: 'an' })).s, 200); assert.equal((await p.a('/etat')).d.cle.id, 'an'); assert.equal((await fetch(m.url + '/pilotage/', { headers: { Cookie: chef.cookie } })).status, 200);
  await m.fermer();
});

test('proposer une porte', async () => {
  const m = await ouvrir(), chef = await m.entre('maison@exemple.dz'); assert.equal((await m.appel('/candidature', { nom: 'Yasmine' })).s, 400);
  assert.equal((await m.appel('/candidature', { nom: 'Yasmine', metier: 'Couture', ville: 'Oran', contact: '0550', geste: 'un ourlet invisible' })).s, 200); const l = (await chef.a('/loge')).d; assert.equal(l.candidatures[0].nom, 'Yasmine'); assert.equal((await chef.a('/loge/candidature', { id: l.candidatures[0].id })).d.candidatures.length, 0);
  await m.fermer();
});

test('un mot une semaine avant la fin, une seule fois', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz', 'Samia'); await m.achete(p); const n = () => m.lettres.filter((l) => /finit bientôt/.test(l.sujet)).length;
  m.s.menage(); assert.equal(n(), 0); m.avance(25 * JOUR); m.s.menage(); m.s.menage(); assert.equal(n(), 1); await m.achete(p); m.avance(4 * JOUR); m.s.menage(); assert.equal(n(), 1, 'prolongée : pas de rappel'); await m.fermer();
});
