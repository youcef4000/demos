# Produits digitaux — méthode et pipeline

Système de lancement de produits **100 % numériques** (PDF, modèles Sheets/Notion, kits) pour l'Algérie (DZ)
et l'Europe francophone (EU). Ce dossier n'est **pas publié** : les boutiques publiées vivent dans
`sites/<slug>/`, ce dossier garde la méthode, le pipeline (`pipeline.json`) et les outils de production.

> Dépôt public : ne jamais écrire ici de clé, de RIP/CCP, de lien de paiement privé, ni de chiffre de vente réel
> nominatif. Les ID publics (pixel, page) sont acceptables, ils sont déjà visibles dans le code des pages.

## Objectif et hypothèses (à recalculer avec les vrais chiffres)

- Objectif : **1 000 000 DA de bénéfice net / mois**.
- Taux fixés par le propriétaire : **1 € = 285 DA**, **1 $ = 270 DA**.
- La publicité Meta est **facturée en euros** : à 285 DA l'euro, chaque euro de pub coûte cher face à un prix en dinars.
  Les produits DZ doivent donc avoir un coût par vente bas (ou un prix plus haut) pour rester rentables.
- Hypothèses de départ, **non mesurées** :
  - DZ : panier 2 900 DA, coût pub par vente ≈ 5 € ≈ 1 425 DA → ≈ 1 475 DA net / vente → **≈ 680 ventes / mois**.
  - EU : panier 19 €, coût par vente 8–12 € → ≈ 8 € net ≈ 2 280 DA → **≈ 440 ventes / mois**.
  - Mix réaliste : 2 à 4 mois d'itérations avant d'atteindre le rythme ; budget de scale 3 000–6 000 € / mois
    seulement quand le ROAS mesuré est ≥ 2.
- Budget de test actuel : **≈ 55 € / jour ≈ 15 675 DA / jour** (≈ 470 000 DA / mois, 4 campagnes).

## Routine quotidienne (veille → test → lancement)

1. **Lire** `pipeline.json` et les résultats Meta d'hier (dépense, clics, coût par clic sortant, vues de page).
2. **Décider** pour chaque produit en test (règles ci-dessous) : couper, garder, scaler, changer l'accroche.
3. **Veille** : 5 à 10 idées nouvelles par jour, sources :
   - Bibliothèque publicitaire Meta (DZ, FR, BE, CH), annonces actives depuis plus de 30 jours = format qui rentabilise ;
   - tendances Etsy / Gumroad / Payhip, saisonnalité (Ramadan, Aïd, BAC, rentrée, Campus France, nouvel an) ;
   - questions répétées dans les groupes Facebook algériens et les commentaires TikTok.
4. **Noter** chaque idée sur la grille (sur 30). **Lancer seulement à ≥ 21**, au plus 2 nouveaux produits
   par jour pour rester capable de les produire bien.
5. **Recréer, jamais copier** : reprendre la *mécanique* qui marche (promesse, format, angle, prix d'appel),
   écrire nos propres contenus, notre design, nos visuels. Aucun texte, logo ou visuel d'un concurrent.
6. **Produire** : contenu (PDF/Sheets) → boutique `sites/<slug>/` → 3 visuels × 2 formats + 1 vidéo 13 s →
   brouillons Meta. **Rien n'est activé sans accord explicite du propriétaire.**
7. **Mettre à jour** `pipeline.json` et le rapport du jour.

## Grille de score (chaque critère sur 5, total sur 30)

| Critère | 5 = | 1 = |
|---|---|---|
| Demande | annonces actives nombreuses et anciennes, recherches visibles | aucun signal |
| Urgence / saison | échéance proche et datée (date limite, fête) | aucune raison d'acheter maintenant |
| Écart concurrentiel | peu d'offres en français/arabe, ou offres faibles | marché saturé de gratuits |
| Effort de production (inverse) | produit en moins d'une journée | plusieurs jours |
| Prix / marge | ≥ 2 500 DA ou ≥ 15 € crédibles | < 800 DA ou < 5 € |
| Risque publicitaire (inverse) | aucun sujet sensible | santé, finance promise, marque tierce |

## Règles de décision publicitaire

Phase 1 = campagnes **Trafic** (optimisation vues de page) tant que le pixel a moins de ~50 clics de commande.
Phase 2 = campagnes **Ventes / prospects** optimisées sur l'événement de commande (clic WhatsApp ou Stripe).

| Signal (après ≥ 15 € dépensés par ensemble) | Action |
|---|---|
| CTR lien < 0,8 % | changer les accroches (nouvelles variantes visuelles) |
| Coût par clic lien > 0,40 € (EU) ou > 0,15 € (DZ) | changer le visuel, pas le ciblage |
| Vues de page → clic « Commander » < 3 % | retravailler la page (prix, preuve, FAQ) |
| Dépense ≥ 3 × coût par vente cible et 0 vente | couper le produit |
| Coût par vente < cible pendant 48 h | +20 % de budget toutes les 48 h |
| Fréquence > 3 sur 7 jours | nouvelles créatives |

## Livraison

- DZ : paiement BaridiMob / CCP, preuve envoyée sur WhatsApp, lien de téléchargement Drive envoyé à la main.
- EU : lien de paiement Stripe. **Livraison automatique** : après le paiement, Stripe redirige vers
  `sites/<slug>/merci/?f=<ID Google>&session_id={CHECKOUT_SESSION_ID}` (accès immédiat + événement pixel Purchase),
  et la facture Stripe envoyée par e-mail contient le même lien. L'ID du fichier n'est **jamais** dans le dépôt :
  il est seulement dans la configuration du lien de paiement Stripe. Le fichier Drive doit être partagé « lecteur, tous
  les utilisateurs disposant du lien ».
- Fichiers de livraison : dossier Drive « Produits digitaux — fichiers de livraison » (partage par lien à
  activer par le propriétaire).

## Studio Produits (application de pilotage)

- **Application privée** (compte Claude du propriétaire, épinglée dans la barre latérale) : https://claude.ai/artifact/Fy6wrjwJhND4dBBZ1WnTtL
  — lit Meta Ads en direct avec la connexion du propriétaire, calcule le verdict de chaque test, fait tourner les agents
  et exécute les contrôles (pause, réactivation, budget ±20 %, arrêt général) après confirmation.
- **Lanceur installable** (icône sur l'écran d'accueil, aucune donnée privée) : `sites/studio-produits/`
  → https://demos.bornzstudio.com/studio-produits/
- Les chiffres, ventes, règles et mémoires d'agents vivent dans la base privée du Studio, **jamais dans ce dépôt**.

### Seuil de jugement garder / couper (règles v1, modifiables dans le Studio)

Coût par vente cible = 50 % du prix (en €, prix DA ÷ 285). Seuil de jugement = 3 × cible, borné entre 20 € et 45 €
par test (produit × marché). Premiers signaux (CTR, coût par clic, page) à 15 €. Au seuil : 0 vente → **couper** ;
coût par vente ≤ cible → **scaler** (+20 % / 48 h) ; ≤ 1,5 × cible → **garder** ; au-delà, surveiller puis couper à 2 × le seuil.
Garde-fou : coupe sans vente au-delà de 60 €. L'Analyste propose de nouvelles valeurs quand les vrais chiffres le justifient ;
chaque changement adopté crée une version.

### Agents

Analyste, Spécialiste Meta Ads, Éclaireur (veille), Validateur (grille /30), Fabricant PDF, Intégrateur site : lancés depuis
le Studio, chacun garde une mémoire de leçons qui grandit à chaque exécution. Producteur : la tâche Claude Code quotidienne,
qui synchronise les ventes Stripe, traite la file de tâches du Studio (PDF, boutique, visuels, brouillons Meta) et pousse ici.

## Outils (`outils/`)

Tous s'exécutent avec le Playwright préinstallé (`node <script>`), depuis ce dossier :

- `render.js in.html out.pdf` : PDF A4 depuis une page HTML (sources dans `outils/sources/`).
- `ads.html` + `render-ads.js` : visuels statiques 1080×1350 et 1080×1920 + image OG 1200×630
  (créer `outils/out/` avant). Ajouter un produit = ajouter une entrée dans l'objet `C`.
- `video.html` + `render-video.js <p>` : vidéo motion 13 s, 4 scènes (accroche mot à mot / visuel / « Dedans » /
  prix + CTA), images dans `frames-<p>/`, puis :
  `ffmpeg -y -framerate 25 -i frames-<p>/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart video-9x16.mp4`.
- `shot.js` : captures d'écran des pages.
- `kitabor/` : atelier de la librairie Kitabor (`fabrique.py`, `pages.py`, `couvertures.py`, `identite.py`, `scene.js`, `images.js`). Mode d'emploi : `kitabor.md`.

## Sources de l'analyse initiale (décembre 2026)

- Tendances produits numériques : https://conversionproplus.com/blog/gumroad-trends-2026-what-s-selling-right-now ,
  https://www.inkfluenceai.com/blog/best-digital-product-niches-2026 , https://creatorblade.com/blog/best-digital-products-creators-2026
- Ramadan 2027 (début estimé ~8 février 2027) : https://www.algerie360.com/ramadan-2027-date-8-fevrier-calculs-astronomiques/ ,
  https://observalgerie.com/2026/10/05/societe/date-du-ramadan-2027-en-algerie-ce-que-prevoient-les-calculs-astronomiques/
- Calendrier Campus France Algérie : https://observalgerie.com/2026/09/10/immigration/visa-etudiant-en-france-voici-le-calendrier-campus-france-pour-les-etudiants-algeriens/
- Paiement en ligne en Algérie : https://webminds.dz/blog/paiement-en-ligne-algerie-cib-dahabia.html ,
  https://sindansolutions.com/blog/payer-en-ligne-algerie-methodes-paiement-2026/
