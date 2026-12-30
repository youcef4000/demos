// Outils IA de la formation : à quoi ils servent, ce qui est gratuit, le premier prix, la leçon atelier.
// Utilisé par la landing (« Combien coûte l'IA pour commencer ? »), la page « Outils IA » de l'espace étudiant et les
// fiches PDF (tools/hooked-academy/fiches-lecons.mjs : id, name, url, ref).
// Prix en dollars US par mois, relevés en décembre 2026 sur les sites des outils (Kling : comparatifs, son site ne
// l'affiche qu'une fois connecté). Ils changent souvent : la page invite toujours à vérifier. CHECKED change avec eux.
// price : le premier prix payant, arrondi (0 = gratuit, null = pas de prix unique). Les totaux des budgets en sont calculés.
// ref : lien partenaire (parrainage) du formateur, affiché aux étudiants avec une mention claire ; perk : l'avantage
// que la plateforme donne à l'inscrit, seulement quand il est confirmé (sinon rien n'est promis).
// start : par où commencer dans sa catégorie ; know : ce qu'il faut savoir avant de payer.

export const CHECKED = '2026-12';

const T = (fr, en, ar) => ({ fr, en, ar });

export const OUTILS = [
  /* ------------------------------ Écrire ------------------------------ */
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', cat: 'ecrire', price: 8, lesson: 'ia1-l7', start: true,
    use: T('Hooks, scripts, textes d’annonce, images', 'Hooks, scripts, ad copy, images', 'الهوك والسكريبت ونصوص الإعلانات والصور'),
    free: T('Discussions sans limite, quelques images par jour', 'Unlimited chats, a few images per day', 'محادثات دون حد وبعض الصور يوميًا'),
    paid: T('Go : 8 $/mois. Plus : 20 $/mois, avec plus d’images et Codex', 'Go: $8/month. Plus: $20/month, with more images and Codex', 'Go: 8 دولارات شهريًا. Plus: 20 دولارًا شهريًا مع صور أكثر وCodex') },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai', ref: 'https://claude.ai/referral/OtTQNvbscA', cat: 'ecrire', price: 20, lesson: 'ia1-l9',
    use: T('Longs scripts, storyboards, projets clients, code', 'Long scripts, storyboards, client projects, code', 'السكريبتات الطويلة والستوري بورد ومشاريع الزبائن والكود'),
    free: T('Version gratuite, avec une limite par jour', 'Free version, with a daily limit', 'نسخة مجانية مع حد يومي'),
    paid: T('Pro : 20 $/mois, Claude Code compris', 'Pro: $20/month, Claude Code included', 'Pro: 20 دولارًا شهريًا ويشمل Claude Code'),
    know: T('Un seul assistant payant suffit : ChatGPT ou Claude, pas les deux.', 'One paid assistant is enough: ChatGPT or Claude, not both.', 'مساعد مدفوع واحد يكفي: ChatGPT أو Claude وليس الاثنين.') },

  /* ------------------------------ Images ------------------------------ */
  { id: 'gemini', name: 'Gemini · Nano Banana', url: 'https://gemini.google.com', cat: 'image', price: 5, lesson: 'ia2-l7', start: true,
    use: T('Photos de produit, retouches, affiches avec texte', 'Product photos, edits, posters with text', 'صور المنتجات والتعديلات والملصقات بالنص'),
    free: T('Oui, avec un nombre d’images limité', 'Yes, with a limited number of images', 'نعم مع عدد محدود من الصور'),
    paid: T('Google AI Plus : 5 $/mois. AI Pro : 20 $/mois', 'Google AI Plus: $5/month. AI Pro: $20/month', 'Google AI Plus: 5 دولارات شهريًا. AI Pro: 20 دولارًا شهريًا'),
    know: T('Nano Banana 3 est sorti en décembre 2026. Le même abonnement donne aussi des crédits vidéo dans Flow.', 'Nano Banana 3 came out in December 2026. The same subscription also gives video credits in Flow.', 'صدر Nano Banana 3 في ديسمبر 2026. الاشتراك نفسه يعطي أيضًا رصيد فيديو في Flow.') },
  { id: 'canva', name: 'Canva', url: 'https://www.canva.com', cat: 'image', price: 0, lesson: 'm5-l2',
    use: T('Carrousels, affiches, cartes « Commander »', 'Carousels, posters, “Order now” cards', 'الكاروسيل والملصقات وبطاقات « اطلب الآن »'),
    free: T('Suffisant pour la formation', 'Enough for the course', 'يكفي للتكوين'),
    paid: T('Pro, si tu veux tout le contenu et les outils IA', 'Pro, if you want all content and AI tools', 'Pro إذا أردت كل المحتوى وأدوات الذكاء الاصطناعي') },

  /* ------------------------------ Vidéo ------------------------------- */
  { id: 'veo', name: 'Google Flow', url: 'https://labs.google/flow', cat: 'video', price: 5, lesson: 'ia3-l6', start: true,
    use: T('Ta photo de produit devient une vidéo avec du son', 'Your product photo becomes a video with sound', 'صورة منتجك تصبح فيديو مع صوت'),
    free: T('Quelques essais. Ouvert en Algérie', 'A few tries. Available in Algeria', 'بعض التجارب. متاح في الجزائر'),
    paid: T('Avec Google AI Plus (5 $, 200 crédits) ou AI Pro (20 $, 1 000 crédits)', 'With Google AI Plus ($5, 200 credits) or AI Pro ($20, 1,000 credits)', 'مع Google AI Plus (5 دولارات، 200 رصيد) أو AI Pro (20 دولارًا، 1000 رصيد)'),
    know: T('La leçon montre Veo 3.1. Flow utilise maintenant surtout Gemini Omni : la méthode reste la même.', 'The lesson shows Veo 3.1. Flow now mostly uses Gemini Omni: the method stays the same.', 'الدرس يعرض Veo 3.1. ويستعمل Flow الآن غالبًا Gemini Omni: الطريقة تبقى نفسها.') },
  { id: 'kling', name: 'Kling', url: 'https://kling.ai', cat: 'video', price: 9, lesson: 'ia3-l7',
    use: T('Plusieurs plans dans une vidéo de 15 secondes', 'Several shots in one 15-second video', 'عدة لقطات في فيديو من 15 ثانية'),
    free: T('Quelques crédits pour essayer', 'A few credits to try', 'رصيد قليل للتجربة'),
    paid: T('Standard : environ 9 $/mois', 'Standard: about $9/month', 'Standard: حوالي 9 دولارات شهريًا'),
    know: T('Il ne parle ni français ni arabe : ajoute ta voix off au montage.', 'It speaks neither French nor Arabic: add your voice-over when editing.', 'لا يتكلم الفرنسية ولا العربية: أضف تعليقك الصوتي في المونتاج.') },
  { id: 'higgsfield', name: 'Higgsfield', url: 'https://higgsfield.ai', ref: 'https://higgsfield.ai?fpr=youcef-dc0219', cat: 'video', price: 19, lesson: 'ia6-l6',
    use: T('Plusieurs IA vidéo au même endroit, modèles de pubs', 'Several video AIs in one place, ad templates', 'عدة أدوات فيديو في مكان واحد وقوالب إعلانات'),
    free: T('L’essai change souvent : regarde sur le site', 'The trial changes often: check the website', 'التجربة المجانية تتغير كثيرًا: راجع الموقع'),
    paid: T('Starter : environ 19 $/mois', 'Starter: about $19/month', 'Starter: حوالي 19 دولارًا شهريًا'),
    know: T('Les meilleurs modèles ne sont pas dans toutes les offres : regarde la liste avant de payer.', 'The best models aren’t in every plan: check the list before paying.', 'أفضل النماذج ليست في كل الاشتراكات: راجع القائمة قبل الدفع.') },

  /* -------------------------- Voix et musique ------------------------- */
  { id: 'elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io', ref: 'https://try.elevenlabs.io/hbtya37nta0b', cat: 'voix', price: 6, lesson: 'ia4-l4', start: true,
    use: T('Voix off en français et en arabe, bruitages', 'Voice-overs in French and Arabic, sound effects', 'تعليق صوتي بالفرنسية والعربية ومؤثرات صوتية'),
    free: T('10 000 crédits par mois, pour t’entraîner seulement', '10,000 credits a month, for practice only', '10000 رصيد شهريًا للتدريب فقط'),
    paid: T('Starter : 6 $/mois, avec le droit de publier et ta voix clonée', 'Starter: $6/month, with publishing rights and your cloned voice', 'Starter: 6 دولارات شهريًا مع حق النشر واستنساخ صوتك'),
    know: T('Pour une pub publiée ou un client, il faut l’offre payante.', 'For a published ad or a client, you need the paid plan.', 'لإعلان منشور أو لزبون تحتاج إلى الاشتراك المدفوع.') },
  { id: 'suno', name: 'Suno', url: 'https://suno.com', cat: 'voix', price: 10,
    use: T('Une musique faite pour ta pub, à la bonne durée', 'Music made for your ad, at the right length', 'موسيقى لإعلانك بالمدة المناسبة'),
    free: T('50 crédits par jour, sans droit commercial', '50 credits a day, no commercial rights', '50 رصيدًا يوميًا دون حق تجاري'),
    paid: T('Pro : 10 $/mois, avec le droit commercial', 'Pro: $10/month, with commercial rights', 'Pro: 10 دولارات شهريًا مع الحق التجاري') },

  /* ------------------------------ Montage ----------------------------- */
  { id: 'capcut', name: 'CapCut', url: 'https://www.capcut.com', ref: 'https://www.capcut.com/capcut_pc_web/fission_receive?code=ifMmSl17713579&lng=fr-FR', cat: 'montage', price: 0, lesson: 'm5-l1', start: true,
    use: T('Couper, sous-titrer, mettre en musique, exporter', 'Cut, caption, add music, export', 'القص والترجمة والموسيقى والتصدير'),
    free: T('Suffisant pour la formation, sans logo si tu évites les éléments « Pro »', 'Enough for the course, no logo if you avoid “Pro” items', 'يكفي للتكوين دون شعار إذا تجنبت عناصر « Pro »'),
    paid: T('Pro, seulement si un outil bloqué te manque vraiment', 'Pro, only if you really need a locked feature', 'Pro فقط إذا احتجت فعلًا إلى أداة مقفلة'),
    know: T('Selon ta version, les sous-titres automatiques peuvent demander Pro.', 'Depending on your version, automatic captions may require Pro.', 'حسب نسختك قد تتطلب الترجمة التلقائية Pro.') },

  /* --------------------------- Sites & Apps --------------------------- */
  { id: 'claudecode', name: 'Claude Code', url: 'https://claude.ai/code', cat: 'site', price: 20, lesson: 'dv3-l2', start: true,
    use: T('Tu expliques le site ou l’app, il les construit', 'You describe the site or app, it builds it', 'تشرح الموقع أو التطبيق وهو يبنيه'),
    free: T('Non', 'No', 'لا'),
    paid: T('Compris dans Claude Pro : 20 $/mois', 'Included in Claude Pro: $20/month', 'ضمن Claude Pro: 20 دولارًا شهريًا') },
  { id: 'codex', name: 'Codex', url: 'https://chatgpt.com/codex', cat: 'site', price: 20, lesson: 'dv3-l3',
    use: T('Le même travail, si tu as déjà ChatGPT', 'The same job, if you already have ChatGPT', 'العمل نفسه إذا كان لديك ChatGPT'),
    free: T('Très limité', 'Very limited', 'محدود جدًا'),
    paid: T('Compris dans ChatGPT Plus : 20 $/mois', 'Included in ChatGPT Plus: $20/month', 'ضمن ChatGPT Plus: 20 دولارًا شهريًا') },
  { id: 'lovable', name: 'Lovable', url: 'https://lovable.dev', cat: 'site', price: 25, lesson: 'dv3-l7',
    use: T('Une première version d’app en quelques minutes, dans le navigateur', 'A first app version in minutes, in your browser', 'نسخة أولى من تطبيق في دقائق داخل المتصفح'),
    free: T('5 crédits par jour, 30 par mois au plus', '5 credits a day, 30 a month at most', '5 أرصدة يوميًا و30 شهريًا كحد أقصى'),
    paid: T('Pro : 25 $/mois', 'Pro: $25/month', 'Pro: 25 دولارًا شهريًا') },
  { id: 'github', name: 'GitHub', url: 'https://github.com', cat: 'site', price: 0, lesson: 'dv3-l4',
    use: T('Garder ton projet en sécurité et le mettre en ligne', 'Keep your project safe and put it online', 'حفظ مشروعك بأمان ونشره'),
    free: T('Oui, GitHub Pages compris pour les projets publics', 'Yes, GitHub Pages included for public projects', 'نعم ويشمل GitHub Pages للمشاريع العامة'),
    paid: T('Pas utile au début', 'Not needed at first', 'غير ضروري في البداية') },
  { id: 'supabase', name: 'Supabase', url: 'https://supabase.com', cat: 'site', price: 0, lesson: 'dv3-l5',
    use: T('Les comptes et les données de ton application', 'Your app’s accounts and data', 'حسابات تطبيقك وبياناته'),
    free: T('2 projets gratuits', '2 free projects', 'مشروعان مجانيان'),
    paid: T('Quand un client utilise l’app tous les jours', 'When a client uses the app every day', 'عندما يستعمل زبون التطبيق كل يوم') },
  { id: 'hostinger', name: 'Hostinger', url: 'https://www.hostinger.com/fr', ref: 'https://www.hostinger.com/fr?REFERRALCODE=EORYOUCEFD4E', cat: 'site', price: null, lesson: 'ia8-l2',
    perk: T('Réduction exclusive à l’inscription avec le lien Hooked Academy', 'Exclusive discount when you sign up with the Hooked Academy link', 'تخفيض حصري عند التسجيل برابط Hooked Academy'),
    use: T('Ton portfolio ou ta boutique, avec ton propre nom de domaine', 'Your portfolio or store, with your own domain name', 'البورتفوليو أو متجرك مع اسم نطاق خاص بك'),
    free: T('Non : utile quand tu présentes ton travail à des clients', 'No: useful once you pitch clients', 'لا: مفيد عندما تعرض عملك على الزبائن'),
    paid: T('Le prix dépend de la durée choisie', 'The price depends on the length you choose', 'السعر حسب المدة المختارة'),
    know: T('Regarde aussi le prix du renouvellement, souvent plus élevé.', 'Also check the renewal price, often higher.', 'انظر أيضًا إلى سعر التجديد وغالبًا ما يكون أعلى.') },
];

/** Les besoins, dans l'ordre d'une pub : icône, couleur (variables du studio de prompts) et un conseil. */
export const CATS = {
  ecrire: { icon: 'pen', c: 'var(--ps-role)', ...T('Écrire', 'Write', 'الكتابة'), tip: T('Un seul suffit pour les scripts et les textes.', 'One is enough for scripts and copy.', 'واحد يكفي للسكريبت والنصوص.') },
  image: { icon: 'image', c: 'var(--ps-method)', ...T('Images', 'Images', 'الصور'), tip: T('Pars toujours d’une vraie photo de ton produit.', 'Always start from a real photo of your product.', 'ابدأ دائمًا من صورة حقيقية لمنتجك.') },
  video: { icon: 'video', c: 'var(--ps-context)', ...T('Vidéo', 'Video', 'الفيديو'), tip: T('Essaie d’abord Flow, puis prends un deuxième outil si tu produis beaucoup.', 'Try Flow first, then add a second tool if you produce a lot.', 'جرّب Flow أولًا ثم أضف أداة ثانية إذا كنت تنتج كثيرًا.') },
  voix: { icon: 'mic', c: 'var(--ps-check)', ...T('Voix et musique', 'Voice and music', 'الصوت والموسيقى'), tip: T('Vérifie toujours le droit commercial avant de publier.', 'Always check commercial rights before publishing.', 'تحقق دائمًا من الحق التجاري قبل النشر.') },
  montage: { icon: 'scissors', c: 'var(--ps-brand)', ...T('Montage', 'Editing', 'المونتاج'), tip: T('La version gratuite suffit pour toute la formation.', 'The free version is enough for the whole course.', 'النسخة المجانية تكفي للتكوين كله.') },
  site: { icon: 'layout', c: 'var(--ps-task)', ...T('Sites & Apps', 'Sites & Apps', 'المواقع والتطبيقات'), tip: T('Un seul agent pour construire. Le reste est gratuit au début.', 'One agent to build. The rest is free at first.', 'وكيل واحد للبناء. والباقي مجاني في البداية.') },
};

// Les prompts ont leur propre page : le studio de prompts (#/prompts, data/prompts.js).

/**
 * Trois budgets de départ. kit : [outil, offre, prix] ; un prix à 0 = version gratuite ; « opt » = seulement si besoin.
 * min et max (dollars par mois) sont calculés : jamais écrits à la main.
 */
const total = (kit, opt) => Math.round(kit.reduce((n, k) => n + (opt || !k.opt ? k.price : 0), 0));
const F0 = T('Gratuit', 'Free', 'مجاني');
const plan = (id, price, name, opt) => ({ id, price, plan: typeof name === 'string' ? T(name, name, name) : name, ...(opt ? { opt: true } : {}) });
export const BUDGETS = [
  { id: 'apprendre',
    kit: [plan('chatgpt', 0, F0), plan('gemini', 0, F0), plan('elevenlabs', 0, F0), plan('capcut', 0, F0), plan('canva', 0, F0)],
    title: T('Pour apprendre', 'To learn', 'للتعلّم'),
    text: T('Les versions gratuites suffisent pour suivre la formation et faire tes exercices.', 'Free versions are enough to follow the course and do your exercises.', 'النسخ المجانية تكفي لمتابعة التكوين وإنجاز تمارينك.') },
  { id: 'produire',
    kit: [plan('gemini', 5, 'Google AI Plus'), plan('elevenlabs', 6, 'Starter'), plan('kling', 9, 'Standard', true), plan('capcut', 0, F0), plan('canva', 0, F0)],
    title: T('Pour publier tes pubs', 'To publish your ads', 'لنشر إعلاناتك'),
    text: T('Images et vidéos avec Google, voix avec ElevenLabs. Ajoute Kling si tu fais beaucoup de vidéos.', 'Images and videos with Google, voice with ElevenLabs. Add Kling if you make lots of videos.', 'الصور والفيديو مع Google والصوت مع ElevenLabs. أضف Kling إذا كنت تنتج فيديوهات كثيرة.') },
  { id: 'clients',
    kit: [plan('claude', 20, T('Pro (ou ChatGPT Plus)', 'Pro (or ChatGPT Plus)', 'Pro (أو ChatGPT Plus)')), plan('gemini', 20, 'Google AI Pro'), plan('elevenlabs', 6, 'Starter'), plan('kling', 9, 'Standard'), plan('higgsfield', 19, 'Starter', true), plan('capcut', 0, F0)],
    title: T('Pour travailler avec des clients', 'To work with clients', 'للعمل مع الزبائن'),
    text: T('À payer avec tes premiers contrats, pas avant.', 'Pay for it with your first contracts, not before.', 'ادفعها من عقودك الأولى لا قبلها.') },
].map((b) => ({ ...b, min: total(b.kit), max: total(b.kit, true), tools: b.kit.map((k) => k.id) }));
