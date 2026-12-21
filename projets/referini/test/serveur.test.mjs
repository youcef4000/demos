import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { Base, empreinte } from '../base.mjs';
import { creerServeur, nomPublic } from '../serveur.mjs';

const SECRET = 'secret-de-test-0123456789-0123456789', T = { moi: '+213550000001', karim: '+213550000002', yacine: '+213550000003', inconnu: '+213550000004', nadia: '+213550000005', loin: '+213550000006' };
let url, serveur, base, heure = Date.now(); const codes = new Map(), jetons = {}, ids = {}, contacts = {};

async function api(qui, methode, chemin, corps, extra = {}) {
  const r = await fetch(`${url}/api${chemin}`, { method: methode, headers: { ...(corps ? { 'content-type': 'application/json' } : {}), ...(jetons[qui] ? { authorization: `Bearer ${jetons[qui]}` } : {}), ...extra }, body: corps && JSON.stringify(corps) });
  return { statut: r.status, ...(await r.json()) };
}
async function inscrire(qui, profil, carnet) {
  await api(null, 'POST', '/code', { tel: T[qui] });
  const r = await api(null, 'POST', '/connexion', { tel: T[qui], code: codes.get(T[qui]) });
  jetons[qui] = r.jeton;
  await api(qui, 'PUT', '/moi', { nom: qui, wilaya: 16, commune: 'Kouba', metiers: [], visibilite: 2, relais: true, joindre: 'direct', ...profil });
  const c = await api(qui, 'PUT', '/contacts', { empreintes: carnet.map((k) => empreinte(T[k])) });
  contacts[qui] = Object.fromEntries(carnet.map((k) => [k, c.jetons[empreinte(T[k])]]));
  return r;
}
before(async () => {
  base = new Base();
  serveur = creerServeur({ base, secret: SECRET, envoyerCode: async (t, c) => codes.set(t, c), cleAdmin: 'cle-admin-de-test', maintenant: () => heure });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok)); url = `http://127.0.0.1:${serveur.address().port}`;
  await inscrire('moi', { nom: 'Samia Haddad' }, ['karim']);
  await inscrire('karim', { nom: 'Karim Ziani' }, ['moi', 'yacine']);
  await inscrire('yacine', { nom: 'Yacine Merabet', metiers: ['plombier'], cherche: true, dispo: 'oui', experience: 9 }, ['karim']);
  await inscrire('inconnu', { nom: 'Omar Sans-Lien', metiers: ['plombier'], cherche: true, dispo: 'oui' }, []);
  ids.yacine = (await api('moi', 'GET', '/recherche?metier=plombier&wilaya=16')).liste[0].id;
});
after(() => { serveur.close(); serveur.closeAllConnections(); base.fermer(); });

test('je trouve le plombier que Karim connaît, et pas celui avec qui je n’ai aucun lien', async () => {
  const { liste } = await api('moi', 'GET', '/recherche?metier=plombier&wilaya=16');
  assert.equal(liste.length, 1);
  assert.equal(liste[0].nom, 'Yacine M.');
  assert.equal(liste[0].lien.degre, 2);
  assert.equal(liste[0].lien.communs[0].cle, contacts.moi.karim, 'le contact en commun est désigné par MON jeton');
  assert.equal((await api('moi', 'GET', '/compte?wilaya=16')).parMetier.plombier, 1);
  assert.deepEqual((await api('moi', 'GET', '/reseau')).parContact, [[contacts.moi.karim, 1]]);
});

test('une recherche ne laisse passer ni numéro, ni clé, ni nom complet', async () => {
  const brut = JSON.stringify(await api('moi', 'GET', '/recherche?metier=plombier&wilaya=16'));
  for (const x of [T.yacine, T.yacine.slice(4), 'Merabet', empreinte(T.yacine), empreinte(T.karim)]) assert.ok(!brut.includes(x), x);
  assert.equal(nomPublic('Yacine'), 'Yacine');
});

test('la base ne contient aucun numéro en clair ni aucune empreinte brute', () => {
  const tout = JSON.stringify(['membres', 'carnets', 'codes', 'sessions', 'journal', 'opposes'].map((t) => base.tous(`SELECT * FROM ${t}`)));
  for (const t of Object.values(T)) for (const x of [t, t.slice(4), empreinte(t)]) assert.ok(!tout.includes(x), x);
});

test('le numéro n’est donné qu’à une personne reliée', async () => {
  assert.equal((await api('moi', 'POST', `/personnes/${ids.yacine}/joindre`, {})).tel, T.yacine);
  assert.equal((await api('inconnu', 'POST', `/personnes/${ids.yacine}/joindre`, {})).statut, 404);
  assert.equal((await api('inconnu', 'GET', `/personnes/${ids.yacine}`)).statut, 404);
  assert.equal((await api(null, 'POST', `/personnes/${ids.yacine}/joindre`, {})).statut, 401);
});

test('« passer d’abord par mon contact » est respecté', async () => {
  const profil = { nom: 'Yacine Merabet', wilaya: 16, commune: 'Kouba', metiers: ['plombier'], cherche: true, dispo: 'oui', visibilite: 2 };
  await api('yacine', 'PUT', '/moi', { ...profil, joindre: 'contact' });
  assert.equal((await api('moi', 'POST', `/personnes/${ids.yacine}/joindre`, {})).erreur, 'par_contact');
  assert.equal((await api('karim', 'POST', `/personnes/${ids.yacine}/joindre`, {})).tel, T.yacine, 'Karim, lui, l’a déjà dans son téléphone');
  await api('yacine', 'PUT', '/moi', { ...profil, visibilite: 1 });
  assert.equal((await api('moi', 'GET', '/recherche?metier=plombier&wilaya=16')).liste.length, 0, 'visible par ses seuls contacts');
  await api('yacine', 'PUT', '/moi', { ...profil, joindre: 'direct' });
});

test('je demande l’avis de Karim, il répond, la recommandation apparaît', async () => {
  await api('moi', 'POST', '/avis/questions', { cible: ids.yacine, contact: contacts.moi.karim });
  const { liste: [q] } = await api('karim', 'GET', '/avis/questions');
  assert.equal(q.via, contacts.karim.moi); assert.equal(q.personne.nom, 'Yacine M.');
  assert.equal((await api('inconnu', 'POST', `/avis/questions/${q.id}`, { points: ['propre'] })).statut, 404, 'personne ne répond à sa place');
  await api('karim', 'POST', `/avis/questions/${q.id}`, { points: ['propre', 'honnete', 'nimporte'] });
  assert.deepEqual((await api('moi', 'GET', `/personnes/${ids.yacine}`)).lien.communs[0].avis.points, ['propre', 'honnete']);
  assert.equal((await api('karim', 'GET', '/avis/questions')).liste.length, 0);
});

test('une demande arrive au bon métier par le contact commun, puis la réponse revient', async () => {
  const d = await api('moi', 'POST', '/demandes', { metier: 'plombier', nombre: 1, quand: 'semaine', forme: 'tache', wilaya: 16, commune: 'Hydra', note: 'Fuite' });
  const { liste: [r] } = await api('yacine', 'GET', '/demandes/recues');
  assert.deepEqual([r.id, r.de, r.via, r.repondu], [d.id, 'Samia H.', contacts.yacine.karim, false]);
  assert.equal((await api('karim', 'GET', '/demandes/recues')).liste.length, 1, 'un contact direct la reçoit quel que soit son métier');
  assert.equal((await api('inconnu', 'GET', '/demandes/recues')).liste.length, 0);
  assert.equal((await api('inconnu', 'POST', `/demandes/${d.id}/reponses`, { moi: true })).statut, 404);
  await api('yacine', 'POST', `/demandes/${d.id}/reponses`, { moi: true });
  assert.equal((await api('moi', 'GET', `/demandes/${d.id}/reponses`)).liste[0].id, ids.yacine);
  assert.equal((await api('yacine', 'GET', `/demandes/${d.id}/reponses`)).statut, 404, 'seul l’auteur voit les réponses');
  await api('moi', 'POST', `/demandes/${d.id}/cloturer`, {});
  assert.equal((await api('yacine', 'GET', '/demandes/recues')).liste.length, 0);
});

test('le code : cinq essais, dix minutes, trois envois par heure', async () => {
  const tel = '+213660000001';
  await api(null, 'POST', '/code', { tel }); const bon = codes.get(tel), faux = bon === '000000' ? '000001' : '000000';
  for (let i = 0; i < 5; i++) assert.equal((await api(null, 'POST', '/connexion', { tel, code: faux })).erreur, 'code_faux');
  assert.equal((await api(null, 'POST', '/connexion', { tel, code: bon })).erreur, 'code_expire', 'même le bon code ne passe plus');
  await api(null, 'POST', '/code', { tel }); heure += 11 * 6e4;
  assert.equal((await api(null, 'POST', '/connexion', { tel, code: codes.get(tel) })).erreur, 'code_expire');
  await api(null, 'POST', '/code', { tel });
  assert.equal((await api(null, 'POST', '/code', { tel })).statut, 429);
  assert.equal((await api(null, 'POST', '/code', { tel: '12' })).erreur, 'tel_invalide');
});

test('sans compte, on peut refuser d’être un contact en commun', async () => {
  await inscrire('nadia', { nom: 'Nadia' }, ['karim', 'loin']);
  assert.equal(base.un('SELECT COUNT(*) n FROM carnets WHERE membre = (SELECT cle FROM membres WHERE nom = ?)', 'Nadia').n, 2);
  await api(null, 'POST', '/code', { tel: T.loin });
  assert.equal((await api(null, 'POST', '/opposition', { tel: T.loin, code: codes.get(T.loin) })).statut, 200);
  const c = await api('nadia', 'PUT', '/contacts', { empreintes: [empreinte(T.karim), empreinte(T.loin)] });
  assert.equal(Object.keys(c.jetons).length, 2, 'la réponse ne trahit pas le refus');
  assert.equal(base.un('SELECT COUNT(*) n FROM carnets WHERE membre = (SELECT cle FROM membres WHERE nom = ?)', 'Nadia').n, 1);
});

test('trois signalements retirent une fiche', async () => {
  for (const [i, k] of ['moi', 'karim', 'nadia'].entries()) {
    assert.equal((await api(k, 'POST', '/signalements', { cible: ids.yacine, motif: 1 })).statut, 200, k);
    assert.equal(base.un('SELECT suspendu FROM membres WHERE id = ?', ids.yacine).suspendu, i === 2 ? 1 : 0);
  }
  assert.equal((await api('yacine', 'GET', '/reseau')).statut, 401);
  base.faire('UPDATE membres SET suspendu = 0 WHERE id = ?', ids.yacine);
});

test('tableau de bord : des totaux, avec la clé seulement', async () => {
  assert.equal((await api(null, 'GET', '/stats')).statut, 403);
  const s = await api(null, 'GET', '/stats', null, { 'x-cle-admin': 'cle-admin-de-test' });
  assert.equal(Object.fromEntries(s.entonnoir).inscrits, 5);
  assert.equal(s.semaines.length, 12);
  assert.deepEqual(s.metiers, [], 'moins de cinq personnes : pas de détail');
  assert.ok(!JSON.stringify(s).includes(ids.yacine));
});

test('supprimer son compte efface tout ce qui le concerne', async () => {
  const cle = base.un('SELECT cle FROM membres WHERE id = ?', ids.yacine).cle;
  assert.equal((await api('yacine', 'DELETE', '/moi')).statut, 200);
  for (const [t, c] of [['membres', 'cle'], ['carnets', 'membre'], ['avis', 'cible'], ['questions', 'cible']]) assert.equal(base.un(`SELECT COUNT(*) n FROM ${t} WHERE ${c} = ?`, cle).n, 0, t);
  assert.equal(base.un('SELECT COUNT(*) n FROM journal WHERE membre = ?', ids.yacine).n, 0);
  assert.equal(base.un('SELECT COUNT(*) n FROM sessions WHERE membre = ?', ids.yacine).n, 0);
  assert.equal((await api('moi', 'GET', '/recherche?metier=plombier&wilaya=16')).liste.length, 0);
});

test('requêtes tordues : refusées proprement, sans sortir du dossier du site', async () => {
  assert.equal((await api('moi', 'GET', '/recherche?metier=<script>')).statut, 400);
  assert.equal((await api('moi', 'GET', '/rien')).statut, 404);
  const r = await fetch(`${url}/api/connexion`, { method: 'POST', body: '{pas du json' }); assert.equal(r.status, 400);
  assert.equal((await fetch(`${url}/api/code`, { method: 'POST', body: 'x'.repeat(3e4) })).status, 413);
  for (const c of ['/..%2f..%2fCLAUDE.md', '/%2e%2e/%2e%2e/README.md', '/app/js/']) assert.equal((await fetch(url + c)).status, 404, c);
  assert.match(await (await fetch(`${url}/app/js/config.js`)).text(), /'\/api'/);
  assert.equal((await fetch(`${url}/app/`)).status, 200);
});
