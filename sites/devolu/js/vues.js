// Une pièce, montrée partout de la même façon : vignette dans une grille, fiche complète.
import { esc, src, icone, dateC, s, fenetre, $$ } from './commun.js';
import { CATEGORIES, ETATS, TARIF, documents, euros, vigilance } from './regles.js';
import { D } from './logo.js';

const voile = (p) => `<span class="discrete">${D}<b>Photos sur demande</b><span>${esc(CATEGORIES[p.categorie].nom)}</span></span>`;
/** `fav` : vrai ou faux pour montrer le cœur, absent sur le site public. `cache` : les photos ne sont pas encore demandées. */
export const vignette = (p, { lien, fav, cache = p.discrete, etiq = '' }) => `<li class="p t${p.fond || 6}"><a href="${lien}"><div class="vue">${cache ? voile(p) : `<img src="${src(p.photos[0], true)}" alt="${esc(p.titre)}, ${esc(p.couleur?.toLowerCase() || '')}" width="480" height="600" loading="lazy">${p.photos[1] ? `<img src="${src(p.photos[1])}" alt="" width="480" height="600" loading="lazy">` : ''}`}</div>
<h3>${esc(p.maison)}</h3><p>${esc(p.titre)}${p.annee ? `, ${esc(p.annee.replace(/^V/, 'v'))}` : ''}</p><p class="prix">${euros(p.prix)}</p></a>${etiq ? `<span class="etiq">${etiq}</span>` : ''}${fav === undefined ? '' : `<button class="coeur" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${icone('coeur')}</button>`}</li>`;

export const papiers = (p, { voir } = {}) => `<ul class="papiers">${documents(p.categorie).filter((d) => p.docs.includes(d.id) || ['ticket', 'carte', 'garantie', 'gemmo', 'boite'].includes(d.id)).sort((a, b) => p.docs.includes(b.id) - p.docs.includes(a.id)).map((d) => { const a = p.docs.includes(d.id); return `<li class="${a ? '' : 'non'}">${a ? icone('coche') : '<span></span>'}<span>${d.nom}${a ? '' : ' : non fourni'}</span>${a && voir && d.id === 'ticket' ? '<button type="button" class="l" data-ticket>Voir</button>' : ''}</li>`; }).join('')}</ul>`;

export const echelle = (etat) => `<ol class="echelle" aria-label="État : ${ETATS[etat].nom}">${Object.entries(ETATS).reverse().map(([k, e]) => `<li class="${k === etat ? 'la' : ''}">${e.nom}</li>`).join('')}</ol>`;

/** Fiche complète. `actions` : le HTML des boutons d'achat. */
export function fiche(p, { actions = '', chemin = '', cache = p.discrete, voir = false }) {
  const v = p.vendeur, cat = CATEGORIES[p.categorie];
  return `<nav class="chemin" aria-label="Où vous êtes">${chemin}<span>${esc(p.titre)}</span></nav>
<div class="fiche t${p.fond || 6}"><div class="galerie" tabindex="0" aria-label="Photos">${cache ? `<div class="vue">${voile(p)}</div>` : p.photos.map((x, i) => `<button type="button" class="vue" data-zoom="${i}" aria-label="Agrandir la photo ${i + 1}"><img src="${src(x)}" alt="${esc(p.titre)}${i ? `, détail ${i}` : ''}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></button>`).join('')}</div>
<div class="achat"><div><h1>${esc(p.maison)}</h1><p>${esc(p.titre)}</p></div>
<div><p class="grandprix">${euros(p.prix)}</p><p class="compris">Contrôle par un expert et livraison assurée compris</p></div>
${actions}
<dl class="faits"><div><dt>Matière</dt><dd>${esc(p.matiere)}</dd></div>${p.couleur ? `<div><dt>Couleur</dt><dd>${esc(p.couleur)}</dd></div>` : ''}${p.annee ? `<div><dt>Année</dt><dd>${esc(p.annee)}</dd></div>` : ''}<div><dt>${cat.mesures.length > 22 ? 'Dimensions' : esc(cat.mesures.replace(/ \(.*/, ''))}</dt><dd>${esc(p.mesures)}</dd></div></dl>
<section class="partie"><h2>État</h2>${echelle(p.etat)}<p>${esc(p.defauts || 'Le vendeur ne signale aucun défaut.')}</p></section>
<section class="partie"><h2>Papiers fournis</h2>${papiers(p, { voir })}</section>
<section class="partie"><h2>Vendeur</h2><p>${v.ville ? `Membre à ${esc(v.ville)}` : 'Membre'}, ${v.ventes ? s(v.ventes, 'vente') + (v.ventes > 1 ? ' conclues' : ' conclue') : 'première vente'}.${p.mot ? ` ${esc(p.mot)}` : ''}</p></section>
<section class="partie"><h2>Livraison et retour</h2><p>La pièce est contrôlée avant de vous être envoyée. Vous avez ensuite ${TARIF.accord} heures pour la vérifier. Si elle ne correspond pas à sa fiche, elle repart et vous êtes remboursé.${vigilance(p) ? ' Au-dessus de 10 000 €, une pièce d’identité est demandée pour ce type d’achat.' : ''}</p></section>
${p.expertise ? `<p class="aide">Fiche vérifiée le ${dateC(p.expertise)}. Exemple de démonstration.</p>` : ''}</div></div>`;
}
/** Agrandissement des photos au clic. */
export function brancheGalerie(zone, p) {
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zoom]'); if (!b) return; let i = Number(b.dataset.zoom);
    const d = fenetre(p.titre, `<img src="${src(p.photos[i])}" alt="${esc(p.titre)}">`, `photo t${p.fond || 6}`); d.style.setProperty('--t', getComputedStyle(b).getPropertyValue('--t'));
    const im = d.querySelector('img'); im.style.cursor = 'pointer';
    const suit = (n) => { i = (i + n + p.photos.length) % p.photos.length; im.src = src(p.photos[i]); };
    im.onclick = () => suit(1); d.addEventListener('keydown', (k) => { if (k.key === 'ArrowRight') suit(1); if (k.key === 'ArrowLeft') suit(-1); });
  });
}
