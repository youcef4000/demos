# Zidli

« Un client en amène un autre. » Une application pour les commerçants et une carte sans installation pour leurs clients.

- **Le site, l'application et la carte :** `sites/zidli/` (démonstration sur https://demos.bornzstudio.com/zidli/, tout reste dans le navigateur)
- **Le serveur :** ce dossier. Node 22.13 ou plus récent, aucune dépendance, une base SQLite.
- **Pourquoi ce produit :** [docs/etude-de-marche.md](docs/etude-de-marche.md)
- **Comment le vendre :** [docs/vendre.md](docs/vendre.md)

## Comment c'est fait

Le moteur est écrit une seule fois, dans `sites/zidli/js/`. En démonstration, la page l'appelle avec un rangement dans le navigateur (`depot.js`). Installé, le serveur appelle le même code avec SQLite (`base.mjs`). Les tests passent les deux.

| Fichier | Rôle |
| --- | --- |
| `sites/zidli/js/moteur.js` | Toutes les règles : passages, cadeaux, amis, voisins, absents, résultats |
| `sites/zidli/js/actions.js` | Ce que chacun a le droit de demander : client, vendeur, patron |
| `sites/zidli/js/metiers.js` | Les 14 métiers : cadeaux, couleurs et écriture de départ |
| `sites/zidli/js/offres.js` | **Les prix, à un seul endroit** |
| `sites/zidli/js/mots-*.js` | Les textes en français, arabe et anglais |
| `sites/zidli/js/theme.js` | Les couleurs, le store et le logo de chaque magasin |
| `serveur.mjs` | Comptes, sessions, paiements, fichiers |
| `codes.mjs` | Codes d'activation vendus en espèces |

## Essayer

```bash
npm test
```

```bash
ZIDLI_SECRET=$(openssl rand -hex 32) npm start
```

Puis ouvrir http://127.0.0.1:8797/. Sans clé Resend, le code de connexion s'affiche dans le terminal.

## Installer sur un VPS

Depuis la racine du dépôt, en root :

```bash
bash projets/zidli/deploiement/installer.sh mon-domaine.com
```

Le script pose Docker si besoin, demande les clés, et cohabite avec Hooked Academy si elle tourne sur la même machine. Sans clé Resend, le site s'ouvre en essai privé pour l'adresse d'administration. On peut le relancer pour mettre à jour.

- `zidli-gerer` : les magasins et les ventes
- `zidli-gerer codes 10 mois "note"` : dix codes à vendre (affichés une seule fois)
- `zidli-gerer offrir cafe-du-port 30` : trente jours offerts
- `zidli-gerer effacer nom@exemple.fr` : efface un compte et ses clients

Une copie de la base est faite chaque jour, sept jours glissants, sur la même machine. Pour survivre à une panne du VPS, il faut aussi la copier ailleurs.

## Règles à garder

- Jamais de jeu ni de tirage au sort, jamais de cadeau contre un avis.
- Une promesse faite à un client reste due, même si le magasin ne paie plus.
- Un voisin ne voit jamais les clients d'un autre. Un vendeur ne voit ni les numéros ni les chiffres.
- Les résultats comptent les passages validés, sans prétendre savoir qui serait venu de toute façon.
- `exemple.js` ne fabrique que des gens inventés, et l'écran le dit.

## Pas encore fait, ou pas vérifié

- Aucun paiement réel, aucun e-mail réel et aucune installation sur un vrai VPS n'ont été essayés. Les tests utilisent une fausse banque.
- Le comptoir a besoin d'une connexion.
- Pas de notification sur le téléphone, ni de carte dans Apple Wallet ou Google Wallet.
- L'arabe a été écrit avec soin mais doit être relu par quelqu'un dont c'est la langue.
