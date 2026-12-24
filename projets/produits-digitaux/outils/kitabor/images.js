// Images de partage et icônes : node images.js [og|icones]   (demande un serveur local : python3 -m http.server 8123 -d sites, puis BASE=http://localhost:8123/kitabor/)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const B = process.env.BASE || 'http://localhost:8123/kitabor/', I = path.resolve(__dirname, '../../../../sites/kitabor/img');
const cat = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalogue.json')));
const vide = async (p, corps = '') => { await p.route('**/vide', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><meta charset="utf-8"><base href="${B}"><body style="margin:0;background:#e0edf7">${corps}` })); await p.goto(B + 'vide'); };
(async () => {
  const quoi = process.argv.slice(2), veut = n => !quoi.length || quoi.includes(n), b = await chromium.launch();
  if (veut('og')) for (const l of [null, ...cat.livres]) { const p = await b.newPage({ viewport: { width: 1200, height: 630 } }), n = l ? `og-${l.slug}` : 'og', css = `<style>@font-face{font-family:X;src:url(fonts/zalando-expanded.woff2);font-weight:200 900}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#e0edf7;color:#163fb8}*{position:absolute;margin:0}h1{font:560 60px/1.08 X;letter-spacing:-.035em}p{font:500 28px/1.36 X;letter-spacing:-.02em;color:#0c1e4f}.o{box-shadow:0 18px 50px #0c1e4f40;border-radius:8px}</style>`;
    await vide(p, l ? `${css}<img src="img/flou-${l.slug}.webp" style="inset:-60px;width:1320px;height:750px;object-fit:cover;opacity:.55"><img class="o" src="img/couv-${l.slug}.webp" style="left:70px;top:40px;height:550px"><h1 style="left:530px;top:190px;white-space:nowrap">${l.lignes.join('<br style="position:static">')}</h1><p style="left:530px;top:348px;width:590px">${l.annonce}</p><img src="img/logo.svg" style="left:530px;bottom:46px;height:30px">`
      : `${css}<img src="img/accueil.webp" style="right:0;top:0;height:630px"><img src="img/logo.svg" style="left:60px;top:54px;height:34px"><h1 style="left:60px;top:176px;width:640px;font-size:56px">Six livres pratiques pour mieux vendre et gagner du temps.</h1>`);
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])); await p.screenshot({ path: `${I}/${n}.jpg`, type: 'jpeg', quality: 86 }); await p.close(); }
  if (veut('icones')) for (const t of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: t, height: t } }); await vide(p, `<img src="img/icone-pleine.svg" style="width:100vw;height:100vh;display:block">`); await p.evaluate(() => document.images[0].decode()); await p.screenshot({ path: `${I}/icone-${t}.png` }); await p.close(); }
  await b.close();
})();
