// Claude réalisateur : actif seulement quand le studio est ouvert dans claude.ai (page privée publiée depuis ce dossier).
// Claude regarde la photo et l'idée, écrit le découpage ; le moteur vérifie tout, puis tourne. Ailleurs, ce module ne fait rien.
import { verifie } from './scenario.js';
import { PLANS, NOMS_RACCORDS } from './film.js';
import { STYLES, CLES } from './styles.js';

let sample = null, dl = null, avecImages = false;
export const pret = (async () => {
  if (typeof window === 'undefined' || !window.claude?.use) return false;
  const [s, d] = await Promise.all([window.claude.use('sample'), window.claude.use('downloads')]); sample = s; dl = d; if (!s) return false;
  try { avecImages = !!(await s.limits?.())?.images; } catch { } return true;
})().catch(() => false);
export const telecharge = () => dl;

const PROCHES = ['macro', 'montee', 'eclats'], vide = v => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== null && x !== '' && !(Array.isArray(x) && !x.length)));

export function consigne({ idee = '', donnees = {}, forme = '', base, modele = null, fixe = {}, deja = [], images = [] }) {
  const sec = 60 / base.bpm, total = base.mesures * 4, plans = Object.entries(PLANS).filter(([k]) => k !== 'photo').map(([k, p]) => `${k} : ${p.dit}`).join('\n'), styles = CLES.map(k => `${k} : ${STYLES[k].dit}`).join('\n');
  return `Tu es réalisateur de films publicitaires courts. Tu écris le découpage d'un film de ${base.duree} secondes au format ${base.format} pour un produit. Un moteur 3D tourne ensuite ton découpage avec la vraie photo détourée du produit. Il n'y a ni acteurs ni voix.
${images.length ? `\nImages jointes, dans l'ordre : ${images.join(' ; ')}.\nRegarde d'abord le produit : sa matière, ses couleurs, ce que dit son emballage, à qui il s'adresse. Choisis l'ambiance qui le met en valeur.\n` : ''}
L'idée de la personne (à suivre) :
"""${idee.slice(0, 1200) || '(aucune : propose)'}"""
Textes qu'elle a donnés : ${JSON.stringify(vide(donnees))}
Forme du produit : ${forme || 'inconnue'}.${fixe.style ? `\nAmbiance imposée : ${fixe.style}.` : ''}${modele ? `\nElle a donné une vidéo modèle à imiter pour le rythme : ${modele.plans.length} plans, durées en secondes ${modele.plans.slice(0, 24).map(p => (p.t1 - p.t0).toFixed(1)).join(' ')}, mouvements ${modele.plans.slice(0, 24).map(p => p.mvt).join(' ')}. Reprends ce rythme et cette énergie, pas ses images ni ses textes.` : ''}

Ambiances :
${styles}

Types de plan :
${plans}

Raccords : ${Object.entries(NOMS_RACCORDS).map(([k, n]) => `${k} (${n})`).join(', ')}.

Règles du découpage
- Le tempo est de ${base.bpm.toFixed(1)} battements par minute. Les durées sont en temps entiers (1 temps = ${sec.toFixed(2)} s). Leur somme fait exactement ${total} temps.
- Entre ${Math.max(3, Math.round(base.duree / 3.2))} et ${Math.round(base.duree / 1.3)} plans. Le premier accroche tout de suite. Le dernier est de type "final" et dure au moins ${Math.ceil(3.2 / sec)} temps.
- Un plan avec un titre dure au moins ${Math.ceil(1.6 / sec)} temps. Pas de titre sur macro, montee, eclats. Pas deux fois le même type à la suite. Le type "mot" sert une seule fois, pour le nom.
- "decor" va de 0 à 2 : change-le deux ou trois fois dans le film, sur une coupe.

Règles des textes
- Reprends mot pour mot le nom, le prix et les arguments donnés. Chacun apparaît une fois.
- N'invente jamais un prix, un chiffre, une qualité, une origine, une promesse, une promotion ou un avis. Tes propres phrases (ouverture, slogan) donnent une envie ou une sensation, sans rien affirmer sur le produit.
- 6 mots au plus par titre, dans la langue de l'idée. Des mots simples et concrets, sans jeu de mots forcé ni superlatif.${deja.length ? `\n- Une version existe déjà : ${deja.map(p => p.type + (p.texte?.titre ? ` « ${p.texte.titre} »` : '')).join(', ')}. Propose une autre idée de mise en scène.` : ''}

Réponds uniquement avec ce JSON :
{"style":"…","note":"deux phrases courtes pour la personne : ce que tu as vu et ton parti pris","plans":[{"type":"…","temps":4,"decor":0,"raccord":"cut","place":"haut ou bas","sens":1,"texte":{"titre":"…"}}]}
Champs possibles dans "texte" : "titre" et "sous" (tous les plans), "mot" (type mot), "prix" et "avant" (type prix), "cta" et "contact" (type final). Omets "texte" quand le plan se passe de mots.`;
}

const chiffres = t => (t || '').match(/\d+/g) || [], memes = (a, b) => a.trim().toLocaleLowerCase('fr') === b.trim().toLocaleLowerCase('fr');
// Ne garde de la réponse que ce qui est sûr : durées justes, chiffres donnés par la personne, textes lisibles, rien d'oublié.
export function accorde(rep, { refais, fixe = {}, idee = '', donnees = {} }) {
  if (!rep || typeof rep !== 'object' || !Array.isArray(rep.plans)) throw new Error('reponse'); const style = fixe.style || (CLES.includes(rep.style) ? rep.style : undefined), base = refais(style);
  const sc = verifie({ plans: rep.plans.filter(p => p?.type !== 'photo'), style: base.style, format: base.format, duree: base.duree, bpm: base.bpm }, base); if (sc === base) throw new Error('reponse'); sc.bpm = base.bpm; sc.mesures = base.mesures; const sec = 60 / sc.bpm, P = sc.plans;
  const connus = new Set(chiffres([idee, ...Object.values(donnees).flat()].join(' ')));
  for (const p of P) for (const k of Object.keys(p.texte)) if (chiffres(p.texte[k]).some(n => !connus.has(n))) delete p.texte[k];
  P.forEach((p, i) => { if (p.type === 'final' && i < P.length - 1) p.type = 'orbite'; if (p.type === 'prix' && !p.texte.prix) p.type = 'orbite'; if (p.type === 'mot' && !p.texte.mot) { if (donnees.nom && !P.some(q => q.texte.mot)) p.texte = { mot: donnees.nom }; else p.type = 'orbite'; } if (!i) p.raccord = 'cut'; }); P.at(-1).type = 'final';
  const prend = (i, voulu) => { while (P[i].temps < voulu) { const j = P.reduce((m, p, k) => k !== i && p.temps > (m < 0 ? 1 : P[m].temps) && (!p.texte.titre || (p.temps - 1) * sec >= 1.2) ? k : m, -1); if (j < 0) return; P[j].temps--; P[i].temps++; } };
  prend(P.length - 1, Math.ceil(2.8 / sec)); P.forEach((p, i) => { if (!p.texte.titre) return; if (PROCHES.includes(p.type)) p.type = 'orbite'; prend(i, Math.ceil(1.2 / sec)); });
  // Rien de ce que la personne a donné ne se perd.
  const fin = P.at(-1), dits = () => P.flatMap(p => Object.values(p.texte)), voulus = [...(donnees.arguments || []), donnees.slogan].filter(Boolean); fin.texte = { ...fin.texte, titre: donnees.nom || fin.texte.titre || base.plans.at(-1).texte.titre, cta: donnees.cta || fin.texte.cta || base.plans.at(-1).texte.cta, ...(donnees.contact ? { contact: donnees.contact } : {}) }; if (!donnees.contact) delete fin.texte.contact;
  if (donnees.prix) { const p = P.find(p => p.type === 'prix'); if (p) p.texte = { ...p.texte, prix: donnees.prix, ...(donnees.avant ? { avant: donnees.avant } : {}) }; else voulus.push(donnees.prix); } else P.forEach(p => { delete p.texte.prix; });
  for (const v of voulus) if (!dits().some(t => memes(t, v))) { const libre = P.filter((p, i) => i && p !== fin && p.type !== 'mot' && p.type !== 'prix' && !Object.keys(p.texte).length && p.temps * sec >= 1.2).sort((a, b) => b.temps - a.temps)[0]; if (libre) { libre.texte = { titre: v }; if (PROCHES.includes(libre.type)) libre.type = 'orbite'; } else fin.texte.sous = [fin.texte.sous, v].filter(Boolean).join(' · '); }
  const siens = [...voulus, donnees.nom, donnees.accroche].filter(Boolean); for (const p of P) if (p.texte.titre && p !== fin && !siens.some(v => memes(v, p.texte.titre))) p.touche = true;
  return { ...sc, main: true, note: String(rep.note || '').replace(/\s+/g, ' ').slice(0, 320) };
}

const jpeg = (t, cote = 1024) => new Promise(o => { const k = Math.min(1, cote / Math.max(t.width, t.height)), c = document.createElement('canvas'); c.width = Math.round(t.width * k); c.height = Math.round(t.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(t, 0, 0, c.width, c.height); c.toBlob(o, 'image/jpeg', .86); });
async function planche(fichier, plans) { // douze images de la vidéo modèle, en une seule planche
  const u = URL.createObjectURL(fichier), v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u; const attends = (e, ms = 5000) => new Promise((o, n) => { const t = setTimeout(() => n(new Error('video')), ms); v.addEventListener(e, () => { clearTimeout(t); o(); }, { once: true }); });
  try { await attends('loadeddata'); const T = plans.length > 12 ? Array.from({ length: 12 }, (_, i) => plans[Math.floor(i * plans.length / 12)]) : plans, n = Math.max(1, T.length), col = Math.min(4, n), w = 260, h = Math.round(w * v.videoHeight / v.videoWidth), c = document.createElement('canvas'); c.width = col * w; c.height = Math.ceil(n / col) * h; const x = c.getContext('2d'); for (let i = 0; i < n; i++) { const s = attends('seeked'); v.currentTime = (T[i].t0 + T[i].t1) / 2; await s; x.drawImage(v, i % col * w, Math.floor(i / col) * h, w, h); } return c; } finally { URL.revokeObjectURL(u); v.removeAttribute('src'); }
}

export async function realise({ photos = [], produit, fichierModele, modele, signal, ...d }) {
  const images = [], noms = []; if (avecImages) { if (photos.length) for (const p of photos.slice(0, 3)) { images.push(await jpeg(p)); noms.push(images.length === 1 ? 'la photo du produit' : 'une autre photo du produit'); } else if (produit) { images.push(await jpeg(produit)); noms.push('la maquette 3D utilisée à la place du produit, faute de photo'); } if (fichierModele && modele) try { images.push(await jpeg(await planche(fichierModele, modele.plans), 1040)); noms.push('une planche de la vidéo modèle'); } catch { } }
  const rep = await sample.json(consigne({ ...d, modele, images: noms }), { ...(images.length ? { images } : {}), modelTier: 'complex', cache: false, signal }); return accorde(rep, d);
}
