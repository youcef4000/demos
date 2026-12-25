// Lire les règles d'une carte de la même façon partout : le moteur, les écrans, l'affiche, Apple Wallet et Google Wallet.
// Marche sur les règles d'une boutique et sur sa vitrine publique : les deux portent mode, objectif, cadeau et paliers.
export const menu = (r) => (r.mode === 'cagnotte' ? [] : [{ cout: r.objectif, cadeau: r.cadeau }, ...(r.paliers || [])].sort((a, b) => a.cout - b.cout));
// un seul cadeau : il tombe tout seul quand la carte est pleine. Plusieurs : le client choisit, et ne dépense que le prix de celui qu'il prend.
export const simple = (r) => r.mode !== 'cagnotte' && !r.paliers?.length;
// le prochain cadeau à atteindre, ou le plus grand si tout est déjà à portée
export const prochain = (r, points) => { const l = menu(r); return l.find((x) => x.cout > points) || l.at(-1); };
// ce que le client peut choisir maintenant
export const possibles = (r, points) => (simple(r) ? [] : menu(r).filter((x) => x.cout <= points));
// la longueur de la carte : jusqu'au plus grand cadeau
export const sommet = (r) => (r.mode === 'cagnotte' ? r.objectif : menu(r).at(-1).cout);
