# Filmini (فيلميني)

Une photo de produit et une phrase deviennent des images de catalogue et des vidéos de 5 à 30 secondes. Vraies images, jamais de 3D, jamais d'avatar ni de visage.

- `sites/filmini/` : vitrine, studio, carnet de prompts, gestion. Publié en démonstration ; la génération demande le serveur.
- `projets/filmini/` : le serveur. Node 22.13 ou plus, aucune dépendance. `ffmpeg` sert à contrôler les vidéos.

## Essayer sur son ordinateur

```bash
cd projets/filmini && FILMINI_SECRET=$(openssl rand -hex 32) FILMINI_ADMINS=moi@exemple.dz OPENROUTER_CLE=… node serveur.mjs
```

http://127.0.0.1:8795/ : sans clé Resend, le code de connexion s'affiche dans le terminal. Tests : `npm test` (aucune requête ne sort).

## Installer

`bash projets/filmini/deploiement/installer.sh mon-domaine.com` sur un VPS Ubuntu ou Debian. Le script demande les clés et les range dans `/opt/filmini/filmini.env`.
Il faut un compte OpenRouter avec des crédits (5,5 % de frais à l'achat par carte). Un compte fal.ai peut servir de secours. Pour vendre : un compte Resend avec un domaine vérifié et un compte Chargily pour encaisser en dinars. Stripe est facultatif.

**Essai privé.** Sans clé Resend, seules les adresses d'administration peuvent entrer, avec 2 000 crédits (environ 10 $ de fournisseur). Le code de connexion se lit sur le serveur avec la commande `filmini-code`. Ajouter la clé dans `filmini.env` ouvre le site à tout le monde.

**Sur le VPS de Hooked Academy**, le dépôt est déjà là : `bash /opt/hooked/demos/projets/filmini/deploiement/installer.sh filmini.mon-domaine.com`. Le script ajoute Filmini au Caddy existant, vérifie le réglage avant de l'appliquer et remet l'ancien si Caddy le refuse. La même commande met Filmini à jour.

## Les modèles (`modeles.mjs`)

| Niveau | Chez OpenRouter | Coût, frais compris | Secours chez fal.ai | Vendu |
| --- | --- | --- | --- | --- |
| Image Éclair, 2K | meta/muse-image-2 | 0,011 $ | meta/muse-image-2/edit | 4 crédits |
| Image Pro, 2K | google/gemini-nano-banana-3 | environ 0,057 $ | google/nano-banana-3/edit | 14 crédits |
| Vidéo Rapide, 480p, 15 s au plus | alibaba/wan-3.0 | 0,053 $ la seconde | minimax/h3-max | 10 crédits la seconde |
| Vidéo Pro, 720p | meta/muse-video-2 | 0,084 $ la seconde | meta/muse-video-2 | 16 crédits la seconde |
| Vidéo Cinéma, 720p | bytedance/seedance-2.6-flash | 0,107 $ la seconde | bytedance/seedance-2.6/flash | 40 crédits la seconde |

Tarifs du 24 décembre 2026, plus environ 0,003 $ de contrôle par création. `test/marge.test.mjs` échoue si un pack laisse moins d'un tiers du prix, secours compris.
Le taux du dollar est `TAUX` dans `sites/filmini/js/marque.js`. Le coût noté dans la gestion est celui de la facture d'OpenRouter.

**En cas de panne** (`atelier.mjs`) : clé refusée ou solde vide, le secours prend la suite et l'équipe reçoit un e-mail ; panne passagère, deux essais puis le secours ; modèle retiré, le secours. Sans secours, les demandes attendent, puis les crédits sont rendus.

**Nouveaux modèles** (`veille.mjs`) : la liste publique d'OpenRouter est relue chaque jour. Un nouveau modèle, un tarif changé ou un modèle retiré donne un e-mail.
Dans la gestion, « Essayer » le lance sur une photo de produit à côté du modèle actuel. « Mettre en service » n'apparaît que si le modèle tient tous les formats et toutes les durées du niveau,
montre un produit ressemblant à 7/10 au moins, sans visage, et laisse un tiers du prix. Un clic remet le modèle d'origine. Rien ne change sans l'équipe.

**Ajouter un fournisseur** : une classe avec `envoyer`, `nouvelles`, `prendre` et `penser` (`openrouter.mjs` sert d'exemple), une voie dans `modeles.mjs`, une ligne dans `serveur.mjs`.

**Avant de vendre** : les conditions d'OpenRouter interdisent de revendre l'accès aux modèles et de monter un service concurrent. Filmini vend des images et des vidéos finies, pas un accès ; demander une confirmation écrite à OpenRouter.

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
