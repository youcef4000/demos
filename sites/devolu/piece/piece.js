// Fiche publique d'une pièce, pour les personnes qui ne sont pas encore membres.
import { $, $$, esc, icone } from '../js/commun.js';
import { PIECES } from '../js/donnees.js';
import { CATEGORIES } from '../js/regles.js';
import { fiche, vignette, brancheGalerie } from '../js/vues.js';

const PUBLIQUES = ['sac-regente', 'montre-gousset', 'bague-emeraude', 'escarpins-noeud', 'lampe-libellules', 'montre-meridienne', 'sac-coralie', 'boucles-perles', 'fauteuil-dore', 'carafe-argent', 'pendule', 'camee', 'escarpins-satin'];
function montre() {
  const i = decodeURIComponent(location.hash.slice(1)), p = PIECES.find((x) => x.id === i && PUBLIQUES.includes(i));
  const z = $('#piece'), n = z.cloneNode(false); z.replaceWith(n);
  if (!p) { n.innerHTML = '<div class="bloc"><h1>Cette pièce n’est pas publique</h1><p style="margin:16px 0 26px">Elle est peut-être vendue, ou réservée aux membres.</p><a class="b" href="../index.html#pieces">Voir les pièces en vente</a></div>'; return; }
  document.title = `${p.titre}, ${p.maison}`;
  const autres = PIECES.filter((x) => x.id !== i && PUBLIQUES.includes(x.id)).sort((a, b) => (b.categorie === p.categorie) - (a.categorie === p.categorie)).slice(0, 4);
  n.innerHTML = fiche(p, { chemin: `<a href="../index.html#pieces">Pièces</a><span>${CATEGORIES[p.categorie].nom}</span>`, actions: `<div class="actions"><a class="b plein" href="../app/index.html#piece-${p.id}">Se connecter pour acheter</a><a class="b vide plein" href="../candidature/index.html">Demander un accès</a><p class="aide">L’achat est réservé aux membres. La demande d’accès prend trois minutes.</p></div>` })
    + `<section class="voisines"><h2 style="margin-bottom:24px">À voir aussi</h2><ul class="grille">${autres.map((x) => vignette(x, { lien: `#${x.id}` })).join('')}</ul></section>`;
  brancheGalerie(n, p); scrollTo(0, 0);
}
addEventListener('hashchange', montre); montre();
