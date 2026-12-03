// Vidéos filmées à l'écran par le formateur (voix off en darija) : visite de la plateforme
// (les formations) et pratique pas à pas (Formation Créative).
// Une entrée sans vidéo (video: '') est une place réservée : la leçon existe, le lecteur affiche
// « Vidéo bientôt disponible ». Pour la publier : déposer le MP4 dans video/, remplir `video` et `d` (secondes).
// Le lecteur montre le MP4 dans toutes les langues (screen: true) ; la scène unique porte la durée
// du MP4, pour la carte de la leçon et la progression.

const VIDEOS = {
  formations: {
    video: 'video/visite-formations.mp4',
    d: 138.2,
    title: 'Visite de la plateforme : les formations',
    ar: 'جولة في المنصة: التكوينات',
    sub: 'Les modules, la leçon vidéo, l’essentiel, les cartes mémo, l’exercice et le quiz',
    key: [
      'Chaque formation est découpée en modules, et chaque module en courtes leçons vidéo.',
      'Sous chaque vidéo : l’essentiel à retenir et des cartes mémo pour réviser en quelques secondes.',
      'Chaque leçon se termine par un exercice sur ton produit et un quiz, avec l’explication de chaque réponse.',
    ],
    quiz: [
      {
        q: 'Que trouves-tu sous la vidéo d’une leçon ?',
        a: ['Rien, seulement la vidéo', 'L’essentiel, des cartes mémo, un exercice et un quiz', 'Une publicité'],
        ok: 1,
        why: 'Chaque leçon combine la vidéo, l’essentiel à retenir, des cartes mémo, un exercice et un quiz.',
      },
    ],
    todo: [
      'Ouvre ta formation et repère le module où tu en es',
      'Lance une leçon et lis l’essentiel sous la vidéo',
      'Retourne une carte mémo après avoir répondu de tête',
      'Fais l’exercice de la leçon, puis réussis son quiz',
    ],
  },
  projet: {
    video: 'video/visite-projet-final.mp4',
    d: 90.2,
    title: 'Visite de la plateforme : le projet final et le certificat',
    ar: 'المشروع النهائي والشهادة',
    sub: 'Le brief du projet final, le rendu, le retour de l’équipe et ton certificat',
    key: [
      'À la fin de la formation, le projet final met en pratique tout ce que tu as appris.',
      'Le brief du projet final explique ce qu’il faut produire et comment le rendre.',
      'L’équipe analyse ton projet et te fait un retour ; ton certificat vient ensuite.',
    ],
    quiz: [
      {
        q: 'Comment obtiens-tu ton certificat ?',
        a: ['En regardant une seule vidéo', 'En rendant ton projet final, analysé par l’équipe', 'En sautant les exercices'],
        ok: 1,
        why: 'Le certificat vient après le projet final : l’équipe l’analyse et te fait un retour.',
      },
    ],
    todo: [
      'Ouvre le dernier module de ta formation et lis le brief du projet final',
      'Note dès maintenant le produit que tu utiliseras pour ton projet',
      'Garde tes meilleurs exercices : ils serviront pour le projet final',
    ],
  },
  produit: {
    video: 'video/pratique-produit-videos.mp4',
    d: 145.3,
    title: 'Pratique : trouver le produit et ses vidéos',
    ar: 'تطبيق: نلقاو المنتج والفيديوهات تاعو',
    sub: 'Recherche par image sur AliExpress, vidéos du produit sur TikTok, téléchargement avec SnapTik',
    key: [
      'Pars d’une capture du produit : la recherche par image d’AliExpress retrouve le produit et son nom.',
      'Copie le nom du produit et cherche-le sur TikTok pour trouver les vidéos qui le montrent.',
      'Copie le lien de chaque vidéo choisie et télécharge-la avec SnapTik.',
    ],
    quiz: [
      {
        q: 'À quoi sert la recherche par image sur AliExpress ?',
        a: ['À retrouver le produit et son nom à partir d’une capture', 'À publier la pub', 'À monter la vidéo'],
        ok: 0,
        why: 'Avec une simple capture, AliExpress retrouve le produit : tu récupères son nom pour chercher ses vidéos sur TikTok.',
      },
    ],
    todo: [
      'Fais une capture de ton produit et lance une recherche par image sur AliExpress',
      'Copie le nom du produit',
      'Cherche ce nom sur TikTok et choisis 5 vidéos qui montrent bien le produit',
      'Télécharge-les avec SnapTik et range-les dans un dossier',
    ],
  },
  capcut: {
    video: 'video/pratique-capcut.mp4',
    d: 130.1,
    title: 'Pratique : installer CapCut et importer tes vidéos',
    ar: 'تطبيق: نسطاليو CapCut ونحطو الفيديوهات',
    sub: 'CapCut pour PC, un nouveau projet et l’import des vidéos téléchargées',
    key: [
      'Télécharge CapCut sur capcut.com et choisis la version PC : elle offre plus d’options pour le montage.',
      'Depuis l’accueil de CapCut, crée un nouveau projet.',
      'Importe les vidéos téléchargées : le montage commence dans la vidéo suivante.',
    ],
    quiz: [
      {
        q: 'Quelle version de CapCut est conseillée pour monter ?',
        a: ['La version PC', 'Aucune : il faut un autre logiciel', 'Peu importe, elles sont identiques'],
        ok: 0,
        why: 'La version PC offre plus d’options pour le montage.',
      },
    ],
    todo: [
      'Télécharge CapCut pour PC sur capcut.com et installe-le',
      'Crée un nouveau projet',
      'Importe les vidéos téléchargées dans la leçon précédente',
    ],
  },
  // Ateliers pratiques filmés à l'écran (décembre 2026) : format long, avec chapitres cliquables (long: true, chap).
  // Exception assumée aux leçons de 2 minutes : on refait chaque geste avec le formateur (voir app.wk.* dans i18n/app.js).
  atCanva: {
    video: 'video/atelier-canva.mp4',
    d: 154.6,
    long: true,
    title: 'Atelier Canva : une image produit et un logo',
    ar: 'ورشة Canva: صورة للمنتج ولوغو',
    sub: 'Partir d’un modèle, le personnaliser, le télécharger, et créer un logo à ton nom',
    chap: [
      { at: 0, t: 'Canva et ses formats' },
      { at: 38, t: 'Chercher un modèle proche de ton produit' },
      { at: 51, t: 'Personnaliser le texte et le produit' },
      { at: 65, t: 'Télécharger en PNG ou en JPG' },
      { at: 82, t: 'Créer un logo à partir d’un modèle' },
      { at: 130, t: 'Retrouver tes créations' },
    ],
    key: [
      'Canva part d’un modèle : cherche ton type de produit et choisis un design proche de ce que tu veux.',
      'Remplace la photo, le texte et les couleurs : le modèle n’est qu’une base, la marque doit être la tienne.',
      'Télécharge en PNG pour garder la meilleure qualité ; le même chemin sert à créer ton logo.',
    ],
    quiz: [
      {
        q: 'Comment démarrer vite une image produit dans Canva ?',
        a: ['Partir d’une page blanche et tout dessiner', 'Chercher un modèle proche de ton produit, puis le personnaliser', 'Copier la pub d’un concurrent'],
        ok: 1,
        why: 'Un modèle donne la mise en page ; tu le rends unique avec ta photo, ton texte et tes couleurs.',
      },
    ],
    todo: [
      'Cherche dans Canva un modèle pour ton type de produit',
      'Remplace la photo et le texte par ceux de ton produit',
      'Télécharge l’image en PNG',
      'Crée un logo à partir d’un modèle avec le nom de ta boutique',
    ],
  },
  atCapcut: {
    video: 'video/atelier-capcut.mp4',
    d: 485,
    long: true,
    title: 'Atelier CapCut : monter ta pub de A à Z',
    ar: 'ورشة CapCut: نركبو الإشهار من الأول للآخر',
    sub: 'Installer CapCut pour PC, importer, passer en 9:16, textes, découpe, transitions, effets et export',
    chap: [
      { at: 0, t: 'Télécharger CapCut sur capcut.com' },
      { at: 40, t: 'Installer et ouvrir CapCut' },
      { at: 60, t: 'Créer un nouveau projet' },
      { at: 80, t: 'Importer tes vidéos' },
      { at: 180, t: 'La timeline et le format 9:16' },
      { at: 240, t: 'Ajouter un texte' },
      { at: 262, t: 'Les modèles de texte' },
      { at: 282, t: 'Styliser le texte, en arabe aussi' },
      { at: 352, t: 'Découper un plan' },
      { at: 383, t: 'Transitions, stickers et effets' },
      { at: 444, t: 'Exporter la vidéo' },
    ],
    key: [
      'La version PC de CapCut offre plus d’options : crée un projet et importe toutes tes vidéos d’un coup.',
      'Règle le format 9:16 avant de monter, puis coupe chaque plan pour ne garder que l’essentiel.',
      'Textes, transitions et effets servent le message : garde seulement ce qui aide à comprendre le produit, puis exporte.',
    ],
    quiz: [
      {
        q: 'Quel format régler pour une pub TikTok ou Reels ?',
        a: ['16:9', '9:16', 'Peu importe'],
        ok: 1,
        why: 'Le 9:16 remplit l’écran du téléphone : c’est le format des Reels, de TikTok et des stories.',
      },
    ],
    todo: [
      'Installe CapCut pour PC et crée un projet',
      'Importe les vidéos de ton produit et passe en 9:16',
      'Coupe les plans, ajoute un texte et une transition',
      'Exporte ta pub et regarde-la sur ton téléphone',
    ],
  },
  atElevenlabs: {
    video: 'video/atelier-elevenlabs.mp4',
    d: 223.5,
    long: true,
    title: 'Atelier ElevenLabs : une voix off en darija',
    ar: 'ورشة ElevenLabs: voix off بالدارجة',
    sub: 'Les offres, le Text to Speech en darija, les voix, le Voice Changer, le clonage et le lien avec Claude',
    chap: [
      { at: 0, t: 'Le tableau de bord ElevenLabs' },
      { at: 45, t: 'Les abonnements' },
      { at: 72, t: 'Text to Speech : écrire en darija' },
      { at: 80, t: 'Choisir une voix dans la bibliothèque' },
      { at: 110, t: 'Le modèle et les réglages' },
      { at: 125, t: 'Générer et écouter' },
      { at: 147, t: 'Le Voice Changer' },
      { at: 165, t: 'Cloner ta voix' },
      { at: 185, t: 'Relier ElevenLabs à Claude ou ChatGPT' },
    ],
    key: [
      'Le Text to Speech lit ton script : écris-le en darija et choisis une voix algérienne dans la bibliothèque.',
      'Les réglages changent le naturel de la voix : génère, écoute, ajuste, puis regénère.',
      'Le Voice Changer et le clonage gardent ta propre voix ; ne clone jamais la voix de quelqu’un sans son accord.',
    ],
    quiz: [
      {
        q: 'Pour une voix off en darija, que fais-tu d’abord ?',
        a: ['Écrire le script en darija et choisir une voix algérienne', 'Écrire en anglais et laisser l’IA traduire', 'Cloner la voix d’une célébrité'],
        ok: 0,
        why: 'La voix lit exactement ce que tu écris : un script en darija et une voix algérienne donnent un accent naturel.',
      },
    ],
    todo: [
      'Crée ton compte ElevenLabs',
      'Écris deux phrases de ton script en darija',
      'Teste trois voix et garde la plus naturelle',
      'Télécharge l’audio et pose-le sur ta vidéo dans CapCut',
    ],
  },
  atClaude: {
    video: 'video/atelier-claude-chatgpt.mp4',
    d: 282.2,
    long: true,
    title: 'Atelier Claude et ChatGPT : la visite',
    ar: 'ورشة Claude وChatGPT: جولة',
    sub: 'Conversations, projets, modèles, connecteurs et skills : les deux assistants de toute la formation',
    chap: [
      { at: 0, t: 'Pourquoi ces deux assistants' },
      { at: 36, t: 'Claude : conversations et historique' },
      { at: 53, t: 'Les projets' },
      { at: 57, t: 'Choisir le modèle' },
      { at: 70, t: 'Les connecteurs : Gmail, Drive…' },
      { at: 158, t: 'Les skills' },
      { at: 180, t: 'Exemple : un skill qui écrit tes prompts' },
      { at: 230, t: 'ChatGPT : plugins et skills' },
    ],
    key: [
      'Claude et ChatGPT servent dans toute la formation : scripts, hooks, prompts image et vidéo.',
      'Un projet garde tes consignes et tes fichiers : crée-en un par marque ou par client.',
      'Connecteurs et skills ajoutent des super-pouvoirs : lire tes fichiers, suivre toujours la même méthode.',
    ],
    quiz: [
      {
        q: 'À quoi sert un projet dans Claude ?',
        a: ['À garder les consignes et les fichiers d’une marque pour toutes tes conversations', 'À payer moins cher', 'À publier la pub'],
        ok: 0,
        why: 'Dans un projet, Claude connaît déjà ta marque : tu n’as pas à tout réexpliquer à chaque conversation.',
      },
    ],
    todo: [
      'Crée ton compte Claude et ton compte ChatGPT',
      'Crée un projet au nom de ta boutique avec la fiche de ton produit',
      'Demande cinq hooks pour ton produit',
      'Compare la réponse de Claude et celle de ChatGPT',
    ],
  },
  atHiggsfield: {
    video: 'video/atelier-higgsfield.mp4',
    d: 610.7,
    long: true,
    title: 'Atelier Higgsfield : la présentation',
    ar: 'ورشة Higgsfield: التقديم',
    sub: 'Les offres, l’image, la vidéo et ses modèles, l’audio, le lien avec Claude, l’agent et Cinema Studio',
    chap: [
      { at: 0, t: 'L’accueil et les offres' },
      { at: 76, t: 'Générer une image' },
      { at: 196, t: 'Générer une vidéo' },
      { at: 242, t: 'Les modèles prêts à l’emploi' },
      { at: 381, t: 'L’audio : voix et effets' },
      { at: 432, t: 'Relier Higgsfield à Claude' },
      { at: 483, t: 'L’agent de chat' },
      { at: 534, t: 'Cinema Studio et les projets' },
    ],
    key: [
      'Higgsfield réunit plusieurs modèles d’image, de vidéo et d’audio sur une seule plateforme, avec les mêmes crédits.',
      'Commence par une image propre de ton produit, puis anime-la en vidéo : c’est le chemin le plus fiable.',
      'Avant de générer, regarde le coût en crédits du modèle choisi : une vidéo coûte bien plus qu’une image.',
    ],
    quiz: [
      {
        q: 'Quel chemin est le plus fiable pour une vidéo de produit ?',
        a: ['Une image propre du produit, puis l’animer en vidéo', 'Un seul mot, et générer dix vidéos', 'Générer sans regarder les crédits'],
        ok: 0,
        why: 'L’image fixe le produit tel qu’il est ; la vidéo n’a plus qu’à l’animer, sans l’inventer.',
      },
    ],
    todo: [
      'Crée ton compte Higgsfield et repère les offres',
      'Génère une première image de ton produit',
      'Anime-la en une vidéo de 5 secondes',
      'Note le coût en crédits de chaque génération',
    ],
  },
  atImage: {
    video: 'video/atelier-image-generation.mp4',
    d: 401.5,
    long: true,
    title: 'Atelier : une image produit avec l’IA',
    ar: 'ورشة: صورة المنتج بالذكاء الاصطناعي',
    sub: 'Le Studio de prompts, la correction dans ChatGPT et la génération dans Higgsfield',
    chap: [
      { at: 0, t: 'Le chemin : Studio de prompts, ChatGPT, Higgsfield' },
      { at: 25, t: 'Studio de prompts : Image produit pro' },
      { at: 100, t: 'Faire corriger le prompt par ChatGPT' },
      { at: 181, t: 'Générer l’image dans Higgsfield' },
      { at: 234, t: 'Retoucher une photo et les autres fiches' },
      { at: 267, t: 'Améliorer le prompt et regénérer' },
      { at: 301, t: 'Comparer les résultats' },
      { at: 351, t: 'Garder et télécharger la meilleure' },
    ],
    key: [
      'Le Studio de prompts te donne un prompt complet en remplissant une fiche : produit, ambiance, format.',
      'Envoie le prompt et la photo de ton produit à ChatGPT pour qu’il l’adapte à ton produit exact.',
      'Génère plusieurs images, compare-les et ne garde que celle où le produit est fidèle (logo, texte, couleurs).',
    ],
    quiz: [
      {
        q: 'Sur quoi juges-tu d’abord une image produit générée ?',
        a: ['Sur la fidélité du produit : logo, texte et couleurs identiques', 'Sur le nombre d’effets', 'Sur la rapidité de génération'],
        ok: 0,
        why: 'Une belle image où le produit est faux trompe l’acheteur : la fidélité passe avant tout.',
      },
    ],
    todo: [
      'Remplis la fiche « Image produit pro » du Studio de prompts pour ton produit',
      'Fais corriger le prompt par ChatGPT avec la photo de ton produit',
      'Génère quatre images dans Higgsfield',
      'Garde la plus fidèle et note ce que tu changerais',
    ],
  },
  atVideo1: {
    video: 'video/atelier-video-generation.mp4',
    d: 481.6,
    long: true,
    title: 'Atelier : une vidéo produit avec l’IA (1/2)',
    ar: 'ورشة: فيديو المنتج بالذكاء الاصطناعي (1/2)',
    sub: 'Du Studio de prompts à Higgsfield : écrire le prompt vidéo, choisir le mouvement de caméra, générer',
    chap: [
      { at: 0, t: 'Higgsfield : l’espace vidéo' },
      { at: 20, t: 'Studio de prompts : Vidéo IA du produit' },
      { at: 60, t: 'Adapter le prompt avec ChatGPT' },
      { at: 160, t: 'Générer la vidéo en 9:16' },
      { at: 200, t: 'Le bloc « mouvement de caméra »' },
      { at: 280, t: 'Changer de mouvement : avancée lente' },
      { at: 320, t: 'Regénérer et regarder' },
      { at: 380, t: 'Une nouvelle version du prompt' },
      { at: 460, t: 'Le résultat' },
    ],
    key: [
      'Pars de l’image de ton produit et d’un prompt vidéo complet, puis adapte-le avec ChatGPT.',
      'Le mouvement de caméra est un bloc à part du prompt : change-le sans toucher au reste.',
      'Regarde chaque génération en entier avant de corriger : une seule modification à la fois.',
    ],
    quiz: [
      {
        q: 'La caméra ne bouge pas comme tu veux. Que changes-tu ?',
        a: ['Tout le prompt', 'Seulement le bloc du mouvement de caméra', 'Le produit'],
        ok: 1,
        why: 'Un prompt en blocs se corrige bloc par bloc : tu sais ainsi ce qui a amélioré le résultat.',
      },
    ],
    todo: [
      'Prépare le prompt vidéo de ton produit dans le Studio de prompts',
      'Adapte-le avec ChatGPT à partir de ton image',
      'Génère une vidéo de 5 secondes en 9:16',
      'Change seulement le mouvement de caméra et regénère',
    ],
  },
  atVideo2: {
    video: 'video/atelier-video-generation-2.mp4',
    d: 364.2,
    long: true,
    title: 'Atelier : une vidéo produit avec l’IA (2/2)',
    ar: 'ورشة: فيديو المنتج بالذكاء الاصطناعي (2/2)',
    sub: 'Corriger une vidéo ratée bloc par bloc : caméra, mouvement du personnage, produit et prompt négatif',
    chap: [
      { at: 0, t: 'Le problème : un mannequin figé' },
      { at: 15, t: 'ChatGPT analyse et réécrit le bloc caméra' },
      { at: 60, t: 'Regénérer et comparer' },
      { at: 106, t: 'Le bloc « mouvement du personnage »' },
      { at: 121, t: 'Le prompt négatif' },
      { at: 180, t: 'Générer et comparer les versions' },
      { at: 227, t: 'Renvoyer le résultat à ChatGPT' },
      { at: 258, t: 'Regénérer' },
      { at: 318, t: 'Le résultat final' },
    ],
    key: [
      'Décris ce qui ne va pas à ChatGPT, avec le prompt utilisé : il corrige le bon bloc.',
      'Le mouvement du personnage et celui du produit se décrivent à part, seconde par seconde.',
      'Le prompt négatif liste ce que tu ne veux pas : produit déformé, texte qui change, mouvements brusques.',
    ],
    quiz: [
      {
        q: 'À quoi sert le prompt négatif ?',
        a: ['À lister ce que la vidéo ne doit pas montrer', 'À rendre la vidéo plus sombre', 'À raccourcir la vidéo'],
        ok: 0,
        why: 'Il écarte les défauts connus : déformations, texte qui bouge, mouvements brusques.',
      },
    ],
    todo: [
      'Reprends ta vidéo de l’atelier précédent et note ce qui ne va pas',
      'Envoie le prompt et ta remarque à ChatGPT',
      'Ajoute un bloc de mouvement du personnage et un prompt négatif',
      'Regénère et compare les deux versions',
    ],
  },
  // Formation Sites & Apps : les trois vidéos de présentation de la plateforme (places réservées, à tourner).
  devPlateforme: {
    video: '',
    d: 0,
    title: 'Présentation de la plateforme Hooked Academy',
    ar: 'تقديم منصة Hooked Academy',
    sub: 'Ton espace, tes formations, ta progression et l’aide Claude',
    key: [
      'Ton espace élève réunit tes formations, ta progression et tes ressources.',
      'L’aide Claude répond à tes questions sur chaque leçon, à toute heure.',
      'Ta progression est enregistrée : tu reprends toujours là où tu t’es arrêté.',
    ],
    quiz: [
      {
        q: 'Où reprends-tu ta formation après une pause ?',
        a: ['Au tout début, à chaque fois', 'Là où tu t’es arrêté : ta progression est enregistrée', 'Il faut recréer un compte'],
        ok: 1,
        why: 'La plateforme garde ta progression et te ramène à ta dernière leçon.',
      },
    ],
    todo: [
      'Ouvre ton espace et repère tes formations',
      'Pose une première question à l’aide Claude',
      'Installe la plateforme sur ton téléphone pour suivre les leçons partout',
    ],
  },
  devFormation: {
    video: '',
    d: 0,
    title: 'Visite de la Formation Sites & Apps',
    ar: 'جولة في تكوين المواقع والتطبيقات',
    sub: 'Les modules, la leçon vidéo, les prompts à copier, l’exercice et le quiz',
    key: [
      'La formation est découpée en modules, et chaque module en courtes leçons vidéo.',
      'Sous chaque vidéo : l’essentiel, des cartes mémo, l’exercice et les prompts prêts à copier pour ton agent.',
      'Les leçons « Pratique » se font en même temps que la vidéo, sur ton fil rouge.',
    ],
    quiz: [
      {
        q: 'Que fais-tu des prompts donnés sous une leçon ?',
        a: ['Rien, ils sont décoratifs', 'Je les copie, je complète les crochets et je les envoie à mon agent', 'Je les apprends par cœur'],
        ok: 1,
        why: 'Chaque prompt est prêt à l’emploi : tu complètes les crochets avec ton projet et tu l’envoies à Claude Code ou Codex.',
      },
    ],
    todo: [
      'Ouvre la formation et parcours la liste des modules',
      'Repère une leçon « Pratique » et ses prompts à copier',
      'Choisis le commerce qui sera ton fil rouge',
    ],
  },
  devProjet: {
    video: '',
    d: 0,
    title: 'Le projet final et ton certificat',
    ar: 'المشروع النهائي والشهادة',
    sub: 'Trois projets en ligne, le rendu, le retour de l’équipe et ton certificat',
    key: [
      'Le projet final : un site vitrine, une application et une démo, tous en ligne.',
      'Tu rends les liens de tes projets ; l’équipe les analyse et te fait un retour.',
      'Ton certificat vient après la validation du projet final.',
    ],
    quiz: [
      {
        q: 'Comment obtiens-tu ton certificat ?',
        a: ['En regardant les vidéos', 'En rendant ton projet final, analysé par l’équipe', 'En payant un supplément'],
        ok: 1,
        why: 'Le certificat vient après le projet final : l’équipe l’analyse et te fait un retour.',
      },
    ],
    todo: [
      'Lis le brief du projet final dans le dernier module',
      'Note le commerce de ton fil rouge et ce que tu veux lui construire',
      'Garde tes meilleurs exercices : ils serviront pour le projet final',
    ],
  },
};

/** Leçon vidéo `nom` sous l'identifiant `id` (un objet neuf à chaque appel : chaque formation a le sien). */
export function leconEcran(nom, id, n) {
  const v = VIDEOS[nom];
  return {
    id,
    n,
    title: v.title,
    ar: v.ar,
    ...(v.video ? { video: v.video, voice: true } : { soon: true }),
    screen: true,
    ...(v.long ? { long: true, chap: (v.chap || []).map((c) => ({ ...c })) } : {}),
    scenes: [{ type: 'title', sub: v.sub, d: v.d || 60 }],
    key: [...v.key],
    quiz: v.quiz.map((q) => ({ ...q, a: [...q.a] })),
    todo: [...v.todo],
  };
}
