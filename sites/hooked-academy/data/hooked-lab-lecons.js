// Hooked Lab masqué dans les leçons (interrupteur LAB : data/hooked-lab.js) : les passages des leçons qui citent
// Hooked Lab et leur remplacement, du plus précis au plus général. Réservé au serveur, comme le programme
// (server/index.mjs, RESERVED) : il cite des phrases des leçons, il n'est jamais servi au navigateur. Le programme
// (data/programme.js, construire) et les fiches PDF (tools/hooked-academy/fiches-lecons.mjs) l'appliquent avant MASQUE.

export const MASQUE_LECONS = [
  // Français : leçons
  ['Tu déposes une vidéo ou une image publicitaire. Hooked Lab reconstitue le script, découpe les séquences — hook, problème, solution, preuve, offre, CTA —, analyse les trois premières secondes, et sort les angles marketing.', 'Tu prends une vidéo ou une image publicitaire. Tu reconstitues le script, tu découpes les séquences — hook, problème, solution, preuve, offre, CTA —, tu analyses les trois premières secondes, et tu sors les angles marketing.'],
  [' Hooked Lab, l’application d’analyse de l’équipe, t’aide à les décortiquer.', ' Décortique chacune : hook, séquences, angle.'],
  ['Pour aller plus vite, Hooked Lab, l’application d’analyse de l’équipe, t’aide à décortiquer une pub.', 'Commence par décortiquer la pub : hook, séquences, angle.'],
  [' ; Hooked Lab aide à la décortiquer.', ' ; décortique-la : hook, séquences, angle.'],
  ['Tester et analyser avec Hooked Lab', 'Tester et analyser tes créatives'],
  [' et itérer avec Hooked Lab.', ' et itérer.'],
  ['nalyser une créative avec Hooked Lab', 'nalyser une créative qui marche'],
  ['Hooked Lab, c’est l’application qui décortique une créative pour toi.', 'Analyser une créative, c’est la décortiquer pièce par pièce.'],
  ['l’analyser avec Hooked Lab', 'la décortiquer'],
  ['Hooked Lab reconstitue le script, découpe les séquences, analyse le hook et les angles.', 'Analyser, c’est reconstituer le script, découper les séquences, juger le hook et les angles.'],
  ['Dépose-la dans Hooked Lab et lis tout le dossier d’analyse', 'Décortique-la : script, séquences, hook, angles'],
  ['Voici l’analyse Hooked Lab d’une pub', 'Voici l’analyse d’une pub'],
  ['Puis compare dans Hooked Lab', 'Puis compare les résultats'],
  ['Prépare le tableau de suivi dans Hooked Lab', 'Prépare ton tableau de suivi'],
  ['Analyse (Hooked Lab) →', 'Analyse →'],
  ['Analyse Hooked Lab', 'Analyse des créatives'],
  ['Hooked Lab, clients, projet final', 'Analyse, clients, projet final'],
  [' qui performent avec Hooked Lab', ' qui performent'],
  [' dans ta niche avec Hooked Lab', ' dans ta niche'],
  // Darija (texte du prompteur)
  ['تحلل بـ Hooked Lab، ', 'تحلل، '],
  ['ومن بعد قارن في Hooked Lab.', 'ومن بعد قارن النتائج.'],
  // Anglais
  ['Test and analyse with Hooked Lab', 'Test and analyse your creatives'],
  [' and iterate with Hooked Lab.', ' and iterate.'],
  ['Analysing a creative with Hooked Lab', 'Analysing a creative that works'],
  ['Hooked Lab rebuilds the script, splits it into sequences, and analyses the hook and the angles.', 'Analysing means rebuilding the script, splitting it into sequences, and judging the hook and the angles.'],
  ['Upload it to Hooked Lab and read the full analysis', 'Break it down: script, sequences, hook, angles'],
  ['Here is the Hooked Lab analysis of an ad', 'Here is the analysis of an ad'],
  ['Prepare the tracking table in Hooked Lab', 'Prepare your tracking table'],
  ['Analysis (Hooked Lab) →', 'Analysis →'],
  [' in your niche with Hooked Lab', ' in your niche'],
  ['; Hooked Lab helps you break it down.', '; break it down: hook, sequences, angle.'],
  ['Hooked Lab, clients, final project', 'Analysis, clients, final project'],
  ['Then compare in Hooked Lab', 'Then compare the results'],
  // Arabe
  ['الاختبار والتحليل مع Hooked Lab', 'اختبار الكرياتيف وتحليله'],
  ['التحليل مع Hooked Lab', 'الاختبار والتحليل'],
  ['مع Hooked Lab: قِس ما ينجح', 'قِس ما ينجح'],
  ['تحليل كرياتيف بواسطة Hooked Lab', 'تحليل كرياتيف ناجح'],
  ['يعيد Hooked Lab بناء السكريبت، ويقسّم المقاطع، ويحلّل الهوك والزوايا التسويقية.', 'التحليل هو إعادة بناء السكريبت، وتقسيم المقاطع، وتقييم الهوك والزوايا التسويقية.'],
  ['ارفعه إلى Hooked Lab، واقرأ ملف التحليل كاملًا', 'فكّكه: السكريبت، المقاطع، الهوك، الزوايا'],
  ['هذا تحليل Hooked Lab لإعلان', 'هذا تحليل لإعلان'],
  ['جهّز جدول المتابعة في Hooked Lab', 'جهّز جدول المتابعة الخاص بك'],
  ['تحليل عبر Hooked Lab', 'تحليل الكرياتيف'],
  ['التحليل (Hooked Lab) ←', 'التحليل ←'],
  [' بواسطة Hooked Lab', ''],
  ['؛ ويساعدك Hooked Lab على تحليله.', '؛ فكّكه: الهوك، المقاطع، الزاوية.'],
  ['Hooked Lab، الزبائن، المشروع النهائي', 'التحليل، الزبائن، المشروع النهائي'],
  ['ثم قارن في Hooked Lab', 'ثم قارن النتائج'],
];
