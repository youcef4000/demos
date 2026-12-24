// Crée les exemples de la page d'accueil avec les vrais modèles, à partir de produits inventés, et tient les comptes.
//   FAL_CLE=… node outils/exemples.mjs photos                les photos de départ, façon téléphone
//   FAL_CLE=… node outils/exemples.mjs essai v-serum i-miel  des essais choisis dans la liste (rien : tous)
//   node outils/exemples.mjs garder v-serum i-miel           les met sur la page d'accueil
// S'arrête avant de dépasser PLAFOND dollars, tous lancements confondus (journal : essais/journal.jsonl).
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compose } from '../../../sites/filmini/js/recettes.js';
import { enUri, instants } from '../atelier.mjs';
import { Fal, typeDe } from '../fal.mjs';
import { MODELES, sortie } from '../modeles.mjs';
import { Regard } from '../regard.mjs';

const PLAFOND = Number(process.env.PLAFOND || 10), D = process.env.ESSAIS || fileURLToPath(new URL('../essais/', import.meta.url)), SITE = fileURLToPath(new URL('../../../sites/filmini/', import.meta.url)); mkdirSync(D, { recursive: true });
const J = join(D, 'journal.jsonl'), journal = () => (existsSync(J) ? readFileSync(J, 'utf8').trim().split('\n').filter(Boolean).map((x) => JSON.parse(x)) : []), note = (x) => appendFileSync(J, JSON.stringify({ le: new Date().toISOString(), ...x }) + '\n');
let reserve = 0; const depense = () => journal().reduce((s, x) => s + (x.usd || 0), 0) + reserve;
const fal = new Fal({ cle: process.env.FAL_CLE || 'proxy' }), regard = new Regard(fal, (usd) => note({ quoi: 'regard', usd }));

const TEL = 'Ordinary smartphone photo taken by a small shop owner, slightly imperfect framing, window light, no styling. The brand is fictional. No person, no hands. ';
export const PRODUITS = {
  serum: { nom: 'Sérum Nouara', brut: `${TEL}A 30 ml amber glass dropper bottle with a matte black pipette cap, cream paper label with brown letters reading exactly "NOUARA" and below "SÉRUM ÉCLAT 30 ML", standing on a kitchen table.` },
  miel: { nom: 'Miel Tazla', brut: `${TEL}A hexagonal glass jar of dark golden honey with a gold metal lid, white label with green letters reading exactly "TAZLA" and below "MIEL DE JUJUBIER 250 G", standing on a tiled counter.` },
  lampe: { nom: 'Lampe Nour', brut: `${TEL}A small table lamp with a round ribbed terracotta base and a pleated ecru linen shade, switched on, standing on a wooden chair in a living room.` },
  blender: { nom: 'Blender Freska', brut: `${TEL}A portable cordless blender: transparent cylinder cup, pastel mint green base with one round button, white letters on the base reading exactly "FRESKA", standing on a desk.` },
  basket: { nom: 'Baskets Rimal', brut: `${TEL}One low-top sneaker in sand suede with a white rubber sole, dark green heel tab with small white letters reading exactly "RIMAL", placed on a bedroom floor.` },
};
const v = (produit, recette, niveau, duree, plus = {}) => ({ type: 'video', produit, recette, niveau, duree, format: '9:16', ...plus }), i = (produit, recette, niveau, format, plus = {}) => ({ type: 'image', produit, recette, niveau, format, ...plus });
export const ESSAIS = {
  'i-miel': i('miel', 'mer', 'pro', '4:5'), 'i-serum': i('serum', 'luxe', 'pro', '4:5'), 'i-serum-blanc': i('serum', 'blanc', 'eclair', '1:1'), 'i-basket': i('basket', 'studio', 'pro', '4:5'), 'i-affiche': i('lampe', 'affiche', 'pro', '4:5', { titre: 'La lumière du soir', prix: '4 000 DA', cta: 'Commander' }), 'i-blender': i('blender', 'situation', 'eclair', '4:5'),
  'v-serum-rapide': v('serum', 'deballage', 'rapide', 5), 'v-serum-pro': v('serum', 'deballage', 'pro', 8), 'v-serum-cinema': v('serum', 'deballage', 'cinema', 8), 'v-miel': v('miel', 'matiere', 'pro', 8), 'v-blender': v('blender', 'demo', 'pro', 10, { idee: 'strawberries and milk are blended into a smooth pink drink, then poured into a glass' }), 'v-lampe': v('lampe', 'ambiance', 'rapide', 8), 'v-basket': v('basket', 'main', 'pro', 8),
  'v-voix-dz': v('serum', 'explication', 'cinema', 8, { son: 'voix', langue: 'dz', voix: 'وجهك تعبان في الصباح؟ قطرة من سيروم نوارة، وخلاص. ساهل، كل يوم.' }),
};
async function faire(nom, modele, entree, usd, type) {
  if (depense() + usd > PLAFOND) throw new Error(`plafond de ${PLAFOND} $ atteint (${depense().toFixed(2)} $ dépensés)`); reserve += usd; const t = Date.now();
  try { const b = await fal.telecharger(sortie(type, await fal.demander(modele, entree, 700))), ext = typeDe(b), f = join(D, `${nom}.${ext}`); writeFileSync(f, b); const s = Math.round((Date.now() - t) / 1000); reserve -= usd; note({ quoi: nom, modele, usd, s, f }); console.log('fait', nom, modele, `${s} s`, `${usd.toFixed(3)} $`); return { b, ext, f, s }; } catch (e) { reserve -= usd; note({ quoi: nom, modele, usd: 0, erreur: e.message }); throw e; }
}
const lire = (n) => { for (const x of ['jpg', 'png', 'webp', 'mp4']) if (existsSync(join(D, `${n}.${x}`))) return { b: readFileSync(join(D, `${n}.${x}`)), ext: x, f: join(D, `${n}.${x}`) }; return null; };
async function essai(nom) {
  const e = ESSAIS[nom], m = MODELES[e.type][e.niveau], brut = lire(`brut-${e.produit}`); if (!brut) throw new Error(`photo ${e.produit} manquante`);
  const photo = enUri(brut.b, brut.ext), prompt = compose(e.type, { ...e, nom: PRODUITS[e.produit].nom, photos: 1, ref: m.ref }), r = lire(nom) || (await faire(nom, m.id, m.entree({ prompt, photos: [photo], format: e.format, duree: e.duree, son: e.son }), m.cout(e), e.type));
  const vues = e.type === 'video' ? await instants(r.b, e.duree) : [r.b], a = await regard.controler(photo, vues.map((x) => enUri(x, e.type === 'video' ? 'jpg' : r.ext)), { type: e.type }); vues.forEach((x, k) => e.type === 'video' && writeFileSync(join(D, `${nom}-vue${k}.jpg`), x)); note({ quoi: `contrôle ${nom}`, ...a }); console.log(nom, 'ressemblance', a.fidele, 'visage', a.visage, a.note);
}
function garder(noms) {
  mkdirSync(join(SITE, 'films'), { recursive: true }); const l = noms.map((nom) => { const e = ESSAIS[nom], r = lire(nom), b = lire(`brut-${e.produit}`), ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]); ff('-i', b.f, '-vf', "scale='min(1000,iw)':-2", '-q:v', '4', join(SITE, `films/brut-${e.produit}.jpg`));
    if (e.type === 'image') ff('-i', r.f, '-vf', "scale='min(1400,iw)':-2", '-q:v', '3', join(SITE, `films/${nom}.jpg`)); else { ff('-i', r.f, '-vf', "scale='min(720,iw)':-2", '-c:v', 'libx264', '-crf', '25', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', join(SITE, `films/${nom}.mp4`)); copyFileSync(join(D, `${nom}-vue3.jpg`), join(SITE, `films/${nom}.jpg`)); }
    return { type: e.type, recette: e.recette, nom: PRODUITS[e.produit].nom, brut: `films/brut-${e.produit}.jpg`, fichier: `films/${nom}.${e.type === 'image' ? 'jpg' : 'mp4'}`, affiche: `films/${nom}.jpg`, niveau: e.niveau, duree: e.duree || 0 }; });
  writeFileSync(join(SITE, 'js/exemples.js'), `// Rempli par projets/filmini/outils/exemples.mjs : de vraies générations de Filmini, avec des produits inventés pour l'occasion.\nexport const EXEMPLES = ${JSON.stringify(l, null, 2)};\n`); console.log(l.length, 'exemples sur la page');
}
const [quoi, ...noms] = process.argv.slice(2), tous = async (l, f) => { const r = await Promise.allSettled(l.map(f)); r.forEach((x, k) => x.status === 'rejected' && console.log('RATÉ', l[k], x.reason.message)); console.log(`dépensé : ${depense().toFixed(2)} $ sur ${PLAFOND} $`); };
if (quoi === 'photos') await tous(Object.keys(PRODUITS).filter((k) => !lire(`brut-${k}`)), (k) => faire(`brut-${k}`, 'google/nano-banana-3', { prompt: PRODUITS[k].brut, aspect_ratio: '3:4', resolution: '1K', output_format: 'jpeg', num_images: 1 }, 0.045, 'image'));
else if (quoi === 'essai') await tous(noms.length ? noms : Object.keys(ESSAIS), essai);
else if (quoi === 'garder') garder(noms);
else console.log(Object.entries(ESSAIS).map(([k, e]) => `${k} : ${e.recette}, ${e.niveau}, ${MODELES[e.type][e.niveau].cout(e).toFixed(2)} $`).join('\n'), `\ntotal ${Object.values(ESSAIS).reduce((s, e) => s + MODELES[e.type][e.niveau].cout(e), 0).toFixed(2)} $`);
