// Le réalisateur : lit l'idée écrite, choisit une ambiance, écrit le découpage. Aucun DOM : testable avec Node.
// Règle d'or : on n'invente jamais une qualité, un prix ou un avis. Seuls les mots de l'utilisateur vantent le produit.
import { STYLES, CLES, paletteFilm } from './styles.js';
import { TYPES, alea } from './film.js';
import { lch, hexVersLch, ecartTeinte } from './couleurs.js';

const sans = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'").replace(/œ/g, 'oe');
export const FORMATS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
export const DUREES = [15, 20, 25, 30];

/* Produits reconnus → maquette à filmer quand il n'y a pas de photo, et ambiances qui vont bien. */
const PRODUITS = [
  ['parfum', /\b(parfums?|eau de (parfum|toilette)|fragrances?|musc|oud|perfume)\b|عطر/, 'Parfum', { luxe: 3, nature: 1, zellige: 1 }],
  ['bougie', /\b(bougies?|candles?)\b|شمعة/, 'Bougie', { nature: 2, luxe: 1 }],
  ['tube', /\b(tubes?|dentifrice|gel douche|creme (pour les |a )?mains|solaire|toothpaste)\b/, 'Soin', { fraicheur: 2, studio: 1 }],
  ['creme', /\b(cremes?|baumes?|masque (visage|cheveux)|serums?|beurre de karite|miels?|confitures?|pots?|pate a tartiner|cosmetiques?|soins?|skincare|cream|honey)\b|كريم|عسل/, 'Soin', { nature: 3, studio: 1 }],
  ['huile', /\b(huiles?|bouteilles?|vinaigres?|sirops?|shampo?oings?|jus|eau minerale|olive oil|bottle)\b|زيت/, 'Huile', { nature: 2, zellige: 1, dunes: 1 }],
  ['canette', /\b(canettes?|sodas?|boissons?|limonades?|energy|energisantes?|cola|drink|can)\b|مشروب/, 'Boisson', { fraicheur: 3, pop: 2 }],
  ['cafe', /\b(cafes?|the|thes|infusions?|tisanes?|sachets?|epices?|chips|snacks?|croquettes|granola|coffee|tea)\b|قهوة|شاي/, 'Café', { nature: 1, pop: 1, zellige: 1 }],
  ['tasse', /\b(tasses?|mugs?|bols?|ceramiques?|poteries?|vaisselle)\b/, 'Tasse', { nature: 2, studio: 1 }],
  ['casque', /\b(casques?|ecouteurs?|headphones?|earbuds|enceintes?|audio)\b|سماعات/, 'Casque', { neon: 3, studio: 2 }],
  ['telephone', /\b(applications?|applis?|smartphones?|telephones?|logiciels?|site web|app)\b|تطبيق|هاتف/, 'Application', { studio: 3, neon: 1 }],
  ['coffret', /\b(coffrets?|cadeaux?|boites?|chocolats?|gateaux?|patisseries?|dattes?|bijoux?|bagues?|colliers?|montres?|gift|box)\b|هدية|تمر/, 'Coffret', { luxe: 2, zellige: 1, promo: 1 }]
];
const AMBIANCES = {
  luxe: /\b(luxe|luxueu(x|se)|luxury|premium|elegante?|elegance|chic|haut de gamme|raffinee?|prestige|dore(e|s)?|noble|sophistique)\b|فاخر/g,
  pop: /\b(pop|coloree?s?|couleurs vives|fun|jeune|flashy|acidulee?|gourmande?|punchy|ludique|joyeu(x|se)|colorful)\b/g,
  nature: /\b(nature|naturel(le)?s?|bio|organic|vegetale?|plantes?|feuill(es|age)|terroir|artisanale?|douce?|douceur|matin|campagne|jardin)\b|طبيعي/g,
  neon: /\b(neons?|nuit|gaming|gamer|futuristes?|cyber(punk)?|tech|technologique|electro|club|rgb|night)\b/g,
  zellige: /\b(oriental(e|es)?|orient|algerien(ne)?s?|marocaine?s?|tunisien(ne)?s?|maghreb|kabyle|berbere|ramadan|aid|zelliges?|andalou(se)?|traditionnel(le)?s?|tradition|mosaique|arabe|riad|casbah|artisanat)\b|تقليدي|رمضان/g,
  dunes: /\b(desert|sahara|sahar(ien|ienne)|sable|dunes?|coucher de soleil|soleil|ete|voyage|aventure|sunset)\b|صحراء/g,
  fraicheur: /\b(frais|fraiche|fraicheur|glacee?s?|eau|mer|plage|vagues?|gouttes?|rafraichissante?|hydrat\w*|fresh|ocean)\b|منعش/g,
  promo: /\b(promos?|promotions?|soldes?|reductions?|remises?|black friday|offre|destockage|liquidation|bon plan|sale|flash)\b|تخفيض|عرض/g,
  studio: /\b(studio|sobre|minimal(iste)?|simple|epuree?|clean|apple|fond (blanc|uni)|moderne|neutre)\b/g
};
const COULEURS = { rouge: '#d62839', bordeaux: '#6d1a2b', rose: '#f58fb0', fuchsia: '#e0218a', orange: '#ff8a1f', corail: '#ff6f61', jaune: '#ffcd2e', dore: '#c79a4a', or: '#c79a4a', beige: '#e3d3b8', creme: '#f2e6d0', marron: '#6b432a', chocolat: '#4a2a1b', vert: '#3f8f5a', 'vert fonce': '#1f4d36', 'vert sapin': '#1b4332', olive: '#7a7f3a', menthe: '#a8dcc6', turquoise: '#22b3b0', bleu: '#2f6fd6', 'bleu nuit': '#14213d', 'bleu ciel': '#a9d6f2', 'bleu marine': '#152c55', violet: '#7a45c9', lilas: '#c7b0ea', mauve: '#b48ccf', noir: '#121212', blanc: '#f4f4f2', gris: '#a3a8ad', red: '#d62839', blue: '#2f6fd6', green: '#3f8f5a', yellow: '#ffcd2e', pink: '#f58fb0', black: '#121212', white: '#f4f4f2', purple: '#7a45c9', gold: '#c79a4a' };
// Qualités : reprises seulement si l'utilisateur les a écrites.
const QUALITES = [/livraison (gratuite|offerte|partout[^,.;\n]*|dans (les )?(48|58|69) wilayas|(48|58|69) wilayas|rapide|en \d+ ?(h|jours?))/i, /(paiement|payez) à la livraison/i, /fabriqu[ée]e?s? (en|à|au) [A-ZÀ-Ý][\wÀ-ÿ-]+/, /fait(e|s|es)? (à la )?main/i, /100 ?% (naturel(le)?|bio|coton|pur(e)?|végétal|algérien(ne)?|artisanal(e)?)[^,.;\n]{0,18}/i, /première pression à froid/i, /sans (sucre|alcool|sulfate|paraben|gluten|conservateur|colorant|lactose|parfum|sel)s?( ajoutés?)?/i, /édition limitée/i, /(garantie?|satisfait ou remboursé) ?(\d+ (ans?|mois|jours?))?/i, /\d+ ?(h|heures) d['’](autonomie|écoute|hydratation)/i, /résistante? à l['’]eau/i, /r[ée]duction de bruit/i, /certifi[ée]e? [\wÀ-ÿ]+/i, /rechargeable/i, /\b(vegan|végane|hala?l)\b/i, /stock limité/i, /artisanale?/i, /\bbio\b/i, /nouveau(té)?/i];
const MOIS = /\b(\d{1,2})\s?(secondes?|sec|s)\b/i;

export const nettoieTexte = t => (t || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim();
const maj = t => t ? t[0].toLocaleUpperCase('fr') + t.slice(1) : t;

export function lisIdee(brut) {
  const t = nettoieTexte(brut), s = sans(t), o = { texte: t, langue: /[\u0600-\u06ff]/.test(t) && (t.match(/[\u0600-\u06ff]/g).length > t.length * .3) ? 'ar' : /\b(the|with|for|and|video|product|please|my)\b/i.test(t) && !/\b(le|la|les|une?|pour|avec|du|des|mon|ma)\b/i.test(t) ? 'en' : 'fr' }; o.arabe = /[\u0600-\u06ff]/.test(t); if (!t) return { ...o, scores: {}, couleurs: [], arguments: [] };
  let m = t.match(MOIS); if (m) o.duree = [15, 20, 25, 30].reduce((a, b) => abs(b - +m[1]) < abs(a - +m[1]) ? b : a);
  if (/\b(story|stories|reels?|tiktok|shorts?|vertical|9[:/]16)\b/.test(s)) o.format = '9:16'; else if (/\b(carree?|square|1[:/]1)\b/.test(s)) o.format = '1:1'; else if (/\b(youtube|paysage|horizontal|16[:/]9|site web|ecran|tele)\b/.test(s)) o.format = '16:9'; else if (/\b(4[:/]5|feed|fil d'actualite|publication)\b/.test(s)) o.format = '4:5';
  const sa = sans(t.replace(/(ambiance|style|d[ée]cor)?(\s*:?\s*)[«"“][^»"”]*[»"”]/gi, (x, m) => m ? x : ' ').replace(/(slogan|accroche|phrase)\s*:\s*[^\n.;]*/gi, ' ')); // un nom ou un slogan ne choisit pas l'ambiance
  o.scores = {}; for (const k in AMBIANCES) { const n = (sa.match(AMBIANCES[k]) || []).length; if (n) o.scores[k] = 3 + (n - 1); }
  for (const [cle, re, nom, sc] of PRODUITS) if (re.test(s) || o.arabe && re.test(t)) { if (!o.type) { o.type = cle; o.genre = nom; } if (o.type === cle) for (const k in sc) o.scores[k] = (o.scores[k] || 0) + sc[k] * .6; }
  o.style = Object.entries(o.scores).sort((a, b) => b[1] - a[1])[0]?.[0];
  let r = s; o.couleurs = []; for (const n of Object.keys(COULEURS).sort((a, b) => b.length - a.length)) { const re = new RegExp(`(?<!jus d'|fleur d'|d')\\b${n}(e|s|es)?\\b`); const i = r.search(re); if (i >= 0 && !(n === 'or' && !/\b(en|d'|couleur) ?or\b/.test(r)) && !(n === 'creme' && o.type === 'creme' && !/couleur creme/.test(r)) && !(n === 'chocolat' && /chocolats?\b/.test(r) && !/couleur chocolat/.test(r))) { o.couleurs.push([i, COULEURS[n]]); r = r.replace(re, x => ' '.repeat(x.length)); } } o.couleurs = o.couleurs.sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 3);
  // Prix : seulement ceux qui sont écrits.
  const DEV = '(DA|DZD|€|euros?|MAD|DH|dhs|TND|DT|FCFA|\\$|£|د\\.?ج)', reP = new RegExp(`(\\d{1,3}(?:[ .\\u00a0\\u202f]\\d{3})+|\\d+)(?:[.,](\\d{2}))?\\s?${DEV}(?![a-zà-ÿ])`, 'gi'), prix = [...t.matchAll(reP)].map(x => ({ i: x.index, v: +x[1].replace(/\D/g, '') + (x[2] ? +x[2] / 100 : 0), t: x[0].replace(/\s+/g, ' ').replace(/euros?/i, '€').replace(/dzd/i, 'DA').trim() }));
  if (prix.length) { const lieu = s.indexOf('au lieu de'); if (prix.length > 1 && (lieu >= 0 || /avant|barre/.test(s))) { const c = [...prix].sort((a, b) => a.v - b.v); o.prix = c[0].t; o.avant = c[c.length - 1].t; } else o.prix = prix[0].t; }
  m = t.match(/-?\s?(\d{1,2})\s?%\s?(de (réduction|remise)|off)?/i); if (m && (/-\s?\d{1,2}\s?%/.test(t) || m[2])) o.remise = `-${m[1]} %`;
  // Contact
  m = t.match(/(?:\+|00)?\d[\d .\u00a0-]{7,15}\d/g); const tel = m && m.map(x => x.trim()).find(x => { const n = x.replace(/\D/g, ''); return n.length >= 9 && n.length <= 14 && !prix.some(p => x.startsWith(p.t.slice(0, 5))); }); if (tel) o.tel = tel; m = t.match(/\b((?:[a-z0-9-]+\.)+(?:com|fr|dz|net|org|shop|store|io|co|app|tn|ma|studio|be|ch|ca))\b/i); if (m) o.site = m[1]; m = t.match(/(^|\s)(@[a-z0-9._]{3,30})/i); if (m) o.compte = m[2]; o.contact = o.site || o.compte || o.tel;
  // Nom et slogan
  const q = [...t.matchAll(/[«"“]\s*([^»"”]{2,70}?)\s*[»"”]/g)].map(x => x[1]); for (const c of q) { const av = sans(t.slice(max(0, t.indexOf(c) - 34), t.indexOf(c))); if (/slogan|phrase|accroche|message|texte|dit|ecri/.test(av)) o.slogan ||= c; else if (!o.nom && c.split(/\s+/).length <= 5) o.nom = c; else o.slogan ||= c; }
  if (!o.nom) { m = t.match(/(?:marque|nomm[ée]e?|appel[ée]e?|s['’]appelle|baptis[ée]e?|nom ?:|brand|called)\s*:?\s*((?:[A-ZÀ-Ý0-9][\wÀ-ÿ'’&.-]*)(?:\s(?:[A-ZÀ-Ý0-9][\wÀ-ÿ'’&.-]*|de|du|d['’]\w+|&)){0,3})/); if (m) o.nom = m[1].replace(/[.,;:]$/, '').replace(/\s(de|du|&)$/, ''); }
  if (!o.slogan) { m = t.match(/(?:slogan|accroche|phrase)\s*:\s*([^\n.;]{3,70})/i); if (m) o.slogan = m[1].trim(); }
  if (o.slogan) o.slogan = maj(o.slogan);
  // Arguments : liste à puces, « avantages : a, b, c », sinon qualités reconnues mot pour mot.
  let args = t.split(/\n/).map(l => l.match(/^\s*(?:[-•*✓✔]|\d[.)])\s+(.{3,60})$/)?.[1]).filter(Boolean); if (!args.length) { m = t.match(/(?:arguments?|avantages?|points? forts?|atouts?|qualités)\s*:\s*([^\n.]+)/i); if (m) args = m[1].split(/[,;]| et /).map(x => x.trim()).filter(x => x.length > 2 && x.length < 60); }
  if (!args.length) { const vus = []; for (const re of QUALITES) { const x = t.match(re); if (x && !vus.some(v => v.t.toLowerCase().includes(x[0].toLowerCase()) || abs(v.i - x.index) < 3)) vus.push({ i: x.index, t: x[0].trim() }); } args = vus.sort((a, b) => a.i - b.i).map(v => v.t); } o.arguments = args.map(maj).slice(0, 5);
  if (/\b(lente?|lentement|calme|posee?|doux|douce|contemplati\w+|slow)\b/.test(s)) o.rythme = 'calme'; else if (/\b(rapide|dynamique|rythmee?|energique|nerveu(x|se)|punchy|explosi\w+|fast)\b/.test(s)) o.rythme = 'vif'; if (/\b(petales?|fleurs?|roses|jasmin|florale?)\b/.test(s)) o.petales = /jasmin|oranger/.test(s) ? '#fdf6ea' : '#f4a9bd';
  m = t.match(/(?:bouton|call to action|cta)\s*:\s*[«"“]?([^\n»"”.]{3,32})/i); if (m) o.cta = m[1].trim();
  return o;
}
const { abs, max, min, round, floor } = Math;

/* ——— Phrases d'ouverture : elles invitent à regarder, elles ne promettent rien. ——— */
const ACCROCHES = {
  fr: { studio: ['Regardez de plus près.', 'Tout est dans le détail.', 'Le voici.'], luxe: ['Prenez le temps.', 'La lumière, puis lui.', 'Silence.'], pop: ['Attention les yeux.', 'Salut, vous.', 'On ne voit que lui.'], nature: ['Respirez.', 'Ce matin-là.', 'Tout en douceur.'], neon: ['Allumez tout.', 'La nuit commence.', 'Branchez-vous.'], zellige: ['Bienvenue chez nous.', 'Entrez, installez-vous.', 'Marhba bikoum.'], dunes: ['Suivez le soleil.', 'Au bout de la route.', 'Rien autour.'], fraicheur: ['Soif ?', 'Plongez.', 'Ça rafraîchit.'], promo: ['C’est maintenant.', 'Stop. Regardez.', 'Ça va vite.'] },
  en: { studio: ['Look closer.', 'Here it is.'], luxe: ['Take your time.', 'Quiet, please.'], pop: ['Hello, you.', 'Eyes up.'], nature: ['Breathe.', 'That morning.'], neon: ['Lights on.', 'Night starts here.'], zellige: ['Welcome home.', 'Come on in.'], dunes: ['Follow the sun.', 'End of the road.'], fraicheur: ['Thirsty?', 'Dive in.'], promo: ['It’s now.', 'Stop. Look.'] },
  ar: { studio: ['انظر عن قرب', 'ها هو'], luxe: ['خذ وقتك', 'الهدوء أولاً'], pop: ['انتبه!', 'أهلاً بك'], nature: ['تنفّس', 'ذات صباح'], neon: ['أشعل الأضواء', 'بدأت الليلة'], zellige: ['مرحباً بكم', 'تفضّلوا'], dunes: ['اتبع الشمس', 'في آخر الطريق'], fraicheur: ['عطشان؟', 'انتعش'], promo: ['الآن', 'توقف وانظر'] }
};
const MOTS = { fr: { cta: 'Commandez maintenant', cta0: 'À découvrir', defaut: 'Votre produit', ouvrir: 'Zoom' }, en: { cta: 'Order now', cta0: 'Discover it', defaut: 'Your product' }, ar: { cta: 'اطلب الآن', cta0: 'اكتشفه', defaut: 'منتجك' } };

/* ——— Répertoire de chaque ambiance ——— */
const REP = {
  studio: { ouvre: ['entree', 'plongee', 'vertige'], suite: ['orbite', 'macro', 'tournette', 'trio', 'montee', 'flotte'] }, luxe: { ouvre: ['silhouette'], suite: ['macro', 'orbite', 'montee', 'flotte', 'plongee', 'macro'] },
  pop: { ouvre: ['chute', 'vertige', 'entree'], suite: ['tournette', 'trio', 'macro', 'eclats', 'flotte', 'file', 'orbite'] }, nature: { ouvre: ['plongee', 'orbite'], suite: ['macro', 'orbite', 'montee', 'tournette', 'trio', 'flotte'] },
  neon: { ouvre: ['silhouette', 'vertige'], suite: ['orbite', 'eclats', 'macro', 'tournette', 'flotte', 'file'] }, zellige: { ouvre: ['plongee', 'silhouette'], suite: ['orbite', 'macro', 'tournette', 'trio', 'montee'] },
  dunes: { ouvre: ['plongee', 'silhouette'], suite: ['orbite', 'montee', 'macro', 'flotte', 'file'] }, fraicheur: { ouvre: ['chute', 'entree'], suite: ['macro', 'flotte', 'orbite', 'tournette', 'eclats', 'montee'] }, promo: { ouvre: ['chute', 'vertige'], suite: ['eclats', 'tournette', 'trio', 'file', 'macro', 'vertige'] }
};
const MVT = { avance: ['vertige', 'orbite', 'macro'], recul: ['plongee', 'trio', 'orbite'], gauche: ['orbite', 'file', 'entree'], droite: ['orbite', 'entree', 'file'], haut: ['montee', 'plongee'], bas: ['plongee', 'montee'], fixe: ['tournette', 'flotte', 'orbite', 'macro'], agite: ['eclats', 'chute', 'tournette'], rafale: ['eclats'] };

// Tempo exact : le film tombe juste sur un nombre entier de mesures.
export function tempo(bpm, duree) { const mes = max(4, round(duree * bpm / 240)); return { mesures: mes, bpm: 240 * mes / duree }; }

export function choisisStyle(idee, produit, modele) {
  if (modele?.style) return modele.style; if (idee?.style) return idee.style; const d = produit?.dominante, l = produit?.clarte ?? .6; if (!d) return 'studio'; if (l < .32) return 'luxe'; if (d.C > .13) return 'pop'; if (ecartTeinte(d.H, 130) < 45 && d.C > .05) return 'nature'; return 'studio';
}

export function ecrisScenario({ idee = {}, champs = {}, produit = {}, modele = null, style, format, duree, graine = 1, photos = 0 }) {
  const b = { ...idee, ...Object.fromEntries(Object.entries(champs).filter(([, v]) => v !== undefined && v !== null && (Array.isArray(v) ? v.length : String(v).trim() !== ''))) }; style = CLES.includes(style) ? style : choisisStyle(b, produit, modele); const S = STYLES[style], R = alea(graine * 131 + 17), lg = b.langue || 'fr', M = MOTS[lg] || MOTS.fr;
  duree = DUREES.includes(+duree) ? +duree : b.duree || (modele ? DUREES.reduce((a, c) => abs(c - modele.duree) < abs(a - modele.duree) ? c : a) : 20); format = FORMATS[format] ? format : b.format || modele?.format || '9:16';
  let cible = modele?.bpm ? modele.bpm : S.bpm * (b.rythme === 'calme' ? .84 : b.rythme === 'vif' ? 1.12 : 1); while (cible > 150) cible /= 2; while (cible < 70) cible *= 2; const { bpm, mesures } = tempo(cible, duree), total = mesures * 4, sec = 60 / bpm, nrj = modele ? modele.energie ?? S.energie : S.energie + (b.rythme === 'vif' ? .2 : b.rythme === 'calme' ? -.25 : 0);
  const nom = (b.nom || '').trim(), acc = (b.accroche || '').trim() || ACCROCHES[lg]?.[style]?.[graine % (ACCROCHES[lg][style].length)] || '', args = (b.arguments || []).filter(Boolean).slice(0, 5), prix = b.prix || b.remise, contact = (b.contact || '').trim();
  let fin = 4; while (fin * sec < 3.3) fin += 2; if (duree >= 25 && fin * sec < 4) fin += 2; let reste = total - fin; const plans = [], rep = REP[style]; const nPr = prix ? (4 * sec < 2.4 ? 4 : sec * 4 > 3 ? 3 : 4) : 0; reste -= nPr;
  // Durées des plans, en temps
  let D = [];
  if (modele?.plans?.length > 1) { // même respiration que la vidéo modèle
    const src = modele.plans.slice(0, 40).map(p => p.t1 - p.t0), tot = src.reduce((a, c) => a + c, 0), n = max(1, min(src.length, floor(reste / 1))); let groupe = src; while (groupe.length > n) { let k = 0, v = 1e9; for (let i = 0; i < groupe.length - 1; i++) if (groupe[i] + groupe[i + 1] < v) { v = groupe[i] + groupe[i + 1]; k = i; } groupe = [...groupe.slice(0, k), v, ...groupe.slice(k + 2)]; }
    const garde = groupe.map(x => x / tot * reste); D = garde.map(x => max(1, round(x))); let e = reste - D.reduce((a, c) => a + c, 0); while (e) { const i = e > 0 ? D.reduce((m, x, j) => garde[j] - x > garde[m] - D[m] ? j : m, 0) : D.reduce((m, x, j) => x > 1 && x - garde[j] > D[m] - garde[m] || D[m] <= 1 ? j : m, 0); D[i] += e > 0 ? 1 : -1; e += e > 0 ? -1 : 1; }
    D = D.flatMap(x => x * sec > 5.2 ? [Math.ceil(x / 2), floor(x / 2)] : [x]);
  } else { const motif = nrj > .74 ? [[4, 4, 2, 2, 4, 2, 2, 4, 4], [4, 2, 2, 4, 4, 2, 2, 4], [2, 2, 4, 4, 2, 2, 4, 4]][graine % 3] : nrj > .48 ? [[4, 4, 4, 2, 2, 4, 4], [4, 4, 2, 2, 4, 4, 4]][graine % 2] : [4, 4, 4, 4]; let i = 0; while (reste > 0) { let x = min(reste, motif[i++ % motif.length]); if (reste - x === 1) x++; D.push(x); reste -= x; } if (D.length > 1 && D[D.length - 1] * sec < .8) { D[D.length - 2] += D.pop(); } }
  // Types : ouverture, mot géant pour le nom, arguments, photos, puis répertoire sans se répéter.
  const n = D.length, types = Array(n).fill(null), textes = Array.from({ length: n }, () => ({})); const suite = [...rep.suite]; for (let k = 0; k < graine % suite.length; k++) suite.push(suite.shift());
  const mv = modele?.plans || [], tMv = i => { const p = mv[min(mv.length - 1, floor(i / max(1, n) * mv.length))]; return p && MVT[p.mvt] ? p : null; };
  types[0] = D[0] * sec < 1.15 ? 'vertige' : rep.ouvre[graine % rep.ouvre.length]; if (types[0] === 'silhouette' && D[0] * sec < 1.8) types[0] = 'vertige'; if (types[0] === 'chute' && D[0] * sec < 1.4) types[0] = 'entree'; if (D[0] * sec >= 1.2) textes[0] = { titre: acc };
  let libre = []; for (let i = 1; i < n; i++) libre.push(i); const prends = (cond) => { const k = libre.findIndex(cond); return k < 0 ? -1 : libre.splice(k, 1)[0]; };
  if (nom) { const i = prends(i => D[i] * sec >= 1.7); if (i >= 0) { if (style === 'zellige') { types[i] = 'orbite'; textes[i] = { titre: nom }; } else { types[i] = 'mot'; textes[i] = { mot: nom }; } } } // la mosaïque avalerait un mot géant : cartouche
  for (let k = 0; k < min(photos, max(1, floor(n / 3))); k++) { const dispo = libre.filter(i => i > 1 && D[i] * sec < 3.6), i = dispo.length ? dispo[floor((k + .5) / min(photos, max(1, floor(n / 3))) * dispo.length)] : -1; if (i > 0) { types[i] = 'photo'; libre = libre.filter(j => j !== i); plans[i] = { photo: k }; } }
  if (nrj > .7 && libre.length > 4) { const longs = libre.filter(i => D[i] * sec >= 1.6).length > max(1, args.length), v = libre.filter(i => i > n * .45 && D[i] * sec > .85 && D[i] * sec < (longs ? 2.4 : 1.6))[0]; if (v) { types[v] = 'eclats'; libre = libre.filter(j => j !== v); } }
  const enPlus = [], posees = libre.filter(i => D[i] * sec >= 1.6), lisib = posees.length >= max(1, args.length) ? posees : libre.filter(i => D[i] * sec >= 1.25).sort((a, c) => D[c] - D[a] || a - c).slice(0, max(1, args.length)).sort((a, c) => a - c); args.forEach((a, k) => { const i = lisib[k < lisib.length ? (args.length >= lisib.length ? k : floor((k + .5) / args.length * lisib.length)) : -1]; if (i !== undefined) textes[i] = { titre: a }; else { const j = lisib.find(j => textes[j].titre && !textes[j].sous && D[j] * sec >= 1.6); if (j !== undefined) textes[j].sous = a; else enPlus.push(a); } }); // film court : l'argument de trop passe en sous-titre, ou au plan final
  if (b.slogan && !args.length) { const i = lisib[floor(lisib.length / 2)]; if (i !== undefined) textes[i] = { titre: b.slogan }; }
  if (enPlus.length && !(b.accroche || '').trim() && D[0] * sec >= 1.6) textes[0] = { titre: enPlus.shift() }; // vos mots passent avant notre phrase d'ouverture
  let c = 0, avant = types[0]; for (let i = 1; i < n; i++) { if (!types[i]) { const m = tMv(i); let choix = m ? MVT[m.mvt] : null, t; if (choix) t = choix.find(z => z !== avant && z !== types[i + 1]) || choix[0]; else { let g = 0; do { t = suite[c++ % suite.length]; } while ((t === avant || t === types[i + 1] || textes[i].titre && ['macro', 'montee', 'eclats'].includes(t)) && ++g < 9); } if (t === 'eclats' && D[i] * sec > 2.6) t = 'orbite'; if (['tournette', 'flotte', 'chute'].includes(t) && D[i] * sec < 1.3) t = textes[i].titre ? (avant === 'orbite' ? 'vertige' : 'orbite') : avant === 'macro' ? 'vertige' : 'macro'; if (t === 'trio' && produit.forme === 'libre' && produit.large) t = 'orbite'; types[i] = t; if (m && (m.mvt === 'gauche' || m.mvt === 'droite')) plans[i] = { ...plans[i], sens: m.mvt === 'gauche' ? 1 : -1 }; } avant = types[i]; }
  // Raccords et décors : on change de décor sur une coupe, pas trop souvent.
  const nd = S.decors.length, pas = nrj > .7 ? 2 : 3; let dec = graine % 2 && nd > 1 && S.energie > .7 ? 1 : 0; const out = [];
  for (let i = 0; i < n; i++) { let r = S.raccords[floor(R() * S.raccords.length)]; if (modele) r = modele.fondus ? (R() < .6 ? 'fondu' : 'cut') : modele.flashs && R() < .3 ? 'flash' : R() < (nrj > .7 ? .35 : .2) ? S.raccords[floor(R() * S.raccords.length)] : 'cut'; if (types[i] === 'eclats' || types[i - 1] === 'eclats') r = 'cut'; if (types[i] === 'chute' || types[i] === 'entree') r = i ? 'cut' : 'cut'; if (D[i] * sec < .9) r = 'cut'; if (i && i % pas === 0 && types[i] !== 'photo') dec = (dec + 1) % nd; out.push({ type: types[i], temps: D[i], decor: dec, raccord: i ? r : 'cut', texte: textes[i], place: ['haut', 'haut', 'bas'][floor(R() * 3)], sens: plans[i]?.sens || (R() < .5 ? -1 : 1), ...(plans[i]?.photo !== undefined ? { photo: plans[i].photo } : {}) }); }
  if (nPr) out.push({ type: 'prix', temps: nPr, decor: nd > 1 ? (dec + 1) % nd : 0, raccord: S.energie > .7 ? 'zoom' : 'fondu', texte: { prix: b.prix || b.remise, avant: b.avant, sous: b.prix && b.remise ? b.remise : enPlus.shift() || '' }, place: 'haut', sens: 1 });
  const cta = (b.cta || '').trim() || (contact || prix ? M.cta : M.cta0); out.push({ type: 'final', temps: fin, decor: 0, raccord: S.energie > .7 ? (graine % 2 ? 'iris' : 'zoom') : 'fondu', texte: { titre: nom || b.slogan || (nom ? '' : acc), sous: [nom ? b.slogan : '', ...enPlus].filter(Boolean).join(' · '), cta, contact }, place: 'haut', sens: graine % 2 ? 1 : -1 });
  const voulues = b.couleurs?.length ? b.couleurs : modele?.couleurs?.length ? modele.couleurs : [], dom = produit.dominante || { L: .6, C: .02, H: 250 }, palette = paletteFilm(style, dom, produit.clarte ?? .6, graine, voulues);
  return { version: 1, style, format, duree, bpm, mesures, graine, palette, plans: out, musique: { genre: S.musique, energie: min(1, max(.2, nrj)), graine }, ...(b.petales ? { petales: b.petales } : {}), ...(modele ? { contraste: max(-.05, min(.14, ((modele.contraste ?? .22) - .22) * .6)), modele: true } : {}), langue: lg };
}

/* ——— Vérifie un scénario venu d'ailleurs (fichier, Claude) : types connus, durées justes, textes courts ——— */
const court = (t, n) => typeof t === 'string' ? nettoieTexte(t).slice(0, n) : undefined, HEX = /^#[0-9a-f]{6}$/i;
export function verifie(sc, base) {
  const o = { ...base }; if (CLES.includes(sc.style)) o.style = sc.style; if (FORMATS[sc.format]) o.format = sc.format; if (DUREES.includes(+sc.duree)) o.duree = +sc.duree; const t = tempo(Number.isFinite(+sc.bpm) && +sc.bpm >= 60 && +sc.bpm <= 160 ? +sc.bpm : STYLES[o.style].bpm, o.duree); Object.assign(o, t); const total = t.mesures * 4;
  let P = (Array.isArray(sc.plans) ? sc.plans : []).filter(p => p && TYPES.includes(p.type)).slice(0, 24).map(p => ({ type: p.type, temps: max(1, min(16, round(+p.temps || 4))), decor: max(0, min(3, floor(+p.decor || 0))), raccord: ['cut', 'fouette', 'glisse', 'zoom', 'volet', 'fuite', 'fondu', 'iris', 'flash', 'rideau'].includes(p.raccord) ? p.raccord : 'cut', place: p.place === 'bas' ? 'bas' : 'haut', sens: +p.sens < 0 ? -1 : 1, photo: max(0, floor(+p.photo || 0)), texte: Object.fromEntries(Object.entries(p.texte || {}).filter(([k]) => ['mot', 'titre', 'sous', 'prix', 'avant', 'cta', 'contact'].includes(k)).map(([k, v]) => [k, court(v, k === 'titre' ? 80 : 60)]).filter(([, v]) => v)) }));
  if (P.length < 2) return base; let s = P.reduce((a, p) => a + p.temps, 0), g = 0; while (s !== total && g++ < 400) { const d = s < total ? 1 : -1, c = P.map((p, i) => i).filter(i => d > 0 || P[i].temps > 1); const i = d > 0 ? c.reduce((m, j) => P[j].temps < P[m].temps ? j : m, c[0]) : c.reduce((m, j) => P[j].temps > P[m].temps ? j : m, c[0]); if (i === undefined) { P.pop(); s = P.reduce((a, p) => a + p.temps, 0); continue; } P[i].temps += d; s += d; }
  o.plans = P; if (sc.palette) { o.palette = { ...base.palette }; for (const k of ['fond', 'sol', 'accent', 'lum']) if (HEX.test(sc.palette[k] || '')) o.palette[k] = sc.palette[k]; } o.musique = { ...base.musique, genre: STYLES[o.style].musique }; return o;
}
