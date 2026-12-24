# Filmini (فيلميني)

Une photo de produit et une phrase deviennent des images de catalogue et des vidéos de 5 à 30 secondes. Vraies images, jamais de 3D, jamais d'avatar ni de visage.

- `sites/filmini/` : vitrine, studio, carnet de prompts, gestion. Publié en démonstration ; la génération demande le serveur.
- `projets/filmini/` : le serveur. Node 22.13 ou plus, aucune dépendance. `ffmpeg` sert à contrôler les vidéos.

## Essayer sur son ordinateur

```bash
cd projets/filmini && FILMINI_SECRET=$(openssl rand -hex 32) FILMINI_ADMINS=moi@exemple.dz FAL_CLE=… node serveur.mjs
```

http://127.0.0.1:8795/ : sans clé Resend, le code de connexion s'affiche dans le terminal. Tests : `npm test` (aucune requête ne sort).

## Installer

`bash projets/filmini/deploiement/installer.sh mon-domaine.com` sur un VPS Ubuntu ou Debian. Le script demande les clés et les range dans `/opt/filmini/filmini.env`.
Il faut un compte fal.ai avec du solde. Pour vendre : un compte Resend avec un domaine vérifié et un compte Chargily pour encaisser en dinars. Stripe est facultatif.

**Essai privé.** Sans clé Resend, seules les adresses d'administration peuvent entrer, avec 2 000 crédits (environ 10 $ de fournisseur). Le code de connexion se lit sur le serveur avec la commande `filmini-code`. Ajouter la clé dans `filmini.env` ouvre le site à tout le monde.

**Sur le VPS de Hooked Academy**, le dépôt est déjà là : `bash /opt/hooked/demos/projets/filmini/deploiement/installer.sh filmini.mon-domaine.com`. Le script ajoute Filmini au Caddy existant, vérifie le réglage avant de l'appliquer et remet l'ancien si Caddy le refuse. La même commande met Filmini à jour.

## Les modèles (`modeles.mjs`)

| Niveau | Modèle | Coût fournisseur | Vendu |
| --- | --- | --- | --- |
| Image Éclair | meta/muse-image-2/edit | 0,01 $ | 4 crédits |
| Image Pro | google/nano-banana-3/edit, 2K | environ 0,065 $ | 14 crédits |
| Vidéo Rapide | minimax/h3-max, 480p, 15 s au plus | 0,05 $ la seconde | 10 crédits la seconde |
| Vidéo Pro | meta/muse-video-2, 720p | 0,08 $ la seconde | 16 crédits la seconde |
| Vidéo Cinéma | bytedance/seedance-2.6/flash, 720p | 0,203 $ la seconde | 40 crédits la seconde |

Tarifs fal.ai du 24 décembre 2026, plus environ 0,002 $ de contrôle par création. `test/marge.test.mjs` échoue si un pack laisse moins d'un tiers du prix,
au taux de 250 DA pour un dollar : mettre ce taux à jour dans le test et dans `sites/filmini/js/gestion.js`.
La gestion montre, pour chaque modèle, la ressemblance moyenne, les crédits rendus et le coût : c'est là qu'on décide d'en changer.

## Ce qui protège le produit

1. La fiche produit, lue sur les photos, relue par le client, accompagne chaque demande.
2. `sites/filmini/js/recettes.js` écrit le prompt : règle de fidélité, plans minutés, interdiction des personnes. `demandeUnePersonne` refuse les demandes d'avatar avant le débit.
3. Le contrôle compare le résultat à la photo (quatre instants pour une vidéo). En dessous de 5/10, une image est refaite une fois, puis les crédits sont rendus. Un visage n'est jamais montré.

## Mettre à son nom

`sites/filmini/js/marque.js` (nom, nom arabe, WhatsApp, packs, crédits offerts), `js/ambiance.js` (teintes du fond), `css/theme.css` (verre, polices), `img/logo.svg`, `img/icone.svg` et les PNG. Le serveur remplace le nom dans toutes les pages.
Les trois points du logo disent le métier : carré (la photo), rond (l'objectif), triangle (la lecture). Le nom n'a pas fait l'objet d'une recherche de marque déposée.
`outils/paquet.sh` prépare l'archive à remettre. Compléter l'identité de l'exploitant dans `sites/filmini/mentions/`.

## Exemples de l'accueil

En attendant de vraies générations, le site montre de vraies photos et vidéos libres de droits, et le dit. Liste et licence : `PHOTOS.md`.

`outils/exemples.mjs` les crée avec les vrais modèles et des produits inventés, avec un plafond de dépense. Rien d'autre ne va dans `js/exemples.js` : une liste vide vaut mieux qu'un faux.
