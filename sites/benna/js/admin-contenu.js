import { RECETTES_ADMIN, GESTES, INGREDIENTS, REMPLACEMENTS, ASTUCES, SOS, PARCOURS, PAYS, RAYONS } from './data/index.js';
import { CONFIG } from './config.js';
import { CLES, triplet } from './i18n.js';

export const LANGUES = ['fr', 'ar', 'en'];
export const TITRES_ACCUEIL = { surtitre: 'Surtitre', titre1: 'Titre, première ligne', titre2: 'Titre, seconde ligne', intro: 'Introduction' };
export const UNITES = Object.fromEntries(CLES.filter((cle) => cle.startsWith('u.') && !['u.kg', 'u.l', 'u.cup', 'u.verre'].includes(cle)).map((cle) => [cle.slice(2), triplet(cle).fr.split('|')[0]]));
export const GROUPES = Object.fromEntries(CLES.filter((cle) => cle.startsWith('grp.')).map((cle) => [cle.slice(4), triplet(cle).fr]));
export const MATERIEL = Object.fromEntries(CLES.filter((cle) => cle.startsWith('eq.')).map((cle) => [cle.slice(3), triplet(cle).fr]));
export const vide3 = () => ({ fr: '', ar: '', en: '' });
export const identifiant = (valeur) => /^[a-z0-9][a-z0-9-]{0,79}$/.test(valeur) && !['constructor', 'prototype'].includes(valeur);
export const mediasAdmin = (chemin, type) => type === 'photo'
  ? /^media-admin\/photos\/[a-f0-9-]+\.webp$/.test(chemin)
  : /^media-admin\/videos\/[a-f0-9-]+\.(mp4|webm)$/.test(chemin);

export function chargerContenu(brut) {
  const textesAccueil = Object.fromEntries(Object.keys(TITRES_ACCUEIL).map((cle) => [cle, triplet('edition.' + cle)]));
  const categories = Object.fromEntries(CLES.filter((cle) => cle.startsWith('cat.')).map((cle) => [cle.slice(4), triplet(cle)]));
  return structuredClone({
    recettes: brut.recettes ?? RECETTES_ADMIN,
    categories: brut.categories ?? categories,
    ingredients: brut.ingredients ?? INGREDIENTS,
    remplacements: brut.remplacements ?? REMPLACEMENTS,
    gestes: brut.gestes ?? GESTES,
    astuces: brut.astuces ?? ASTUCES,
    sos: brut.sos ?? SOS,
    parcours: brut.parcours ?? PARCOURS,
    medias: brut.medias ?? [],
    accueil: { ...textesAccueil, vedette: 'couscous-sept-legumes', selection: ['chorba-frik', 'makrout', 'butter-chicken', 'tiramisu'], ...brut.accueil },
    partenariat: { whatsapp: CONFIG.whatsapp, campagne: null, ...brut.partenariat },
  });
}

const texte3 = (o) => LANGUES.every((l) => typeof o?.[l] === 'string' && o[l].trim());
const nombre = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const cleDans = (objet, cle) => Object.hasOwn(objet, cle);

export function referencesMedias(c) {
  return new Set([
    ...c.recettes.flatMap((r) => [r.photo, r.video, ...r.steps.flatMap((s) => [s.photo, s.video])]),
    ...c.gestes.flatMap((g) => [g.photo, g.video]),
  ].filter(Boolean));
}

function affirmer(condition, message) {
  if (!condition) throw new Error(message);
}

export function validerContenu(c, origine, fichiers) {
  affirmer(c.recettes.some((r) => !r.archive), 'Gardez au moins une recette publiée.');
  const ids = new Set();
  const gestes = new Set(c.gestes.map((g) => g.id));
  const medias = new Map(c.medias.map((m) => [m.chemin, m.type]));
  const anciensMedias = new Set(origine.medias.map((m) => m.chemin));
  function reference(path, type, message) {
    if (path) affirmer(medias.get(path) === type, message + ' Le média doit figurer dans la bibliothèque.');
  }
  for (const [id, nom] of Object.entries(c.categories)) {
    affirmer(identifiant(id) && texte3(nom), `Catégorie ${id} · renseignez les trois langues.`);
  }
  for (const m of c.medias) {
    affirmer(m.nom?.trim() && ['photo', 'video'].includes(m.type) && mediasAdmin(m.chemin, m.type), 'Vérifiez les noms et les formats des médias.');
    affirmer(anciensMedias.has(m.chemin) || fichiers.has(m.chemin), `Importez à nouveau « ${m.nom} ». Le fichier doit être disponible dans cette session.`);
  }
  for (const [id, i] of Object.entries(c.ingredients)) {
    affirmer(identifiant(id) && texte3(i.n) && ['pc', 'kg', 'l'].includes(i.per) && RAYONS.includes(i.rayon) &&
      [i.d, i.w, i.p?.DZD, i.p?.EUR].every((v) => nombre(v, 0, 100000)), `Ingrédient ${id} · renseignez les noms, l’unité et les nombres.`);
  }
  for (const [id, conseil] of Object.entries(c.remplacements)) {
    affirmer(cleDans(c.ingredients, id) && texte3(conseil), `Substitution ${id} · renseignez les trois langues.`);
  }
  for (const r of c.recettes) {
    const nom = r.t?.fr || r.id || 'Nouvelle recette';
    affirmer(identifiant(r.id) && !ids.has(r.id), `${nom} · identifiant invalide ou déjà utilisé.`);
    ids.add(r.id);
    affirmer(texte3(r.t) && texte3(r.d), `${nom} · renseignez les titres et descriptions en français, arabe et anglais.`);
    affirmer(cleDans(PAYS, r.c) && cleDans(c.categories, r.cat) && ['sale', 'sucre'].includes(r.kind), `${nom} · vérifiez le pays, la catégorie et le type.`);
    affirmer(nombre(r.serves, 1, 60) && Number.isInteger(r.serves) && [r.prep, r.cook, r.rest ?? 0].every((v) => nombre(v, 0, 2880)), `${nom} · vérifiez les portions et les durées.`);
    affirmer(r.steps.length > 0 && r.ing.some(([id]) => id !== '#'), `${nom} · ajoutez des ingrédients et des étapes.`);
    affirmer(r.photo || !r.sansPhotoOriginale, `${nom} · ajoutez une photo principale.`);
    reference(r.photo, 'photo', nom);
    reference(r.video, 'video', nom);
    for (const [id, q, u] of r.ing) {
      if (id === '#') affirmer(cleDans(GROUPES, q), `${nom} · choisissez un groupe d’ingrédients.`);
      else affirmer(cleDans(c.ingredients, id) && (q === null || (nombre(q, 0.01, 100000) && cleDans(UNITES, u))), `${nom} · vérifiez les ingrédients, leurs doses et leurs unités.`);
    }
    for (const s of r.steps) {
      affirmer(texte3(s) && (s.m == null || nombre(s.m, 0, 2880)) && (!s.g || gestes.has(s.g)), `${nom} · complétez chaque étape et vérifiez le geste associé.`);
      affirmer(!s.tip || texte3(s.tip), `${nom} · traduisez le conseil d’étape dans les trois langues.`);
      affirmer(!s.vu || texte3(s.vu), `${nom} · traduisez le bon repère de l’étape dans les trois langues.`);
      reference(s.photo, 'photo', nom);
      reference(s.video, 'video', nom);
    }
  }
  const gestesValides = new Set();
  for (const g of c.gestes) {
    affirmer(identifiant(g.id) && !gestesValides.has(g.id) && texte3(g.t) && g.pts.length > 0 && g.pts.every(texte3), `Geste ${g.id} · vérifiez le titre, l’identifiant et les conseils.`);
    gestesValides.add(g.id);
    affirmer(g.photo || !g.sansPhotoOriginale, `Geste ${g.id} · ajoutez une image de couverture.`);
    reference(g.photo, 'photo', g.id);
    reference(g.video, 'video', g.id);
  }
  affirmer(c.astuces.length > 0 && c.astuces.every(texte3), 'Gardez une astuce au minimum et renseignez ses trois langues.');
  for (const s of c.sos) {
    affirmer(identifiant(s.id) && ['gateaux', 'viennoiseries', 'cremes', 'pates', 'sale'].includes(s.cat) && [s.t, s.why, s.now, s.next].every(texte3), `Fiche SOS ${s.id} · complétez tous les textes.`);
  }
  for (const p of c.parcours) {
    affirmer(c.parcours.length > 0 && identifiant(p.id) && texte3(p.t) && texte3(p.d) && [1, 2, 3].includes(p.niveau) &&
      p.etapes.length && p.etapes.every(([k, id]) => k === 'r' ? ids.has(id) : k === 'g' && gestes.has(id)), `Parcours ${p.id} · complétez son titre, sa description et ses étapes.`);
  }
  affirmer(c.parcours.length > 0, 'Gardez au moins un parcours.');
  const pub = new Set(c.recettes.filter((r) => !r.archive).map((r) => r.id));
  affirmer(pub.has(c.accueil.vedette) && c.accueil.selection.every((id) => !id || pub.has(id)), 'Choisissez une recette publiée pour la une et la sélection d’accueil.');
  affirmer(Object.keys(TITRES_ACCUEIL).every((cle) => texte3(c.accueil[cle])), 'Complétez les textes de l’accueil dans les trois langues.');
  affirmer(/^\d{8,15}$/.test(c.partenariat.whatsapp), 'Saisissez le numéro WhatsApp au format international, avec les chiffres seulement.');
  const campagne = c.partenariat.campagne;
  if (campagne && campagne.active !== false) {
    let url;
    try { url = new URL(campagne.url); } catch { /* URL non valide */ }
    affirmer(texte3(campagne.titre) && texte3(campagne.texte) && url?.protocol === 'https:' && !url.username && !url.password, 'Complétez la campagne sponsorisée et indiquez un lien HTTPS.');
  }
}
