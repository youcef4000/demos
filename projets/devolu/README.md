# Dévolu

Place de marché privée pour objets de luxe déjà portés, réservée à des membres choisis. Le site est dans `sites/devolu/` : statique, sans serveur.
Tout ce qu'un visiteur saisit reste dans son navigateur.

| Page | Pour qui |
|---|---|
| `index.html` | le public : la promesse, le dossier, les tiroirs, l'entrée |
| `candidature/` | la personne qui demande à entrer (code d'essai : `DV-ESSA`) |
| `app/` | le membre : accueil, cabinet, dépôt, offres, suivi, coffre, invitations, conciergerie, profil |
| `comite/` | la personne qui tient le cercle : candidatures, expertise, ventes, méthode |

## Où changer quoi

- **Tarifs, seuils, critères, documents par catégorie** : `sites/devolu/js/regles.js`, et nulle part ailleurs. Les pages les lisent.
- **Pièces, membres et candidatures d'exemple** : `js/donnees.js` (maisons inventées).
- **Couleurs et matières des trois ambiances** : le haut de `css/theme.css`.
- **Sceau, nom dessiné, cachets** : `js/sceau.js`.

## Vérifier

```bash
npm test
```

```bash
node outils/parcours.mjs
```

La première commande teste les règles. La seconde fait le tour complet dans un vrai navigateur (candidater, admettre, entrer, déposer, expertiser, acheter, négocier, inviter), en quatre formats. Elle demande Playwright.

## Ce qui n'existe pas encore

Comptes et serveur, paiement gardé en attente, contrôle d'identité, coursiers, experts, envoi des lettres et des alertes, alerte au vendeur quand on lève un voile, filigrane gravé dans le fichier de la photo (il est seulement posé par-dessus).
Avant l'ouverture : `docs/guide-du-fondateur.md`.
