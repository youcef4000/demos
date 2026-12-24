# Client Difficile : l'étude de marché

Relevé fait le 24 décembre 2026. Chaque chiffre a sa source. Ce qui n'a pas pu être lu à la source est signalé.

## La conclusion

Les entreprises mettent des agents IA devant leurs clients plus vite qu'elles n'apprennent à les vérifier. De 2027 à 2030, tout pousse
vers la vérification : les tribunaux, le règlement européen, les assureurs et les grands éditeurs. Les outils qui existent sont faits pour
des développeurs, en anglais, souvent à partir de 100 $ par mois. Je n'ai trouvé aucun produit en français pour un patron de PME ou une petite
agence. C'est la place que prend Client Difficile.

## Ce qui a été comparé

| Piste | Ce que montre le marché | Décision |
|---|---|---|
| Audit « votre site est-il lisible par les agents ? » | Scanners gratuits de Cloudflare, Frase et agentready.tools ; agent-ready.dev à 19 $ par mois. WebMCP est encore à l'essai dans Chrome et [presque personne n'appelle ces outils](https://blog.tobira.ai/webmcp-adoption-2026/) | Écartée : gratuit partout |
| Contrôle des dépenses des agents | Plusieurs vendeurs installés, dont un à 99 $ par mois | Écartée : arrivé tard |
| Vente de « skills » pour agents | Beaucoup de skills gratuits sur GitHub, peu de preuves de revenus | Écartée |
| Conformité au règlement européen sur l'IA | Les obligations « haut risque » sont repoussées à décembre 2027 et août 2028 ; beaucoup de vendeurs | Gardée comme argument, pas comme produit |
| Réceptionniste vocale IA | Marché très encombré | Écartée ; ces vendeurs deviennent des clients |
| **Contrôle des agents avant et après leur mise en service** | Demande qui monte, outils pour développeurs, rien en français pour les PME | **Choisie** |

## Ce qui se passe sur GitHub

- Les outils pour **fabriquer** des agents explosent : [deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) (299 816 étoiles depuis août 2026),
  [freefall](https://github.com/walidboulanouar/freefall) (42 629 étoiles en neuf jours).
- Les outils pour les **vérifier** suivent, et s'adressent aux développeurs : [promptfoo](https://github.com/promptfoo/promptfoo) (28 826 étoiles),
  AI-Infra-Guard de Tencent (8 000), deepteam (3 200).
- Le projet le plus proche est [clientsim](https://github.com/MarieA-911/clientsim), publié le 19 novembre 2026 : « testez votre chatbot avec des
  centaines de clients simulés ». Zéro étoile au jour du relevé. L'idée est donc dans l'air : il faut aller vite.

## Ce que font les grands

- OpenAI a annoncé le [rachat de Promptfoo](https://openai.com/index/openai-to-acquire-promptfoo/) le 9 mars 2026 : le test des agents devient une brique des grandes plateformes, pour leurs clients développeurs.
- Gartner prévoit plus de 10 milliards d'agents autonomes fin 2030, et des assureurs qui dicteront les règles de contrôle de l'IA ([TechTarget](https://www.techtarget.com/news/gartner-presents-its-top-strategic-predictions-for-2027-and-beyond/873253/)).
- Dépenses mondiales en logiciels à agents : 383 milliards de dollars en 2027, 1 078 milliards en 2030. Sécurité de l'IA : 4,8 puis 16,4 milliards.
  IDC : 70 % des 2 000 plus grandes entreprises vérifieront leurs agents en continu en 2028, contre 14 % aujourd'hui ([synthèse des prévisions](https://softwarestrategiesblog.com/2026/12/07/roundup-agentic-ai-forecasts-market-estimates-2027/)).
- ElevenLabs a obtenu une [assurance pour ses agents](https://www.aiuc.com/updates/elevenlabs-secures-first-of-its-kind-ai-agent-insurance) après une série de tests. Le contrôle devient une pièce du dossier d'assurance.

Ce sont des prévisions de cabinets : elles donnent un sens, pas une garantie.

## Pourquoi une PME paiera

1. **Elle est responsable de ce que dit son chatbot.** Cour d'appel de Hamm, Allemagne, 12 mai 2026 (4 UKl 3/25) : le chatbot d'un cabinet présentait à tort ses dirigeants
   comme spécialistes de chirurgie esthétique, l'entreprise est condamnée ([analyse du cabinet TWW](https://tww.law/blog/2026/06/16/hamm-higher-regional-court-companies-are-liable-for-false-statements-made-by-their-ai-chatbots/?lang=en)).
2. **Un tribunal peut interdire une réponse.** Suède, 1er avril 2026 : le chatbot de l'opérateur Hallon laissait croire qu'aucun service client ne répondait au téléphone.
   Interdiction, sous peine de 500 000 couronnes ([agence suédoise de la consommation](https://www.konsumentverket.se/nyhet/hallon-far-dolja-telefonnummer-till-kundtjanst/)).
3. **Il faut dire que c'est une IA.** [Article 50 du règlement européen](https://ai-act-service-desk.ec.europa.eu/en/ai-act/article-50), en vigueur depuis le 2 août 2026.
4. **Le marché est là.** En France, 40 % des TPE et PME utilisent l'IA (+14 points en un an), 24 % un chatbot, un assistant ou un moteur IA, et 19 % paient
   ([baromètre France Num 2026](https://www.entreprises.gouv.fr/espace-presse/barometre-france-num-2026-quatre-tpe-pme-sur-dix-utilisent-desormais-lintelligence)).

## Les prix des autres

| Outil | Prix public | Pour qui |
|---|---|---|
| [Cekura](https://www.cekura.ai/pricing) | 0,25 $ la minute de test, puis 500 $ par mois | Équipes techniques, agents vocaux |
| [Coval](https://www.coval.ai/pricing) | 100 $, 500 $, puis 4 500 $ par mois et plus | Équipes techniques |
| [Promptfoo](https://www.promptfoo.dev/pricing/) | Gratuit, puis sur devis | Développeurs |
| [Giskard](https://www.giskard.ai/pricing) (français) | Gratuit, puis sur devis | Grandes entreprises |
| **Client Difficile** | 0 €, 49 € une fois, 39 € ou 149 € par mois | PME sans développeur, petites agences |

Un contrôle complet devrait coûter entre 0,60 et 1,20 $ d'IA (estimation d'après les tarifs d'OpenRouter, à mesurer sur les premiers contrôles réels).

## De 2027 à 2030

| Quand | Ce qui arrive | Ce qu'on ajoute |
|---|---|---|
| 2027 | Les PME découvrent les erreurs de leur premier agent. La responsabilité du fait des produits s'étend aux logiciels ([directive 2024/2853](https://eur-lex.europa.eu/eli/dir/2024/2853/oj)) | Contrôle par métier : santé, immobilier, hôtellerie. Agents vocaux |
| 2028 | Des clauses de responsabilité entrent dans les contrats d'IA | Rapport à joindre au contrat entre l'agence et son client |
| 2029-2030 | Les assureurs demandent des preuves régulières. Les agents parlent à d'autres agents | Historique des contrôles pour l'assureur. Un « agent acheteur difficile » |

## Les risques

- **Les plateformes ajoutent leur propre test.** Réponse : être l'avis extérieur, valable pour toutes les plateformes, en français, avec un rapport lisible par un patron.
- **L'idée se copie vite.** Réponse : les 24 clients écrits avec soin, la règle « pas de faute sans citation », puis les cas vécus de chaque métier.
- **Une PME ne sait pas qu'elle a un problème.** Réponse : le contrôle guidé gratuit le montre en un quart d'heure, avec ses propres réponses.
- **Un contrôle rassure à tort.** Le rapport le dit : ce n'est ni une certification ni un conseil juridique, et un agent peut répondre autrement demain.

## Limites de ce relevé

- Le jugement de Hamm est cité d'après trois analyses d'avocats et d'agences : le site officiel ne répondait pas. Les prévisions de Gartner et d'IDC viennent d'articles qui les citent.
- « Aucun produit en français pour les PME » veut dire : aucun trouvé dans cette recherche.
- Aucun client n'a encore été interrogé. Le prix de 49 € est une hypothèse à tester, voir `vendre.md`.
