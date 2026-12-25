# Vendre Zidli

## En une phrase

> « Vos clients gardent votre carte dans leur téléphone et vous amènent leurs amis. Vous payez après dix clients amenés. »

En darija : « الزبون تاعك يجيبلك صاحبو، والهدية توصلهم في زوج. تخلّص غير كي يجوك عشرة. »

## Commencer par une rue, pas par une ville

Les voisins ne marchent que s'ils sont voisins. Choisissez **une rue de 15 à 20 magasins** et visez-en cinq qui ne se font pas concurrence : un coiffeur, un café, une boutique de vêtements, une pâtisserie, un magasin de jouets.

Par qui commencer ? Par ceux pour qui l'abonnement est vite remboursé. Avec 30 % de marge et des paniers supposés, à vérifier avec chaque commerçant :

| Magasin | Panier supposé | Passages à amener par mois |
| --- | --- | --- |
| Vêtements | 5 000 DA | 2 |
| Coiffeur, institut | 1 500 DA | 7 |
| Restaurant | 800 DA | 13 |
| Café | 300 DA | 33 |

Un café reste utile dans la rue, même en gratuit : il voit passer tout le monde et envoie des clients aux autres.

## Montrer sa propre carte au commerçant

Préparez le lien avant d'entrer. Il ouvre l'application avec son nom et ses couleurs, remplie de clients inventés :

```
https://demos.bornzstudio.com/zidli/app/?nom=Burger%20Rayan&metier=resto&pays=DZ&c1=d9261c&c2=fff1cf
```

- `metier` : cafe, resto, patisserie, coiffure, beaute, vetements, jouets, epicerie… (liste dans `sites/zidli/js/metiers.js`)
- `c1` et `c2` : les deux couleurs de son enseigne, sans le `#`
- `pays` : DZ, FR, US… et `l=ar` pour l'arabe

## Les trois minutes au comptoir

1. **Une question.** « Vos nouveaux clients, ils viennent comment ? » Il répond presque toujours : par quelqu'un.
2. **Le geste.** Donnez-lui votre téléphone avec sa carte. Validez un passage devant lui.
3. **L'offre.** « Je vous la pose maintenant. Vous ne payez rien avant dix clients amenés. »
4. **Le code, tout de suite.** Arrivez avec le chevalet déjà imprimé à son nom, et une puce NFC collée derrière. Posez-les avant de partir, là où ses clients attendent : la table, le miroir, la file.
5. **Sa propre carte.** Il la prend sur son téléphone, vous validez son premier passage. Les trois gestes de départ sont faits.

**Pourquoi l'installer vous-même.** Fidelix, au Maroc, écrit que la majorité des commerçants inscrits ne commencent jamais, parce que le code reste dans l'écran ([leur page](https://fidelix.ma/a-propos)). Une installation de dix minutes vaut mieux que dix relances.

**Le premier cadeau.** Un habitué doit l'atteindre en cinq à huit semaines. Calculez avec le commerçant ce que le cadeau lui coûte vraiment : le [guide](https://demos.bornzstudio.com/zidli/guide/) a un calculateur.

**Ses objections**

| Il dit | Vous répondez |
| --- | --- |
| « J'ai déjà une carte en carton. » | « Gardez-la. Celle-ci fait venir l'ami, le carton non. » |
| « J'ai peur pour les données de mes clients. » | « La carte peut ne rien demander du tout. Elle n'a alors qu'un code. » |
| « Et quand le réseau tombe ? » | « Le comptoir garde les passages et les envoie après. » |
| « Je vends aussi sur Internet. » | « Vos commandes remplissent la même carte. » |
| « Mes clients n'installent rien. » | « Il n'y a rien à installer. Regardez. » |
| « Je n'ai pas le temps. » | « Un scan, un bouton. Votre vendeur a son propre accès. » |
| « Ça va me coûter des cafés. » | « Vous choisissez le cadeau, et le merci part seulement si l'ami est venu. » |
| « Combien de clients ça va m'amener ? » | « Je ne sais pas encore. Comptons ensemble pendant un mois. » |

## Le message WhatsApp

> Salam [prénom], j'ai préparé la carte de [magasin] avec vos couleurs : [lien]. Vos clients la gardent dans leur téléphone et peuvent offrir un cadeau à un ami. C'est gratuit jusqu'à dix clients amenés. Je passe vous la montrer demain ?

> السلام عليكم [الاسم]، حضّرت بطاقة [المتجر] بألوانك: [الرابط]. يحتفظ بها زبائنك في هواتفهم ويهدون هدية لصديق. مجانية حتى عشرة زبائن. هل أمرّ غدًا لأريك إياها؟

Écrivez à des commerçants que vous allez voir, un par un. Un envoi en masse peut faire bloquer votre numéro.

## Les trente premiers jours

- **Avant tout.** Faire les vérifications de la liste plus bas.
- **Semaine 1.** Dix conversations sans rien vendre. Notez leurs mots.
- **Semaine 2.** Cinq magasins de la même rue, affiche posée, premier passage validé avec vous.
- **Semaine 3.** Repassez deux fois. Reliez-les entre voisins. Corrigez ce qui bloque.
- **Semaine 4.** Ouvrez la page Résultats avec chacun. Proposez Zidli Plus à ceux qui approchent dix.

**Trois chiffres à suivre par magasin :** cartes prises par jour, part des clients revenus une deuxième fois, clients amenés. Et un signal d'alarme : aucun cadeau remis après deux mois veut dire que le premier est trop loin.

**Quand s'arrêter pour réfléchir.** Si après quatre semaines aucun des cinq magasins n'a cinq clients amenés, ne cherchez pas un sixième magasin. Changez d'abord le cadeau, l'affiche ou la phrase dite au comptoir.

## À vendre en plus

Une plaque avec le logo du magasin et une puce NFC. Fidelix facture la sienne 150 MAD, 300 avec le logo ([leur page](https://fidelix.ma/plaque-nfc-maroc)). Demandez un prix à un imprimeur avant d'annoncer le vôtre. Le chevalet en papier reste gratuit.

## Encaisser

- **En espèces.** Fabriquez des codes et vendez-les : `zidli-gerer codes 10 mois "rue Didouche"`. Le commerçant tape le sien dans Magasin, Zidli Plus.
- **Edahabia et CIB.** Avec un compte Chargily.
- **Carte européenne ou américaine.** Avec Stripe, abonnement qui se renouvelle.

## À vérifier avant la première vente

- [ ] **Le nom.** Recherche de marque à l'INAPI (Algérie) et à l'INPI ou l'EUIPO (Europe). Nous ne l'avons pas faite.
- [ ] **Le domaine.** Le 24 décembre 2026, zidli.com et zidli.net étaient pris ; zidli.app, zidli.fr et zidli.dz semblaient libres.
- [ ] **Le décret 06-215.** Demander à la direction du commerce si la carte doit être déclarée, et par qui.
- [ ] **Les données.** Faire relire la page « Conditions et données », et voir les formalités auprès de l'autorité algérienne (ANPDP).
- [ ] **La facture.** Un statut qui permet d'encaisser un abonnement.
- [ ] **Apple Wallet et Google Wallet.** Ouvrir les deux comptes (voir le README), puis essayer une vraie carte sur un iPhone et sur un Android.
- [ ] **Une vraie notification** reçue sur un iPhone et sur un Android, téléphone verrouillé.
- [ ] **Un paiement réel** de bout en bout avec chaque moyen, puis son remboursement.
