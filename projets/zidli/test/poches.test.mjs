// Prévenir les téléphones : notifications chiffrées, Apple Wallet, Google Wallet. Aucun de ces services n'est appelé : de faux services répondent à leur place.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createDecipheriv, createECDH, createHash, createPublicKey, createVerify, generateKeyPairSync, hkdfSync, verify } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { inflateSync } from 'node:zlib';
import { bande } from '../icone.mjs';
import { abonnement, chiffrer } from '../push.mjs';
import { JOUR, ouvrir } from './aide.mjs';

const avec = (nom, f, o) => it(nom, async () => { const x = await ouvrir(typeof o === 'function' ? await o() : o); try { await f(x, x); } finally { await x.fermer(); } }), de = (x) => Buffer.from(x, 'base64url'), H = 36e5;
// un faux téléphone : sa clé, son adresse d'envoi, et de quoi lire ce qu'il reçoit
function telephone(n = 1) {
  const e = createECDH('prime256v1'); e.generateKeys(); const auth = Buffer.alloc(16, n), endpoint = `https://fcm.googleapis.com/fcm/send/tel-${n}`, k = (sel, cle, info, l) => Buffer.from(hkdfSync('sha256', cle, sel, info, l));
  return { endpoint, sub: { endpoint, keys: { p256dh: e.getPublicKey('base64url'), auth: auth.toString('base64url') } }, lire: (b) => { const sel = b.subarray(0, 16), lui = b.subarray(21, 86), cle = k(auth, e.computeSecret(lui), Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), lui]), 32), d = createDecipheriv('aes-128-gcm', k(sel, cle, 'Content-Encoding: aes128gcm\0', 16), k(sel, cle, 'Content-Encoding: nonce\0', 12)); d.setAuthTag(b.subarray(-16)); const x = Buffer.concat([d.update(b.subarray(86, -16)), d.final()]); assert.equal(x.at(-1), 2); return JSON.parse(x.subarray(0, -1)); } };
}
const services = () => { const recus = [], morts = new Set(); return { recus, morts, chercher: async (url, o) => { recus.push({ url: String(url), o }); return { ok: !morts.has(String(url)), status: morts.has(String(url)) ? 410 : 201, json: async () => ({}) }; } }; };
const magasin = async ({ appareil }, o) => { const p = appareil(); await p.entrer('a@b.fr'); const b = await p.magasin(o); return { p, b, lui: { boutique: b.id }, carte: async (d = {}) => (await p('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233', accord: false, ...d })).d.jeton }; };

it('le chiffrement des notifications redonne exactement l’exemple de la norme RFC 8291', () => {
  const c = chiffrer('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { sel: de('DGv6ra1nlYgDCS1FRnbzlw'), prive: de('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
  assert.equal(c.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
it('on n’envoie qu’aux vrais services de notification', () => { const { sub } = telephone(); assert.ok(abonnement(sub)); for (const endpoint of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com.ailleurs.exemple/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'pas une adresse']) assert.equal(abonnement({ ...sub, endpoint }), null, endpoint); assert.equal(abonnement({ ...sub, keys: { p256dh: 'AAAA', auth: 'AAAA' } }), null); });
{
  const S = services();
  avec('le client demande à être prévenu : cadeau, annonce, rappel, puis plus rien', async (x) => {
    const { s, h, base } = x, { p, b, lui, carte } = await magasin(x), j = await carte(), tel = telephone(1), lus = () => S.recus.filter((r) => r.url === tel.endpoint).map((r) => tel.lire(r.o.body)), id = base.un('clients', { jeton: j }).id;
    let c = (await p('carte', { j })).d; assert.equal(c.prevenu, false); assert.equal(de(c.push).length, 65); assert.equal(c.apple, false); assert.equal((await p('abonner', { j, abonne: { endpoint: 'https://127.0.0.1/x' } })).code, 'action'); c = (await p('abonner', { j, abonne: tel.sub })).d; assert.equal(c.prevenu, true); assert.equal(c.accord, true, 'demander à être prévenu vaut accord, et la carte le montre');
    await p('passer', { ...lui, client: id, cle: '1' }); await s.livre(); assert.equal(lus().length, 0, 'un passage ne fait pas sonner'); await p('geste', { ...lui, client: id, texte: 'Un croissant' }); await s.livre(); assert.deepEqual(lus()[0], { titre: 'Café du Port', texte: 'Un cadeau pour vous : un croissant.', j, b: b.slug, l: 'fr' });
    const carton = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(S.recus[0].o.headers.Authorization), k = de(carton[4]), cle = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: k.subarray(1, 33).toString('base64url'), y: k.subarray(33).toString('base64url') }, format: 'jwk' }); assert.equal(carton[4], c.push); assert.equal(verify('sha256', Buffer.from(`${carton[1]}.${carton[2]}`), { key: cle, dsaEncoding: 'ieee-p1363' }, de(carton[3])), true); assert.equal(JSON.parse(de(carton[2])).aud, 'https://fcm.googleapis.com');
    assert.equal((await p('annoncer', { ...lui, texte: 'La nouvelle carte est arrivée.', jours: 7 })).d.envoi, true); await s.livre(); assert.equal(lus()[1].texte, 'La nouvelle carte est arrivée.'); assert.equal((await p('annoncer', { ...lui, texte: 'Encore nous.', jours: 7 })).d.envoi, false); await s.livre(); assert.equal(lus().length, 2);
    // le cadeau du retour expire : rappel, mais pas dans la semaine de l'annonce, ni la nuit, ni deux fois
    h.t += 6 * JOUR; await s.rappeler(); await s.livre(); assert.equal(lus().length, 2); await p('modifier', { ...lui, regles: { retour: { jours: 30 } } }); const m = base.un('cadeaux', { client: id, sorte: 'retour' }); base.changer('cadeaux', m.id, { expire: h.t + 3 * JOUR }); h.t += 2 * JOUR - 7 * H; await s.rappeler(); await s.livre(); assert.equal(lus().length, 2, 'pas à trois heures du matin'); h.t += 9 * H; await s.rappeler(); await s.rappeler(); await s.livre(); assert.equal(lus().length, 3); assert.match(lus()[2].texte, /^Votre cadeau vous attend jusqu’au /);
    c = (await p('regler-carte', { j, accord: false })).d; assert.equal(c.prevenu, false); await p('geste', { ...lui, client: id, texte: 'Un thé' }); await s.livre(); assert.equal(lus().length, 3, 'il a dit non : plus rien ne part');
    await p('abonner', { j, abonne: tel.sub }); S.morts.add(tel.endpoint); await p('geste', { ...lui, client: id, texte: 'Un thé' }); await s.livre(); assert.equal(base.compter('abonnes', { client: id }), 0, 'un téléphone disparu est oublié');
  }, { chercher: S.chercher });
}
{
  const S = services();
  avec('celui qui a invité apprend que son cadeau est arrivé, sans savoir qui est venu', async (x) => {
    const { s, base } = x, { p, lui, carte } = await magasin(x), j = await carte(), tel = telephone(2); await p('abonner', { j, abonne: tel.sub }); const a = (await p('carte', { j })).d.invite, ami = await carte({ prenom: 'Sami', tel: '0660112233', a }); await p('passer', { ...lui, client: base.un('clients', { jeton: ami }).id, cle: '1' }); await s.livre();
    const m = tel.lire(S.recus[0].o.body); assert.match(m.texte, /^Votre invitation a servi\. Un cadeau vous attend : /); assert.ok(!m.texte.includes('Sami')); const c = (await p('desabonner', { j, adresse: tel.endpoint })).d; assert.equal(c.prevenu, false); assert.equal(base.compter('abonnes'), 0);
  }, { chercher: S.chercher });
}

it('la bande dessine les cases gagnées', () => { const pixels = (points) => { const b = bande({ c1: '#112233', c2: '#ffffff' }, { points, total: 10, buts: [10] }, 200, 80), d = b.indexOf('IDAT'), p = inflateSync(b.subarray(d + 4, d + 4 + b.readUInt32BE(d - 4))); let n = 0; for (let i = 1; i < p.length; i += 3) if (p[i] > 240) n++; return n; }; assert.ok(pixels(8) > pixels(4) * 1.5 && pixels(4) > pixels(0) * 1.5); });

const openssl = (() => { try { execFileSync('openssl', ['version']); return true; } catch { return false; } })();
// de faux certificats, signés par nous-mêmes, avec la forme de ceux d'Apple
function certificats() {
  const d = mkdtempSync(join(tmpdir(), 'zidli-')), f = (n) => join(d, n), o = (...a) => execFileSync('openssl', a, { stdio: 'pipe' });
  o('req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', f('wk.pem'), '-out', f('wwdr.pem'), '-days', '300', '-subj', '/CN=Fausse autorite/O=Essai'); o('req', '-newkey', 'rsa:2048', '-nodes', '-keyout', f('cle.pem'), '-out', f('d.csr'), '-subj', '/UID=pass.com.exemple.zidli/CN=Pass Type ID/OU=EQUIPE1234/O=Essai'); o('x509', '-req', '-in', f('d.csr'), '-CA', f('wwdr.pem'), '-CAkey', f('wk.pem'), '-CAcreateserial', '-days', '200', '-out', f('cert.pem'));
  return { d, f, apple: { certificat: readFileSync(f('cert.pem')), cle: readFileSync(f('cle.pem')), wwdr: readFileSync(f('wwdr.pem')) } };
}
const dezipper = (b) => { const r = {}; let i = 0; while (b.readUInt32LE(i) === 0x04034b50) { const n = b.readUInt32LE(i + 18), l = b.readUInt16LE(i + 26), d = i + 30 + l; r[b.subarray(i + 30, d).toString()] = b.subarray(d, d + n); i = d + n; } return r; };
it('Apple Wallet : la carte est bien signée, s’installe, se met à jour et se retire', { skip: !openssl && 'openssl absent' }, async () => {
  const k = certificats(), pousses = [], morts = new Set(), x = await ouvrir({ apple: { ...k.apple, pousser: async (j) => { pousses.push(j); return morts.has(j) ? null : true; } } }), { racine, s, base, h } = x;
  try {
    const { p, b, lui, carte } = await magasin(x), j = await carte(), id = base.un('clients', { jeton: j }).id; await p('modifier', { ...lui, infos: { lieu: { lat: 36.77, lng: 3.05 }, adresse: '8 rue Didouche' } }); assert.equal((await p('carte', { j })).d.apple, true);
    const r = await fetch(`${racine}/api/apple/passe?j=${j}`), zip = Buffer.from(await r.arrayBuffer()), f = dezipper(zip), passe = JSON.parse(f['pass.json']); assert.equal(r.headers.get('content-type'), 'application/vnd.apple.pkpass'); writeFileSync(k.f('c.pkpass'), zip); writeFileSync(k.f('m'), f['manifest.json']); writeFileSync(k.f('s'), f.signature);
    // openssl juge la signature à notre place, et python (ou unzip) le zip
    assert.match(execFileSync('openssl', ['cms', '-verify', '-inform', 'DER', '-in', k.f('s'), '-content', k.f('m'), '-binary', '-CAfile', k.f('wwdr.pem'), '-purpose', 'any'], { stdio: 'pipe' }).toString(), /pass\.json/); writeFileSync(k.f('m'), `${f['manifest.json']} `); assert.throws(() => execFileSync('openssl', ['cms', '-verify', '-inform', 'DER', '-in', k.f('s'), '-content', k.f('m'), '-binary', '-CAfile', k.f('wwdr.pem'), '-purpose', 'any'], { stdio: 'pipe' }));
    const m = JSON.parse(f['manifest.json']); assert.deepEqual(Object.keys(m).sort(), Object.keys(f).filter((n) => !['manifest.json', 'signature'].includes(n)).sort()); for (const [n, e] of Object.entries(m)) assert.equal(createHash('sha1').update(f[n]).digest('hex'), e); for (const n of ['icon.png', 'icon@2x.png', 'logo.png', 'strip@2x.png']) assert.ok(f[n], n);
    assert.equal(passe.passTypeIdentifier, 'pass.com.exemple.zidli'); assert.equal(passe.teamIdentifier, 'EQUIPE1234'); assert.equal(passe.serialNumber, id); assert.match(passe.barcodes[0].message, /^ZIDLI:/); assert.equal(passe.storeCard.headerFields[0].value, '2 / 10'); assert.deepEqual(passe.locations[0].latitude, 36.77); assert.ok(!f['pass.json'].toString().includes('Lina') && !f['pass.json'].toString().includes('550112233'), 'ni prénom ni numéro chez Apple');
    // l'iPhone s'inscrit, comme le décrit Apple
    const v1 = `${racine}/api/apple/v1`, moi = { Authorization: `ApplePass ${passe.authenticationToken}` }, reg = `${v1}/devices/iphone1/registrations/${passe.passTypeIdentifier}`, inscrire = (e = moi, corps = '{"pushToken":"aabbccddeeff00112233445566778899"}') => fetch(`${reg}/${id}`, { method: 'POST', headers: e, body: corps }); assert.equal((await inscrire({ Authorization: 'ApplePass faux' })).status, 401); assert.equal((await inscrire(moi, '{"pushToken":"../x"}')).status, 400); assert.equal((await inscrire()).status, 201); assert.equal((await inscrire()).status, 200); assert.equal((await fetch(reg)).status, 204);
    h.t += 1000; await p('passer', { ...lui, client: id, cle: '1' }); await s.livre(); assert.deepEqual(pousses, ['aabbccddeeff00112233445566778899']); const l = await (await fetch(`${reg}?passesUpdatedSince=1`)).json(); assert.deepEqual(l.serialNumbers, [id]); h.t += 1000; assert.equal((await fetch(`${reg}?passesUpdatedSince=${h.t}`)).status, 204);
    const g = await fetch(`${v1}/passes/${passe.passTypeIdentifier}/${id}`, { headers: moi }), n = JSON.parse(dezipper(Buffer.from(await g.arrayBuffer()))['pass.json']); assert.equal(n.storeCard.headerFields[0].value, '3 / 10'); assert.equal(n.storeCard.backFields[0].value, 'Passage noté. Votre carte en compte 3.'); assert.equal(n.storeCard.backFields[0].changeMessage, '%@'); assert.equal((await fetch(`${v1}/passes/${passe.passTypeIdentifier}/${id}`, { headers: { ...moi, 'If-Modified-Since': g.headers.get('last-modified') } })).status, 304); assert.equal((await fetch(`${v1}/passes/${passe.passTypeIdentifier}/${id}`)).status, 401);
    // il n'a pas accepté les messages : un geste met la carte à jour, sans phrase
    await p('geste', { ...lui, client: id, texte: 'Un thé' }); await s.livre(); assert.equal(base.un('abonnes', { client: id }).cles.mot, 'Passage noté. Votre carte en compte 3.'); assert.equal((await fetch(`${v1}/log`, { method: 'POST', body: '{}' })).status, 200);
    assert.equal((await fetch(`${reg}/${id}`, { method: 'DELETE', headers: moi })).status, 200); assert.equal(base.compter('abonnes'), 0); await inscrire(); morts.add(pousses[0]); await p('annuler', { ...lui, passage: base.un('passages', { client: id }).id }); await s.livre(); assert.equal(base.compter('abonnes'), 0); assert.ok(b.slug);
  } finally { await x.fermer(); rmSync(k.d, { recursive: true, force: true }); }
});

it('Google Wallet : la carte se crée, se garde, se met à jour, et prévient avec mesure', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), appels = [], objets = new Map(); let gardee = false;
  const chercher = async (url, o = {}) => {
    const rep = (status, d) => ({ ok: status < 300, status, json: async () => d }); if (url.includes('oauth2')) { appels.push({ url, corps: Object.fromEntries(o.body) }); return rep(200, { access_token: 'jeton', expires_in: 3600 }); }
    assert.equal(o.headers.Authorization, 'Bearer jeton'); const [, quoi, reste = ''] = /walletobjects\/v1\/(\w+)\/?(.*)$/.exec(url), corps = o.body ? JSON.parse(o.body) : null; appels.push({ methode: o.method, quoi, reste, corps }); if (reste.endsWith('/addMessage')) return rep(200, {}); if (o.method === 'POST') { if (objets.has(corps.id)) return rep(409, {}); objets.set(corps.id, corps); return rep(200, corps); }
    const x = objets.get(reste); if (!x) return rep(404, {}); Object.assign(x, corps); return rep(200, { ...x, hasUsers: gardee });
  };
  const x = await ouvrir({ chercher, google: { compte: { client_email: 'zidli@essai.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }, emetteur: '3388000000012345678' } }), { racine, s, base, h } = x;
  try {
    const { p, b, lui, carte } = await magasin(x, { langue: 'ar' }), j = await carte({ accord: true }), id = base.un('clients', { jeton: j }).id; assert.equal((await p('carte', { j })).d.google, true); const r = await fetch(`${racine}/api/google/lien?j=${j}`, { redirect: 'manual' }); assert.equal(r.status, 302);
    const [t, c, sig] = /^https:\/\/pay\.google\.com\/gp\/v\/save\/(.+)$/.exec(r.headers.get('location'))[1].split('.'), d = JSON.parse(de(c)); assert.ok(createVerify('sha256').update(`${t}.${c}`).verify(publicKey, de(sig))); assert.equal(d.aud, 'google'); assert.equal(d.typ, 'savetowallet'); assert.deepEqual(d.payload.loyaltyObjects, [{ id: `3388000000012345678.${id}`, classId: `3388000000012345678.${b.slug}` }]);
    const classe = objets.get(`3388000000012345678.${b.slug}`), o = objets.get(`3388000000012345678.${id}`); for (const k of ['issuerName', 'programName', 'programLogo', 'reviewStatus']) assert.ok(classe[k], k); assert.equal(o.loyaltyPoints.balance.string, '2 / 10'); assert.ok(!JSON.stringify(o).includes('Lina') && !JSON.stringify(o).includes('550112233'), 'ni prénom ni numéro chez Google');
    for (const im of [classe.programLogo, o.heroImage]) { const u = new URL(im.sourceUri.uri), i = await fetch(racine + u.pathname + u.search); assert.equal(i.status, 200); assert.equal(i.headers.get('content-type'), 'image/png'); }
    // proposée mais pas gardée : on ne compte pas cette personne parmi les prévenus, et rien ne part
    assert.equal((await p('rappels', lui)).d.prevenus, 0); await s.rappeler(); assert.ok(base.un('abonnes', { client: id }).cles.attente); gardee = true; await s.rappeler(); assert.equal((await p('rappels', lui)).d.prevenus, 1);
    await p('passer', { ...lui, client: id, cle: '1' }); await s.livre(); let u = appels.at(-1); assert.equal(u.methode, 'PATCH'); assert.equal(u.corps.notifyPreference, 'NOTIFY_ON_UPDATE'); assert.equal(u.corps.loyaltyPoints.balance.string, '3 / 10'); await p('geste', { ...lui, client: id, texte: 'قهوة' }); await s.livre(); u = appels.at(-1); assert.match(u.reste, /addMessage$/); assert.equal(u.corps.message.messageType, 'TEXT_AND_NOTIFY'); assert.match(u.corps.message.body, /هدية لك: قهوة/); assert.equal(appels.filter((a) => a.url).length, 1, 'un seul jeton d’accès par heure');
    await p('effacer-carte', { j }); await s.livre(); assert.equal(objets.get(`3388000000012345678.${id}`).state, 'INACTIVE'); gardee = false; const j2 = await carte({ tel: '0660112233' }); await fetch(`${racine}/api/google/lien?j=${j2}`, { redirect: 'manual' }); h.t += 4 * JOUR; await s.rappeler(); assert.equal(base.compter('abonnes'), 0, 'jamais gardée : oubliée');
  } finally { await x.fermer(); }
});
avec('sans compte Apple ni Google, pas de bouton et pas d’adresse', async ({ appareil, racine }) => { const { carte, p } = await magasin({ appareil }), j = await carte(), c = (await p('carte', { j })).d; assert.deepEqual([c.apple, c.google], [false, false]); for (const u of [`apple/passe?j=${j}`, `google/lien?j=${j}`, 'apple/v1/log']) assert.ok((await fetch(`${racine}/api/${u}`)).status >= 400, u); });
