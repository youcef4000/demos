# 05 — Guide d'utilisation

Ce guide explique, sans jargon technique, comment le cabinet et ses clients utilisent l'application chaque mois.
Il suit la démonstration : https://demos.bornzstudio.com/cabinet-expert-comptable/app/

## L'essentiel en 6 lignes

1. Le client dépose ses pièces (photo, scan ou PDF ; relevé de banque en Excel accepté) dans son espace.
2. Au cabinet, on **entre dans un dossier** : on ne voit plus que lui, et personne d'autre ne peut y travailler en même temps.
3. L'agent de lecture remplit une fiche pour chaque pièce ; le collaborateur dit si c'est un **achat, une charge ou un
   investissement**, vérifie et valide.
4. Les écritures (comptes à 6 chiffres) sont proposées ; le relevé bancaire est **rapproché** des factures ; tout est
   validé d'un clic, puis exporté vers PC Compta. Grand livre, balances et balance âgée se consultent à tout moment.
5. La G50 du mois se calcule toute seule ; l'associé la valide ; le cabinet la saisit sur Jibaya'tic ou la dépose.
6. Aucun message ne part chez le client sans un clic dans la **boîte d'envoi**.

## Se connecter

- Adresse : `https://<domaine du cabinet>/app/` (dans la démo : le lien ci-dessus).
- Saisir son e-mail et son mot de passe. Après 5 essais faux, le compte est bloqué 15 minutes.
- Mot de passe oublié : l'associé en donne un nouveau (menu **Comptes** → **Mot de passe**).
- Sur téléphone, le menu s'ouvre avec le bouton ☰ en haut à gauche ; les raccourcis sont en bas de l'écran.
- **Période de travail** (en haut à droite) : le mois que l'on traite. Par défaut, le mois précédent
  (le 10 novembre, on traite octobre).

## Travailler dans un dossier (un seul à la fois)

Version 1.1, à la demande du cabinet : on ne peut plus déposer une pièce dans le mauvais dossier.

1. Menu **Dossiers clients** (ou une ligne du tableau de bord) → **Ouvrir** sur le dossier voulu.
2. Le menu de gauche affiche **« Dossier ouvert »** et un bandeau bleu rappelle : « Vous travaillez dans … ».
   Pièces, Déposer, Écritures, Banque, Grand livre et balances, G50, Résultats et Messages ne montrent plus que ce dossier.
3. La pastille du bandeau contrôle en permanence l'équilibre : **« Débit = crédit »** en vert, ou l'écart en rouge.
4. **Quitter le dossier** (bandeau ou menu) le libère pour les collègues. Ouvrir un autre dossier quitte le premier.
5. Un dossier déjà ouvert par un collègue affiche **« Ouvert par … depuis … »** : on ne peut pas y entrer. Il se libère
   quand la personne en sort, ou après 30 minutes sans activité (réglable). L'**associé** peut **lever le verrou** et entrer.

Le client n'est pas concerné : il peut déposer ses pièces pendant que le cabinet travaille sur son dossier.

## Le mois type au cabinet

| Quand | Qui | Où | Quoi |
|---|---|---|---|
| Du 1er au 10 | Clients | Espace client → **Déposer** | Envoient factures, relevé bancaire, état de paie |
| Le 5 et le 12 (réglable) | Le serveur | **Boîte d'envoi** | Prépare des relances pour les dossiers incomplets (brouillons) |
| Chaque jour | Collaborateur | **Pièces** | Vérifie et valide les fiches lues par l'agent |
| Chaque jour | Collaborateur | **Écritures** | Valide les écritures proposées, télécharge l'Excel PC Compta |
| À réception du relevé | Collaborateur | **Banque** | Importe le relevé, rapproche chaque opération des factures, contrôle les soldes |
| Avant la G50, en fin de mois | Collaborateur, associé | **Grand livre et balances** | Balance équilibrée, comptes de tiers lettrés, balance âgée des clients |
| Vers le 15 | Collaborateur | **G50** | Prépare la G50 de chaque dossier |
| Vers le 16 | Associé | **G50** | Valide les G50 ; un message au client est préparé |
| Avant le 20 | Cabinet | Jibaya'tic ou guichet | Saisit ou dépose la G50, puis la marque « déposée » |
| Après validation du mois | Collaborateur | **Résultats** | Publie le résultat du mois au client |

## Pièces : vérifier ce que l'agent a lu

Le circuit d'une facture : **scan → lecture → catégorie → écritures proposées avec un bon libellé → validation →
TVA récupérée selon les règles**.

1. Dans le dossier ouvert, menu **Pièces** → filtre **À valider**.
2. Cliquer une pièce : l'image est à gauche, la fiche à droite.
3. **Facture d'achat : « Achat, charge ou investissement ? »** Cliquer la bonne case (ou **Accepter la proposition**,
   encadrée, avec sa raison) :
   - **Achat** : marchandises, matières premières, stockées ou revendues (comptes 60) ;
   - **Charge** : service ou frais consommé — loyer, entretien, téléphone… (61, 62) ;
   - **Investissement** : machine, véhicule, matériel, gros travaux (classe 2, fournisseur d'immobilisations 404000,
     TVA 445620). Un bien durable au-delà du seuil (30 000 DA l'unité par défaut) est proposé ici.
   Rien n'est coché d'avance : la fiche ne se valide pas sans ce choix.
4. Relire la fiche à côté de l'image. Les champs surlignés en orange sont ceux dont l'agent n'est pas sûr.
5. **TVA récupérable** (sous les totaux) : cochée si les règles du cabinet l'autorisent (NIF du fournisseur présent,
   facture à notre nom, pas d'espèces au-delà du seuil…). Décocher si elle ne l'est pas : elle s'ajoute alors au coût et
   ne compte pas dans la G50. **Revenir aux règles du cabinet** annule un choix manuel.
6. **Libellé des écritures** : « Fournisseur — chèque n° … » (ou espèces, virement) quand le mode figure sur la facture.
7. Regarder **Contrôles** en bas :
   - point rouge : erreur bloquante (« TTC imprimé ≠ HT + TVA + timbre », date dans le futur, compte de moins de 6 chiffres…) ;
   - point orange : alerte à lire — NIF absent, **nos informations** (NIF, raison sociale, RC, NIS, article) différentes de
     celles imprimées sur la facture du fournisseur, facture de plus d'un an ou hors du mois, timbre manquant… ;
   - « Contrôles passés » : tout est cohérent.
8. Cliquer **Valider la fiche**. Les écritures sont alors **proposées** (rien n'est encore en comptabilité).
9. Pièce illisible ou hors sujet : **Rejeter** avec un motif.

Achat ou vente est décidé tout seul : si l'émetteur porte le NIF du client du cabinet, c'est une vente. Une vente
s'écrit **411000 au débit d'abord, puis 70x000, puis 445700** (comptes propres au dossier s'il en a).

**Relevé bancaire scanné** : la fiche montre chaque opération lue (date, libellé, débit, crédit) et les soldes ;
corriger, ajouter ou supprimer une ligne, vérifier « Soldes cohérents », puis **Valider le relevé et rapprocher** :
l'écran Banque s'ouvre. Un relevé reçu en **Excel ou CSV** n'a rien à lire : bouton **Importer ce relevé dans Banque**.

## Écritures et export vers PC Compta

1. Dans le dossier ouvert, menu **Écritures**. Les onglets AC, VT, BQ, CA, PA filtrent par journal.
2. Les écritures marquées **« compte proposé par l'agent »** demandent un coup d'œil : la raison est écrite en violet.
3. **Corriger** si besoin : comptes de 6 chiffres au moins ; une écriture dont les débits ne sont pas égaux aux crédits
   est refusée.
4. Cocher et cliquer **Valider la sélection**.
5. Cliquer **Télécharger l'Excel PC Compta**, puis dans PC Compta : importer ce fichier dans les journaux, comme d'habitude.
   Les écritures passent « exportées » et ne peuvent plus être modifiées ici (une correction se fait alors dans PC Compta).
6. **État des achats du mois** : un Excel avec chaque facture d'achat, son NIF, son HT, sa TVA et son TTC.

## Banque et rapprochement

Les règlements par chèque, virement ou carte ne sont plus passés avec la facture : ils viennent du **relevé**, en
rapprochement avec les factures déjà comptabilisées (achats, charges, investissements, ventes). Les espèces restent
passées en caisse avec la facture.

1. Dans le dossier ouvert, menu **Banque**.
2. **Relevé Excel ou CSV** (export de la banque) : **Lire le fichier**. L'aperçu donne le nombre d'opérations, les
   totaux et le contrôle « solde initial + crédits − débits = solde final ». Vérifier le mois, puis **Enregistrer et
   rapprocher**. Aucun agent IA n'est utilisé. Un relevé déposé en Excel par le client apparaît dans « à importer ».
3. **Relevé scanné** : il se dépose comme une pièce, se relit dans **Pièces**, puis arrive ici.
4. Pour chaque opération, l'application propose :
   - une **facture** restée ouverte (même montant ; n° de chèque ou nom du tiers dans le libellé) → compte 401000, 404000
     ou 411000, écriture lettrée avec la facture ;
   - une **règle** (frais bancaires 627000, salaires 421000, CNAS 431000, paiement G50, versement d'espèces 530000) ;
   - sinon le **compte d'attente 471000** : décochée, à classer (exemple : prélèvement d'assurance → 616000).
5. Changer la facture dans la liste, le compte ou le libellé si besoin, cocher, puis **Passer la sélection**.
6. Le relevé est « entièrement rapproché » quand toutes les lignes sont passées ; le compte 512000 de la comptabilité
   est comparé au solde final du relevé à la même date. **Soldes du relevé** permet de les saisir ou de les corriger.

La liste « Factures en attente de règlement » montre ce qui reste à payer ou à encaisser.

## Grand livre et balances

Dans le dossier ouvert, menu **Grand livre, balances** (écritures validées, du 1er janvier à aujourd'hui par défaut ;
changer les dates puis **Afficher**) :

- **Balance générale** : chaque compte (débit, crédit, solde), totaux par classe, « Équilibrée » ou non. Un clic sur
  un compte ouvre son grand livre.
- **Grand livre** : saisir un compte ou son début (401, 512000…).
- **Auxiliaires** : fournisseurs ou clients, tiers par tiers, avec les lignes **lettrées** (facture et règlement soldés)
  ou **ouvertes**.
- **Balance âgée** : ce que doit chaque client (ou chaque fournisseur) par ancienneté : non échu, 0 à 30 jours,
  31 à 60, 61 à 90, plus de 90 ; délai de paiement réglable.
- **Équilibre débit / crédit** : totaux, contrôle par journal, écritures déséquilibrées s'il y en a.

Bouton **Excel** : chaque état se télécharge.

## G50 du mois

1. Menu **G50** : la liste des dossiers avec l'état de chaque G50.
2. Cliquer un dossier (on entre dans ce dossier) → **Préparer la G50**. Le calcul prend les pièces **validées** :
   TVA collectée par taux, TVA déductible (biens et services, immobilisations), précompte (crédit du mois précédent),
   IRG salaires (lu sur l'état de paie), droit de timbre des ventes en espèces.
3. Lire les **alertes** (état de paie manquant, prestations pas encore encaissées…).
4. Si besoin, **Corrections du cabinet** : forcer le précompte ou l'IRG, ajouter une ligne (par exemple un acompte IBS).
5. **L'associé** clique **Valider la G50**. Un message au client (montant et date limite) arrive dans la boîte d'envoi.
6. Saisir les montants sur Jibaya'tic ou sur le formulaire papier, à partir de l'écran, de l'**Excel** ou de l'**impression**.
7. Cliquer **Marquer déposée et payée** et noter la référence (accusé, quittance).

L'application ne transmet rien à la DGI : c'est voulu (pas d'interface officielle vérifiée).

## Boîte d'envoi : rien ne part sans vous

Tous les messages aux clients y attendent : relances de pièces, montant de la G50, résultat du mois.

- **Modifier** : changer l'objet, le texte ou l'adresse.
- **Valider et envoyer l'e-mail** : l'e-mail part de la boîte du cabinet.
- **Valider et ouvrir WhatsApp** : WhatsApp s'ouvre avec le message prérempli ; c'est vous qui appuyez sur Envoyer.
- **Écarter** : le brouillon est abandonné.

Les messages envoyés sont copiés dans **Messages**, que le client voit dans son espace.

## Relances de pièces

Menu **Relances** : pour chaque dossier, les pièces attendues ce mois (✓ reçue, ✗ manquante, « néant »).
**Préparer les relances** crée un brouillon par dossier incomplet (1er rappel par e-mail, puis rappel WhatsApp).
Un client qui n'a pas de ventes ce mois peut cliquer **Néant ce mois** dans son espace : la pièce n'est plus réclamée.

## Résultats du mois

Menu **Résultats** → dossier : chiffre d'affaires, achats, services, personnel, impôts et résultat, mois par mois, et le
cumul de l'exercice. Le client ne voit un mois qu'après **Publier au client**. C'est un résultat de gestion (sans
inventaire ni amortissements) ; le bilan annuel reste fait dans PC Compta.

## Échéancier

Menu **Échéancier** : chaque échéance du mois par dossier (G50, acomptes IBS, liasse, CNAS, DAS, CASNOS).
Les G50 se suivent seules ; les autres se cochent **Fait**. « À confirmer » signale une date à vérifier auprès de
l'organisme. Une échéance un vendredi ou un samedi est signalée.

## Ce que fait le client

Son espace (sur téléphone le plus souvent) :

- **Accueil** : ce qu'il reste à envoyer, la G50 à payer et sa date limite, le dernier résultat, les échéances.
- **Déposer** : choisir le mois et le type, prendre la photo ou joindre le PDF, envoyer. Le relevé de banque peut
  être envoyé tel que la banque le fournit en Excel (.xlsx) ou CSV.
- **Mes pièces** : l'état de chaque pièce (lue, validée, comptabilisée, rejetée avec le motif).
- **Mes G50**, **Mes résultats**, **Messages**.

## Réglages (associé)

Menu **Paramètres**, onglet par onglet, puis **Enregistrer** (ou **Remettre les valeurs par défaut**) :

| Onglet | Ce qu'on y change |
|---|---|
| Textes du site | Tous les textes du site public (titre, services, méthode, engagements, contact) |
| Coordonnées | Nom du cabinet, adresse, téléphone, e-mail, horaires, n° d'inscription, signature des messages |
| Modèles de relance | Les textes des e-mails et messages WhatsApp ; variables comme `{{contact}}`, `{{mois}}`, `{{liste_pieces}}`, `{{montant}}` |
| Échéancier | Les dates (jour, mois), les organismes, les dossiers concernés, la note « à confirmer » |
| Pièces à demander | La liste des pièces réclamées chaque mois et à qui |
| Schémas comptables | Le compte par nature, les comptes de TVA, de tiers, de trésorerie, de paie, les mots-clés des frais et des investissements (6 chiffres au moins) |
| Export PC Compta | Les colonnes du fichier, leur ordre, les codes des journaux, le format des dates |
| Relances automatiques | Les jours du mois où les brouillons sont préparés |
| TVA récupérable | Les règles qui rendent la TVA d'un achat non récupérable, leurs seuils, « vérifiée » ou « à confirmer » |
| Seuil d'investissement | La valeur unitaire au-delà de laquelle un bien durable est proposé en investissement |
| Libellés des écritures | Le format du libellé des achats et des ventes, avec un exemple |
| Règles du relevé | Mots-clés du relevé → compte proposé (frais, salaires, CNAS, G50, espèces…) |
| Verrou des dossiers | Le délai d'inactivité après lequel un dossier se libère |

Comptes propres à un dossier (compte client 411100, deuxième banque 512100, comptes de ventes…) : menu **Dossiers
clients** → ouvrir le dossier → **Modifier le dossier**, rubrique « Comptes propres au dossier ».

Menu **Agents IA** : ce que fait chaque agent, son texte de consigne, ses chiffres, l'interrupteur actif / inactif.
Menu **Comptes** : créer un compte (associé, collaborateur, client), changer un mot de passe, désactiver un accès.
Menu **Journal** : qui a fait quoi et quand. Menu **Demandes du site** : les messages du formulaire de contact.

## La démonstration

- Données **fictives**, figée au mardi 10/11/2026 ; tout ce que vous faites reste dans votre navigateur.
- **Réinitialiser la démo** (bandeau du haut) remet tout à zéro.
- Dans **Déposer**, des « pièces d'exemple » imitent une photo envoyée par le client : l'agent simulé les lit.
  Un vrai fichier se dépose aussi, mais l'agent simulé ne le lit pas (la fiche se remplit à la main).
- Aucun e-mail ni message WhatsApp n'est réellement envoyé.
- Dans **Banque** du dossier Atlas : **Importer le relevé d'exemple** (relevé d'octobre au format Excel) ou le
  **télécharger** pour l'importer soi-même.
- Le verrou se voit entre deux onglets du même navigateur (une personne par onglet) ; dans la démo, le dossier
  Numidia est déjà ouvert par Lina Touati.
