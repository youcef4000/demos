// Studio de prompts : champs et options ajoutés en décembre 2026 (voir data/prompts.js, qui assemble tout).
// Réservé aux comptes connectés, comme data/prompts.js (liste MEMBERS du serveur).

const T = (fr, en, ar) => ({ fr, en, ar });
const F = (label, ph, ex, tip, more = {}) => ({ label: T(...label), ph: T(...ph), ex: T(...ex), tip: T(...tip), ...more });

export const FIELDS_PLUS = {
  who: F(
    ['La personne', 'The person', 'الشخص'],
    ['Ex. : une femme de 30 ans, foulard beige, sourire discret', 'E.g. a 30-year-old woman, beige scarf, soft smile', 'مثال: امرأة عمرها 30 سنة، خمار بيج، ابتسامة خفيفة'],
    ['un homme algérien de 30 ans, barbe courte, chemise en lin beige, air détendu', 'a 30-year-old Algerian man, short beard, beige linen shirt, relaxed look', 'رجل جزائري عمره 30 سنة، لحية قصيرة، قميص كتان بيج، مظهر هادئ'],
    ['Décris l’âge, les vêtements et l’attitude : la personne restera la même d’une image à l’autre.', 'Describe age, clothes and attitude: the person stays the same from one image to the next.', 'صِف العمر والملابس والهيئة: يبقى الشخص نفسه من صورة إلى أخرى.'],
  ),
  det: F(
    ['Le détail à montrer', 'The detail to show', 'التفصيل المراد إظهاره'],
    ['Ex. : les coutures du cuir', 'E.g. the leather stitching', 'مثال: خياطة الجلد'],
    ['les gouttes de parfum sur le verre et le bouchon doré', 'the perfume droplets on the glass and the gold cap', 'قطرات العطر على الزجاج والغطاء الذهبي'],
    ['Un seul détail : c’est lui que l’œil doit voir en premier.', 'One detail only: it’s what the eye must see first.', 'تفصيل واحد فقط: هو أول ما يجب أن تراه العين.'],
  ),
  fly: F(
    ['Ce qui vole autour', 'What flies around it', 'ما يتطاير حوله'],
    ['Ex. : des pétales de rose et des gouttes d’eau', 'E.g. rose petals and water drops', 'مثال: بتلات ورد وقطرات ماء'],
    ['des éclats de bois de oud, des pétales de rose et une fine brume dorée', 'oud wood chips, rose petals and a fine golden mist', 'شظايا خشب العود وبتلات ورد وضباب ذهبي خفيف'],
    ['Choisis de vrais ingrédients de ton produit : l’image raconte quelque chose de vrai.', 'Pick real ingredients of your product: the image tells something true.', 'اختر مكونات حقيقية من منتجك: الصورة تقول شيئًا صادقًا.'],
  ),
  wow: F(
    ['La surprise', 'The surprise', 'المفاجأة'],
    ['Ex. : une chaussure grande comme un bus garée dans la rue', 'E.g. a shoe as big as a bus parked in the street', 'مثال: حذاء بحجم حافلة مركون في الشارع'],
    ['un flacon de parfum haut comme un immeuble, posé au milieu d’une place, avec des passants qui lèvent la tête', 'a perfume bottle as tall as a building standing in the middle of a square, passers-by looking up', 'قارورة عطر بارتفاع عمارة في وسط ساحة والمارة يرفعون رؤوسهم'],
    ['Une seule chose impossible, visible dès la première image.', 'One impossible thing, visible from the very first frame.', 'شيء واحد مستحيل يظهر من أول صورة.'],
  ),
  sa: F(
    ['Début (0 à 3 s)', 'Start (0 to 3 s)', 'البداية (0 إلى 3 ث)'],
    ['Ex. : très gros plan, une main ouvre le coffret', 'E.g. extreme close-up, a hand opens the box', 'مثال: لقطة قريبة جدًا، يد تفتح العلبة'],
    ['très gros plan : une main ouvre le coffret, une lumière dorée sort de la boîte', 'extreme close-up: a hand opens the gift box, golden light comes out', 'لقطة قريبة جدًا: يد تفتح العلبة ويخرج منها ضوء ذهبي'],
    ['Commence par l’image la plus forte : c’est elle qui arrête le pouce.', 'Start with the strongest image: it’s what stops the thumb.', 'ابدأ بأقوى صورة: هي التي توقف التمرير.'],
  ),
  sb: F(
    ['Milieu (3 à 10 s)', 'Middle (3 to 10 s)', 'الوسط (3 إلى 10 ث)'],
    ['Ex. : il se parfume devant le miroir', 'E.g. he sprays it in front of the mirror', 'مثال: يتعطّر أمام المرآة'],
    ['plan moyen : un homme se parfume devant un miroir puis ajuste sa chemise', 'medium shot: a man sprays the perfume in front of a mirror, then adjusts his shirt', 'لقطة متوسطة: رجل يتعطّر أمام المرآة ثم يعدّل قميصه'],
    ['Montre le produit utilisé : c’est ta preuve.', 'Show the product in use: that’s your proof.', 'أظهر المنتج وهو يُستعمل: هذا دليلك.'],
  ),
  sc: F(
    ['Fin (10 à 15 s)', 'End (10 to 15 s)', 'النهاية (10 إلى 15 ث)'],
    ['Ex. : le produit seul, fond simple', 'E.g. the product alone, plain background', 'مثال: المنتج وحده على خلفية بسيطة'],
    ['le flacon seul sur une table en marbre, la caméra s’arrête, place libre au-dessus', 'the bottle alone on a marble table, the camera stops, empty space above', 'القارورة وحدها على طاولة رخام، تتوقف الكاميرا مع مساحة فارغة في الأعلى'],
    ['Finis sur le produit, avec de la place pour ton texte au montage.', 'End on the product, with room for your text in the edit.', 'اختم بالمنتج مع مساحة لنصك في المونتاج.'],
  ),
  start: F(
    ['Image de début', 'Start image', 'صورة البداية'],
    ['Ex. : le flacon fermé sur la table', 'E.g. the closed bottle on the table', 'مثال: القارورة مغلقة على الطاولة'],
    ['le coffret fermé, vu de face', 'the closed gift box, front view', 'العلبة مغلقة، من الأمام'],
    ['Les deux images doivent avoir le même cadrage et la même lumière.', 'Both images need the same framing and light.', 'يجب أن يكون للصورتين التأطير والإضاءة نفسهما.'],
  ),
  end: F(
    ['Image de fin', 'End image', 'صورة النهاية'],
    ['Ex. : le flacon ouvert, bouchon posé à côté', 'E.g. the open bottle, cap beside it', 'مثال: القارورة مفتوحة والغطاء بجانبها'],
    ['le coffret ouvert avec le flacon debout devant', 'the open gift box with the bottle standing in front', 'العلبة مفتوحة والقارورة واقفة أمامها'],
    ['Décris ce qu’on voit à la fin, pas l’histoire entière.', 'Describe what we see at the end, not the whole story.', 'صِف ما نراه في النهاية لا القصة كلها.'],
  ),
  nxt: F(
    ['Ce qui se passe ensuite', 'What happens next', 'ماذا يحدث بعد ذلك'],
    ['Ex. : elle pose le flacon et sourit', 'E.g. she puts the bottle down and smiles', 'مثال: تضع القارورة وتبتسم'],
    ['il repose le flacon sur la table et sort de la pièce en souriant', 'he puts the bottle back on the table and leaves the room smiling', 'يعيد القارورة إلى الطاولة ويخرج من الغرفة مبتسمًا'],
    ['Une seule action, qui part de la dernière image.', 'One action, starting from the last frame.', 'حركة واحدة تنطلق من آخر صورة.'],
  ),
  snd: F(
    ['Le son voulu', 'The sound you want', 'الصوت المطلوب'],
    ['Ex. : un bouchon en verre qui s’ouvre', 'E.g. a glass stopper opening', 'مثال: غطاء زجاجي يُفتح'],
    ['un bouchon en verre qui s’ouvre avec un petit « pop », puis deux pressions de spray', 'a glass stopper opening with a soft pop, then two sprays', 'غطاء زجاجي يُفتح مع صوت « بوب » خفيف ثم رشّتان'],
    ['Décris l’objet, le geste et l’ordre des bruits.', 'Describe the object, the gesture and the order of sounds.', 'صِف الشيء والحركة وترتيب الأصوات.'],
  ),
  rev: F(
    ['Le vrai avis du client', 'The real customer review', 'رأي الزبون الحقيقي'],
    ['Colle le message du client, tel quel', 'Paste the customer’s message, as is', 'الصق رسالة الزبون كما هي'],
    ['« Salam, reçu hier à Sétif, mon mari a adoré, l’odeur tient encore ce matin. Merci pour la rapidité » (exemple)', '“Salam, got it yesterday in Setif, my husband loved it, the scent is still there this morning. Thanks for the quick delivery” (example)', '« السلام، وصلني أمس في سطيف، زوجي أحبه كثيرًا والرائحة باقية هذا الصباح. شكرًا على السرعة » (مثال)'],
    ['Seulement un vrai avis, avec l’accord du client : un faux avis fait perdre la confiance et enfreint les règles des plateformes.', 'Only a real review, with the customer’s consent: a fake one loses trust and breaks platform rules.', 'رأي حقيقي فقط وبموافقة الزبون: الرأي المزيف يُفقد الثقة ويخالف قواعد المنصات.'],
    { area: true, tag: 'customer_review' },
  ),
  idea: F(
    ['Ton idée', 'Your idea', 'فكرتك'],
    ['Ex. : une app pour prendre rendez-vous chez le coiffeur', 'E.g. an app to book a haircut', 'مثال: تطبيق لحجز موعد عند الحلاق'],
    ['une application simple où les clientes d’un salon choisissent un service et un créneau', 'a simple app where salon customers pick a service and a time slot', 'تطبيق بسيط تختار فيه زبونات الصالون الخدمة والموعد'],
    ['Une phrase suffit : l’IA posera les questions qui manquent.', 'One sentence is enough: the AI will ask what’s missing.', 'جملة واحدة تكفي: سيسأل الذكاء الاصطناعي عمّا ينقص.'],
  ),
  users: F(
    ['Qui va l’utiliser', 'Who will use it', 'من سيستعمله'],
    ['Ex. : les clientes, sur leur téléphone', 'E.g. customers, on their phone', 'مثال: الزبونات على هواتفهن'],
    ['les clientes sur leur téléphone, et la gérante du salon sur son ordinateur', 'customers on their phones, and the salon owner on her computer', 'الزبونات على الهاتف، وصاحبة الصالون على الحاسوب'],
    ['Dis qui l’utilise et sur quel appareil.', 'Say who uses it and on which device.', 'قل من يستعمله وعلى أي جهاز.'],
  ),
  insp: F(
    ['Ce que tu aimes', 'What you like', 'ما يعجبك'],
    ['Ex. : un site de magazine, grandes photos, peu de texte', 'E.g. a magazine-like site, big photos, little text', 'مثال: موقع يشبه مجلة، صور كبيرة ونص قليل'],
    ['l’ambiance d’un magazine de mode : grandes photos, beaucoup d’espace, une seule couleur forte', 'a fashion magazine feel: big photos, lots of space, one strong colour', 'أجواء مجلة أزياء: صور كبيرة ومساحات واسعة ولون قوي واحد'],
    ['Décris une ambiance, ou joins une capture d’un site que tu aimes.', 'Describe a mood, or attach a screenshot of a site you like.', 'صِف الأجواء أو أرفق لقطة من موقع يعجبك.'],
  ),
  msg: F(
    ['Le message du client', 'The customer’s message', 'رسالة الزبون'],
    ['Colle son message, sans son nom ni son numéro', 'Paste the message, without name or number', 'الصق الرسالة دون الاسم أو الرقم'],
    ['« Salam, c’est combien ? Et c’est un original ? J’ai déjà été arnaqué une fois. »', '“Salam, how much is it? And is it an original? I got scammed once already.”', '« السلام، بكم؟ وهل هو أصلي؟ لقد خُدعت مرة من قبل. »'],
    ['Colle ses mots exacts : la réponse sera dans son ton. Retire son nom et son numéro.', 'Paste the exact words: the answer will match the tone. Remove name and number.', 'الصق كلماته كما هي: سيكون الرد بنفس النبرة. احذف الاسم والرقم.'],
    { area: true, tag: 'customer_message' },
  ),
  nums: F(
    ['Les chiffres de ta pub', 'Your ad’s numbers', 'أرقام إعلانك'],
    ['Budget dépensé, impressions, clics, messages, commandes, nombre de jours', 'Amount spent, impressions, clicks, messages, orders, number of days', 'المبلغ المصروف، مرات الظهور، النقرات، الرسائل، الطلبات، عدد الأيام'],
    ['Pub A : 6 000 DA, 41 000 vues, 520 clics, 38 messages, 6 commandes, 4 jours. Pub B : 6 000 DA, 38 000 vues, 290 clics, 31 messages, 9 commandes, 4 jours. (exemple)', 'Ad A: 6,000 DZD, 41,000 views, 520 clicks, 38 messages, 6 orders, 4 days. Ad B: 6,000 DZD, 38,000 views, 290 clicks, 31 messages, 9 orders, 4 days. (example)', 'الإعلان أ: 6000 دج، 41000 مشاهدة، 520 نقرة، 38 رسالة، 6 طلبات، 4 أيام. الإعلان ب: 6000 دج، 38000 مشاهدة، 290 نقرة، 31 رسالة، 9 طلبات، 4 أيام. (مثال)'],
    ['Recopie les chiffres du gestionnaire de publicités, ou joins une capture.', 'Copy the numbers from the ads manager, or attach a screenshot.', 'انسخ الأرقام من مدير الإعلانات أو أرفق لقطة شاشة.'],
    { area: true, tag: 'ad_results' },
  ),
  comp: F(
    ['Tes concurrents', 'Your competitors', 'منافسوك'],
    ['Pour chacun : nom, prix, ce qu’il promet, ce que disent les commentaires', 'For each: name, price, promise, what comments say', 'لكل واحد: الاسم، السعر، الوعد، ما تقوله التعليقات'],
    ['Boutique 1 : 3 900 DA, « tenue 12 h », commentaires sur les retards de livraison. Boutique 2 : 6 500 DA, belle boîte, répond peu aux messages. (exemple)', 'Shop 1: 3,900 DZD, “lasts 12 h”, comments about late delivery. Shop 2: 6,500 DZD, nice box, rarely answers messages. (example)', 'المتجر 1: 3900 دج، « يدوم 12 ساعة »، تعليقات عن تأخر التوصيل. المتجر 2: 6500 دج، علبة جميلة، قليل الرد على الرسائل. (مثال)'],
    ['Note seulement ce que tu as vraiment vu sur leurs pages.', 'Only note what you really saw on their pages.', 'اكتب فقط ما رأيته فعلًا في صفحاتهم.'],
    { area: true, tag: 'competitors' },
  ),
  job: F(
    ['Ce que tu veux faire', 'What you want to do', 'ما تريد فعله'],
    ['Ex. : préparer le lancement de ma boutique', 'E.g. prepare my store launch', 'مثال: التحضير لإطلاق متجري'],
    ['lancer une boutique de parfums en ligne avec un petit budget, en un mois', 'launch an online perfume store on a small budget, within a month', 'إطلاق متجر عطور على الإنترنت بميزانية صغيرة خلال شهر'],
    ['Écris-le avec tes mots, même si c’est flou.', 'Write it in your own words, even if it’s vague.', 'اكتبه بكلماتك حتى لو كان غير واضح.'],
  ),
  txt: F(
    ['2 ou 3 textes écrits par toi', '2 or 3 texts you wrote', 'نصّان أو ثلاثة كتبتها أنت'],
    ['Colle des messages ou des publications que tu as écrits', 'Paste messages or posts you wrote', 'الصق رسائل أو منشورات كتبتها'],
    ['« Bonjour tout le monde, petit arrivage ce matin. J’ai mis de côté 3 coffrets pour les plus rapides, dites-moi. » / « On me demande souvent si ça tient. Franchement, sur moi, jusqu’au soir. »', '“Hi everyone, small restock this morning. I kept 3 boxes aside for the quickest, let me know.” / “People often ask if it lasts. Honestly, on me, until evening.”', '« السلام عليكم، وصلت كمية صغيرة هذا الصباح. تركت 3 علب جانبًا للأسرع، أخبروني. » / « يسألونني كثيرًا هل يدوم. بصراحة، عندي يبقى حتى المساء. »'],
    ['Plus tes textes sont naturels, plus l’IA écrira comme toi.', 'The more natural your texts, the more the AI writes like you.', 'كلما كانت نصوصك طبيعية كتب الذكاء الاصطناعي مثلك.'],
    { area: true, tag: 'my_writing' },
  ),
  ans: F(
    ['La réponse à revoir', 'The answer to review', 'الإجابة المراد مراجعتها'],
    ['Colle ici ce que l’IA t’a répondu', 'Paste the AI’s answer here', 'الصق هنا ما أجابك به الذكاء الاصطناعي'],
    ['« Notre parfum révolutionnaire vous transportera dans un univers unique d’élégance et de raffinement incomparable. »', '“Our revolutionary perfume will take you into a unique world of elegance and unmatched refinement.”', '« عطرنا الثوري سيأخذكم إلى عالم فريد من الأناقة والرقي الذي لا يُضاهى. »'],
    ['Colle la réponse complète : la critique sera précise.', 'Paste the full answer: the critique will be precise.', 'الصق الإجابة كاملة: سيكون النقد دقيقًا.'],
    { area: true, tag: 'answer_to_review' },
  ),
  ab: F(
    ['Les choix possibles', 'The options', 'الخيارات الممكنة'],
    ['Ex. : 1) vendre à 3 900 DA livré, 2) vendre à 3 400 DA hors livraison', 'E.g. 1) sell at 3,900 DZD delivered, 2) sell at 3,400 DZD plus delivery', 'مثال: 1) البيع بـ 3900 دج مع التوصيل، 2) البيع بـ 3400 دج دون التوصيل'],
    ['1) commencer par un seul parfum et bien le présenter ; 2) proposer 10 parfums dès le début', '1) start with a single perfume and present it well; 2) offer 10 perfumes from the start', '1) البدء بعطر واحد وتقديمه جيدًا؛ 2) عرض 10 عطور منذ البداية'],
    ['Deux ou trois choix suffisent.', 'Two or three options are enough.', 'خياران أو ثلاثة تكفي.'],
    { area: true, tag: 'options' },
  ),
  topic: F(
    ['Le sujet', 'The topic', 'الموضوع'],
    ['Ex. : à quoi sert le pixel Meta', 'E.g. what the Meta pixel is for', 'مثال: ما فائدة بكسل ميتا'],
    ['comment Meta choisit à qui montrer ma pub', 'how Meta decides who sees my ad', 'كيف تختار ميتا من يرى إعلاني'],
    ['Une seule question à la fois : la réponse sera plus claire.', 'One question at a time: the answer will be clearer.', 'سؤال واحد في كل مرة: ستكون الإجابة أوضح.'],
  ),
};

const num = (values) => Object.fromEntries(values.map((v) => [v, { name: T(String(v), String(v), String(v)), say: T(String(v), String(v), String(v)) }]));
const V = (name, say) => ({ name: T(...name), say: typeof say === 'string' ? T(say, say, say) : T(...say) });

export const OPTS_PLUS = {
  nc: { label: T('Combien', 'How many', 'كم'), values: num([4, 6, 8]) },
  slides: { label: T('Nombre de pages', 'Number of slides', 'عدد الصفحات'), values: num([5, 7, 9]) },
  eps: { label: T('Épisodes', 'Episodes', 'الحلقات'), values: num([5, 7, 10]) },
  days: { label: T('Jours', 'Days', 'الأيام'), values: num([7, 14, 30]) },
  sdur: { label: T('Durée (secondes)', 'Length (seconds)', 'المدة (ثوانٍ)'), values: num([2, 5, 10]) },
  season: {
    label: T('Occasion', 'Occasion', 'المناسبة'),
    values: {
      ramadan: V(['Ramadan', 'Ramadan', 'رمضان'], 'a calm Ramadan evening at home: a brass lantern, a small plate of dates, a glass of tea, warm low light'),
      aid: V(['Aïd', 'Eid', 'العيد'], 'Eid morning at home: a tray of traditional pastries, a neatly folded new outfit, bright soft morning light'),
      mariage: V(['Mariage', 'Wedding', 'العرس'], 'an elegant Algerian wedding table: white flowers, gold details, soft candlelight'),
      rentree: V(['Rentrée', 'Back to school', 'الدخول المدرسي'], 'a back-to-school desk: notebooks, a pencil case, a school bag, clear morning light'),
      ete: V(['Été', 'Summer', 'الصيف'], 'a summer afternoon by the Mediterranean: a white towel, a slice of watermelon, bright sun and crisp shadows'),
      hiver: V(['Hiver', 'Winter', 'الشتاء'], 'a cosy winter evening: a wool blanket, a steaming cup, rain on the window, warm lamp light'),
    },
  },
  mus: {
    label: T('Ambiance', 'Mood', 'الأجواء'),
    values: {
      energie: V(['Énergique', 'Energetic', 'حماسية'], 'upbeat and confident modern pop-electronic, around 120 BPM, punchy drums, short synth hook'),
      elegant: V(['Élégante', 'Elegant', 'أنيقة'], 'elegant and minimal, around 85 BPM, soft piano, warm bass, light percussion'),
      oriental: V(['Orientale moderne', 'Modern oriental', 'شرقية عصرية'], 'modern track with North African colours, around 100 BPM, oud and light darbuka over a clean electronic beat'),
      doux: V(['Douce', 'Gentle', 'هادئة'], 'gentle and warm, around 75 BPM, acoustic guitar, soft pads, no strong drums'),
    },
  },
  host: {
    label: T('Où le publier', 'Where to publish', 'أين يُنشر'),
    values: {
      pages: V(['GitHub Pages', 'GitHub Pages', 'GitHub Pages'], 'GitHub Pages'),
      vercel: V(['Vercel / Netlify', 'Vercel / Netlify', 'Vercel / Netlify'], 'Vercel ou Netlify'),
      hostinger: V(['Hostinger', 'Hostinger', 'Hostinger'], 'Hostinger'),
    },
  },
  home: {
    label: T('Où l’enregistrer', 'Where to save it', 'أين يُحفظ'),
    values: {
      claude: V(['Projet Claude', 'Claude Project', 'مشروع Claude'], ['un Projet Claude', 'a Claude Project', 'مشروع Claude']),
      chatgpt: V(['Projet ChatGPT', 'ChatGPT Project', 'مشروع ChatGPT'], ['un Projet ChatGPT', 'a ChatGPT Project', 'مشروع ChatGPT']),
      gem: V(['Gem de Gemini', 'Gemini Gem', 'Gem في Gemini'], ['un Gem de Gemini', 'a Gemini Gem', 'Gem في Gemini']),
    },
  },
};

/** Après la première réponse : des phrases à coller dans la même conversation (une demande à la fois). */
export const FOLLOW = {
  creative: [
    T('Garde le n° 3 et écris-moi 5 variantes, une seule chose change à chaque fois.', 'Keep no. 3 and write 5 variations, changing only one thing each time.', 'احتفظ بالرقم 3 واكتب لي 5 نسخ، مع تغيير شيء واحد في كل مرة.'),
    T('Plus court et plus parlé : comme si je le disais à un ami.', 'Shorter and more spoken: as if I were telling a friend.', 'أقصر وأقرب إلى الكلام: كأنني أقوله لصديق.'),
    T('Qu’est-ce qui sonne faux ou « écrit par une IA » ici ? Corrige-le.', 'What sounds fake or “written by an AI” here? Fix it.', 'ما الذي يبدو مصطنعًا أو « مكتوبًا بالذكاء الاصطناعي » هنا؟ صحّحه.'),
  ],
  image: [
    T('Garde tout pareil, change seulement la lumière : plus douce, venant de la gauche.', 'Keep everything the same, change only the light: softer, coming from the left.', 'أبقِ كل شيء كما هو وغيّر الإضاءة فقط: أنعم وقادمة من اليسار.'),
    T('L’étiquette a changé : reprends exactement celle de ma photo.', 'The label changed: use exactly the one from my photo.', 'تغيّر الملصق: استعمل بالضبط الملصق الموجود في صورتي.'),
    T('Fais la même image en 9:16, avec de la place vide en haut pour un titre.', 'Make the same image in 9:16, with empty space at the top for a headline.', 'أنشئ الصورة نفسها بمقاس 9:16 مع مساحة فارغة في الأعلى لعنوان.'),
  ],
  video: [
    T('Garde tout pareil, ralentis seulement le mouvement de caméra.', 'Keep everything the same, only slow down the camera move.', 'أبقِ كل شيء كما هو وأبطئ حركة الكاميرا فقط.'),
    T('Le produit se déforme : garde une seule action, plus simple.', 'The product warps: keep one simpler action.', 'المنتج يتشوه: احتفظ بحركة واحدة أبسط.'),
    T('Enlève la musique, garde seulement les bruits de la scène.', 'Remove the music, keep only the sounds of the scene.', 'احذف الموسيقى واترك أصوات المشهد فقط.'),
  ],
  dev: [
    T('Montre-moi la preuve : ce que tu as lancé, et une capture sur téléphone.', 'Show me the proof: what you ran, and a phone screenshot.', 'أرني الدليل: ما الذي شغّلته، ولقطة على الهاتف.'),
    T('Explique-moi ce que tu as changé, en 5 lignes simples.', 'Explain what you changed, in 5 simple lines.', 'اشرح لي ما الذي غيّرته في 5 أسطر بسيطة.'),
    T('Sauvegarde cette version avant de continuer.', 'Save this version before going on.', 'احفظ هذه النسخة قبل المتابعة.'),
  ],
  vendre: [
    T('Plus court : 3 lignes, comme sur WhatsApp.', 'Shorter: 3 lines, like on WhatsApp.', 'أقصر: 3 أسطر كما في واتساب.'),
    T('Mets-toi à la place du client : qu’est-ce qui te ferait dire non ?', 'Put yourself in the customer’s place: what would make you say no?', 'ضع نفسك مكان الزبون: ما الذي يجعلك تقول لا؟'),
    T('Écris la même chose en darija, naturelle, pas traduite.', 'Write the same thing in darija, natural, not translated.', 'اكتب الشيء نفسه بالدارجة، بشكل طبيعي لا مترجم.'),
  ],
  mieux: [
    T('Donne-moi un exemple concret avec mon cas.', 'Give me a concrete example with my case.', 'أعطني مثالًا ملموسًا عن حالتي.'),
    T('De quoi n’es-tu pas sûr dans ta réponse ?', 'What are you unsure about in your answer?', 'ما الذي لست متأكدًا منه في إجابتك؟'),
    T('Fais la même réponse deux fois plus courte.', 'Give the same answer, half as long.', 'أعطني الإجابة نفسها بنصف الطول.'),
  ],
};
