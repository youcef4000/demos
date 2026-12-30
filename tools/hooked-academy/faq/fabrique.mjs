// Fabrique server/faq-pro.json (questions / réponses des membres : assistant et page d'aide) à partir des
// fichiers *.txt de ce dossier, après contrôle.   node tools/hooked-academy/faq/fabrique.mjs [--verifier]
//
// Une question :            @ id | catégorie | leçon liée | public (pro par défaut, both : aussi hors connexion)
//                           K mots-clés (toutes langues, séparés par des virgules)
//                           F / f question et réponse en français · E / e anglais · A / a arabe
// Une ligne vide entre deux questions. Règles : réponse courte, mots simples, pas de code de module (M07, IA03…),
// pas de prix d'outil, pas de promesse de gain, rien d'inventé.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.join(ICI, '../../..');
const SORTIE = path.join(RACINE, 'server/faq-pro.json');
const CATS = ['inscription', 'formation', 'plateforme', 'creation', 'montage', 'ia', 'vente', 'business'];

const { construire } = await import(path.join(RACINE, 'sites/hooked-academy/data/programme.js'));
const LECONS = new Set(construire({ lang: 'fr' }).MODULES.flatMap((m) => m.lessons.map((l) => l.id)));

const pb = [];
const items = [];
const vus = new Set(JSON.parse(await readFile(path.join(RACINE, 'sites/hooked-academy/data/faq.json'), 'utf8')).map((x) => x.id));
for (const f of (await readdir(ICI)).filter((x) => x.endsWith('.txt')).sort()) {
  for (const bloc of (await readFile(path.join(ICI, f), 'utf8')).trim().split(/\n\s*\n/)) {
    const [tete, ...lignes] = bloc.split('\n');
    const [id, cat, les = '', aud = 'pro'] = tete.replace(/^@/, '').split('|').map((x) => x.trim());
    const v = Object.fromEntries(lignes.map((l) => [l[0], l.slice(2).trim()]));
    const it = { id, cat, aud: aud || 'pro', landing: false, les, kw: v.K, q: { fr: v.F, en: v.E, ar: v.A }, a: { fr: v.f, en: v.e, ar: v.a } };
    const dire = (m) => pb.push(`${f} · ${id} : ${m}`);
    if (!/^[a-z0-9-]{2,40}$/.test(id)) dire('identifiant');
    if (vus.has(id)) dire('identifiant déjà pris');
    vus.add(id);
    if (!CATS.includes(cat)) dire(`catégorie « ${cat} »`);
    if (!['pro', 'both'].includes(it.aud)) dire(`public « ${it.aud} »`);
    if (les && !LECONS.has(les)) dire(`leçon « ${les} » inconnue`);
    if (lignes.length !== 7 || 'KFfEeAa'.split('').some((k) => !v[k])) dire('lignes K F f E e A a');
    if ((v.K || '').length > 600) dire('mots-clés : plus de 600 caractères');
    for (const l of ['fr', 'en', 'ar']) {
      if ((it.q[l] || '').length > 90) dire(`question ${l} trop longue (${it.q[l].length})`);
      const n = (it.a[l] || '').split(/\s+/).length;
      if (n > 95 || n < 25) dire(`réponse ${l} : ${n} mots`);
      const tout = `${it.q[l]} ${it.a[l]}`;
      if (/\b(M|IA|D)\d\d\b|Hooked Lab|Youcef|يوسف|(^|\s)0 (DA|DZD|دج)/.test(tout)) dire(`mot à éviter (${l})`);
      if (/[$€]\s?\d|\d\s?[$€]/.test(tout)) dire(`prix d'outil (${l})`);
      if (/ {2}|[“”].*[«»]/.test(tout)) dire(`espaces ou guillemets (${l})`);
    }
    if (!/[؀-ۿ]/.test(it.q.ar || '')) dire('arabe manquant');
    items.push(it);
  }
}
if (pb.length) {
  console.error(pb.join('\n'));
  process.exit(1);
}
const json = `${JSON.stringify(items, null, 1)}\n`;
if (process.argv.includes('--verifier')) {
  const ok = (await readFile(SORTIE, 'utf8')) === json;
  console.log(ok ? `server/faq-pro.json à jour (${items.length} questions)` : 'server/faq-pro.json à refaire : node tools/hooked-academy/faq/fabrique.mjs');
  process.exit(ok ? 0 : 1);
}
await writeFile(SORTIE, json);
const n = {};
items.forEach((x) => (n[x.cat] = (n[x.cat] || 0) + 1));
console.log(`${items.length} questions → server/faq-pro.json`, n, `${Math.round(json.length / 1024)} Ko`);
