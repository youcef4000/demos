# Référini : le concept, optimisé

**En une phrase.** Quelqu'un que vous connaissez le connaît déjà.

« Référini », c'est « réfère-moi » : parle de moi à quelqu'un que tu connais. Le logo le montre : les deux « i » sont deux personnes, le point au-dessus du « n » est leur contact en commun.

## Ce qui a changé par rapport à l'idée de départ

| Idée de départ | Dans l'application | Pourquoi |
|---|---|---|
| Partager tout son répertoire, comme Truecaller | Chacun choisit ses contacts, les noms restent dans le téléphone | Loi 18-07, règles Google, et surtout la confiance |
| Voir le contact en commun | Voir le contact **et ce qu'il en dit** | Avoir un numéro n'est pas connaître quelqu'un. Le fil reste en pointillé tant que le contact n'a rien dit |
| Chercher quelqu'un | Chercher, **ou publier une demande** qui passe de contact en contact | Quand personne n'est disponible, la demande continue de circuler |
| Des gens disponibles | Une disponibilité qui expire après 7 jours | Un annuaire meurt quand la moitié des fiches sont fausses |
| Réservé aux inscrits | Une carte qui s'envoie par WhatsApp et que chacun peut recommander | L'application sert dès le premier jour, même sans réseau |

## Le récurrent

Un plombier, on en cherche un par an. Trois choses font revenir :

1. **Mon équipe.** Le ménage chaque semaine, le climatiseur chaque année : le travail est noté, le rappel arrive, le message est écrit.
2. **Les demandes reçues.** Un travailleur ouvre l'application pour voir qui cherche autour de lui, et confirme sa disponibilité chaque semaine.
3. **« On vous demande votre avis ».** Chaque question ramène un contact dans l'application, et chaque réponse rend le réseau plus utile.

Le chiffre à suivre : **la part des recherches qui trouvent quelqu'un par un contact en commun.** Puis la part de gens qui refont travailler une personne.

## Le lancement : une commune, pas un pays

Le calcul est dans le tableau de bord (`/referini/pilotage/`). Dans une zone de 100 000 adultes, avec 100 contacts ajoutés par personne, il faut environ **17 travailleurs inscrits par métier** pour que 8 recherches sur 10 aboutissent. Avec 50 contacts par personne, il en faut environ 65. Deux leçons :

- Le nombre de contacts compte au carré : aider chacun à en ajouter 100 vaut mieux que doubler les inscriptions.
- Dix métiers dans une commune valent mieux qu'un métier dans dix wilayas.

Ce calcul suppose des répertoires tirés au hasard. Il donne un ordre de grandeur ; seul un essai sur place donnera le vrai seuil.

**Ordre conseillé**

1. 20 entretiens, puis une commune et dix métiers (plombier, électricien, ménage, maçon, peintre, climatisation, garde d'enfants, serveur, manœuvre, chauffeur).
2. Les travailleurs d'abord : quincailleries, chantiers, cafés où se retrouvent les ouvriers. La carte WhatsApp leur sert tout de suite.
3. Ensuite ceux qui recrutent, quand les dix métiers dépassent le seuil.
4. Une deuxième commune seulement quand 60 % des recherches aboutissent dans la première.

## L'argent : des pistes à tester, pas des chiffres

La règle fixe : **gratuit pour toujours pour ceux qui cherchent du travail**, et gratuit pour un particulier.

- **Entreprises qui embauchent souvent** (restauration, promotion immobilière, nettoyage) : un abonnement pour gérer plusieurs équipes, des demandes multiples et l'historique.
- **Quincailleries et marques** : une présence auprès des artisans de leur zone, sans jamais vendre de données ni remonter quelqu'un dans une recherche.

Encaissement possible par CIB et Edahabia avec Chargily. Aucun prix n'est proposé ici : il se fixe après les entretiens.

## Avant d'ouvrir au public

- [ ] Avis d'un avocat algérien sur la loi 04-19 (placement) et la loi 18-07 (données)
- [ ] Déclaration à l'ANPDP, délégué à la protection des données, choix du pays d'hébergement
- [ ] Recherche et dépôt de la marque à l'INAPI
- [ ] Nom de domaine
- [ ] Fournisseur de SMS ou WhatsApp pour le code de connexion
- [ ] Serveur en ligne (voir `../README.md`), sauvegardes chiffrées, essai de restauration
- [ ] Page publique d'opposition pour les personnes non inscrites (l'API existe : `POST /api/opposition`)
- [ ] Quelqu'un pour lire les signalements : trois signalements retirent une fiche, un humain doit trancher
- [ ] Relecture de l'arabe par une personne dont c'est la langue

## Les risques

| Risque | Ce qui est déjà fait | Ce qui reste |
|---|---|---|
| Pas assez de monde au départ | Cartes WhatsApp, lancement par commune | Travail de terrain |
| Quelqu'un ajoute le numéro d'une personne qu'il ne connaît pas pour atteindre ses contacts | 3 000 contacts au plus, 40 numéros demandés par jour, « passer d'abord par mon contact » | Surveiller, et peut-être n'accepter que les contacts réciproques |
| Fausses recommandations | L'avis vient d'un contact à vous, avec son nom | Détecter les groupes qui se recommandent entre eux |
| Harcèlement, surtout envers les femmes | Visibilité réglable, numéro caché, signalement | Modération réactive, écoute des utilisatrices |
