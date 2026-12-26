# Dévolu

Vente de pièces de luxe d'occasion entre membres. Le site est dans `sites/devolu/` : statique, sans serveur. Tout ce qu'un visiteur saisit reste dans son navigateur.

| Page | Pour qui |
|---|---|
| `index.html`, `piece/` | le public : les pièces ouvertes à tous, avec leur prix, comment ça marche, le calcul de la commission |
| `invitation/` | la personne invitée. Sans code, rien à remplir. Codes d'essai : `DV-ADAM` (compte préparé par le propriétaire), `DV-ESSA` (lien d'un membre) |
| `candidature/` | ancienne adresse, renvoie vers `invitation/` |
| `app/` | le membre : accueil, catalogue, vendre, ventes, achats, favoris, messages, compte |
| `comite/` | le propriétaire : personnes à valider, invitations, pièces à vérifier, ventes en cours |

Le thème : des surfaces parfaitement lisses, une grande lettre nette (Hanken Grotesk), un ruban de métal liquide et trois couleurs : une claire, une foncée, un métal. Le métal est gardé pour ce qui compte : le bouton principal, la somme à recevoir, la lumière derrière la pièce. Ni plis, ni rainures, ni satin, ni rose : le site s'adresse autant aux hommes qu'aux femmes, dans ses couleurs comme dans les pièces montrées en vitrine.
Quatre mariages neutres sont à l'essai, à comparer avec les pastilles du site ou par l'adresse : `?couleurs=nuit` (conseillé), `titane`, `champagne`, `bronze`. Le fond peut aussi changer de matière : `?matiere=or` (métal liquide, par défaut), `verre` ou `halo`. Pourquoi ces choix : `docs/etude-luxe.md`.

## Entrer : sur invitation seulement

Il n'y a pas d'inscription libre, et un test le vérifie. Deux portes :

1. **Le propriétaire crée un compte** dans le bureau, onglet « Invitations » : prénom, nom, téléphone, adresse électronique. La personne reçoit un code à son nom, qui sert une fois et expire après 30 jours.
2. **Un membre envoie son lien personnel** (trois par an). La personne remplit une demande, le propriétaire la valide ou la refuse. Il peut aussi bloquer un lien avant qu'il serve.

## Où changer quoi

- **Tarifs, seuils, critères, papiers par catégorie** : `js/regles.js`, et nulle part ailleurs.
- **Pièces, membres et demandes d'exemple** : `js/donnees.js` (maisons inventées ; le deuxième champ vaut 1 pour un fond clair, 2 pour un fond foncé ; `MOTS`, `ARRIVEES` et `PUBLIQUES` choisissent les pièces montrées à tous).
- **Couleurs, verre et caractères** : le haut de `css/style.css`. Le fond est dans `js/fond.js` et prend les mêmes couleurs. Quand le mariage sera choisi : garder un seul bloc de couleurs et retirer `js/couleurs.js`.
- **Mouvements** (défilement, reflets, rangées à faire glisser, passage d'une page à l'autre) : `js/fluide.js`. Si l'appareil est lent ou demande moins d'animations, un dégradé fixe prend le relais.
- **Logo** : `outils/logo.py` le trace et l'écrit dans `js/logo.js` et dans les pages.
- **Une nouvelle pièce** : détourer la photo, puis `python3 outils/pieces.py`.

## Vérifier

```bash
npm test
```

```bash
node outils/parcours.mjs
```

La première commande teste les règles. La seconde fait le tour complet dans un vrai navigateur (créer un compte, inviter, valider, entrer, vendre, vérifier, acheter, négocier, inviter), sur quatre tailles d'écran, avec le fond animé et avec le fond fixe. Elle demande Playwright.

## Ce qui n'existe pas encore

Comptes et serveur, paiement bloqué jusqu'à l'accord, contrôle d'identité, coursiers, experts, envoi des messages.
Avant l'ouverture : `docs/guide-du-fondateur.md`.
