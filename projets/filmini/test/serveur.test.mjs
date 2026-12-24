import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { instants } from '../atelier.mjs';
import { JPG, MP4, ouvrir } from './aide.mjs';

const avec = (nom, f, o) => test(nom, async () => { const m = await ouvrir(o); try { await f(m); } finally { await m.fermer(); } });

avec('la bienvenue est offerte une fois par boîte mail', async (m) => {
  const a = await m.entre('sarah.b@gmail.com'); assert.equal(a.d.credits, 20); assert.equal(a.d.offert, 20);
  assert.equal((await m.entre('sarahb+2@gmail.com')).d.credits, 0); assert.equal((await m.entre('sarah.b@gmail.com')).d.offert, 0);
  assert.equal((await a.a('/compte', null, { methode: 'DELETE' })).s, 200); assert.equal((await m.entre('sarah.b@gmail.com')).d.credits, 0);
});
avec('un code faux cinq fois est brûlé, un code expire', async (m) => {
  await m.appel('/code', { mail: 'x@exemple.dz' }); const bon = m.lettres.at(-1).sujet.slice(0, 7).replace(' ', ''), faux = bon === '111111' ? '222222' : '111111';
  for (let i = 0; i < 5; i++) assert.equal((await m.appel('/entrer', { mail: 'x@exemple.dz', code: faux })).s, 400);
  assert.equal((await m.appel('/entrer', { mail: 'x@exemple.dz', code: bon })).s, 429);
  await m.appel('/code', { mail: 'y@exemple.dz' }); m.avance(11 * 6e4); assert.equal((await m.appel('/entrer', { mail: 'y@exemple.dz', code: m.lettres.at(-1).sujet.slice(0, 7) })).s, 400);
});
avec('une image : débitée, générée, contrôlée, servie à son auteur seulement', async (m) => {
  const p = await m.client(), r = await p.creer({ nom: 'Nouara', idee: 'sur du marbre' }); assert.equal(r.s, 200); assert.equal(await p.solde(), 986);
  await m.tourne(); const e = (await p.a(`/etat?ids=${r.d.creations[0].id}`)).d.creations[0]; assert.equal(e.statut, 'fini'); assert.equal(e.avis.fidele, 9);
  const gen = m.recu.find((x) => x.modele.includes('nano-banana')); assert.match(gen.e.image_urls[0], /^data:image\/jpeg;base64,/); assert.match(gen.e.prompt, /sur du marbre/); assert.match(gen.e.prompt, /no person is visible/); assert.equal(gen.cle, 'Key k');
  const f = await fetch(m.url + e.url, { headers: { Cookie: p.cookie } }); assert.equal(f.status, 200); assert.equal(f.headers.get('content-type'), 'image/jpeg');
  const autre = await m.entre('autre@exemple.dz'); assert.equal((await fetch(m.url + e.url, { headers: { Cookie: autre.cookie } })).status, 404); assert.equal((await fetch(m.url + e.url)).status, 401);
  assert.equal((await autre.a(`/etat?ids=${e.id}`)).d.creations.length, 0); assert.equal((await autre.a('/effacer', { id: e.id })).s, 404);
});
avec('une vidéo : bon modèle, bonne durée, prix à la seconde, lecture par morceaux', async (m) => {
  const p = await m.client(), r = await p.creer({ type: 'video', recette: 'deballage', niveau: 'cinema', format: '9:16', duree: 15 }); assert.equal(r.d.credits, 1000 - 600); await m.tourne();
  const g = m.recu.find((x) => x.modele.includes('seedance')); assert.equal(g.e.duration, '15'); assert.equal(g.e.aspect_ratio, '9:16'); assert.match(g.e.prompt, /@Image1/);
  const e = (await p.a('/creations')).d.creations[0]; assert.equal(e.statut, 'fini'); assert.ok(e.apercu); const f = await fetch(m.url + e.url, { headers: { Cookie: p.cookie, Range: 'bytes=0-9' } }); assert.equal(f.status, 206); assert.equal((await f.arrayBuffer()).byteLength, 10);
  assert.equal((await p.creer({ type: 'video', recette: 'main', niveau: 'rapide', format: '9:16', duree: 20 })).s, 400);
});
avec('produit déformé : l’image est refaite une fois, puis les crédits sont rendus une seule fois', async (m) => {
  const p = await m.client(); m.fidele = [3, 8]; await p.creer(); await m.tourne(20); let e = (await p.a('/creations')).d.creations[0]; assert.equal(e.essai, 1); assert.equal(e.rendu, false); assert.equal(await p.solde(), 986);
  m.fidele = [3, 2]; await p.creer(); await m.tourne(20); e = (await p.a('/creations')).d.creations[0]; assert.equal(e.rendu, true); assert.ok(e.url); assert.match(e.message, /pas assez ressemblant/); assert.equal(await p.solde(), 986); await m.tourne(5); assert.equal(await p.solde(), 986);
});
avec('une personne apparaît dans la vidéo : jamais montrée, crédits rendus', async (m) => {
  const p = await m.client(); m.visage = true; await p.creer({ type: 'video', recette: 'ugc', niveau: 'pro', format: '9:16', duree: 5 }); await m.tourne(); const e = (await p.a('/creations')).d.creations[0]; assert.equal(e.statut, 'echec'); assert.match(e.message, /Quelqu’un/); assert.equal(e.url, ''); assert.equal(e.apercu, ''); assert.equal(await p.solde(), 1000);
});
avec('demander un avatar ou une personne est refusé avant tout débit', async (m) => {
  const p = await m.client(); for (const idee of ['une jeune femme qui tient la crème', 'un avatar qui parle']) assert.equal((await p.creer({ idee })).s, 400); assert.equal((await p.creer({ libre: 'a woman holding the product' })).s, 400); assert.equal(await p.solde(), 1000); assert.equal((await p.creer({ idee: 'crème pour femme, sur un lavabo' })).s, 200);
});
avec('refus du modèle, erreur en route, attente trop longue : crédits rendus', async (m) => {
  const p = await m.client(); m.refus = 422; m.message = 'content policy'; await p.creer(); await m.tourne(2); assert.match((await p.a('/creations')).d.creations[0].message, /refusé/); assert.equal(await p.solde(), 1000); m.refus = 0;
  m.erreur = 'boom'; await p.creer(); await m.tourne(3); assert.equal(await p.solde(), 1000); m.erreur = ''; m.lent = true; await p.creer(); await m.tourne(4, 15 * 6e4); assert.equal(await p.solde(), 1000);
});
avec('clé fal refusée : l’équipe est prévenue une fois, les demandes attendent puis sont rendues', async (m) => {
  const p = await m.client(); m.refus = 401; await p.creer(); await m.tourne(3, 61000); assert.equal((await p.a('/creations')).d.creations[0].statut, 'attente'); assert.equal(m.lettres.filter((l) => /arrêtée/.test(l.sujet)).length, 1);
  m.refus = 0; await m.tourne(6, 61000); assert.equal((await p.a('/creations')).d.creations[0].statut, 'fini'); m.refus = 402; await p.creer(); await m.tourne(30, 61000); assert.equal((await p.a('/creations')).d.creations[0].statut, 'echec'); assert.equal(await p.solde(), 986);
});
avec('contrôle en panne : la création est livrée quand même', async (m) => {
  const p = await m.client(); m.fidele = ['illisible']; await p.creer(); await m.tourne(); const e = (await p.a('/creations')).d.creations[0]; assert.equal(e.statut, 'fini'); assert.equal(e.avis, null);
});
avec('pas assez de crédits, trop de demandes, demande envoyée deux fois', async (m) => {
  const p = await m.client('petit@exemple.dz', 30), r = await p.creer({ type: 'video', recette: 'main', niveau: 'rapide', format: '9:16', duree: 5 }); assert.equal(r.s, 402); assert.equal(r.d.manque, 20);
  const a = await p.creer({ cle: 'abc' }), b = await p.creer({ cle: 'abc' }); assert.equal(a.d.creations[0].id, b.d.creations[0].id); assert.equal(await p.solde(), 16);
  const q = await m.client('grand@exemple.dz', 1000); assert.equal((await q.creer({ pack: true })).d.creations.length, 5); assert.equal((await q.creer({ pack: true })).s, 200); assert.equal((await q.creer({})).s, 429);
});
avec('on ne peut pas utiliser la photo d’un autre', async (m) => { const a = await m.client('a@exemple.dz'), b = await m.client('b@exemple.dz'); assert.equal((await a.creer({ photos: [b.photo] })).s, 404); assert.equal((await a.creer({ photos: [] })).s, 400); });
avec('fichiers : le type est lu dans les octets, la taille est limitée', async (m) => {
  const p = await m.client(); assert.equal((await p.a('/photos', Buffer.from('<svg onload=alert(1)>'.repeat(4)), { type: 'image/png' })).s, 415); assert.equal((await p.a('/photos', MP4, { type: 'image/jpeg' })).s, 415); assert.equal((await m.appel('/photos', JPG, { type: 'image/jpeg' })).s, 401);
  const r = await p.a('/photos', Buffer.concat([JPG, Buffer.alloc(9.1e6)]), { type: 'image/jpeg' }).catch(() => ({ s: 413 })); assert.equal(r.s, 413);
});
avec('lire les photos, écrire une voix, reprendre une vidéo modèle', async (m) => {
  const p = await m.client(); m.textes = ['```json\n{"nom":"Sérum Nouara","fiche":"Amber glass bottle","avantages":"Hydrate","video":"matiere","image":"luxe","personne":false,"conseil":""}\n```', '« Votre peau tire ? »', 'Trois plans.'];
  assert.equal((await p.a('/lire', { photos: [p.photo] })).d.nom, 'Sérum Nouara'); assert.equal((await p.a('/ecrire', { quoi: 'voix', langue: 'fr', duree: 10 })).d.texte, 'Votre peau tire ?'); assert.equal((await p.a('/modele', MP4, { type: 'video/mp4' })).d.plan, 'Trois plans.');
  m.textes = ['pas de données']; assert.equal((await p.a('/lire', { photos: [p.photo] })).s, 502);
});
avec('une image réussie devient la photo de départ d’une vidéo', async (m) => { const p = await m.client(); await p.creer(); await m.tourne(); const x = (await p.a('/creations')).d.creations[0], r = await p.a('/reprendre', { id: x.id }); assert.equal(r.s, 200); assert.equal((await p.creer({ type: 'video', recette: 'studio', niveau: 'rapide', format: '9:16', duree: 5, photos: [r.d.id, p.photo] })).s, 200); await m.tourne(); assert.equal(m.recu.find((x) => x.modele.includes('h3-max')).e.reference_image_urls.length, 2); });
avec('Chargily : crédits donnés une fois, signature et montant vérifiés', async (m) => {
  const p = await m.client(); const r = await p.a('/payer', { pack: 'boutique', moyen: 'edahabia' }); assert.match(r.d.url, /chargily/); const ref = m.base.un('SELECT ref FROM achats').ref;
  assert.equal(await m.chargily(ref, 3000, 'checkout.paid', 'faux'), 403); assert.equal(await m.chargily(ref, 10), 200); assert.equal(await p.solde(), 1000); assert.ok(m.lettres.some((l) => /ne correspond pas/.test(l.sujet)));
  await m.chargily(ref, 3000); await m.chargily(ref, 3000); assert.equal(await p.solde(), 2300);
});
avec('Stripe : le pack en euros', async (m) => { const p = await m.client(); await p.a('/payer', { pack: 'essai', moyen: 'carte' }); await m.stripe(m.base.un('SELECT ref FROM achats').ref, 500); assert.equal(await p.solde(), 1400); });
avec('codes de recharge : créés par l’équipe, valables une fois, jamais gardés en clair', async (m) => {
  const p = await m.client(), e = await m.entre('equipe@exemple.dz'); assert.equal((await p.a('/gestion/codes', { nombre: 2, credits: 400 })).s, 403); const r = await e.a('/gestion/codes', { nombre: 2, credits: 400, note: 'classe Oran' }); const [c1] = r.d.nouveaux; assert.match(c1, /^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  assert.equal(JSON.stringify(m.base.tous('SELECT * FROM bons')).includes(c1.replaceAll('-', '')), false); assert.equal((await p.a('/recharger', { code: c1.toLowerCase() })).d.ajoute, 400); assert.equal((await p.a('/recharger', { code: c1 })).s, 409); assert.equal((await p.a('/recharger', { code: 'AAAA-BBBB-CCCC' })).s, 404); assert.equal(await p.solde(), 1400);
});
avec('la gestion est fermée aux clients ; un compte suspendu ne crée plus', async (m) => { const p = await m.client(), e = await m.entre('equipe@exemple.dz'); assert.equal((await p.a('/gestion')).s, 403); await p.creer(); await m.tourne(); const g = (await e.a('/gestion')).d; assert.equal(g.niveaux[0].n, 1); assert.ok(g.depense.creations > 0); await e.a('/gestion/bloquer', { mail: p.mail, bloque: true }); assert.equal((await p.creer()).s, 403); });
avec('effacer son compte enlève aussi ses fichiers ; la garde se termine', async (m) => {
  const p = await m.client(), q = await m.client('q@exemple.dz'); await p.creer(); await q.creer(); await m.tourne(); assert.equal(m.fichiers().length, 4); await p.a('/compte', null, { methode: 'DELETE' }); assert.equal(m.fichiers().length, 2); assert.equal((await p.a('/moi')).d.mail, null);
  m.avance(61 * 864e5); await m.s.menage(); assert.equal(m.fichiers().length, 0);
});
avec('un autre site ne peut pas agir à la place de quelqu’un', async (m) => { const p = await m.client(); assert.equal((await p.a('/creer', { type: 'image' }, { entetes: { Origin: 'https://ailleurs.example' } })).s, 403); });
avec('le site est servi, pas les dossiers voisins', async (m) => { assert.equal((await fetch(m.url + '/js/config.js').then((r) => r.text())).includes("'/api'"), true); for (const x of ['/..%2f..%2fCLAUDE.md', '/.git/config', '/%2e%2e/demos.json']) assert.equal((await fetch(m.url + x)).status, 404); });
test('les instants d’une vraie vidéo, même plus courte que prévu', { skip: spawnSync('ffmpeg', ['-version']).error ? 'ffmpeg absent' : false }, async () => {
  const d = mkdtempSync(join(tmpdir(), 'filmini-v-')), f = join(d, 'v.mp4'); try { execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'testsrc2=s=180x320:d=2:r=10', '-pix_fmt', 'yuv420p', f]); const v = readFileSync(f); assert.equal((await instants(v, 2)).length, 4); const court = await instants(v, 8); assert.ok(court.length >= 1 && court.every((x) => x[0] === 0xff)); } finally { rmSync(d, { recursive: true, force: true }); }
});

test('en essai privé, seule l’équipe reçoit un code', async () => {
  const m = await ouvrir({ prive: true });
  try {
    const non = await m.appel('/code', { mail: 'curieux@exemple.dz' }); assert.equal(non.s, 403); assert.equal(m.lettres.length, 0);
    assert.equal((await m.appel('/entrer', { mail: 'curieux@exemple.dz', code: '123456' })).s, 400);
    assert.equal((await m.appel('/config')).d.prive, true); assert.equal((await m.appel('/code', { mail: 'Equipe@Exemple.dz' })).s, 200); assert.ok((await m.entre('equipe@exemple.dz')).cookie);
  } finally { await m.fermer(); }
});
