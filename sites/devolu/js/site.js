// Page d'accueil.
import { $, $$, esc, src } from './commun.js';
import { PIECES } from './donnees.js';
import { commission, documents, ETATS, euros } from './regles.js';
import { vignette } from './vues.js';

const P = (i) => PIECES.find((p) => p.id === i);
export const PUBLIQUES = ['sac-regente', 'montre-gousset', 'bague-emeraude', 'escarpins-noeud', 'lampe-libellules', 'montre-meridienne', 'sac-coralie', 'boucles-perles', 'fauteuil-dore', 'carafe-argent', 'pendule', 'camee', 'escarpins-satin'];
const lien = (p) => `piece/index.html#${p.id}`;

$('#vitrine').innerHTML = PUBLIQUES.slice(0, 5).map((i, n) => { const p = P(i); return `<a class="t${p.fond}" href="${lien(p)}"><img src="${src(p.photos[0], n > 0)}" alt="${esc(p.titre)}" width="480" height="600"><span><b>${esc(p.titre)}</b>${euros(p.prix)}</span></a>`; }).join('');
$('#grille').innerHTML = PUBLIQUES.slice(5).map((i) => vignette(P(i), { lien: lien(P(i)) })).join('');

const d = P('montre-meridienne');
$('#d-photo').href = lien(d); $('#d-photo').innerHTML = `<img src="${src('montre-meridienne-2')}" alt="Le cadran de la ${esc(d.titre)}" loading="lazy">`;
$('#d-fiche').innerHTML = `<dl class="faits"><div><dt>Pièce</dt><dd>${esc(d.maison)}, ${esc(d.titre.toLowerCase())}</dd></div><div><dt>État</dt><dd>${ETATS[d.etat].nom}. ${esc(d.defauts)}</dd></div><div><dt>Papiers</dt><dd>${documents(d.categorie).filter((x) => d.docs.includes(x.id)).map((x) => x.nom.split(',')[0].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}</dd></div><div><dt>Manque</dt><dd>${documents(d.categorie).filter((x) => !d.docs.includes(x.id)).map((x) => x.nom.toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}</dd></div><div><dt>Prix tout compris</dt><dd>${euros(d.prix)}</dd></div></dl><p style="margin-top:24px"><a class="l" href="${lien(d)}">Voir la fiche complète</a></p>`;

const r = $('#prix'), maj = () => { const c = commission(r.value); $('#c-prix').textContent = euros(r.value); $('#c-com').textContent = euros(c.commission); $('#c-net').textContent = euros(c.net); };
r.oninput = maj; maj();
