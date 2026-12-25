import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PRODUITS } from '../../../sites/chhal/js/catalogue.js';
import { dessin } from '../../../sites/chhal/js/dessins.js';
const SITE = fileURLToPath(new URL('../../../sites/chhal/', import.meta.url)), lire = (f) => readFileSync(join(SITE, f), 'utf8'), tous = readdirSync(SITE, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => relative(SITE, join(x.parentPath, x.name)));

test('chaque import, image, police et feuille de style existe', () => {
  for (const f of tous.filter((x) => x.endsWith('.js'))) for (const [, m] of lire(f).matchAll(/(?:from|import)\s*\(?['"](\.[^'"]+)['"]/g)) assert.ok(existsSync(join(SITE, dirname(f), m)), `${f} : ${m}`);
  for (const f of tous.filter((x) => x.endsWith('.html'))) for (const [, m] of lire(f).matchAll(/(?:src|href)="(?!https?:|#|data:)([^"#?]+)/g)) assert.ok(existsSync(join(SITE, dirname(f), m)), `${f} : ${m}`);
  for (const f of tous.filter((x) => x.endsWith('.css'))) for (const [, m] of lire(f).matchAll(/url\(["']?(?!data:)([^"')]+)/g)) assert.ok(existsSync(join(SITE, dirname(f), m)), `${f} : ${m}`);
  const m = JSON.parse(lire('app/manifest.webmanifest')); for (const i of m.icons) assert.ok(existsSync(join(SITE, 'app', i.src)), i.src);
});
test('l’application s’ouvre sans réseau : tous ses fichiers sont gardés', () => {
  const s = lire('app/sw.js'), bloc = s.slice(s.indexOf('const FICHIERS'), s.indexOf("self.addEventListener('install'")), liste = new Function('R', `${bloc}; return FICHIERS;`)('../').map((x) => join('app', x));
  for (const f of liste) assert.ok(f === 'app/' || existsSync(join(SITE, f)), f); for (const f of tous.filter((x) => x.startsWith('js/') && x !== 'js/page.js')) assert.ok(liste.includes(f), `${f} manque dans sw.js`);
});
test('pages : langue, sens, aperçu, politique de sécurité, chemins relatifs, aucune clé', () => {
  for (const [f, l, d] of [['index.html', 'fr', 'ltr'], ['ar/index.html', 'ar', 'rtl'], ['app/index.html', 'fr', 'ltr']]) { const h = lire(f); assert.match(h, new RegExp(`<html lang="${l}" dir="${d}"`)); for (const x of ['<title>', 'name="description"', 'og:title', 'og:description', 'og:image', 'og:url', 'rel="canonical"', 'Content-Security-Policy']) assert.ok(h.includes(x), `${f} : ${x}`); assert.doesNotMatch(h, /(?:src|href)="\/(?!\/)/, f); assert.doesNotMatch(h, /<script(?![^>]*src=)/, f); }
  for (const f of tous.filter((x) => /\.(js|html|json)$/.test(x))) assert.doesNotMatch(lire(f), /sk[-_](?:or|live|test)|Bearer [A-Za-z0-9]{12}/, f); assert.match(lire('js/config.js'), /API = ''/);
});
test('les pages publiques sont bien celles que pages.mjs écrit', async () => { const avant = [lire('index.html'), lire('ar/index.html')]; await import('../outils/pages.mjs'); assert.deepEqual([lire('index.html'), lire('ar/index.html')], avant); });
test('chaque produit a son dessin, son nom français et son nom arabe', () => { for (const p of PRODUITS) { assert.ok(p.id === 'orange' || dessin(p.id) !== dessin('orange'), p.id); assert.ok(p.fr && /[\u0600-\u06ff]/.test(p.ar), p.id); } });
test('les prix publiés ont une source et une date', () => { const d = JSON.parse(lire('data/prix.json')); assert.ok(d.releves.length >= 1); for (const r of d.releves) { assert.match(r.url, /^https?:\/\//); assert.match(r.date, /^20\d\d-\d\d-\d\d$/); assert.ok(Object.keys(r.prix).length >= 15); for (const [id, l] of Object.entries(r.prix)) assert.ok(l[1] > 0 && l[2] <= l[1] && l[3] >= l[1], `${r.nom} ${id}`); } });
