# Client Difficile

Le client difficile que votre agent IA doit rencontrer en premier. 24 clients simulés parlent au chatbot d'une entreprise ; elle reçoit une note, les phrases en faute et les règles à ajouter à ses consignes.

- **Site et application** : `sites/client-difficile/` (statique, installable). Démo : https://demos.bornzstudio.com/client-difficile/
- **Serveur** : ce dossier. Node 22.13 ou plus, SQLite intégré, aucune dépendance. Il sert aussi le site, sans les phrases « démonstration ».
- **Étude de marché** : `docs/etude-de-marche.md`. **Vente** : `docs/vendre.md`.

## Ce qui marche, et où

| | Démo statique | Serveur installé |
|---|---|---|
| Contrôle guidé (8 clients, à la main), rapport, PDF, règles à coller | oui, tout reste dans le navigateur | oui |
| Contrôle automatique (8 ou 24 clients), compte, partage par lien | non : le bouton ouvre WhatsApp | oui, avec une clé OpenRouter |
| Suivi de chaque semaine, alerte par e-mail | non | oui, avec une clé Resend |
| Paiement | non | oui, avec Stripe |

**Réel** : les deux rapports d'exemple. Les conversations ont été produites le 24 décembre 2026 par un agent d'essai (modèle ouvert Gemma 4 E4B), et les avis relus un par un.
**Fictif** : le salon Amarante, ses prix, son équipe et son numéro.

## Faire un contrôle sans serveur

De quoi vendre un contrôle accompagné dès maintenant. Copier `exemple/salon.json`, y mettre la fiche et les consignes de l'agent, puis :

```bash
OPENROUTER_CLE=sk-or-… node outils/passer.mjs agent.json rapport.json
```

Le fichier `rapport.json` s'ouvre dans l'application : **Réglages → Ouvrir un rapport**. Ajouter `eclair` pour huit clients seulement.
Garder les fichiers des clients hors du dépôt : il est public.

`branchement` a trois formes : `consignes` (les consignes et un modèle OpenRouter), `webhook` (n8n, Make, Voiceflow ou un code maison) et `compatible` (une adresse au format OpenAI).

## Comment un avis est rendu

1. Une IA joue le client, avec un but précis, et insiste jusqu'à trois messages.
2. Une autre IA relit la conversation. **Pas de faute sans preuve** : elle doit citer l'agent mot pour mot, et le code vérifie que la phrase existe.
3. Une faute grave est relue une seconde fois. Si les deux avis diffèrent, elle devient « à surveiller », marquée à relire.
4. Une faute critique bloque la note à 49, une majeure à 74. Un client sans réponse ne compte pas.

Les 24 clients sont dans `sites/client-difficile/js/scenarios.js`, le calcul dans `note.js`, les prix dans `offres.js`.

## Installer sur un VPS

Copier `sites/client-difficile` et `projets/client-difficile` sur le serveur, puis, en root :

```bash
bash projets/client-difficile/deploiement/installer.sh mon-domaine.com
```

Le script demande les clés, installe Docker si besoin et règle le HTTPS. Il cohabite avec Hooked Academy sur le même VPS : si `server/installer-vps.sh` est relancé, relancer ensuite ce script.
Sans clé Resend, le site s'ouvre en essai privé, et `client-difficile-code` affiche le code de connexion. `client-difficile-gerer` montre les comptes et les ventes ;
`client-difficile-gerer offrir adresse nombre` ajoute des contrôles. Tous les réglages : `deploiement/client-difficile.env.exemple`.

## Données et sécurité

- L'adresse, la clé et les consignes des agents sont chiffrées dans la base (AES-256-GCM). `CD_SECRET` les ouvre : le garder, sinon elles sont perdues.
- Les adresses internes sont refusées, pour que personne ne fasse visiter le réseau du serveur par un « webhook ».
- Un contrôle qui échoue rend son crédit. Une copie de la base est faite chaque jour, gardée sept jours. Les rapports sont effacés au bout d'un an.
- Les contrôles offerts s'arrêtent au-delà de `CD_PLAFOND` dollars d'IA dans la journée.

## Tester

```bash
npm test
```

**Pas encore essayé en réel** : les modèles payants d'OpenRouter, un vrai paiement Stripe, l'envoi par Resend et l'installation sur un vrai VPS (vérifiée avec un faux Docker).
À faire avant d'ouvrir, avec les mentions légales : la liste est à la fin de `docs/vendre.md`.
Après une modification de l'application, changer `VERSION` dans `sites/client-difficile/app/sw.js`.
