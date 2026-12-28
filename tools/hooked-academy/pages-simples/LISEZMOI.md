# Pages simplifiées de Hooked Academy (décembre 2026)

Deux versions courtes de la landing, même structure : **Créative** (future `/`) et **IA** (future `/ia/`).
La vidéo de présentation d'abord, puis trois gestes, une leçon (ou la plateforme), les prix, l'inscription et quatre
questions. Script et style communs : `sites/hooked-academy/assets/js/funnel.js`, `assets/css/funnel.css`,
textes `assets/js/i18n/funnel.js`.

- `textes.py` : tous les textes (fr, en, ar). Le français est aussi écrit dans le HTML.
- `formulaire.json` : les textes du formulaire, repris mot pour mot de l'ancienne page /ia/ (`extraire-formulaire.mjs`).
- `textes-js.py` : écrit `assets/js/i18n/funnel.js`.
- `pages.py <site> apercu` : écrit `apercu/index.html` (Créative) et `apercu/ia/index.html` (IA), pages d'aperçu
  non indexées ; le pixel n'y tourne pas (la CSP ne l'autorise que sur `/` et `/ia/`).
- `pages.py <site> final` : écrit `index.html` et `ia/index.html` (mise en ligne, après validation seulement).

Le suivi ne change pas : PageView, QuizStart, Lead / LeadNonQualifie après la réponse du serveur, Contact,
ViewContent, écran vidéo d'arrivée (`gate.js`), `?plan=`, `?lang=`, UTM, test A/B (`ia/early.js`, source « Landing » ou
« Landing IA »). Questionnaire et règle de qualification : `assets/js/quiz.js`.
