# Chhal (شحال ؟)

L'application qui fait durer les dinars : « J'ai 2 000 DA, qu'est-ce que j'achète pour tenir 5 jours ? ». Prix du moment en Algérie, dépenses, promos vérifiées, kridi, calculs. Français et arabe, sans compte.

- Démonstration : https://demos.bornzstudio.com/chhal/ (tout marche dans le téléphone, sans serveur)
- Avec ce serveur : les prix partagés par wilaya, les promos près de chez soi, les commerçants vérifiés, la lecture des photos d'affiches

| Fichier | Rôle |
| --- | --- |
| `sites/chhal/data/prix.json` | Les prix relevés, avec leur source et leur date. **Écrit par le relevé, jamais à la main** |
| `sites/chhal/js/catalogue.js` | 85 produits, prix plafonnés par l'État, liste OAIC |
| `sites/chhal/js/recettes.js` | 45 repas algériens avec leurs quantités |
| `sites/chhal/js/planifier.js` | « J'ai 2 000 DA » : le menu et la liste, en vrais paquets |
| `sites/chhal/js/lire.js` | Lit « 2 kg batata 180 », « سونلغاز 3500 », les centimes, une publication entière |
| `sites/chhal/js/vues/` | Les écrans |
| `releve/` | Le relevé des directions du commerce de Tizi-Ouzou, Jijel et Mila |
| `serveur.mjs`, `commun.mjs`, `lecture.mjs`, `base.mjs` | Le serveur, les règles de partage, la lecture des photos, la base |
| `outils/pages.mjs`, `images.cjs`, `logo.mjs` | Écrivent la page publique, les icônes et le logo |
| `outils/parcours.cjs` | Parcourt toute l'application dans un vrai navigateur |

## Essayer

```bash
npm test
```

```bash
npm run prix
```

```bash
CHHAL_SECRET=$(openssl rand -hex 32) npm start
```

Puis ouvrir http://127.0.0.1:8798/. Le relevé a besoin de `pdftotext` (paquet `poppler-utils`).

## Les prix à jour

`.github/workflows/prix-chhal.yml` relève les prix deux fois par jour et publie s'ils ont changé. Le serveur fait la même chose de son côté. Un relevé sans date, de plus de 45 jours, ou un prix qui double d'un coup sont refusés. Si une source tombe, ses derniers prix restent, avec leur date. Pour ajouter une wilaya : une entrée dans `releve/sources.mjs` et un test.

## Installer sur un VPS

Depuis la racine du dépôt, en root :

```bash
bash projets/chhal/deploiement/installer.sh mon-domaine.com
```

Le script pose Docker si besoin et cohabite avec Hooked Academy si elle tourne sur la même machine. Ensuite :

- `chhal-gerer` : ce qui est partagé, wilaya par wilaya
- `chhal-gerer magasin "Supérette X" 43` : crée un commerçant vérifié et affiche son code une seule fois
- `chhal-gerer promos 43`, `chhal-gerer retirer <promo>`, `chhal-gerer fermer <commerçant>`

## Règles à garder

- Un prix partagé n'est montré que confirmé par trois téléphones, sur deux connexions au moins, en deux semaines. Un relevé officiel de la semaine passe avant.
- Une promo est jugée contre le prix du marché, même celle d'un commerçant qui paie.
- Les dépenses, le kridi et les projets ne quittent jamais le téléphone. Le serveur ne garde ni nom, ni numéro, ni adresse IP.
- Pas de collecte automatique sur Facebook (voir `docs/sources-et-droit.md`).
- Chaque chiffre montré a une source et une date, ou porte la mention « exemple ».

## Pas encore fait, ou pas vérifié

- Le serveur n'a jamais tourné sur un vrai VPS, et la lecture des photos n'a été essayée qu'avec une fausse réponse.
- Trois wilayas seulement publient des relevés récents. Ailleurs, l'application prend le milieu des trois.
- Les quantités des recettes et les apports sont des repères, pas un avis de nutrition.
- L'arabe a été écrit avec soin mais doit être relu par quelqu'un dont c'est la langue.
- Le nom n'a pas été cherché à l'INAPI, et aucun domaine n'est réservé.
