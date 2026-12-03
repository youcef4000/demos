# 02 — Analyse des besoins

Sources : [mémo 01](01_transcriptions/memo-01.md) (02:05) et [mémo 02](01_transcriptions/memo-02.md) (00:52), transcrits
le 10/11/2026 ; brief du prestataire (site public, application à trois rôles, agents IA). Les renvois `M1 01:45` se
lisent « mémo 01, à 01:45 ».

## 1. Profil du cabinet — uniquement ce qui est dit

| Élément | Ce que disent les mémos | Source |
|---|---|---|
| Activité | Cabinet d'expert-comptable en Algérie | Brief |
| Référentiel comptable | **SCF**, « selon le code comptable algérien » | M1 00:13 |
| G50 | **Oui, chaque mois** ; préparée aujourd'hui **sur Excel** | M2 00:00, M2 00:43 |
| Contenu de la G50 cité | Chiffre d'affaires sur la vente, sur l'achat, déduction, **précompte ou TVA à payer**, **IRG sur salaire** | M2 00:14 – 00:36 |
| IBS | Non mentionné | — |
| IRG | **IRG sur salaire**, qui « sort de [la paie ?] » | M2 00:31 |
| TAP | Non mentionnée (supprimée par la loi de finances 2024) | — |
| CNAS | Non mentionnée | — |
| CASNOS | Non mentionnée | — |
| Bilans | Non mentionnés ; le **résultat du mois** est cité | M2 00:37 |
| Jibaya'tic | Non mentionné | — |
| Logiciels utilisés | **PC Compta** (import d'un Excel « selon des paramètres », injecté dans les journaux) ; **Excel** (modèle d'import PC Compta, G50) ; **scanner** | M1 01:05 – 01:26, M2 00:43, M1 00:23 |
| Journaux | Achats, ventes, caisse, et un journal « de paie ou de paiement » [?] | M1 01:48 |
| Natures d'opération | **Prestation, revente en l'état, production, travaux** | M1 00:45 |
| Données lues sur une pièce | **HT, TVA, droit de timbre, TTC, mode de paiement** | M1 00:55 – 01:08 |
| Langue des mémos | Darija et français mêlés ; aucune demande d'interface en arabe | M1, M2 |

## 2. Tâches décrites par le client (besoins exprimés)

Classement : **totalement automatisable** = la machine fait le travail, le cabinet valide d'un clic ;
**partiellement** = une part reste humaine (geste physique, décision de métier) ; **non automatisable** = acte qui
reste dans un autre logiciel ou chez l'administration.

| ID | Tâche décrite | Source | Classement | Pourquoi |
|---|---|---|---|---|
| E1 | Créer un dossier (par client) et y ranger les pièces | M1 00:28 | Totalement | Rangement par client et par mois à la réception de la pièce |
| E2 | Scanner les papiers et les envoyer au programme | M1 00:23, M1 01:30 | Partiellement | La photo ou le scan reste un geste humain ; l'envoi, le rangement et la lecture sont automatiques |
| E3 | Lire la pièce : HT, TVA, droit de timbre, TTC | M1 00:55 | Totalement | Lecture du document (texte ou image) puis contrôle arithmétique |
| E4 | Lire le mode de paiement tel qu'il est écrit | M1 00:59 | Totalement | Champ lu sur la pièce ; il décide du journal de règlement |
| E5 | Trier achats et ventes | M1 00:40, M1 01:37 | Totalement | Règle fixe : l'émetteur est-il le client du cabinet (NIF) ? |
| E6 | Classer par nature : prestation, revente en l'état, production, travaux | M1 00:45 | Partiellement | « Nous, on lui indique » : la nature est proposée d'après les lignes et l'activité, le collaborateur la confirme |
| E7 | Proposer les écritures comptables, avec un schéma de comptabilisation par journal | M1 01:05, M1 01:45, M1 01:55 | Totalement | Schémas fixes par nature et par journal ; jugement seulement pour les lignes sans règle ; validation humaine |
| E8 | Mettre les écritures dans un Excel au modèle PC Compta | M1 01:05 | Totalement | Fichier .xlsx généré au format d'import |
| E9 | Importer l'Excel dans PC Compta, selon ses paramètres, dans les journaux | M1 01:11, M1 02:00 | Non automatisable | Geste fait dans PC Compta (aucune interface de programmation connue) ; l'application fournit le fichier prêt |
| E10 | Faire la G50 chaque mois | M2 00:00 | Partiellement | Calcul automatique ; validation par l'associé, dépôt et paiement restent humains |
| E11 | Récupérer l'état des factures d'achat du mois | M2 00:04 | Totalement | Relevé des achats (fournisseur, NIF, HT, TVA, TTC) tiré des pièces validées |
| E12 | Chiffre d'affaires ventes et achats, déduction, précompte ou TVA à payer | M2 00:14 – 00:30 | Totalement | Calcul fixe : TVA collectée − TVA déductible − précompte |
| E13 | IRG sur salaire tiré de la paie | M2 00:31 | Partiellement | L'IRG est lu sur l'état de paie du mois ; la paie elle-même reste dans son logiciel |
| E14 | Dérouler les comptes sur le résultat, donner le résultat du mois au client | M2 00:37 | Totalement | Produits − charges des écritures validées ; publication au client par un clic |
| E15 | Faire la G50 sur Excel | M2 00:43 | Totalement | Export Excel de la G50 prête à saisir |

## 3. Besoins implicites d'un cabinet comptable algérien (non dits dans les mémos)

| ID | Besoin implicite | Pourquoi il s'impose |
|---|---|---|
| I1 | Secret professionnel, accès réservé et tracé | Loi 10-01 (profession d'expert-comptable) ; loi 18-07 (données à caractère personnel : salariés, gérants, clients personnes physiques) |
| I2 | Trois rôles : associé (valide et signe), collaborateur (prépare), client (dépose et consulte) | Organisation d'un cabinet ; responsabilité de l'expert-comptable sur la G50 |
| I3 | Collecte des pièces auprès des clients : espace client sur téléphone, liste des pièces à demander, relances par e-mail et WhatsApp | La G50 du 20 dépend des pièces reçues ; les clients envoient surtout depuis leur téléphone |
| I4 | Échéancier fiscal et social par dossier : G50 le 20, acomptes IBS, liasse annuelle, CNAS, DAS, CASNOS | Pénalités de retard ; dates qui changent avec les lois de finances |
| I5 | Contrôles des factures : numéro, date, NIF du tiers, taux de TVA, totaux, doublons | Conditions de la facture (décret exécutif 05-468) ; droit à déduction de la TVA |
| I6 | TVA des prestations et travaux exigible à l'encaissement | Article 14 du code des taxes sur le chiffre d'affaires |
| I7 | Précompte reporté automatiquement de mois en mois | Évite les reports oubliés d'une G50 à l'autre |
| I8 | Montant de la G50 communiqué au client avant la date limite | Le client paie ; il doit connaître le montant à temps |
| I9 | Conservation et traçabilité des pièces et des validations | Durée légale de conservation des pièces comptables (dix ans, à confirmer par le cabinet) ; contrôle fiscal |
| I10 | Format d'export réglable | Le modèle Excel exact de PC Compta n'a pas été transmis |
| I11 | Validation humaine avant tout envoi, toute écriture, toute déclaration | Responsabilité professionnelle ; erreur coûteuse |
| I12 | Déclarations préparées « prêtes à saisir », sans transmission automatique | Aucune API officielle vérifiée pour Jibaya'tic, CNAS ou CASNOS |
| I13 | Pièces sans écriture : relevé bancaire conservé comme justificatif | Contrôle des règlements banque |

### Exigences du brief du prestataire

| ID | Exigence | Source |
|---|---|---|
| B1 | Site public du cabinet (présentation des missions, accès client, contact) | Brief |
| B2 | Application avec rôles associé, collaborateur, client ; authentification sur toute page interne | Brief |
| B3 | Agents IA qui automatisent le maximum, avec validation humaine avant toute action sortante | Brief |
| B4 | Éditables depuis l'admin : textes du site, modèles de relance, échéancier fiscal et social, liste des pièces à demander | Brief |
| B5 | Interface en français, montants en DA, dates JJ/MM/AAAA, utilisable par un non-technicien | Brief |
| B6 | Garder les logiciels du cabinet (PC Compta, Excel), un seul outil par fonction | Brief |

## 4. Synthèse du classement

| Classement | Tâches |
|---|---|
| Totalement automatisable (validation d'un clic) | E1, E3, E4, E5, E7, E8, E11, E12, E14, E15 |
| Partiellement automatisable | E2 (scan), E6 (nature confirmée), E10 (validation, dépôt), E13 (paie hors application) |
| Non automatisable depuis l'application | E9 (import dans PC Compta), dépôt et paiement de la G50 sur Jibaya'tic ou au guichet |

## 5. Hypothèses prises

Quand un mémo est ambigu, l'hypothèse la plus logique pour un cabinet algérien a été retenue. Toutes sont
modifiables sans développement (paramètres de l'admin), sauf mention contraire.

| N° | Ambiguïté | Hypothèse retenue | Où la changer |
|---|---|---|---|
| H1 | Le nom du cabinet n'est pas donné | Nom provisoire « Cabinet Mizane », coordonnées entre crochets à compléter | Admin → Textes du site |
| H2 | « CISI » (M1 00:05) | « Saisie comptable » : le mémo 01 décrit la saisie automatisée des pièces | — |
| H3 | « الاروفونتونيتا » / « le venteur » (M1 00:45) | « Revente en l'état » = négoce de marchandises (comptes 600 / 700) | Admin → Schémas de comptabilisation |
| H4 | Journal « de paie ou de paiement » (M1 01:48) | Cinq journaux : achats (AC), ventes (VT), banque (BQ, règlements par chèque, virement, carte), caisse (CA), paie (PA) | Admin → Format d'export (codes journaux) |
| H5 | « Il me propose des écritures » (M1 01:05) | Les écritures restent « proposées » jusqu'à la validation d'un collaborateur ; seules les validées partent vers PC Compta | — (règle de sécurité) |
| H6 | Modèle Excel PC Compta non transmis | Colonnes : Journal, Date, N° pièce, Compte, Libellé, Débit, Crédit ; dates JJ/MM/AAAA | Admin → Format d'export |
| H7 | « Acheter dans l'Excel » (M1 01:11) | « Importer » : l'import se fait dans PC Compta par le cabinet | — |
| H8 | Exigibilité de la TVA | Marchandises et production : mois de la facture ; prestations et travaux : mois de l'encaissement | Fiche du dossier |
| H9 | « Précompte » (M2 00:26) | Crédit de TVA du mois précédent, repris automatiquement ; correction manuelle possible | Écran G50 |
| H10 | « L'IRG sort de [la paie] » (M2 00:34) | L'IRG salaires est lu sur l'état de paie du mois, non recalculé | Écran G50 (saisie manuelle possible) |
| H11 | « Le résultat du mois » (M2 00:41) | Produits − charges des écritures validées, sans inventaire ni amortissement (résultat de gestion) ; publié au client par le cabinet | — |
| H12 | « Un état … selon l'ampleur fiscale » (M2 00:04) | État des achats du mois (date, n°, fournisseur, NIF, HT, TVA, TTC) en Excel | — |
| H13 | Régime des clients | Régime du réel, G50 mensuelle ; un dossier IFU reste possible (hors G50) | Fiche du dossier |
| H14 | Taux de TVA | 19 %, 9 %, exonéré | — |
| H15 | Droit de timbre | Lu sur la facture, non recalculé ; alerte si espèces sans timbre | — |
| H16 | Pièces à demander | Factures d'achat, factures de vente, relevé bancaire, état de paie, pièces de caisse | Admin → Pièces à demander |
| H17 | Canal des relances | E-mail (boîte du cabinet) et WhatsApp (message prérempli, envoyé par la personne) | Admin → Modèles |
| H18 | Échéances sociales non citées | CNAS : J+30 (mensuel au-delà de 10 salariés, trimestriel sinon) ; DAS le 30/01 ; CASNOS le 30/06 — marquées « à confirmer » | Admin → Échéancier |
| H19 | Jibaya'tic non cité | G50 « prête à saisir » (écran, impression, Excel), dépôt fait par le cabinet ou le client | — |
| H20 | Moteur des agents IA | Claude (Anthropic) par API, sous réserve de l'option d'hébergement retenue (03) | `.env` |
| H21 | Ordre des mémos | memo-01 puis memo-02 (ordre des fichiers reçus) | — |
| H22 | « On crée un dossier » (M1 00:28) | Un dossier par client ; les pièces y sont rangées par mois | — |
| H23 | TAP | Plus déclarée (supprimée par la loi de finances 2024, art. 14) | — |
| H24 | Date de la démonstration | Démo figée au 10/11/2026 : on prépare les G50 d'octobre 2026, à déposer avant le 20/11/2026 | — |
| H25 | « Résultat du mois d'août » (M2 00:41) | « Août » est un exemple ou une erreur de lecture : le résultat est donné chaque mois | — |

## 6. Points à confirmer au retour du client

Sans effet sur la V1 livrée (les hypothèses ci-dessus s'appliquent), à vérifier lors de ses retours :

1. Le modèle Excel d'import de PC Compta (une copie suffit pour caler l'export, H6).
2. Le journal « de paie » ou « de paiement » (H4).
3. Le logiciel de paie utilisé et la forme de l'état de paie (H10).
4. Les dates CNAS et CASNOS retenues par le cabinet (H18).
5. Le nom, les coordonnées et le numéro d'inscription à l'Ordre (H1).
6. L'option d'hébergement (Algérie ou étranger) et l'accord pour l'usage d'une IA hébergée hors d'Algérie (03).

## 7. Retours du client après utilisation (01/12/2026) — version 1.1

Messages envoyés par l'expert-comptable après avoir utilisé la démonstration (01/12/2026, 19:29 à 20:32), transmis
par le prestataire. Chaque demande a reçu un numéro R ; la colonne de droite dit où la voir dans la V1.1.

| N° | Demande du client | Réponse dans la V1.1 | Où la voir |
|---|---|---|---|
| R1 | Quand on choisit un dossier pour déposer ou consulter, les autres dossiers ne doivent pas apparaître, pour ne pas déposer dans un autre dossier | On **entre** dans un dossier : pièces, dépôt, écritures, banque, états, résultats et messages ne montrent plus que lui ; plus aucun sélecteur de dossier sur ces écrans ; bandeau « Vous travaillez dans … » et bouton « Quitter le dossier » | Dossiers clients → Ouvrir |
| R2 | Toujours des comptes à 6 chiffres | Plan de comptes, schémas, règles et écritures en comptes de **6 chiffres au moins** (401000, 445660, 512000…) ; un compte plus court est refusé partout (fiche, écriture, paramètres, fiche du dossier, banque) | Écritures, Paramètres → Schémas |
| R3 | Lire la facture scannée et demander s'il s'agit d'un achat, d'une charge ou d'un investissement | Sur chaque facture d'achat, question **« achat, charge ou investissement ? »** : rien n'est coché d'avance, la proposition de la règle est signalée avec sa raison ; la fiche ne se valide pas sans réponse | Pièce → Fiche |
| R4 | Vérifier la date et nos informations (celles du dossier) sur la facture du fournisseur | Contrôles : date future (bloquant), facture de plus d'un an, facture hors du mois, règlement antérieur à la facture ; NIF, raison sociale, RC, NIS et article d'imposition du dossier comparés à ceux imprimés sur la facture | Pièce → Contrôles |
| R5 | Libellé des achats : nom du fournisseur et mode de paiement (espèces, chèque…) s'il figure sur la facture | Libellé « Fournisseur — chèque n° … / espèces / virement », le mode n'apparaît que s'il est lu sur la facture ; aperçu sur la fiche ; format réglable | Pièce → Totaux ; Paramètres → Libellés |
| R6 | Détecter l'investissement (machine, véhicule, gros travaux) | Mots-clés d'investissement (machine, véhicule, matériel informatique, mobilier, construction, aménagement…) et **seuil de valeur unitaire** : la règle propose « investissement », compte de classe 2, fournisseur d'immobilisations 404000, TVA 445620 | Pièce → Catégorie ; Paramètres → Seuil d'investissement, Schémas |
| R7 | Ventes et prestations : 411 au débit d'abord, puis 70x, puis 4457xx, selon le dossier, toujours en 6 chiffres | Écriture de vente dans cet ordre : 411000 (débit), 70x000 (crédit), 445700 (crédit), puis timbre ; un dossier peut avoir ses propres comptes (client, ventes, TVA, banque, caisse) | Écritures (journal VT) ; Dossier → Modifier |
| R8 | Un seul utilisateur à la fois dans un dossier | **Verrou** : un membre du cabinet qui entre dans un dossier le réserve ; les autres voient « Ouvert par … depuis … » et ne peuvent pas y entrer ; libéré à la sortie ou après 30 minutes sans activité ; l'associé peut le lever | Dossiers clients, tableau de bord |
| R9 | Scanner → lire → demander la catégorie → proposer les écritures avec un bon libellé → l'utilisateur valide → récupérer la TVA des achats selon les règles fiscales | Enchaînement complet sur la fiche ; case **« TVA récupérable »** calculée selon des règles éditables (NIF du fournisseur, facture adressée au dossier, espèces au-delà d'un seuil, véhicule de tourisme…) ; TVA non récupérable ajoutée au coût et absente de la G50 | Pièce ; Paramètres → TVA récupérable |
| R10 | Relevés bancaires scannés ou en Excel : saisir les opérations de banque en rapprochement avec les factures d'achat, de service et d'investissement déjà comptabilisées | Écran **Banque** : relevé Excel ou CSV lu sans agent IA, relevé scanné lu par l'agent puis relu ; chaque opération est rapprochée d'une facture restée ouverte (montant, n° de chèque, nom du tiers, dates) ou d'une règle (frais bancaires, salaires, CNAS, G50, versement d'espèces) ; le reste va au compte d'attente ; contrôle des soldes du relevé et du compte 512000 | Banque |
| R11 | Vérifier constamment l'équilibre débit / crédit (« règle d'or ») | Toute écriture déséquilibrée est refusée (saisie, correction, banque) ; pastille « Débit = crédit » permanente dans le bandeau du dossier ; onglet Équilibre par journal | Bandeau du dossier ; Grand livre et balances → Équilibre |
| R12 | Consulter le grand livre, les comptes auxiliaires, les balances et la balance âgée | Écran **Grand livre et balances** : balance générale (par compte et par classe), grand livre (filtre par compte), auxiliaires fournisseurs et clients avec lettrage, balance âgée ; export Excel de chaque état | Grand livre et balances |

Le client précise que d'autres améliorations viendront en travaillant réellement avec l'outil.

### Hypothèses ajoutées pour la V1.1

| N° | Ambiguïté | Hypothèse retenue | Où la changer |
|---|---|---|---|
| H26 | « Comptes à 6 chiffres » (R2) | 6 chiffres **au moins** : 411000 pour le compte collectif, sous-comptes plus longs acceptés (4110001) | Paramètres → Schémas ; fiche du dossier |
| H27 | Comptes de TVA à 6 chiffres | 445660 TVA déductible sur biens et services, 445620 sur immobilisations, 445700 TVA collectée | Paramètres → Schémas |
| H28 | « Achat, charge ou investissement » (R3) | Achat = biens stockés ou revendus (classe 60) ; charge = service ou frais consommé (61, 62) ; investissement = bien durable (classe 2, 404000) | — |
| H29 | Seuil d'investissement non donné (R6) | Bien durable de plus de **30 000 DA HT l'unité** proposé en investissement — à confirmer par le cabinet | Paramètres → Seuil d'investissement |
| H30 | « Selon les règles fiscales » (R9) | Règles actives : NIF du fournisseur absent, facture adressée à un autre NIF, paiement en espèces au-delà de **100 000 DA TTC**, véhicule de tourisme ; la règle « réception, restauration » est fournie désactivée. Les règles non vérifiées sont marquées « à confirmer » | Paramètres → TVA récupérable |
| H31 | Règlements par banque (R10) | Les factures payées par chèque, virement ou carte ne génèrent plus d'écriture de banque à leur validation : le règlement est passé **depuis le relevé**, lettré avec la facture. Les espèces restent passées en caisse avec la facture. Un dossier sans relevé peut revenir à l'ancien fonctionnement | Fiche du dossier (case « Règlements … depuis le relevé ») |
| H32 | Format du relevé Excel (R10) | Colonnes reconnues : Date, Libellé, Débit, Crédit ou Montant signé, Référence, Solde ; lignes « Solde initial » et « Solde final » lues | — |
| H33 | Opérations sans facture (R10) | Frais bancaires 627000, salaires nets 421000, CNAS et CASNOS 431000, paiement G50 445700 (à ventiler), versement ou retrait d'espèces 530000 ; sinon **compte d'attente 471000**, à classer | Paramètres → Règles du relevé |
| H34 | « Un seul utilisateur » (R8) | S'applique aux membres du cabinet ; le client garde l'accès à son espace (dépôt de pièces) pendant que le cabinet travaille ; libération après **30 minutes** sans activité | Paramètres → Verrou des dossiers |
| H35 | Période des états (R12) | Exercice civil (du 01/01 au jour même par défaut, dates modifiables) ; balance âgée comptée depuis la date de la facture, délai de paiement saisi à l'écran | Écran Grand livre et balances |
| H36 | Libellé « nom du fournisseur et mode de paiement » (R5) | « {fournisseur} — {mode} » pour les achats, « {client} — fact. {numero} » pour les ventes ; même libellé sur toutes les lignes de l'écriture | Paramètres → Libellés |

### Points à confirmer après les retours du 01/12/2026

1. Le seuil d'investissement (H29) et la liste des biens toujours immobilisés.
2. Les règles de récupération de la TVA et leurs seuils, texte en vigueur à l'appui (H30).
3. Les comptes à 6 chiffres exacts du plan de PC Compta, en particulier TVA, banque, caisse et compte d'attente (H26, H27, H33).
4. La ventilation du paiement de la G50 dans le relevé (TVA, IRG, timbre) : aujourd'hui proposée sur 445700, à corriger ligne à ligne (H33).
5. Le délai d'inactivité du verrou (H34).
