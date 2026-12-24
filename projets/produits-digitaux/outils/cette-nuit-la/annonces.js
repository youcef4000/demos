// Vidéos verticales (quatre sons du site s'y succèdent) et visuels d'annonce, dessinés par le moteur du site.
// Usage : servir sites/ sur http://127.0.0.1:8123 puis :  node annonces.js images   |   node annonces.js video <fr-noel|fr|en-noel|en>
// « node annonces.js son <…> » refait seulement la bande-son d'une vidéo déjà dessinée.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), os = require('os');
const SORTIE = path.resolve(__dirname, '../../../../sites/cette-nuit-la/ads'), B = 'http://127.0.0.1:8123/cette-nuit-la/', FPS = 30, FIN = 21;
fs.mkdirSync(SORTIE, { recursive: true });
// Les sons entendus : fichier, gain en dB, début et fin en secondes, nom affiché, passage du fichier. La mer ouvre et referme la vidéo.
const SONS = [['mer', 2.4, 0, 10.7, 'La mer', 'The sea', 0], ['pluie', 4.5, 10.7, 12.2, 'La pluie', 'The rain', 20.3], ['feu', 7, 12.2, 13.7, 'Un feu de bois', 'A wood fire', 41.3], ['grillons', 5, 13.7, 15.2, 'Les grillons', 'Crickets', 25], ['mer', 2.4, 15.2, FIN, '', '', 4]], X = .4;
const TXT = {
  'fr-noel': { lg: 'fr', acc: ['Trop tard', 'pour faire livrer', 'un cadeau ?'], suite: ['Celui-ci est prêt', 'en 3 minutes.'], img: ['Trop tard pour', 'la livraison.', 'Pas pour offrir.'] },
  fr: { lg: 'fr', acc: ['Vous vous', 'souvenez de', 'cette nuit-\u200alà ?'], suite: ['Le ciel, lui,', 'n’a rien oublié.'], img: ['Le ciel de votre', 'rencontre, étoile', 'par étoile.'] },
  'en-noel': { lg: 'en', acc: ['Too late', 'to get a gift', 'delivered?'], suite: ['This one is ready', 'in 3 minutes.'], img: ['Too late for', 'delivery. Not', 'for a gift.'] },
  en: { lg: 'en', acc: ['Do you remember', 'that night?'], suite: ['The sky does.'], img: ['The sky from the', 'night you met,', 'star by star.'] }
};
const piste = SONS.map(([, gain, a, z, , , ou], i) => { const deb = Math.max(0, a - X / 2), d = z + X / 2 - deb; return `[${i + 1}:a]atrim=${ou}:${ou + d},asetpts=PTS-STARTPTS,volume=${gain}dB,afade=t=in:d=${X}:curve=qsin,afade=t=out:st=${d - X}:d=${X}:curve=qsin,adelay=${Math.round(deb * 1000)}:all=1[s${i}]`; }).join(';') + `;${SONS.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SONS.length}:normalize=0,alimiter=limit=0.7:attack=2:release=60:level=false,afade=t=out:st=${FIN - 1.6}:d=1.6[a]`;
const bandeSon = [...SONS.flatMap(([k]) => ['-i', path.join(SORTIE, `../sons/${k}.mp3`)]), '-filter_complex', piste, '-map', '0:v', '-map', '[a]'], AAC = ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', FIN];
async function preparer(p) {
  await p.goto(B); await p.addScriptTag({ url: B + 'vendor/qrcode.js' });
  await p.evaluate(async () => {
    const b = '/cette-nuit-la/js/', C = await import(b + 'ciel.js'), M = await import(b + 'son.js'), A = await import(b + 'affiche.js'); await C.charger('/cette-nuit-la/data/ciel.json'); await A.polices();
    const S = window.S = { C, M, A }; const th = C.THEMES.cyano, ac = '#ff6a3d', bl = '#f1f5ef', W = 1080;
    S.D = lg => ({ titre: lg === 'en' ? 'The night we met' : 'Le soir de notre rencontre', prenoms: lg === 'en' ? 'Emma & Jack' : 'Inès & Samir', message: lg === 'en' ? "We lost track of time. The stars didn't." : 'On n’avait pas vu l’heure. Les étoiles, si.', de: lg === 'en' ? 'Jack' : 'Samir', date: '2019-06-14', heure: '22:40', lieu: lg === 'en' ? 'London' : 'Paris', lat: lg === 'en' ? 51.51 : 48.85, lon: lg === 'en' ? -.13 : 2.35, fuseau: lg === 'en' ? 'Europe/London' : 'Europe/Paris', theme: 'cyano', forme: 'rond', lignes: true, noms: false, langue: lg });
    const d = {}, ca = {}; S.pret = lg => { if (d.lg === lg) return ca; d.lg = lg; ca.d = S.D(lg); ca.t = C.instant(ca.d.date, ca.d.heure, ca.d.fuseau); ca.c = C.astres(C.calculer(ca.t, ca.d.lat, ca.d.lon)); ca.pa = M.reperes(ca.c); ca.f = C.faits(ca.c, lg); const k = A.toile(1400, 1980); A.affiche(k.getContext('2d'), 1400, 1980, ca.d, ca.c, ca.pa, {}); ca.aff = k; return ca; };
    const R = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), E = x => 1 - Math.pow(1 - x, 3), IO = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; S.R = R;
    const lignes = (g, L, y, t, ih, o = 1, police = 'Fell Canon', style = '') => { g.textAlign = 'center'; g.fillStyle = bl; L.forEach((l, i) => { g.globalAlpha = o; g.font = `${style} 400 ${t}px "${police}"`; let z = t; while (g.measureText(l).width > 940) { z -= 2; g.font = `${style} 400 ${z}px "${police}"`; } g.fillText(l, W / 2, y + i * ih); }); g.globalAlpha = 1; };
    S.aiguille = (g, cx, cy, r, f, o = 1) => { const a = -f * 6.2832; g.globalAlpha = o; const q = g.createConicGradient(a - Math.PI / 2, cx, cy); q.addColorStop(0, 'rgba(255,106,61,.28)'); q.addColorStop(.09, 'rgba(255,106,61,0)'); q.addColorStop(1, 'rgba(255,106,61,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = ac; g.lineWidth = r * .0095; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * 1.05, cy - Math.cos(a) * r * 1.05); g.stroke(); g.globalAlpha = 1; };
    S.notes = (g, cx, cy, r, f, pa, o = 1) => { for (const n of pa.traits) { const t = (f - n.a) * 16; if (t < 0 || t > 1.6) continue; const e = t / 1.6; g.globalAlpha = o; g.strokeStyle = C.rgba(ac, 1 - e); g.lineWidth = Math.max(1, r * .009 * (1 - e)); g.beginPath(); g.arc(cx + n.x * r, cy + n.y * r, r * (.02 + .11 * Math.sqrt(e) * n.v), 0, 7); g.stroke(); g.fillStyle = C.rgba(ac, 1 - e); g.beginPath(); g.arc(cx + n.x * r, cy + n.y * r, r * .017, 0, 7); g.fill(); const b = -n.a * 6.2832, k = r * 1.052, L = r * (.03 + .08 * n.v) * (1 + .3 * (1 - e)); g.lineWidth = r * .013; g.beginPath(); g.moveTo(cx + Math.sin(b) * k, cy - Math.cos(b) * k); g.lineTo(cx + Math.sin(b) * (k + L), cy - Math.cos(b) * (k + L)); g.stroke(); } g.globalAlpha = 1; };
    // t en secondes. L'aiguille part à 6,6 s ; les sons changent en même temps que leur nom (voir SONS).
    S.trame = (g, t, x) => {
      const H = 1920, z = S.pret(x.lg), en = x.lg === 'en', { c, pa } = z; g.globalAlpha = 1; g.fillStyle = th.fond; g.fillRect(0, 0, W, H); const cx = W / 2, cy = 770, r = 398, f = (t - 6.6) / 16;
      if (t < 4.4) { // accroche puis saisie, sur le ciel qui se lève
        const o = E(R(t, .1, 1.6)); C.dessiner(g, C.calculer(new Date(+z.t - 86164e3 * (1.5 - t * .012)), z.d.lat, z.d.lon, true), { cx, cy: 860 + 200 * (1 - o), r: 760, th: { ...th, disque: th.fond }, lignes: 0, apparition: .35 + .4 * o }); g.fillStyle = C.rgba(th.fond, .5); g.fillRect(0, 0, W, H);
        const a = 1 - R(t, 2.05, 2.35), b = Math.min(R(t, 2.4, 2.75), 1 - R(t, 4.15, 4.4)); if (a > 0) lignes(g, x.acc, 860 - (x.acc.length - 1) * 66, 138, 132, a); if (b > 0) lignes(g, x.suite, 860 - (x.suite.length - 1) * 60, 122, 124, b); return;
      }
      const poster = IO(R(t, 15.2, 16.5)), fin = R(t, 18.5, 19); // le disque rejoint sa place sur l'affiche
      const pw = 760, ph = pw * 1.4142, px = (W - pw) / 2, py = 300, X = cx, sombre = R(t, 15, 16.4); if (sombre) { g.fillStyle = C.rgba('#0a2747', sombre); g.fillRect(0, 0, W, H); }
      const Y = cy + (py + pw * .5 - cy) * poster, r2 = r + (pw * .356 - r) * poster;
      if (poster > 0) { g.save(); g.globalAlpha = E(poster); g.shadowColor = 'rgba(3,16,32,.6)'; g.shadowBlur = 80; g.shadowOffsetY = 36; g.fillStyle = '#184a80'; const m = (1 - poster) * 160; g.fillRect(px - m, py - m, pw + 2 * m, ph + 2 * m); g.restore(); g.save(); g.globalAlpha = R(poster, .72, 1); g.imageSmoothingQuality = 'high'; g.drawImage(z.aff, px, py, pw, ph); g.restore(); }
      if (t < 6.6) { const e = E(R(t, 4.4, 6.4)), o = R(t, 4.4, 4.9); C.dessiner(g, C.calculer(new Date(+z.t - 86164e3 * 1.7 * (1 - e)), z.d.lat, z.d.lon, true), { cx, cy, r, th, lignes: .7 * o, apparition: .3 + .7 * o }); A.couronne(g, cx, cy, r, th, null, x.lg); lignes(g, [en ? 'it was' : 'nous étions en'], 1420, 62, 0, o); lignes(g, [String(Math.round(2026 - 7 * e))], 1600, 200, 0, o); return; }
      if (poster < 1) { C.dessiner(g, c, { cx: X, cy: Y, r: r2, th, lignes: 1, balayage: poster > 0 ? 1 : f }); A.couronne(g, X, Y, r2, th, pa, x.lg); }
      if (fin < 1) { S.aiguille(g, X, Y, r2, f, 1 - fin); S.notes(g, X, Y, r2, f, pa, 1 - fin); }
      const q1 = Math.min(R(t, 7.1, 7.6), 1 - R(t, 8.9, 9.2)); if (q1 > 0) lignes(g, en ? ['The real sky', 'that night,'] : ['Le vrai ciel', 'de ce soir-là,'], 1440, 96, 102, q1);
      const q2 = Math.min(R(t, 9.2, 9.5), 1 - R(t, 14.8, 15.1)); if (q2 > 0) lignes(g, [en ? 'and the sound you choose:' : 'et le son de votre choix :'], 1410, 58, 0, q2, 'Fell Pica');
      for (const [, , a, z2, fr, an] of x.sons) if (fr) { const o = Math.min(R(t, Math.max(a, 9.3), Math.max(a, 9.3) + .3), 1 - R(t, z2 - .15, z2 + .1)); if (o > 0) lignes(g, [en ? an : fr], 1545, 122, 0, o); }
      const p1 = Math.min(R(t, 16.4, 16.9), 1 - R(t, 18.3, 18.7)); if (p1 > 0) lignes(g, en ? ['To print, or to send.'] : ['À imprimer, ou à envoyer.'], 1530, 78, 0, p1);
      if (t > 18.5) { const o = R(t, 18.7, 19.2); lignes(g, [en ? 'That Night' : 'Cette nuit-\u200alà'], 1530, 112, 0, o); lignes(g, [en ? 'from €12.90, ready right away' : 'dès 12,90 €, prêt tout de suite'], 1605, 48, 0, o, 'Fell Pica'); }
    };
    S.visuel = (W2, H2, x, sujet) => { // visuels fixes
      const k = A.toile(W2, H2), g = k.getContext('2d'), z = S.pret(x.lg), en = x.lg === 'en', haut = H2 > 1500, m = 74; const T = (L, y, t, ih) => { g.textAlign = 'left'; L.forEach((l, i) => { let u = t; g.font = `400 ${u}px "Fell Canon"`; while (g.measureText(l).width > W2 - 2 * m) g.font = `400 ${u -= 2}px "Fell Canon"`; g.fillText(l, m, y + i * ih); }); };
      if (sujet === 'objets') {
        g.fillStyle = '#cfdbe0'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#16283a'; T(x.img, haut ? 380 : 176, 124, 120); const pose = (c, X, Y, w, rot) => { const h = w * c.height / c.width; g.save(); g.translate(X, Y); g.rotate(rot); g.shadowColor = 'rgba(4,18,34,.45)'; g.shadowBlur = 70; g.shadowOffsetY = 30; g.imageSmoothingQuality = 'high'; g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); };
        const Y = haut ? 1190 : 960; pose(z.aff, 380, Y + 20, 560, -.04); const t = A.toile(720, 1480), q = t.getContext('2d'); q.fillStyle = '#101820'; q.beginPath(); q.roundRect(0, 0, 720, 1480, 98); q.fill(); q.save(); q.beginPath(); q.roundRect(20, 20, 680, 1440, 80); q.clip(); q.fillStyle = th.fond; q.fillRect(0, 0, 720, 1480); C.dessiner(q, z.c, { cx: 360, cy: 500, r: 268, th, lignes: 1, balayage: .62 }); A.couronne(q, 360, 500, 268, th, z.pa, x.lg); S.aiguille(q, 360, 500, 268, .62); q.fillStyle = bl; q.textAlign = 'center'; q.font = 'italic 400 72px "Fell Canon"'; q.fillText(z.d.prenoms, 360, 1000); q.font = '400 44px "Fell Pica"'; A.lignesTexte(q, z.d.message, 500).forEach((l, i) => q.fillText(l, 360, 1090 + i * 60)); q.restore(); pose(t, 800, Y + 40, 366, .05);
        g.fillStyle = '#123f6e'; g.fillRect(0, H2 - (haut ? 400 : 118), W2, haut ? 400 : 118); g.fillStyle = bl; g.font = '400 50px "Fell Canon"'; g.textAlign = 'left'; g.fillText(en ? 'That Night' : 'Cette nuit-\u200alà', m, H2 - (haut ? 320 : 42)); g.textAlign = 'right'; g.font = '400 38px "Fell Pica"'; g.fillText(en ? 'poster and animated gift, from €12.90' : 'affiche et cadeau animé, dès 12,90 €', W2 - m, H2 - (haut ? 320 : 44));
      } else {
        g.fillStyle = th.fond; g.fillRect(0, 0, W2, H2); const r = 470, cx = W2 / 2, cy = haut ? 1100 : 905; C.dessiner(g, z.c, { cx, cy, r, th, lignes: 1 }); A.couronne(g, cx, cy, r * .985, th, z.pa, x.lg, { sansCardinaux: true }); S.aiguille(g, cx, cy, r, .71); S.notes(g, cx, cy, r, .735, z.pa); g.fillStyle = bl; const L = x.img; T(L, haut ? 330 : 138, haut ? 122 : 112, haut ? 118 : 104);
      }
      return k.toDataURL('image/jpeg', .92);
    };
  });
}
(async () => {
  const [, , quoi, v = 'fr'] = process.argv;
  if (quoi === 'son') { const f = path.join(SORTIE, `video-${v}.mp4`), t = f + '.tmp.mp4'; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, ...bandeSon, '-c:v', 'copy', ...AAC, t]); fs.renameSync(t, f); return console.log(v, 'bande-son refaite'); }
  const b = await chromium.launch();
  const page = async () => { const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); await preparer(p); return p; };
  if (quoi === 'images') { const p = await page(); for (const [k, x] of Object.entries(TXT)) for (const [n, w, h] of [['4x5', 1080, 1350], ['9x16', 1080, 1920]]) { const s = k.endsWith('noel') ? 'objets' : 'ciel', u = await p.evaluate(([w, h, x, s]) => S.visuel(w, h, x, s), [w, h, x, s]); fs.writeFileSync(path.join(SORTIE, `${k}-${n}.jpg`), Buffer.from(u.split(',')[1], 'base64')); } console.log('visuels écrits'); }
  else if (quoi === 'apercu') { const p = await page(); const u = await p.evaluate(([x, sons]) => { const k = S.A.toile(1080, 1920), g = k.getContext('2d'), o = S.A.toile(8 * 270, 480), h = o.getContext('2d'); [1.2, 3.2, 5.4, 8.3, 10, 11.5, 13, 20].forEach((t, i) => { S.trame(g, t, { ...x, sons }); h.drawImage(k, i * 270, 0, 270, 480); }); return o.toDataURL('image/jpeg', .9); }, [TXT[v], SONS]); fs.writeFileSync(process.argv[4], Buffer.from(u.split(',')[1], 'base64')); }
  else {
    const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'cnl-')), N = FIN * FPS, P = 4, x = { ...TXT[v], sons: SONS }; const t0 = Date.now();
    await Promise.all(Array.from({ length: P }, async (_, w) => { const p = await page();
      for (let i = w * 15; i < N; i += P * 15) { const L = await p.evaluate(([i, n, x, F]) => { const k = window.K || (window.K = S.A.toile(1080, 1920)), g = k.getContext('2d'), o = []; for (let j = i; j < n; j++) { S.trame(g, j / F, x); o.push(k.toDataURL('image/jpeg', .93)); } return o; }, [i, Math.min(N, i + 15), x, FPS]); L.forEach((u, j) => fs.writeFileSync(`${dos}/${String(i + j).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64'))); } }));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', FPS, '-i', dos + '/%04d.jpg', '-t', FIN, ...bandeSon, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', ...AAC, path.join(SORTIE, `video-${v}.mp4`)]); fs.rmSync(dos, { recursive: true }); console.log(v, Math.round((Date.now() - t0) / 1000) + ' s');
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
