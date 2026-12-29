# Dévolu

Vente de pièces de luxe d'occasion entre membres. Le site est dans `sites/devolu/` : statique, sans serveur. Tout ce qu'un visiteur saisit reste dans son navigateur.

| Page | Pour qui |
|---|---|
| `index.html`, `piece/` | le public : les pièces ouvertes à tous, avec leur prix, comment ça marche, le calcul de la commission |
| `invitation/` | la personne invitée. Sans code, rien à remplir. Codes d'essai : `DV-ADAM` (compte préparé par le propriétaire), `DV-ESSA` (lien d'un membre) |
| `candidature/` | ancienne adresse, renvoie vers `invitation/` |
| `app/` | le membre : accueil, catalogue, vendre, ventes, achats, favoris, messages, compte |
| `comite/` | le propriétaire : personnes à valider, invitations, pièces à vérifier, ventes en cours |

Le thème : un mur d'or qui scintille, et le bleu roi. L'or est le dégradé choisi par le propriétaire, de `#8A6A3A` (en haut) à `#EBCB7A` (en bas), avec le milieu chaud `#BD8C48` relevé sur son image de référence (`--bronze`, `--laiton`, `--metal`, `--degrade` dans `css/style.css`). Il fait le fond de toutes les pages (`js/fond.js` : lumière en biais et paillettes qui s'allument au mouvement), les plaques et les grands titres sur fond bleu. Le bleu roi `#0A1B5E` écrit, encadre et porte les gestes : barre du haut, menu, boutons, sections foncées poudrées d'or.
Chaque pièce est posée sur une plaque verticale : la maison en haut, dans le bronze ; le nom et le prix en bas, dans l'or. Bijoux et céramiques vont sur une plaque bleue (`fond: 2` dans `js/donnees.js`). Le tableau de bord suit la même idée : une plaque par chose à faire.
À ne pas refaire : panneaux ou fonds crème, blancs ou ivoire (« on dirait du lait »), ruban de métal liquide, plis, rose, étoiles à quatre branches. L'icône est un D bleu roi gravé dans ce dégradé (`outils/icones.mjs`). Une seule lettre, nette (Hanken Grotesk). Le site s'adresse autant aux hommes qu'aux femmes.
Pourquoi ces choix : `docs/etude-luxe.md`.

## Entrer : sur invitation seulement

Il n'y a pas d'inscription libre, et un test le vérifie. Deux portes :

1. **Le propriétaire crée un compte** dans le bureau, onglet « Invitations » : prénom, nom, téléphone, adresse électronique. La personne reçoit un code à son nom, qui sert une fois et expire après 30 jours.
2. **Un membre envoie son lien personnel** (trois par an). La personne remplit une demande, le propriétaire la valide ou la refuse. Il peut aussi bloquer un lien avant qu'il serve.

## Où changer quoi

- **Tarifs, seuils, critères, papiers par catégorie** : `js/regles.js`, et nulle part ailleurs.
- **Pièces, membres et demandes d'exemple** : `js/donnees.js` (maisons inventées ; le deuxième champ vaut 1 pour un fond clair, 2 pour un fond foncé ; `MOTS`, `ARRIVEES` et `PUBLIQUES` choisissent les pièces montrées à tous).
- **Couleurs, verre et caractères** : le haut de `css/style.css`. Le fond est dans `js/fond.js` et prend les mêmes couleurs.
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
