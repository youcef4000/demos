# Dévolu

Vente de pièces de luxe d'occasion entre membres. Le site est dans `sites/devolu/` : statique, sans serveur. Tout ce qu'un visiteur saisit reste dans son navigateur.

| Page | Pour qui |
|---|---|
| `index.html`, `piece/` | le public : quatorze pièces avec leur prix, comment ça marche, le calcul de la commission |
| `candidature/` | la personne qui demande un accès (code d'invitation d'essai : `DV-ESSA`) |
| `app/` | le membre : accueil, catalogue, vendre, ventes, achats, favoris, messages, compte |
| `comite/` | le propriétaire : demandes d'accès, pièces à vérifier, ventes en cours |

Le thème : la vitrine d'un joaillier. Trois couleurs, champagne, bordeaux et or, et trois matières : un satin qui bouge doucement, des panneaux de verre, un fil d'or.
Chaque pièce est détourée et posée sur l'un des deux satins : bordeaux pour l'or, l'argent et le verre, champagne pour le cuir et la couleur. Pourquoi ces choix : `docs/etude-luxe.md`.

## Où changer quoi

- **Tarifs, seuils, critères, papiers par catégorie** : `js/regles.js`, et nulle part ailleurs.
- **Pièces, membres et demandes d'exemple** : `js/donnees.js` (maisons inventées ; `fond` vaut 1 pour le satin champagne, 2 pour le bordeaux ; `VITRINE` et `ARRIVEES` choisissent les pièces de l'accueil).
- **Couleurs, verre et caractères** : le haut de `css/style.css`. Le satin a ses propres teintes : `js/satin.js` (tissu animé) et `outils/satin.py` (images fixes).
- **Mouvements** (défilement, reflets, rangées à faire glisser, passage d'une page à l'autre) : `js/fluide.js`. Si l'appareil est lent ou demande moins d'animations, les images fixes du satin prennent le relais.
- **Logo** : `js/logo.js`.
- **Une nouvelle pièce** : détourer la photo, puis `python3 outils/pieces.py`.

## Vérifier

```bash
npm test
```

```bash
node outils/parcours.mjs
```

La première commande teste les règles. La seconde fait le tour complet dans un vrai navigateur (demander un accès, admettre, entrer, vendre, vérifier, acheter, négocier, inviter), sur quatre tailles d'écran, avec le satin animé et avec les images fixes. Elle demande Playwright.

## Ce qui n'existe pas encore

Comptes et serveur, paiement bloqué jusqu'à l'accord, contrôle d'identité, coursiers, experts, envoi des messages.
Avant l'ouverture : `docs/guide-du-fondateur.md`.
