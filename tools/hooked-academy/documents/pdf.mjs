// HTML → PDF (Chromium). Appelé par fabrique.py avec la liste [[html, pdf, langue, titre, paysage, pages], …].
// Le texte est réduit par petits pas (jusqu'à 82 %) pour tenir dans le nombre de pages prévu.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/')('playwright'); }
const liste = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const nav = await pw.chromium.launch();
const pages = await Promise.all(Array.from({ length: 6 }, () => nav.newPage()));
let i = 0;
await Promise.all(pages.map(async (p) => {
  while (i < liste.length) {
    const [html, pdf, lang, , paysage, max] = liste[i++];
    await p.goto(pathToFileURL(html).href);
    await p.evaluate(() => document.fonts.ready);
    const nb = `<div style="width:100%;padding:0 15mm;font:7pt sans-serif;color:#8b8474;display:flex;justify-content:space-between;direction:${lang === 'ar' ? 'rtl' : 'ltr'}"><span>Hooked Academy · hooked-academy.tech</span><span dir="ltr"><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
    for (let zoom = 1; ; zoom -= 0.03) {
      await p.evaluate((z) => { document.body.style.zoom = z; }, zoom);
      const doc = await p.pdf({ format: 'A4', landscape: paysage, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: nb, margin: { top: '14mm', bottom: '15mm', left: '15mm', right: '15mm' }, tagged: true, outline: true });
      const n = (doc.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
      if (n <= max || zoom < 0.84) {
        fs.writeFileSync(pdf, doc);
        if (n > max) console.log(`${pdf.split('/').pop()} : ${n} pages au lieu de ${max}`);
        break;
      }
    }
  }
}));
await nav.close();
