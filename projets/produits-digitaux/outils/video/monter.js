// Assemble une vidéo 1080 × 1920, image par image, avec sa bande-son. Aucun service payant.
// Usage : python3 -m http.server 8123 -d sites
//         node monter.js <veille|veille-releve|planner> <dossier de travail> <sortie.mp4> [numéros d'images à essayer, séparés par des virgules]
// Le dossier du produit contient compo.html (window.poser(i) place l'image i, window.TOTAL) et sons.py.
// Les images demandées par la page sous /film/… sont lues dans le dossier de travail.
// La voix (voix.wav) et ses repères (reperes.json) y sont préparés par voix.py : c'est la voix qui donne le rythme des images.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [PRODUIT, D, SORTIE] = [__dirname + '/' + process.argv[2], path.resolve(process.argv[3]), process.argv[4]];
const REPERES = JSON.parse(fs.readFileSync(D + '/reperes.json', 'utf8'));
(async () => {
  const b = await chromium.launch();
  const OUT = D + '/images'; fs.mkdirSync(OUT, { recursive: true });
  const ouvrir = async () => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.addInitScript((r) => { window.REPERES = r; }, REPERES);
    await p.route('**/film/**', (r) => { const f = path.join(D, new URL(r.request().url()).pathname.replace('/film/', '')); r.fulfill({ body: fs.readFileSync(f), contentType: 'image/jpeg' }); });
    await p.route('**/film-temps.js', (r) => r.fulfill({ body: fs.readFileSync(PRODUIT + '/temps.js'), contentType: 'text/javascript' }));
    await p.route('**/compo', (r) => r.fulfill({ body: fs.readFileSync(PRODUIT + '/compo.html'), contentType: 'text/html' }));
    await p.goto('http://localhost:8123/compo'); await p.evaluate(() => Promise.all([...document.fonts].map((f) => f.load())));
    return p;
  };
  const pages = await Promise.all([0, 1, 2, 3].map(ouvrir));
  const total = await pages[0].evaluate(() => window.TOTAL);
  const seules = (process.argv[5] || '').split(',').filter(Boolean).map(Number);
  let suivante = 0;
  await Promise.all(pages.map(async (p) => {
    for (;;) {
      const i = seules.length ? seules[suivante++] : suivante++;
      if (i === undefined || i >= total) return;
      await p.evaluate((n) => window.poser(n), i);
      await p.screenshot({ path: `${OUT}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 });
    }
  }));
  await b.close();
  console.log(total, 'images,', (total / 30).toFixed(1), 's');
  if (seules.length) return;
  execFileSync('python3', [PRODUIT + '/sons.py', D + '/sons.wav', String(total / 30), D + '/reperes.json']);
  // Les bruitages baissent quand la voix parle ; le tout finit entre -14 et -16 LUFS, le niveau des vidéos TikTok
  const mixage = '[1:a]aresample=48000,volume=0.4[s];[2:a]aresample=48000,pan=mono|c0=.5*c0+.5*c1,highpass=f=80,apad,asplit[v][cle];[s][cle]sidechaincompress=threshold=0.02:ratio=8:attack=5:release=300[b];[v][b]amix=inputs=2:duration=shortest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[a]';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', OUT + '/%04d.jpg', '-i', D + '/sons.wav', '-i', D + '/voix.wav', '-filter_complex', mixage, '-map', '0:v', '-map', '[a]', '-frames:v', String(total), '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-t', String(total / 30), '-movflags', '+faststart', SORTIE]);
})().catch((e) => { console.error(e); process.exit(1); });
