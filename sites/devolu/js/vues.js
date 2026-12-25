// Une pièce, montrée partout de la même façon : sur une carte dans une grille, puis en grand devant la lumière dans sa fiche.
import { esc, src, icone, dateC, s, fenetre, $, $$ } from './commun.js';
import { CATEGORIES, ETAPES, ETATS, TARIF, documents, euros, vigilance } from './regles.js';
import { D } from './logo.js';

/** Deux fonds seulement : clair pour le cuir et la couleur, foncé pour l'or, les pierres et la céramique. */
export const fond = (p) => (p?.fond === 2 ? 't2' : 't1');
const voile = (p) => `<span class="discrete">${D}<b>Photos sur demande</b><span>${esc(CATEGORIES[p.categorie].nom)}</span></span>`;
/** `fav` : vrai ou faux pour montrer le cœur, absent sur le site public. `cache` : les photos ne sont pas encore demandées. */
export const vignette = (p, { lien, fav, cache = p.discrete, etiq = '' }) => `<li class="p ${fond(p)}"><a href="${lien}" data-piece="${p.id}"><div class="vue">${cache ? voile(p) : `<img src="${src(p.photos[0], true)}" alt="${esc(p.titre)}, ${esc(p.couleur?.toLowerCase() || '')}" width="480" height="600" loading="lazy">${p.photos[1] ? `<img src="${src(p.photos[1])}" alt="" width="480" height="600" loading="lazy">` : ''}`}</div>
<h3>${esc(p.maison)}</h3><p>${esc(p.titre)}${p.annee ? `, ${esc(p.annee.replace(/^V/, 'v'))}` : ''}</p><p class="prix">${euros(p.prix)}</p></a>${etiq ? `<span class="etiq">${etiq}</span>` : ''}${fav === undefined ? '' : `<button class="coeur" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${icone('coeur')}</button>`}</li>`;

export const papiers = (p, { voir } = {}) => `<ul class="papiers">${documents(p.categorie).filter((d) => p.docs.includes(d.id) || ['ticket', 'carte', 'garantie', 'gemmo', 'boite'].includes(d.id)).sort((a, b) => p.docs.includes(b.id) - p.docs.includes(a.id)).map((d) => { const a = p.docs.includes(d.id); return `<li class="${a ? '' : 'non'}">${a ? icone('coche') : '<span></span>'}<span>${d.nom}${a ? '' : ' : non fourni'}</span>${a && voir && d.id === 'ticket' ? '<button type="button" class="l" data-ticket>Voir</button>' : ''}</li>`; }).join('')}</ul>`;

/** Les pièces côte à côte, à faire glisser. */
export const rangee = (titre, l, extra = '') => `<section class="sec" data-rangee><div class="titre"><h2>${titre}</h2><div class="fleches">${extra}<button type="button" class="rond" data-pas="-1" aria-label="Pièces précédentes">${icone('gauche')}</button><button type="button" class="rond" data-pas="1" aria-label="Pièces suivantes">${icone('droite')}</button></div></div><ul class="rangee">${l.join('')}</ul></section>`;

/** Le chemin d'une vente, d'étape en étape. */
export const barre = (v) => `<span class="avance" style="--n:${v.etape / (ETAPES.length - 1)}" aria-hidden="true">${ETAPES.map((_, i) => `<i class="${i < v.etape ? 'ok' : i === v.etape ? 'la' : ''}"></i>`).join('')}</span>`;

export const echelle = (etat) => `<ol class="echelle" aria-label="État : ${ETATS[etat].nom}">${Object.entries(ETATS).reverse().map(([k, e]) => `<li class="${k === etat ? 'la' : ''}">${e.nom}</li>`).join('')}</ol>`;

/** Fiche complète. `actions` : le HTML des boutons d'achat. */
export function fiche(p, { actions = '', chemin = '', cache = p.discrete, voir = false }) {
  const v = p.vendeur, cat = CATEGORIES[p.categorie], t = fond(p);
  return `<section class="salle ${t === 't2' ? 'nuit' : ''}" data-fonce="${t === 't2' ? 1 : 0}" data-plein><nav class="chemin" aria-label="Où vous êtes">${chemin}<span>${esc(p.titre)}</span></nav>
<div class="fiche ${t}"><div class="galerie" tabindex="0" aria-label="Photos">${cache ? `<div class="vue">${voile(p)}</div>` : p.photos.map((x, i) => `<button type="button" class="vue" data-zoom="${i}"${i ? '' : ' data-lueur=".46"'} aria-label="Agrandir la photo ${i + 1}"><img src="${src(x)}" alt="${esc(p.titre)}${i ? `, détail ${i}` : ''}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></button>`).join('')}</div>
<div class="achat verre"><div><h1>${esc(p.maison)}</h1><p>${esc(p.titre)}</p></div>
<div><p class="grandprix">${euros(p.prix)}</p><p class="compris">Contrôle par un expert et livraison assurée compris</p></div>
${actions}
<dl class="faits"><div><dt>Matière</dt><dd>${esc(p.matiere)}</dd></div>${p.couleur ? `<div><dt>Couleur</dt><dd>${esc(p.couleur)}</dd></div>` : ''}${p.annee ? `<div><dt>Année</dt><dd>${esc(p.annee)}</dd></div>` : ''}<div><dt>${cat.mesures.length > 22 ? 'Dimensions' : esc(cat.mesures.replace(/ \(.*/, ''))}</dt><dd>${esc(p.mesures)}</dd></div></dl>
<section class="partie"><h2>État</h2>${echelle(p.etat)}<p>${esc(p.defauts || 'Le vendeur ne signale aucun défaut.')}</p></section>
<section class="partie"><h2>Papiers fournis</h2>${papiers(p, { voir })}</section>
<section class="partie"><h2>Vendeur</h2><p>${v.ville ? `Membre à ${esc(v.ville)}` : 'Membre'}, ${v.ventes ? s(v.ventes, 'vente') + (v.ventes > 1 ? ' conclues' : ' conclue') : 'première vente'}.${p.mot ? ` ${esc(p.mot)}` : ''}</p></section>
<section class="partie"><h2>Livraison et retour</h2><p>La pièce est contrôlée avant de vous être envoyée. Vous avez ensuite ${TARIF.accord} heures pour la vérifier. Si elle ne correspond pas à sa fiche, elle repart et vous êtes remboursé.${vigilance(p) ? ' Au-dessus de 10 000 €, une pièce d’identité est demandée pour ce type d’achat.' : ''}</p></section>
${p.expertise ? `<p class="aide">Fiche vérifiée le ${dateC(p.expertise)}. Exemple de démonstration.</p>` : ''}</div></div></section>`;
}
/** Agrandissement des photos au clic : la pièce seule, sur son fond. */
export function brancheGalerie(zone, p) {
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zoom]'); if (!b) return; let i = Number(b.dataset.zoom); const n = p.photos.length;
    const d = fenetre(p.titre, `<img src="${src(p.photos[i])}" alt="${esc(p.titre)}">${n > 1 ? `<div class="f-tour"><button type="button" class="rond" data-v="-1" aria-label="Photo précédente">${icone('gauche')}</button><span class="nombre" aria-live="polite"></span><button type="button" class="rond" data-v="1" aria-label="Photo suivante">${icone('droite')}</button></div>` : ''}`, `photo ${fond(p)}`);
    const im = $('img', d), compte = () => { const c = $('.nombre', d); if (c) c.textContent = `${i + 1} sur ${n}`; }; compte();
    const suit = async (k) => { i = (i + k + n) % n; compte(); im.style.opacity = 0; const x = new Image(); x.src = src(p.photos[i]); await Promise.all([x.decode().catch(() => {}), new Promise((f) => setTimeout(f, 260))]); im.src = x.src; im.style.opacity = 1; };
    $$('[data-v]', d).forEach((x) => { x.onclick = () => suit(Number(x.dataset.v)); });
    d.addEventListener('keydown', (k) => { if (k.key === 'ArrowRight') suit(1); if (k.key === 'ArrowLeft') suit(-1); });
  });
}
