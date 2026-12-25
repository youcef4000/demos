import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ouvrir, JOUR } from './aide.mjs';

const brut = (m, p, id, a, corps, entetes = {}) => fetch(`${m.url}/api/studio/video?id=${id}&a=${a}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', Cookie: p.cookie, ...entetes }, body: corps }).then(async (r) => ({ s: r.status, d: await r.json() }));
const film = (f, args) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...args, f]);

test('de la vidéo du téléphone au catalogue : envoyer, convertir, relire, regarder', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), voisin = await m.formateur('x@y.dz', 'Voisin'), equipe = await m.entre('equipe@exemple.dz'), p = await m.entre('samia@exemple.dz', 'Samia');
  const source = join(m.dossier, 'source.mov'); film(source, ['-f', 'lavfi', '-i', 'testsrc2=size=1920x1080:rate=30:duration=8', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=8', '-c:v', 'libx264', '-preset', 'ultrafast', '-c:a', 'aac']);
  const octets = readFileSync(source); await f.a('/studio/creer', { titre: 'Réparer une chaise', cat: 'artisanat' });
  const mien = (await f.a('/studio/cours')).d[0]; assert.equal(mien.statut, 'brouillon'); assert.equal((await m.appel('/catalogue')).d.some((x) => x.id === mien.id), false);

  // l'envoi, coupé au milieu, reprend
  const e = (await f.a('/studio/video', { cours: mien.id, nom: 'chaise.mov', taille: octets.length })).d; assert.equal(e.recu, 0); const moitie = Math.floor(octets.length / 2);
  assert.equal((await brut(m, f, e.video, 0, octets.subarray(0, moitie))).d.recu, moitie); assert.equal((await brut(m, f, e.video, 0, octets.subarray(0, 10))).d.recu, moitie, 'un morceau déjà reçu n’est pas écrit deux fois');
  assert.equal((await brut(m, voisin, e.video, moitie, octets.subarray(moitie))).s, 404, 'personne d’autre n’écrit dans ma vidéo'); assert.equal((await brut(m, f, e.video, moitie, octets.subarray(moitie), { Origin: 'https://ailleurs.exemple' })).s, 403);
  const encore = (await f.a('/studio/video', { cours: mien.id, nom: 'chaise.mov', taille: octets.length })).d; assert.deepEqual([encore.video, encore.recu], [e.video, moitie], 'le même fichier reprend où il en était');
  m.remplir(mien, [e.video]); assert.equal((await f.a('/studio/enregistrer', mien)).s, 200); assert.equal((await f.a('/studio/envoyer', { id: mien.id })).s, 400, 'la vidéo n’est pas entière');
  assert.equal((await brut(m, f, e.video, moitie, octets.subarray(moitie))).d.recu, octets.length); await m.s.videos.convertir();

  // la conversion : 720 lignes, du son à un bon volume, une affiche, une pellicule, un extrait ; l'original est effacé
  const v = m.base.un('SELECT * FROM videos WHERE id = ?', e.video); assert.equal(v.statut, 'pret', v.erreur); assert.ok(Math.abs(v.duree - 8) < 0.3); assert.deepEqual([v.l, v.h], [1920, 1080]); assert.ok(v.son < 0);
  for (const x of ['.mp4', '.webp', '.film.webp', '.boucle.mp4']) assert.ok(existsSync(join(m.dossier, e.video + x)), x); assert.ok(!existsSync(join(m.dossier, 'brut', e.video)));
  const i = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', join(m.dossier, `${e.video}.mp4`)])).streams; assert.deepEqual([i[0].codec_name, i[0].width, i[0].height, i[0].pix_fmt, i[1].codec_name], ['h264', 1280, 720, 'yuv420p', 'aac']);

  // le serveur ne croit pas ce que le navigateur dit de la vidéo
  mien.sections[0].lecons[0].duree = 99999; await f.a('/studio/enregistrer', mien); const relu = (await f.a(`/studio/un?id=${mien.id}`)).d; assert.ok(relu.sections[0].lecons[0].duree < 9); assert.match(relu.image, /^\/api\/image\/i-/);
  assert.equal((await f.a('/studio/envoyer', { id: mien.id })).d.statut, 'relecture'); assert.equal((await f.a('/studio/enregistrer', mien)).s, 409, 'pas de changement pendant la relecture');
  assert.equal((await f.a('/equipe/decider', { id: mien.id, ok: true })).s, 403, 'on ne valide pas son propre cours'); assert.equal((await p.a(`/cours?x=${mien.id}`)).s, 404);
  const l = (await equipe.a('/equipe/relire')).d; assert.equal(l.length, 1); assert.equal(l[0].formateur.nom, 'Karim'); assert.equal((await equipe.a('/equipe/decider', { id: mien.id, ok: false })).s, 400, 'un refus s’explique');
  await equipe.a('/equipe/decider', { id: mien.id, ok: false, mot: 'On entend mal la deuxième minute.' }); assert.match((await f.a(`/studio/un?id=${mien.id}`)).d.retour, /entend mal/); assert.ok(m.lettres.some((x) => x.a === 'karim@exemple.dz' && /presque prêt/.test(x.sujet)));
  await f.a('/studio/envoyer', { id: mien.id }); await equipe.a('/equipe/decider', { id: mien.id, ok: true }); const vu = (await m.appel('/catalogue')).d[0]; assert.equal(vu.id, mien.id); assert.equal(vu.sections, undefined);

  // regarder : une adresse signée, par morceaux, qui expire
  const s = (await m.appel(`/source?cours=${mien.id}&lecon=lecon1`)).d; assert.match(s.texte, /^WEBVTT/); const r = await fetch(m.url + s.url, { headers: { Range: 'bytes=0-999' } }); assert.equal(r.status, 206); assert.equal((await r.arrayBuffer()).byteLength, 1000);
  assert.equal((await fetch(m.url + s.url.replace(/.$/, (x) => (x === '0' ? '1' : '0')))).status, 403, 'signature fausse'); assert.equal((await fetch(`${m.url}/api/video/${e.video}`)).status, 403); m.avance(7 * 36e5); assert.equal((await fetch(m.url + s.url)).status, 403, 'expirée');
  assert.equal((await fetch(m.url + vu.image)).status, 200); assert.equal((await fetch(m.url + vu.boucle)).status, 200); await m.fermer();
});

test('un fichier qui n’est pas une vidéo, ou trop petit, est refusé avec une phrase claire', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = (await f.a('/studio/creer', { titre: 'Réparer une chaise', cat: 'artisanat' })).d;
  const envoyer = async (nom, o) => { const e = (await f.a('/studio/video', { cours: c.id, nom, taille: o.length })).d; await brut(m, f, e.video, 0, o); await m.s.videos.convertir(); return m.base.un('SELECT statut, erreur FROM videos WHERE id = ?', e.video); };
  const petit = join(m.dossier, 'petit.mp4'); film(petit, ['-f', 'lavfi', '-i', 'testsrc2=size=426x240:rate=15:duration=5', '-c:v', 'libx264']); const a = await envoyer('petit.mp4', readFileSync(petit)); assert.equal(a.statut, 'echec'); assert.match(a.erreur, /trop petite/);
  // une « vidéo » qui demande à ffmpeg de lire un autre fichier du serveur
  const piege = join(m.dossier, 'piege.m3u8'); writeFileSync(piege, `#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\nfile://${petit}\n#EXT-X-ENDLIST\n${'# '.repeat(12000)}`); const b = await envoyer('piege.mp4', readFileSync(piege)); assert.equal(b.statut, 'echec'); assert.match(b.erreur, /ne s’ouvre pas/);
  assert.equal(m.lettres.filter((l) => /à renvoyer/.test(l.sujet)).length, 2); assert.equal((await f.a('/studio/video', { cours: c.id, nom: 'x', taille: 5e9 })).s, 413); await m.fermer();
});

test('sans abonnement, on ne voit que la leçon gratuite', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), p = await m.entre('samia@exemple.dz'), src = (q, l) => q.a(`/source?cours=${c.id}&lecon=${l}`);
  const page = JSON.stringify((await p.a(`/cours?x=${c.slug}`)).d); for (const v of m.base.tous('SELECT id FROM videos').slice(1)) assert.ok(!page.includes(`/api/video/${v.id}`)); assert.ok(!page.includes('WEBVTT')); assert.ok(!page.includes('007 0001'), 'jamais le compte bancaire du formateur');
  assert.equal((await src(p, 'lecon1')).s, 200); const non = await src(p, 'lecon2'); assert.equal(non.s, 402); assert.equal(non.d.code, 'abonnement'); assert.equal((await p.a('/avancer', { cours: c.id, lecon: 'lecon2', plus: 10 })).s, 402);
  await m.achete(p); assert.equal((await src(p, 'lecon2')).s, 200); m.avance(40 * JOUR); assert.equal((await src(p, 'lecon2')).s, 402, 'abonnement fini'); assert.equal((await src(f, 'lecon2')).s, 200, 'le formateur revoit son cours'); await m.fermer();
});

test('un cours en ligne : corriger un mot est immédiat, changer une vidéo repasse par l’équipe', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), public_ = async () => (await m.appel(`/cours?x=${c.id}`)).d; let t = (await f.a(`/studio/un?id=${c.id}`)).d;
  t.titre = 'Réparer une vraie chaise'; assert.equal((await f.a('/studio/enregistrer', t)).d.statut, 'publie'); assert.equal((await public_()).titre, 'Réparer une vraie chaise'); assert.equal((await public_()).slug, c.slug, 'les liens déjà partagés marchent toujours');
  t.sections[0].lecons.push({ id: 'lecon3', titre: 'Vernir', gratuit: false, video: m.pret(f.id, c.id) }); const r = (await f.a('/studio/enregistrer', t)).d; assert.deepEqual([r.statut, r.enLigne], ['brouillon', true]); assert.equal((await public_()).sections[0].lecons.length, 2, 'la version en ligne ne bouge pas');
  await f.a('/studio/envoyer', { id: c.id }); await m.equipe.a('/equipe/decider', { id: c.id, ok: true }); assert.equal((await public_()).sections[0].lecons.length, 3);
  // une vidéo remplacée : l'équipe et le formateur voient la nouvelle, les élèves gardent l'ancienne jusqu'à l'accord
  const vieille = t.sections[0].lecons[0].video, neuve = m.pret(f.id, c.id); t.sections[0].lecons[0].video = neuve; await f.a('/studio/enregistrer', t); await f.a('/studio/envoyer', { id: c.id });
  const vue = async (q) => (await (q ? q.a : m.appel)(`/source?cours=${c.id}&lecon=lecon1`)).d.url; assert.ok((await vue(m.equipe)).includes(neuve)); assert.ok((await vue(f)).includes(neuve)); assert.ok((await vue()).includes(vieille)); await m.equipe.a('/equipe/decider', { id: c.id, ok: true }); assert.ok((await vue()).includes(neuve));
  // la vidéo d'un autre formateur ne se glisse pas dans mon cours
  const v = await m.formateur('x@y.dz', 'Voisin'), autre = (await v.a('/studio/creer', { titre: 'Copie de chaise', cat: 'artisanat' })).d; m.remplir(autre, [t.sections[0].lecons[0].video]); await v.a('/studio/enregistrer', autre); assert.equal((await v.a(`/studio/un?id=${autre.id}`)).d.sections[0].lecons[0].video, null);
  assert.equal((await v.a(`/studio/un?id=${c.id}`)).s, 404); assert.equal((await v.a('/studio/retirer', { id: c.id })).s, 404); await m.fermer();
});

test('retirer un cours : trente jours pour finir, puis plus rien', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f), p = await m.entre('a@b.dz'), q = await m.entre('c@d.dz'); await m.achete(p, 'an'); await m.regarde(p, c, 'lecon2', 60);
  assert.equal((await f.a('/studio/retirer', { id: c.id })).d.enLigne, false); assert.ok(!(await m.appel('/catalogue')).d.some((x) => x.id === c.id)); assert.equal((await q.a(`/cours?x=${c.id}`)).s, 404); assert.equal((await p.a(`/source?cours=${c.id}&lecon=lecon2`)).s, 200, 'commencé : on peut finir');
  assert.equal((await f.a('/studio/supprimer', { id: c.id })).s, 409); m.avance(31 * JOUR); m.s.menage(); assert.equal((await p.a(`/cours?x=${c.id}`)).s, 404); assert.equal((await f.a('/studio/supprimer', { id: c.id })).s, 200); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM videos').n, 0); await m.fermer();
});

test('questions, réponses et avis', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f, 'Réparer une chaise', 2, 60), p = await m.entre('samia@exemple.dz', 'Samia'), q = await m.entre('x@y.dz', 'Lina');
  await p.a('/demander', { cours: c.id, lecon: 'lecon1', t: 42, texte: 'Quelle colle ?' }); assert.equal((await q.a(`/questions?cours=${c.id}`)).d.length, 0, 'visible des autres une fois répondue'); const l = (await f.a('/studio/questions')).d; assert.equal(l[0].de, 'Samia'); assert.ok(!JSON.stringify(l).includes('samia@'), 'jamais l’adresse des élèves');
  assert.equal((await p.a('/studio/repondre', { id: l[0].id, reponse: 'x' })).s, 403); await f.a('/studio/repondre', { id: l[0].id, reponse: 'De la vinylique.' }); assert.equal((await q.a(`/questions?cours=${c.id}`)).d[0].reponse, 'De la vinylique.'); assert.ok(m.lettres.some((x) => x.a === 'samia@exemple.dz' && /t’a répondu/.test(x.sujet)));
  assert.equal((await p.a('/avis', { cours: c.id, note: 5, texte: 'Clair' })).s, 403, 'pas d’avis sans avoir regardé'); await p.a('/avancer', { cours: c.id, lecon: 'lecon1', plus: 5, position: 0, fini: true }); assert.equal((await p.a('/avis', { cours: c.id, note: 5 })).s, 403, 'sauter à la fin ne compte pas');
  await m.regarde(p, c, 'lecon1', 60); await p.a('/avancer', { cours: c.id, lecon: 'lecon1', plus: 0, position: 0, fini: true }); assert.equal((await p.a('/avis', { cours: c.id, note: 5, texte: 'Clair' })).s, 200); assert.equal((await m.appel(`/cours?x=${c.id}`)).d.avis[0].de, 'Samia'); assert.equal((await f.a('/avis', { cours: c.id, note: 5 })).s, 403, 'on ne note pas son propre cours'); await m.fermer();
});

test('l’équipe seulement', async () => {
  const m = await ouvrir(), p = await m.formateur('samia@exemple.dz', 'Samia'), e = await m.entre('equipe@exemple.dz');
  for (const [c, b] of [['/equipe/relire'], ['/equipe/decider', {}], ['/equipe/formateurs'], ['/equipe/argent'], ['/equipe/verser', {}], ['/equipe/rembourse', {}], ['/equipe/offrir', { courriel: 'samia@exemple.dz', abo: 'an' }]]) { assert.equal((await p.a(c, b)).s, 403, c); assert.equal((await m.appel(c, b)).s, 401, c); }
  assert.equal((await e.a('/equipe/offrir', { courriel: 'samia@exemple.dz', abo: 'an' })).s, 200); assert.equal((await p.a('/moi')).d.abonne, true); assert.equal((await e.a('/equipe/formateurs')).d[0].nom, 'Samia'); await m.fermer();
});

test('les cours d’exemple : gratuits, dits comme tels, et qu’on peut éteindre', async () => {
  const m = await ouvrir(), l = (await m.appel('/catalogue')).d; assert.equal(l.length, 10); assert.ok(l.every((c) => c.exemple && c.credit)); const c = (await m.appel(`/cours?x=${l[0].slug}`)).d, der = c.sections.at(-1).lecons.at(-1);
  const s = (await m.appel(`/source?cours=${c.id}&lecon=${der.id}`)).d; assert.equal((await fetch(new URL(s.url, `${m.url}/app/`), { method: 'HEAD' })).status, 200); const p = await m.entre('a@b.dz'); await m.achete(p); await m.regarde(p, c, der.id, 60); assert.equal(m.base.un('SELECT SUM(payees) AS s FROM minutes').s, 0, 'un exemple ne paie personne'); await m.fermer();
  const n = await ouvrir({ exemples: false }); assert.deepEqual((await n.appel('/catalogue')).d, []); await n.fermer();
});

test('les vidéos abandonnées sont effacées, pas celles des cours', async () => {
  const m = await ouvrir(), f = await m.formateur('karim@exemple.dz', 'Karim'), c = await m.enLigne(f); m.pret(f.id, c.id); m.avance(3 * JOUR); m.s.menage(); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM videos').n, 2); await m.fermer();
});
