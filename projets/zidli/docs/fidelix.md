# Fidelix, vu de près, et ce que Zidli en fait

Visite de [fidelix.ma](https://fidelix.ma/) les 24 et 25 décembre 2026 : les 18 pages de son plan de site, plus la création de carte, la commande de plaque, la prise de rendez-vous, une page d'inscription client et deux pages de récompenses publiques.

**Ce que je n'ai pas vu :** l'intérieur du tableau de bord et l'intérieur d'une carte. La page de connexion est protégée contre les robots, je l'ai laissée. Je n'ai créé ni compte, ni carte, ni commande chez eux. Tout ce qui suit vient de leurs pages publiques.

Zidli reprend le principe, jamais leurs textes, leurs images ni leur dessin.

## Qui ils sont

Un service marocain, tenu par une seule personne à Casablanca, dont le premier commerce a été équipé le 18 juillet 2026 ([à propos](https://fidelix.ma/a-propos)). Le site affichait lors de la visite 150 commerces avec au moins un client, 4 572 cartes et environ 1 950 passages sur 30 jours.

Rapporté à chaque commerce, cela fait une trentaine de cartes et treize passages par mois. **C'est notre calcul, et c'est la leçon la plus utile de la visite :** ouvrir un compte est facile, faire vivre la carte ne l'est pas.

## Leur méthode, étape par étape

1. Le client scanne un QR code ou touche une plaque NFC sur le comptoir.
2. La carte entre dans Apple Wallet ou Google Wallet, sans application.
3. Le commerçant scanne la carte à chaque visite : tampons ou points.
4. La carte se met à jour seule et affiche un message sur l'écran verrouillé.
5. Le client choisit une récompense dans un menu à plusieurs niveaux.

**Le prix :** gratuit jusqu'à 30 clients, puis 397 MAD par mois et par point de vente. La [plaque NFC](https://fidelix.ma/plaque-nfc-maroc) coûte 150 MAD, 300 avec le logo.

**Ce qu'ils disent de leurs propres difficultés**, et c'est à leur honneur :
- Beaucoup de commerçants ouvrent un compte et ne commencent jamais, parce que le code reste dans l'écran.
- Les commerces qui ont une plaque ont tous des clients inscrits, contre un sur cinq environ sans plaque. Ils précisent qu'ils ne sont qu'une quinzaine, installés en personne : le chiffre mélange les deux effets.
- Le bon seuil est celui qu'un habitué atteint en cinq à huit semaines ([leur guide](https://fidelix.ma/guide)).

## Option par option

| Chez Fidelix | Dans Zidli avant | Dans Zidli maintenant |
| --- | --- | --- |
| Menu de récompenses à plusieurs niveaux | Un seul cadeau au bout | **Ajouté.** Jusqu'à cinq cadeaux, seul le prix du cadeau choisi est retiré |
| Cashback | Absent | **Ajouté.** Une cagnotte : pourcentage rendu, minimum pour l'utiliser |
| Carte sans données personnelles, simple code | Prénom et numéro obligatoires | **Ajouté.** Au choix : numéro, prénom, ou rien |
| Apple Wallet et Google Wallet | Absents | **Ajoutés sur le serveur.** S'ouvrent quand vos comptes Apple et Google sont branchés |
| Notifications sur l'écran verrouillé | Absentes | **Ajoutées.** Sans service payant, en plus des deux portefeuilles |
| Notification près du magasin | Absente | **Ajoutée** pour les cartes rangées dans les portefeuilles |
| Relances automatiques | Le commerçant devait écrire | **Ajoutées** pour ceux qui ont accepté : anniversaire, cadeau qui expire, case qui manque, absence |
| Comptoir sans réseau | Impossible | **Ajouté.** Le passage est gardé puis envoyé, sans doublon |
| Plaque NFC | Absente | **Ajoutée.** L'application écrit la puce depuis un téléphone Android compatible |
| Page publique de récompenses, annuaire | Absents | **Ajoutés.** Avec la distance, calculée dans le téléphone du visiteur |
| Reprise des cartes papier et des clients existants | Absente | **Ajoutée.** Report des cases, ou liste collée |
| Correction d'un solde | Absente | **Ajoutée.** Motif obligatoire, gardé dans la fiche |
| Employés et responsables | Vendeurs seulement | **Ajouté.** Un rôle de responsable |
| « Qui vous a servi ? » | Absent | **Ajouté**, au choix du magasin |
| Interface pour les sites de vente | Absente | **Ajoutée**, avec sa [documentation](https://demos.bornzstudio.com/zidli/developpeurs/) |
| Guide de démarrage | Absent | **Ajouté**, en dix gestes et trois langues |
| Parrainage, anniversaire, export, trois langues | Déjà là | Inchangé |

## Ce que nous avons poussé plus loin

- **Les trois gestes de départ.** Tant que le commerçant n'a pas pris sa carte, posé son code et validé un passage, le comptoir ne lui montre que cela. C'est la réponse directe à leur principal problème.
- **Un chevalet à imprimer.** Leur plaque se commande et se livre. Le nôtre sort de n'importe quelle imprimante, se plie et tient debout, le jour même.
- **Le code sait d'où il vient.** Table, vitrine, story, puce, site ou annuaire : le commerçant voit quel emplacement lui donne des cartes, et déplace le code en connaissance de cause.
- **Un cadeau trop loin se signale.** Si personne n'atteint le premier cadeau, l'application propose un seuil plus proche.
- **Une notification par semaine au plus**, en dehors des cadeaux qui arrivent. Leur plafond est de trois par jour.
- **Ce qui reste propre à Zidli :** le cadeau à offrir à un ami, les voisins qui s'envoient des clients, le cadeau de la deuxième visite. C'est là que viennent les nouveaux clients. Une carte de fidélité seule garde ceux qu'on a déjà.

## Ce que nous n'avons pas repris, et pourquoi

| Option | Raison |
| --- | --- |
| Bonus contre un avis Google | [Google interdit](https://support.google.com/contributionpolicy/answer/7400114) toute récompense en échange d'un avis. Zidli propose le lien à tous les habitués, sans cadeau |
| Campagnes par e-mail | Il faudrait demander une adresse de plus au client. À revoir pour l'Europe |
| Conseils « par IA » | Des règles simples suffisent : elles disent pourquoi, ne coûtent rien et ne se trompent pas de chiffre |
| Calculateur de gain, témoignages | Zidli n'a pas encore de clients. Le guide calcule ce que **coûte** un cadeau, pas ce qu'il rapporte |
| Une carte pour plusieurs adresses | Demande de revoir le moteur. À faire quand un premier commerçant à deux adresses le réclame |
| Dépenser sa cagnotte en ligne | Le contrôle se fait au comptoir, devant le client |
| Une page par métier | Utile pour Google plus tard, une fois le nom de domaine choisi |

## Le prix, comparé

Fidelix fait payer au **31e client inscrit**, donc avant que la carte ait prouvé quoi que ce soit. Zidli fait payer au **11e client amené** par un ami ou un voisin, et la carte reste gratuite sans limite. C'est plus facile à vendre, mais plus lent à encaisser : les cinq premiers magasins diront si c'est tenable.
