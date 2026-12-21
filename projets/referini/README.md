# Référini : le serveur

La démo en ligne (https://demos.bornzstudio.com/referini/) fonctionne sans serveur, avec des personnes d'exemple.
Ce dossier contient de quoi relier de **vraies** personnes : l'API, la base et les tests. **Il n'est déployé nulle part.**

- `serveur.mjs` : l'API (`/api/…`), et le site et l'application servis au même endroit
- `base.mjs` : la base SQLite et le chiffrement
- `test/` : 19 tests, `npm test`
- `docs/ETUDE-MARCHE.md` : le travail en Algérie, chiffres et sources
- `docs/PRODUIT.md` : le concept, le lancement, la liste avant ouverture

Le moteur qui trouve le contact en commun est `sites/referini/app/js/moteur.js` : l'application et le serveur utilisent le même fichier.

## Essayer sur son ordinateur

Il faut Node 22.13 ou plus récent. Aucune installation.

```bash
cd projets/referini && REFERINI_SECRET=$(openssl rand -hex 32) node serveur.mjs
```

Puis http://127.0.0.1:8790/app/. Le code de connexion s'affiche dans le terminal.

## Réglages (variables d'environnement)

| Variable | Rôle |
|---|---|
| `REFERINI_SECRET` | 32 caractères au moins. **À garder pour toujours, hors du dépôt** : s'il change, tous les liens et les numéros sont perdus. |
| `REFERINI_BASE` | chemin du fichier SQLite (`referini.db` par défaut) |
| `REFERINI_ADMIN` | clé du tableau de bord `/pilotage/` ; vide, il reste fermé |
| `OTP_WEBHOOK_URL`, `OTP_WEBHOOK_SECRET` | adresse qui envoie le code par SMS ou WhatsApp ; obligatoire si `NODE_ENV=production` |
| `PORT`, `HOTE` | `8790` et `127.0.0.1` par défaut |
| `PROXY=1` | derrière Caddy ou Nginx, pour lire la vraie adresse du visiteur |

En production, il faut du HTTPS devant : le sélecteur de contacts du téléphone ne s'ouvre pas sans lui.

## Ce que le serveur sait, et ce qu'il ne sait pas

- **Le nom de vos contacts** : jamais. « Karim voisin » s'affiche parce que votre téléphone le connaît.
- **Le numéro de vos contacts** : le téléphone envoie une empreinte (SHA-256), le serveur la transforme avec son secret (HMAC) avant de l'écrire. Pour être honnête : c'est une protection contre le vol de la base, pas de l'anonymat. Celui qui aurait à la fois la base **et** le secret pourrait retrouver les numéros en les essayant tous.
- **Le numéro d'un membre** : chiffré (AES-256-GCM). Il n'est donné qu'à une personne reliée, 40 par jour au plus, et pas si la personne préfère qu'on passe par le contact en commun.
- **Une personne hors de portée** : même réponse que si elle n'existait pas.

Les codes expirent en 10 minutes, après 5 essais, et 3 envois par heure au plus. Supprimer son compte efface tout.

## Limites connues

- Essai de charge avec 5 000 membres de 150 contacts : environ 0,15 s pour une recherche et 0,3 s pour l'accueil, sur une seule machine. Au-delà de quelques dizaines de milliers de membres, il faudra garder les résultats en mémoire ou changer de base.
- `node:sqlite` est encore signalé « expérimental » par Node 22.
- Pas de notification push ni de page publique d'opposition (l'API d'opposition existe).
