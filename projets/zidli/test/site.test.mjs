// Le site : rien n'est resté sans traduction, aucun chemin ne casse dans un sous-dossier, aucun prix n'est recopié à la main.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resume, effacer, offrir } from '../outils/gerer.mjs';
import { APP } from '../../../sites/zidli/js/mots-app.js';
import { CARTE } from '../../../sites/zidli/js/mots-carte.js';
import { COMMUNS } from '../../../sites/zidli/js/mots-communs.js';
import { ESSAI } from '../../../sites/zidli/js/mots-essai.js';
import { ANNUAIRE, GUIDE, PAGE } from '../../../sites/zidli/js/mots-pages.js';
import { SITE, VIVANT } from '../../../sites/zidli/js/mots-site.js';
import { CODES_API } from '../api.mjs';
import { POCHE } from '../poche.mjs';
import { ouvrir } from './aide.mjs';

const D = fileURLToPath(new URL('../../../sites/zidli/', import.meta.url)), lire = (f) => readFileSync(D + f, 'utf8'), PAGES = ['index.html', 'app/index.html', 'c/index.html', 'essai/index.html', 'mentions/index.html', 'magasins/index.html', 'guide/index.html', 'developpeurs/index.html'], fichiers = (d) => readdirSync(D + d, { withFileTypes: true }).flatMap((x) => (x.isDirectory() ? fichiers(`${d}${x.name}/`) : [`${d}${x.name}`]));
const trous = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

it('chaque texte existe en français, en arabe et en anglais', () => {
  for (const [nom, d, n] of [['app', APP, 3], ['carte', CARTE, 3], ['communs', COMMUNS, 3], ['essai', ESSAI, 3], ['vivant', VIVANT, 3], ['page', PAGE, 3], ['poche', POCHE, 3], ['site', SITE, 2], ['annuaire', ANNUAIRE, 2], ['guide', GUIDE, 2]]) for (const [k, l] of Object.entries(d)) { assert.equal(l.length, n, `${nom} ${k}`); for (const x of l) assert.ok(typeof x === 'string' && x.trim(), `${nom} ${k}`); if (n === 3) { assert.equal(trous(l[2]), trous(l[0]), `${nom} ${k} : les mots variables`); assert.match(l[1], /[\u0600-\u06ff]|Zidli|^[^a-z]*$/, `${nom} ${k} : arabe`); } }
});
it('chaque page écrite en français va avec son dictionnaire', () => { for (const [f, D] of [['index.html', SITE], ['magasins/index.html', ANNUAIRE], ['guide/index.html', GUIDE]]) { const h = new Set([...lire(f).matchAll(/data-m="([^"]+)"/g)].map((m) => m[1])); assert.deepEqual([...h].filter((k) => !D[k]), [], f); assert.deepEqual(Object.keys(D).filter((k) => !h.has(k)), [], f); } });
it('la documentation de l’API cite chaque refus, et n’en invente pas', () => { const h = lire('developpeurs/index.html').split('id="erreurs"')[1].split('id="regles"')[0], cites = new Set([...h.matchAll(/<code>([a-z]+)<\/code>/g)].map((m) => m[1])); for (const c of CODES_API) assert.ok(cites.has(c), c); for (const c of cites) assert.ok([...CODES_API, 'code', 'message'].includes(c), c); });
it('les pages ont un titre, une description et un aperçu, et restent dans leur dossier', () => {
  for (const p of PAGES) { const h = lire(p), dossier = p.includes('/') ? `${p.split('/')[0]}/` : ''; assert.match(h, /<title[^>]*>[^<]{10,}/, p); assert.match(h, /http-equiv="Content-Security-Policy"/, p); if (p !== 'c/index.html' && p !== 'app/index.html') { assert.match(h, /name="description" content="[^"]{40,}/, p); assert.match(h, /og:image" content="https:\/\/demos\.bornzstudio\.com\/zidli\/img\/partage\.jpg/, p); } for (const [, u] of h.matchAll(/(?:src|href)="([^"#]+)"/g)) { if (/^(https?:|mailto:)/.test(u)) continue; assert.ok(!u.startsWith('/'), `${p} : ${u}`); const f = new URL(u, `http://x/z/${dossier}`).pathname.slice(3); assert.ok(existsSync(D + f), `${p} : ${u}`); } }
});
it('les feuilles de style et les scripts ne demandent que des fichiers qui existent', () => {
  for (const f of fichiers('').filter((x) => /\.(js|css)$/.test(x) && !x.startsWith('lib/'))) { const s = lire(f), base = `http://x/z/${f}`; for (const [, u] of f.endsWith('.css') ? s.matchAll(/url\(([^)]+)\)/g) : s.matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) if (!u.startsWith('data:')) assert.ok(existsSync(D + new URL(u, base).pathname.slice(3)), `${f} : ${u}`); }
});
it('aucun prix n’est recopié dans une page', () => { for (const p of PAGES) assert.ok(!/2[\s.\u202f]?900|29[\s.\u202f]?000|\b19 €|\b190 €|\$29\b/.test(lire(p)), p); });
it('les outils du terminal : résumer, offrir, effacer', async () => {
  const { appareil, base, fermer } = await ouvrir(); try {
    const p = appareil(), z = appareil(); await p.entrer('a@b.fr'); await z.entrer('z@b.fr'); const b = await p.magasin(), w = await z.magasin({ nom: 'Pizza Nord' }); await p('inscrire', { b: b.slug, prenom: 'Lina', tel: '0550112233' }); await p('voisin-demander', { boutique: b.id, slug: w.slug }); offrir(base, w.slug, 30, Date.now()); assert.match(resume(base), /2 magasins, 1 avec Zidli Plus/); assert.throws(() => offrir(base, 'rien', 30));
    assert.equal(effacer(base, 'a@b.fr'), 1); assert.equal(base.compter('clients'), 0); assert.equal(base.compter('voisinages'), 0); assert.equal(base.compter('boutiques'), 1); assert.equal((await p('boutiques')).code, 'entrer');
  } finally { await fermer(); }
});
