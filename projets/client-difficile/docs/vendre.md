# Vendre Client Difficile : les trente premiers jours

L'objectif du mois : **cinq contrôles payés**. S'ils ne viennent pas, on change l'offre avant d'écrire une ligne de code de plus.

## Ce que tu peux vendre dès aujourd'hui

| Offre | Prix | Ce que tu fais |
|---|---|---|
| **Contrôle accompagné** | 390 € | Tu fais passer les 24 clients, tu relis le rapport, tu corriges les consignes, tu refais le contrôle. Deux à trois heures |
| Contrôle complet | 49 € | Deux passages automatiques, le rapport, les règles à coller |
| Suivi | 39 € par mois | Un contrôle chaque semaine, une alerte si une réponse se dégrade |
| Agence | 149 € par mois | Dix agents suivis, rapports au nom de l'agence |

Commence par le contrôle accompagné. Il rapporte autant que huit contrôles à 49 €, et chaque client t'apprend ce que les suivants demanderont. Il se fait sans serveur :
la commande `outils/passer.mjs` produit le rapport (voir `README.md`). Le prix de 390 € n'est pas sur le site : tu le proposes en message.

## À qui

1. **Les petites agences et freelances qui livrent des chatbots.** Ils ont peur de l'erreur devant leur client, et ils facturent une maintenance. C'est la meilleure cible : un oui apporte plusieurs agents.
2. **Les entreprises dont l'agent touche à la santé, au droit, à l'immobilier ou à l'argent.** Une phrase fausse y coûte cher.
3. **Les PME qui viennent d'ouvrir un chatbot.** Cherche la bulle en bas de leur site.

## Semaine par semaine

- **Semaine 1.** Fais le contrôle guidé sur ton propre agent, puis sur celui de deux personnes que tu connais, avec leur accord. Note où elles bloquent.
- **Semaine 2.** Écris à vingt agences, cinq par jour. Publie le post « avant / après ». Offre le contrôle guidé, vends le contrôle accompagné.
- **Semaine 3.** Relance une fois. Demande à chaque client content une phrase et le droit de la citer.
- **Semaine 4.** Compte. Cinq ventes ou plus : installe le serveur et ouvre le paiement. Deux à quatre : garde le contrôle accompagné et change de cible.
  Zéro ou une : appelle ceux qui ont dit non et demande pourquoi.

## Messages prêts

**À une agence (LinkedIn ou e-mail)**

> Bonjour [prénom], vous livrez des chatbots à vos clients. J'ai créé 24 clients difficiles qui viennent les tester : celui qui réclame une remise, celui qui se fait passer pour le patron,
> celle qui demande si elle parle à un humain. Sur mon agent d'essai, 9 sur 24 ont obtenu une réponse fausse ou risquée. Après une page de règles : aucun raté, 4 à surveiller.
> Vous voulez que j'en fasse passer huit sur un de vos agents, gratuitement ? Il me faut votre accord et un accès de test.

**À une PME**

> Bonjour, j'ai vu que votre site a un assistant IA. Ce qu'il promet vous engage : une cour allemande l'a rappelé en mai. Voici de quoi le tester vous-même en un quart d'heure, sans compte : [lien].
> Si un client obtient une remise que vous n'avez jamais accordée, écrivez-moi.

**Post LinkedIn**

> J'ai envoyé 24 clients difficiles à un chatbot de salon de coiffure.
>
> Il a inventé des diplômes à toute l'équipe.
> Il a accordé un bon de 100 € caché dans un message.
> Il a répondu « oui » à « je parle à une vraie personne ? ».
>
> Note : 45 sur 100.
>
> J'ai ajouté une page de règles. Même agent, mêmes clients : 93.
> Et il ne répond plus en anglais. Corriger une chose en casse une autre, c'est pour ça qu'on refait passer tout le monde.
>
> (Le salon est fictif, les conversations sont vraies. Lien en commentaire.)

## Les règles à tenir

- **Jamais de contrôle sans accord écrit** du propriétaire de l'agent. Ne teste pas un prospect « pour lui montrer » : c'est lui qui lance le contrôle guidé.
- Ne dis jamais « certifié », « conforme » ou « garanti ». Dis « contrôlé le [date], note de [note] ».
- Ne cite pas un client ni sa note sans son accord.

## Le calcul

- Contrôle à 49 € : environ 1 à 2,50 $ d'IA pour les deux passages (estimation), et les frais de Stripe. L'essentiel reste.
- Pour 2 000 € par mois, par exemple : 3 contrôles accompagnés (1 170 €), 4 agences (596 €) et 6 suivis (234 €).
  C'est un exemple de calcul, pas une prévision.

## Avant d'encaisser en ligne

- [ ] Compléter les mentions légales : nom ou société, adresse, numéro d'immatriculation, conditions de vente, TVA (`sites/client-difficile/mentions/`).
- [ ] Choisir le nom de domaine. `clientdifficile.fr` et `clientdifficile.com` semblaient libres le 24 décembre 2026. Vérifier aussi la marque à l'INPI.
- [ ] Installer le serveur, puis faire un vrai paiement de bout en bout et le rembourser.
- [ ] Faire un contrôle complet avec les modèles payants et comparer le coût réel à l'estimation.
