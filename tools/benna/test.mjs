// Vérifie les données et les calculs de Benna : node tools/benna/test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { RECETTES, PAR_ID, INGREDIENTS, PAYS, GESTES, SOS, PARCOURS, ASTUCES, REMPLACEMENTS, NUTRITION, ALLERGENES, REGIONS_DZ, SAVOIR } from '../../sites/benna/js/data/index.js';
import * as c from '../../sites/benna/js/core.js';
import { ingredientsEtape } from '../../sites/benna/js/etapes.js';
import { PRODUITS, platDeSaison } from '../../sites/benna/js/saison.js';
import { MONDES, CATEGORIES, horizon, photosDuJour } from '../../sites/benna/js/monde.js';
import { CRITERES } from '../../sites/benna/js/criteres.js';
import { DESSINS_DISPONIBLES } from '../../sites/benna/js/dessins.js';
import { TEXTES } from '../../sites/benna/js/textes.js';

const LANGUES = ['fr', 'ar', 'en'];
const UNITES = ['g', 'ml', 'cs', 'cc', 'pincee', ...c.UNITES_COMPTEES];
const racine = new URL('../../sites/benna/', import.meta.url);
let erreurs = 0;
const dire = (m) => { erreurs += 1; console.error('✗', m); };
const trois = (o, ou) => { for (const l of LANGUES) if (!o || typeof o[l] !== 'string' || !o[l].trim()) dire(`${ou} : texte « ${l} » manquant`); };

// Données
const ids = new Set();
const groupes = new Set();
for (const r of RECETTES) {
  if (ids.has(r.id)) dire(`recette en double : ${r.id}`);
  ids.add(r.id);
  trois(r.t, `${r.id} titre`); trois(r.d, `${r.id} description`);
  if (!PAYS[r.c]) dire(`${r.id} : pays inconnu ${r.c}`);
  if (!['sale', 'sucre'].includes(r.kind)) dire(`${r.id} : kind`);
  for (const k of ['prep', 'cook', 'diff', 'serves']) if (typeof r[k] !== 'number') dire(`${r.id} : ${k} manquant`);
  for (const [id, q, u] of r.ing) {
    if (id === '#') { groupes.add(q); continue; }
    if (!INGREDIENTS[id]) dire(`${r.id} : ingrédient inconnu ${id}`);
    if (q != null && !UNITES.includes(u)) dire(`${r.id} : unité inconnue ${u} pour ${id}`);
    if (q != null && c.UNITES_COMPTEES.includes(u) && INGREDIENTS[id] && !INGREDIENTS[id].w && INGREDIENTS[id].per !== 'pc') dire(`${r.id} : ${id} compté sans poids unitaire`);
  }
  r.steps.forEach((s, i) => {
    trois(s, `${r.id} étape ${i + 1}`);
    if (s.tip) trois(s.tip, `${r.id} astuce ${i + 1}`);
    if (s.g && !GESTES.find((g) => g.id === s.g)) dire(`${r.id} : geste inconnu ${s.g}`);
    // Pas à pas : chaque étape a sa photo (la dernière peut montrer le plat fini) et dit à quoi reconnaître que c'est réussi.
    if (s.vu) trois(s.vu, `${r.id} repère ${i + 1}`);
    if (s.img && !existsSync(new URL(`img/etapes/${s.img}.webp`, racine))) dire(`${r.id} étape ${i + 1} : photo ${s.img} introuvable`);
    if (!s.img && !s.photo && s.vu) dire(`${r.id} étape ${i + 1} : photo d'étape manquante`);
  });
  // La photo suit l'étape : jamais deux fois la même image dans une recette.
  const images = r.steps.map((s) => s.photo || s.img || `../r/${r.id}`);
  images.forEach((x, i) => { if (images.indexOf(x) !== i) dire(`${r.id} étape ${i + 1} : même photo qu'à l'étape ${images.indexOf(x) + 1}`); });
  if (!existsSync(new URL(`img/r/${r.id}.webp`, racine))) dire(`${r.id} : image manquante`);
  const cp = c.coutParPart(r, 'DZD');
  if (!(cp > 0)) dire(`${r.id} : coût nul`);
}
for (const i of Object.values(INGREDIENTS)) trois(i.n, `ingrédient ${i.id}`);
// Typographie : l'apostrophe française est ’ dans tous les textes affichés.
const textesFr = [...RECETTES.flatMap((r) => [r.t, r.d, ...r.steps, ...r.steps.flatMap((s) => [s.tip, s.vu])]), ...Object.values(INGREDIENTS).map((i) => i.n)];
for (const x of textesFr) if (x?.fr?.includes("'")) dire(`apostrophe droite : ${x.fr.slice(0, 60)}`);
for (const g of GESTES) { trois(g.t, `geste ${g.id}`); g.pts.forEach((p) => trois(p, `geste ${g.id} repère`)); }
for (const g of GESTES) if (!existsSync(new URL(`img/g/${g.id}.webp`, racine))) dire(`geste ${g.id} : photo manquante`);

// Les deux univers : chaque recette a une catégorie de son univers et un coin du monde, chaque fiche est complète.
for (const r of RECETTES) {
  if (!CATEGORIES[r.kind].some(([cat]) => cat === r.cat)) dire(`${r.id} : catégorie ${r.cat} absente de l'univers ${r.kind}`);
  if (!horizon(r)) dire(`${r.id} : aucun horizon pour ${r.c}`);
}
for (const m of MONDES) {
  assert.ok(RECETTES.filter((r) => r.kind === m).length >= 80, `${m} : moins de 80 recettes`);
  for (const [cat, id] of CATEGORIES[m]) if (PAR_ID[id]?.cat !== cat || !TEXTES[`cats.${cat}`]) dire(`catégorie ${m}/${cat} : illustration ou nom incorrect`);
  for (let j = 0; j < 40; j += 1) for (const id of photosDuJour(m, `jour ${j}`)) if (PAR_ID[id]?.kind !== m) dire(`porte ${m} : ${id}`);
}
for (const f of SAVOIR) {
  trois(f.t, `savoir ${f.id}`); trois(f.d, `savoir ${f.id}`); f.pts.forEach((p) => trois(p, `savoir ${f.id} règle`));
  if (!PAR_ID[f.photo]) dire(`savoir ${f.id} : photo ${f.photo}`);
  for (const l of [f.tete, ...f.lignes]) if (l.length !== f.tete.length) dire(`savoir ${f.id} : ligne incomplète`);
}
// Tout dessin demandé par le code existe.
for (const nom of ['croissant', 'fouet', 'cupcake', 'chocolat', 'part', 'macaron', 'pomme', 'cerise', ...PRODUITS.map((p) => p[1]), ...SAVOIR.map((f) => f.dessin)]) if (!DESSINS_DISPONIBLES.includes(nom)) dire(`dessin manquant : ${nom}`);
for (const k of ['chocolat', 'fruits', 'amandes', 'oriental', 'viennoiserie']) assert.ok(RECETTES.filter(CRITERES[k]).length >= 8, `critère ${k} trop vide`);
for (const s of SOS) for (const k of ['t', 'why', 'now', 'next']) trois(s[k], `sos ${s.id} ${k}`);
for (const p of PARCOURS) {
  trois(p.t, `parcours ${p.id}`); trois(p.d, `parcours ${p.id}`);
  for (const [type, id] of p.etapes) if (type === 'r' ? !PAR_ID[id] : !GESTES.find((g) => g.id === id)) dire(`parcours ${p.id} : ${type} ${id} inconnu`);
}
ASTUCES.forEach((a, i) => trois(a, `astuce ${i}`));
for (const [id, r] of Object.entries(REMPLACEMENTS)) { if (!INGREDIENTS[id]) dire(`remplacement : ${id} inconnu`); trois(r, `remplacement ${id}`); }

// Calculs
const u = (x) => x;
assert.equal(c.fraction(1.5), '1 ½');
assert.equal(c.fraction(0.33), '⅓');
assert.equal(c.fraction(2), '2');
assert.equal(c.fraction(0.9), '1');
assert.equal(c.ecrire('farine', 110, 'g', 'maison', 'fr', u).principal, '1 verre');
assert.equal(c.ecrire('farine', 250, 'g', 'maison', 'fr', u).principal, '2 ¼ verre');
assert.equal(c.ecrire('farine', 250, 'g', 'maison', 'fr', u).secondaire, '250 g');
assert.equal(c.ecrire('farine', 250, 'g', 'metric', 'fr', u).principal, '250 g');
assert.equal(c.ecrire('sucre', 170, 'g', 'maison', 'fr', u).principal, '1 verre');
assert.equal(c.ecrire('eau', 1500, 'ml', 'metric', 'fr', u).principal, '1,5 l');
assert.equal(c.ecrire('eau', 1500, 'ml', 'metric', 'en', u).principal, '1.5 l');
assert.equal(c.ecrire('beurre', 200, 'g', 'maison', 'fr', u).principal, '200 g'); // pas de conversion pour le beurre
assert.equal(c.ecrire('oeuf', 3, 'pc', 'maison', 'fr', u).principal, '3');
assert.equal(c.ecrire('maizena', 5, 'g', 'maison', 'fr', u).principal, '2 cc');
const chorba = PAR_ID['chorba-frik'];
assert.equal(c.lignes(chorba, 6).find((l) => l.id === 'agneau').q, 400);
assert.equal(c.lignes(chorba, 12).find((l) => l.id === 'agneau').q, 800);
assert.equal(c.lignes(chorba, 3).find((l) => l.id === 'agneau').q, 200);
assert.equal(c.lignes(PAR_ID.genoise, 4).find((l) => l.id === 'oeuf').q, 2);
assert.equal(c.cout('oeuf', 4, 'pc', 'DZD'), 72);
assert.equal(c.cout('farine', 500, 'g', 'DZD'), 35);
assert.equal(Math.round(c.cout('huile', 2, 'cs', 'DZD') * 100) / 100, 4.05);
assert.equal(c.cout('oeuf', 4, 'pc', 'DZD', { DZD: { oeuf: 20 } }), 80);
const liste = c.listeCourses([{ recette: chorba, parts: 6 }, { recette: PAR_ID['bourek-viande'], parts: 12 }], 'DZD');
const tous = liste.rayons.flatMap((g) => g.items);
assert.equal(tous.find((i) => i.id === 'oignon').q, 2);
assert.equal(tous.find((i) => i.id === 'oignon').de.length, 2);
assert.ok(tous.find((i) => i.id === 'huile').q >= 300); // la friture reste dans la liste
assert.ok(liste.placard.find((i) => i.id === 'sel'));
assert.ok(!tous.find((i) => i.id === 'eau'));
assert.ok(liste.total > 0);
const f = c.selonFrigo(RECETTES, ['pois-chiches-cuits', 'tahini', 'citron', 'ail', 'cumin', 'huile-olive', 'paprika']);
assert.equal(f[0].recette.id, 'houmous');
assert.equal(f[0].score, 1);
const soir = c.ceSoir(RECETTES, { minutes: 30, budget: 1, envie: 'sale', devise: 'DZD' }, () => 0.5);
assert.ok(soir.length > 0 && soir.every((x) => c.tempsTotal(x.recette) <= 30 && x.recette.kind === 'sale'));
const pr = c.prixDeRevient({ matieres: 3000, pieces: 30, emballage: 10, frais: 300, heures: 2, taux: 500, marge: 40 });
assert.equal(pr.revient, 153.33333333333334);
assert.equal(Math.round(pr.vente), 215);
assert.equal(c.chercher(RECETTES, 'شوربة', 'ar')[0].id, 'chorba-frik');
assert.ok(c.chercher(RECETTES, 'chocolat', 'fr').length >= 2);
assert.equal(c.chercher(RECETTES, 'genoise', 'fr')[0].id, 'genoise');

// Quantités à chaque étape : jamais plus que la recette entière, jamais un ingrédient étranger
for (const r of RECETTES) {
  if (!existsSync(new URL(`img/v/${r.id}.webp`, racine))) dire(`${r.id} : vignette manquante`);
  if (!existsSync(new URL(`recettes/${r.id}/index.html`, racine))) dire(`${r.id} : page de partage manquante (generer-partage.mjs)`);
  if (r.reg && !REGIONS_DZ[r.reg]) dire(`${r.id} : région inconnue ${r.reg}`);
  const total = new Map();
  for (const [id, q] of r.ing) if (id !== '#' && q != null) total.set(id, (total.get(id) || 0) + q);
  r.steps.forEach((s, i) => {
    for (const x of ingredientsEtape(r, i, r.serves)) {
      if (!r.ing.some(([id]) => id === x.id)) dire(`${r.id} étape ${i + 1} : ${x.id} n'est pas dans la recette`);
      if (x.q != null && x.q > total.get(x.id) * 1.001) dire(`${r.id} étape ${i + 1} : trop de ${x.id}`);
    }
  });
  const n = c.nutrition(r);
  if (!(n.kcal >= 0 && n.kcal < 1300)) dire(`${r.id} : ${n.kcal} kcal par part`);
  if (!c.compositionConnue(r)) dire(`${r.id} : ingrédient sans fiche nutritive`);
}
for (const [id, v] of Object.entries(NUTRITION)) if (v.length !== 4 || v.some((x) => typeof x !== 'number')) dire(`valeurs nutritives de ${id}`);
for (const id of [...Object.keys(NUTRITION), ...Object.values(ALLERGENES).flat(), ...PRODUITS.flatMap(([ids]) => ids)]) if (!INGREDIENTS[id]) dire(`ingrédient inconnu : ${id}`);
for (const [id, voulus] of [['burger', ['gluten', 'lait', 'sesame']], ['houmous', ['sesame']], ['maki', ['poisson']], ['paella', ['crustaces']], ['pad-thai', ['arachide', 'soja']], ['fondant-chocolat', ['gluten', 'lait', 'oeuf']]]) {
  const vus = c.allergenes(PAR_ID[id]);
  for (const a of voulus) if (!vus.includes(a)) dire(`${id} : allergène ${a} oublié`);
}

// Chef d'orchestre : ordre des étapes, deux mains seulement, tout fini à l'heure
const fin = Date.UTC(2027, 1, 10, 17, 30);
for (const menu of [['chorba-frik', 'bourek-viande', 'tajine-zitoune', 'mhalbi'], ['lasagnes', 'tiramisu'], ['couscous-sept-legumes', 'makrout', 'hmiss'], ['paella']]) {
  const plan = c.orchestrer(menu.map((id) => PAR_ID[id]), fin);
  assert.equal(plan.taches.length, menu.reduce((n, id) => n + PAR_ID[id].steps.length, 0));
  assert.ok(plan.taches.every((x) => x.fin <= fin && x.debut < x.fin), menu.join());
  for (const id of menu) {
    const siennes = plan.taches.filter((x) => x.recette === id).sort((a, b) => a.etape - b.etape);
    siennes.slice(1).forEach((x, i) => assert.ok(x.debut >= siennes[i].fin, `${id} étape ${x.etape}`));
  }
  const mains = plan.taches.filter((x) => x.actif).sort((a, b) => a.debut - b.debut);
  mains.slice(1).forEach((x, i) => assert.ok(x.debut >= mains[i].fin, `deux gestes à la fois : ${menu.join()}`));
}

// Coucher du soleil, à trois minutes près
const ecart = (d, h, m) => Math.abs(d.getUTCHours() * 60 + d.getUTCMinutes() - h * 60 - m);
assert.ok(ecart(c.coucherSoleil(new Date(Date.UTC(2026, 11, 23, 12)), 36.754, 3.059), 16, 35) <= 3); // Alger, 17 h 35
assert.ok(ecart(c.coucherSoleil(new Date(Date.UTC(2026, 5, 21, 12)), 48.857, 2.352), 19, 57) <= 3); // Paris, 21 h 57

// Saison, repas du soir, frigo à finir vite
assert.ok(platDeSaison(PAR_ID['veloute-potiron'], 12) && !platDeSaison(PAR_ID['veloute-potiron'], 6));
assert.ok(c.ceSoir(RECETTES, { devise: 'DZD' }, () => 0.5).every((x) => x.recette.kind === 'sale'));
assert.ok(c.ceSoir(RECETTES, { envie: 'sucre', devise: 'DZD' }, () => 0.5).every((x) => x.recette.kind === 'sucre'));
assert.ok(c.selonFrigo(RECETTES, [], ['courgette'])[0].sauve.includes('courgette'));

// Hors connexion : tous les fichiers de l'application sont dans la liste du service worker, et ils existent
const sw = readFileSync(new URL('sw.js', racine), 'utf8');
const coquille = [...sw.slice(sw.indexOf('COQUILLE'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
for (const x of coquille) if (x !== './' && !existsSync(new URL(x, racine))) dire(`sw.js : ${x} n'existe pas`);
for (const dossier of ['js/', 'js/data/', 'js/vues/', 'fonts/']) {
  for (const x of readdirSync(new URL(dossier, racine))) if (/\.(js|woff2)$/.test(x) && !/^(admin|ouvrir-recette|pages-recettes)/.test(x) && !coquille.includes(dossier + x)) dire(`sw.js : ${dossier + x} manque`);
}

// Installation : les icônes annoncées existent, et l'identité de Benna ne se confond pas avec celle des autres démos
const app = JSON.parse(readFileSync(new URL('manifest.webmanifest', racine), 'utf8'));
for (const i of [...app.icons, ...app.shortcuts.flatMap((x) => x.icons)]) if (!existsSync(new URL(i.src, racine))) dire(`manifest : ${i.src} n'existe pas`);
if (new URL(app.id, 'https://demos.bornzstudio.com').pathname !== '/benna/') dire(`manifest : identité ${app.id} partagée avec d'autres démos`);
for (const page of ['index.html', 'admin.html', 'licences.html']) for (const [, x] of readFileSync(new URL(page, racine), 'utf8').matchAll(/(?:href|src)="(img\/[^"?]+)/g)) if (!existsSync(new URL(x, racine))) dire(`${page} : ${x} n'existe pas`);

console.log(`${RECETTES.length} recettes, ${Object.keys(INGREDIENTS).length} ingrédients, ${GESTES.length} gestes, ${SOS.length} fiches SOS, ${PARCOURS.length} parcours, ${ASTUCES.length} astuces`);
console.log('groupes :', [...groupes].join(', '));
const couts = RECETTES.map((r) => [r.id, Math.round(c.coutParPart(r, 'DZD')), c.coutParPart(r, 'EUR').toFixed(2), c.tempsTotal(r)]);
console.log(couts.map((x) => x.join(' ')).join(' | '));
if (erreurs) { console.error(`${erreurs} erreur(s)`); process.exit(1); }
console.log('Tout est bon.');
