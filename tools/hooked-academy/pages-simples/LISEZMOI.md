# Les landings simplifiées de Hooked Academy (décembre 2026)

Deux versions courtes de la landing, même structure : **Créative** (future `/`) et **IA** (future `/ia/`).
La vidéo de présentation d'abord, puis trois gestes, une leçon (ou la plateforme), les prix, l'inscription et quatre
questions. Script et style communs : `sites/hooked-academy/assets/js/funnel.js`, `assets/css/funnel.css`,
textes `assets/js/i18n/funnel.js`.

- `textes.py` : tous les textes (fr, en, ar). Le français est aussi écrit dans le HTML.
- `formulaire.json` : les textes du formulaire, repris mot pour mot de l'ancienne page /ia/ (`extraire-formulaire.mjs`).
- `textes-js.py` : écrit `assets/js/i18n/funnel.js`.
- `pages.py <site> apercu` : écrit `apercu/index.html` (Créative) et `apercu/ia/index.html` (IA), pages d'aperçu
  non indexées ; le pixel n'y tourne pas (la CSP ne l'autorise que sur `/` et `/ia/`).
- `pages.py <site> final` : écrit `index.html` et `ia/index.html` (les pages en ligne depuis le 28 décembre 2026),
  puis `node tools/hooked-academy/compteurs.mjs` remet le nombre de leçons à jour dans le HTML.
- `verifier.mjs` : chaque texte a sa traduction en et ar ; la règle des numéros refuse les faux et accepte les vrais.

Numéro WhatsApp : `data/telephone.js` (même règle dans `server/plateforme.js`, l'inscription est refusée avec le code
`phone`). Questionnaire : celui de `assets/js/quiz.js` ; la version Créative garde l'ardoise et son clap, la version IA a
son habillage en verre (fin de `funnel.css`). Photo de la carte « Écrire la pub » (Créative) : image générée,
présentée à titre d'illustration (`assets/img/cartes/createur-ugc.webp`). Captures de l'espace étudiant (IA) : compte
de démonstration (`assets/img/espace/`).

Le suivi ne change pas : PageView, QuizStart, Lead / LeadNonQualifie après la réponse du serveur, Contact,
ViewContent, écran vidéo d'arrivée (`gate.js`), `?plan=`, `?lang=`, UTM, test A/B (`ia/early.js`, source « Landing » ou
« Landing IA »). Questionnaire et règle de qualification : `assets/js/quiz.js`.
