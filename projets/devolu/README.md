# Dévolu

Vente de pièces de luxe d'occasion entre membres. Le site est dans `sites/devolu/` : statique, sans serveur. Tout ce qu'un visiteur saisit reste dans son navigateur.

| Page | Pour qui |
|---|---|
| `index.html`, `piece/` | le public : treize pièces avec leur prix, comment ça marche, le calcul de la commission |
| `candidature/` | la personne qui demande un accès (code d'invitation d'essai : `DV-ESSA`) |
| `app/` | le membre : accueil, catalogue, vendre, ventes, achats, favoris, messages, compte |
| `comite/` | le propriétaire : demandes d'accès, pièces à vérifier, ventes en cours |

Le thème : chaque pièce est détourée et posée sur un fond de couleur choisi pour elle. Ce fond la suit dans tout le site. Pourquoi ces choix : `docs/etude-luxe.md`.

## Où changer quoi

- **Tarifs, seuils, critères, papiers par catégorie** : `js/regles.js`, et nulle part ailleurs.
- **Pièces, membres et demandes d'exemple** : `js/donnees.js` (maisons inventées ; `fond` de 1 à 6 donne la couleur de la pièce).
- **Les quatre palettes** : le haut de `css/style.css` et `js/palette.js`. Pour n'en garder qu'une, changez la valeur par défaut dans `js/palette.js` et retirez les `data-palettes` des pages.
- **Logo** : `js/logo.js`.
- **Une nouvelle pièce** : détourer la photo, puis `python3 outils/pieces.py`.

## Vérifier

```bash
npm test
```

```bash
node outils/parcours.mjs
```

La première commande teste les règles. La seconde fait le tour complet dans un vrai navigateur (demander un accès, admettre, entrer, vendre, vérifier, acheter, négocier, inviter), sur quatre tailles d'écran et avec les quatre palettes. Elle demande Playwright.

## Ce qui n'existe pas encore

Comptes et serveur, paiement bloqué jusqu'à l'accord, contrôle d'identité, coursiers, experts, envoi des messages.
Avant l'ouverture : `docs/guide-du-fondateur.md`.
