// Assemble une vidéo 1080 × 1920, image par image, avec sa bande-son. Aucun service payant.
// Usage : python3 -m http.server 8123 -d sites
//         node monter.js <veille|planner> <dossier de travail> <sortie.mp4> [numéros d'images à essayer, séparés par des virgules]
// Le dossier du produit contient compo.html (window.poser(i) place l'image i, window.TOTAL) et sons.py.
// Les images demandées par la page sous /film/… sont lues dans le dossier de travail.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const [PRODUIT, D, SORTIE] = [__dirname + '/' + process.argv[2], path.resolve(process.argv[3]), process.argv[4]];
(async () => {
  const b = await chromium.launch();
  const OUT = D + '/images'; fs.mkdirSync(OUT, { recursive: true });
  const ouvrir = async () => {
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    await p.route('**/film/**', (r) => { const f = path.join(D, new URL(r.request().url()).pathname.replace('/film/', '')); r.fulfill({ body: fs.readFileSync(f), contentType: 'image/jpeg' }); });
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
  execFileSync('python3', [PRODUIT + '/sons.py', D + '/sons.wav', String(total / 30)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', OUT + '/%04d.jpg', '-i', D + '/sons.wav', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', SORTIE]);
})().catch((e) => { console.error(e); process.exit(1); });
