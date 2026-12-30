"""Rubrique « Sites & Apps »."""
import pathlib
import zipfile

MODELES = pathlib.Path(__file__).resolve().parents[3] / 'formations/sites-et-apps/modeles'

BRIEF = dict(id='brief-site', pages=2, cat='sites', t='dev', les=['dv9-l1', 'dv13-l1', 'dv15-l1'], formats=['docx', 'pdf'],
    titre=('Brief d’un site ou d’une application', 'Website or app brief', 'ملخص موقع أو تطبيق (بريف)'),
    sous=('À remplir avec le client avant de construire. Colle-le ensuite à ton agent IA.', 'Fill it in with the client before building. Then paste it to your AI agent.', 'املأه مع الزبون قبل البناء ثم ألصقه لوكيل الذكاء الاصطناعي.'),
    blocs=[
        ('h', ('Le client et l’objectif', 'The client and the goal', 'الزبون والهدف')),
        ('champs', [(('Nom, activité, ville, liens actuels', 'Name, business, city, current links', 'الاسم، النشاط، المدينة، الروابط الحالية'), 1), (('Le problème à résoudre, en une phrase', 'The problem to solve, in one sentence', 'المشكل المراد حله في جملة'), 1), (('Comment on saura que c’est réussi', 'How we’ll know it worked', 'كيف نعرف أنه نجح'), 1), (('Personne qui valide', 'Person who approves', 'الشخص الذي يوافق'), 1)]),
        ('p', ('**Action principale du visiteur :** ☐ appeler  ☐ WhatsApp  ☐ réserver  ☐ acheter  ☐ formulaire', '**Visitor’s main action:** ☐ call  ☐ WhatsApp  ☐ book  ☐ buy  ☐ form', '**الفعل الرئيسي للزائر:** ☐ اتصال  ☐ واتساب  ☐ حجز  ☐ شراء  ☐ استمارة')),
        ('h', ('Les pages', 'The pages', 'الصفحات')),
        ('table', [('Page', 'Page', 'الصفحة'), ('Ce qu’on y trouve', 'What’s on it', 'ماذا تحتوي'), ('Action', 'Action', 'الفعل')], [[('Accueil', 'Home', 'الرئيسية'), '', ''], *[['', '', ''] for _ in range(4)]], [24, 52, 24]),
        ('h', ('Les données (application)', 'The data (app)', 'البيانات (تطبيق)')),
        ('table', [('Table', 'Table', 'الجدول'), ('Informations', 'Information', 'المعلومات'), ('Qui peut lire', 'Who can read', 'من يقرأ'), ('Qui peut modifier', 'Who can edit', 'من يعدّل')], [['', '', '', ''] for _ in range(3)], [20, 40, 20, 20]),
        ('h', ('Ce qui est dans le prix', 'What’s in the price', 'ما يشمله السعر')),
        ('table', [('Version 1', 'Version 1', 'النسخة 1'), ('Plus tard', 'Later', 'لاحقًا'), ('Pas prévu', 'Not included', 'غير مشمول')], [['\n\n\n', '', '']], [34, 33, 33]),
        ('h', ('Style et technique', 'Style and tech', 'الأسلوب والتقنية')),
        ('table', None, [[('3 sites qu’il aime, et pourquoi', '3 sites they like, and why', '3 مواقع تعجبه ولماذا'), ''], [('Couleurs, polices, logo', 'Colours, fonts, logo', 'الألوان، الخطوط، الشعار'), ''], [('Langues', 'Languages', 'اللغات'), ('☐ français   ☐ arabe   ☐ anglais', '☐ French   ☐ Arabic   ☐ English', '☐ فرنسية   ☐ عربية   ☐ إنجليزية')], [('Type', 'Type', 'النوع'), ('☐ site   ☐ application web   ☐ app mobile', '☐ website   ☐ web app   ☐ mobile app', '☐ موقع   ☐ تطبيق ويب   ☐ تطبيق هاتف')], [('Paiement en ligne', 'Online payment', 'الدفع الإلكتروني'), ('☐ non   ☐ CIB / Edahabia   ☐ autre', '☐ no   ☐ CIB / Edahabia   ☐ other', '☐ لا   ☐ CIB / الذهبية   ☐ آخر')], [('Domaine et hébergement', 'Domain and hosting', 'النطاق والاستضافة'), ('Au nom du client : ☐ oui   ☐ à créer', 'In the client’s name: ☐ yes   ☐ to create', 'باسم الزبون: ☐ نعم   ☐ يُنشأ')], [('Budget, acompte, date', 'Budget, deposit, date', 'الميزانية، التسبيق، التاريخ'), '']], [36, 64]),
        ('h', ('Le client m’envoie avant le [date]', 'The client sends me before [date]', 'يرسل لي الزبون قبل [التاريخ]')),
        ('check', [('Logo et photos', 'Logo and photos', 'الشعار والصور'), ('Textes, prix, horaires, adresse', 'Text, prices, hours, address', 'النصوص، الأسعار، المواقيت، العنوان'), ('Accès au nom de domaine, s’il existe', 'Domain access, if there is one', 'الوصول إلى النطاق إن وُجد')]),
    ])

LIVR = dict(id='checklist-livraison-site', pages=1, cat='sites', t='dev', les=['dv14-l2', 'dv4-l5', 'dv8-l8'], formats=['pdf'],
    titre=('Check-list de livraison d’un site', 'Website delivery checklist', 'قائمة تسليم موقع'),
    sous=('À cocher avant de dire au client « c’est en ligne ».', 'Tick it before telling the client “it’s live”.', 'أكملها قبل أن تقول للزبون «الموقع متاح».'),
    blocs=[
        ('h', ('Ça marche', 'It works', 'يعمل')), ('check', [('Chaque page s’ouvre, chaque bouton mène au bon endroit', 'Every page opens, every button goes to the right place', 'كل صفحة تُفتح وكل زر يؤدي إلى مكانه'), ('Formulaires testés : le message arrive vraiment, pas en spam', 'Forms tested: the message really arrives, not in spam', 'الاستمارات مجرّبة: الرسالة تصل فعلًا وليس في السبام'), ('Boutons WhatsApp et téléphone essayés depuis un téléphone', 'WhatsApp and phone buttons tried on a phone', 'أزرار واتساب والهاتف مجرّبة من هاتف'), ('Essayé sur un Android **et** un iPhone, en 4G', 'Tried on Android **and** iPhone, on 4G', 'مجرّب على أندرويد **و**آيفون بشبكة 4G')]),
        ('h', ('C’est propre', 'It’s clean', 'نظيف')), ('check', [('Lighthouse mobile à 90 ou plus', 'Mobile Lighthouse at 90 or more', 'نتيجة Lighthouse للهاتف 90 أو أكثر'), ('Images légères (WebP), avec un texte alternatif', 'Light images (WebP), with alt text', 'صور خفيفة (WebP) مع نص بديل'), ('Aucune erreur rouge dans la console', 'No red errors in the console', 'لا أخطاء حمراء في الكونسول'), ('Prix, horaires et numéros relus par le client', 'Prices, hours and numbers checked by the client', 'الأسعار والمواقيت والأرقام راجعها الزبون')]),
        ('h', ('On le trouve et on le partage', 'People can find and share it', 'يُعثر عليه ويُشارك')), ('check', [('Titre, description et image de partage remplis', 'Title, description and share image filled in', 'العنوان والوصف وصورة المشاركة جاهزة'), ('Aperçu vérifié en s’envoyant le lien sur WhatsApp', 'Preview checked by sending yourself the link on WhatsApp', 'معاينة الرابط بإرساله لنفسك على واتساب'), ('Google Search Console et plan du site envoyés', 'Google Search Console and sitemap submitted', 'إرسال Google Search Console وخريطة الموقع'), ('Fiche Google du commerce reliée au site', 'Google business profile linked to the site', 'ربط بطاقة Google للمحل بالموقع')]),
        ('h', ('C’est sûr', 'It’s secure', 'آمن')), ('check', [('Cadenas HTTPS présent', 'HTTPS padlock present', 'قفل HTTPS موجود'), ('Aucune clé secrète dans le code ni sur GitHub', 'No secret key in the code or on GitHub', 'لا مفتاح سري في الكود أو على GitHub'), ('Supabase : RLS activée sur chaque table, testée avec deux comptes', 'Supabase: RLS on for every table, tested with two accounts', 'Supabase: تفعيل RLS على كل جدول وتجربته بحسابين'), ('Double authentification sur chaque compte (hébergeur, domaine, GitHub)', 'Two-factor on every account (host, domain, GitHub)', 'التحقق بخطوتين على كل حساب (الاستضافة، النطاق، GitHub)')]),
        ('h', ('C’est à lui', 'It’s theirs', 'ملك له')), ('check', [('Domaine et hébergement au nom du client, renouvellement automatique', 'Domain and hosting in the client’s name, auto-renewal on', 'النطاق والاستضافة باسم الزبون مع التجديد التلقائي'), ('Mots de passe transmis avec un gestionnaire, jamais par message', 'Passwords shared through a manager, never by message', 'كلمات المرور عبر مدير كلمات المرور وليس برسالة'), ('Mentions légales et confidentialité en ligne', 'Legal notice and privacy page online', 'الإشعار القانوني وصفحة الخصوصية منشوران'), ('Licences des photos, polices et icônes vérifiées', 'Photo, font and icon licences checked', 'التحقق من تراخيص الصور والخطوط والأيقونات')]),
        ('h', ('Après', 'Afterwards', 'بعد ذلك')), ('check', [('Alerte active si le site tombe', 'Alert on if the site goes down', 'تنبيه مفعّل عند توقف الموقع'), ('Sauvegarde de la base programmée **et** restaurée une fois pour essai', 'Database backup scheduled **and** restored once as a test', 'نسخ احتياطي للقاعدة مبرمج **و**مجرّب مرة واحدة'), ('Guide d’utilisation remis, 30 minutes de démonstration', 'User guide handed over, 30-minute walkthrough', 'تسليم دليل الاستعمال وعرض لمدة 30 دقيقة'), ('Offre de maintenance proposée', 'Maintenance offer proposed', 'اقتراح عرض الصيانة'), ('Vrai avis demandé deux semaines plus tard', 'Real review requested two weeks later', 'طلب رأي حقيقي بعد أسبوعين')]),
    ])

AIDE = dict(id='aide-memoire-dev', pages=1, cat='sites', t='dev', les=['dv2-l4', 'dv5-l1', 'dv8-l3', 'dv1-l4'], formats=['pdf'],
    css='code,.k{font-family:monospace}',
    titre=('Aide-mémoire du vibe codeur', 'The vibe coder’s cheat sheet', 'مرجع سريع لمبرمج الفايب'),
    sous=('Les phrases à dire à l’IA, les commandes utiles et les règles de sécurité.', 'What to say to the AI, useful commands and security rules.', 'ما تقوله للذكاء الاصطناعي، الأوامر المفيدة وقواعد الأمان.'),
    blocs=[
        ('h', ('12 phrases à dire à ton agent', '12 things to say to your agent', '12 جملة تقولها لوكيلك')),
        ('table', [('Moment', 'When', 'متى'), ('Ce que tu écris', 'What you write', 'ما تكتبه')], [
            [('Au début', 'At the start', 'في البداية'), ('« Lis le brief. Pose-moi tes questions avant de coder. »', '“Read the brief. Ask me your questions before coding.”', '«اقرأ الملخص. اطرح أسئلتك قبل البرمجة.»')],
            [('Avant de construire', 'Before building', 'قبل البناء'), ('« Propose un plan en étapes. Attends mon accord. »', '“Propose a step-by-step plan. Wait for my OK.”', '«اقترح خطة على مراحل. انتظر موافقتي.»')],
            [('Pour avancer', 'To move forward', 'للتقدم'), ('« Fais seulement l’étape 1, puis montre-moi comment la tester. »', '“Do step 1 only, then show me how to test it.”', '«أنجز المرحلة 1 فقط ثم أرني كيف أجرّبها.»')],
            [('Quand ça casse', 'When it breaks', 'عند العطل'), ('« Voici l’erreur exacte : [copie]. Explique la cause avant de corriger. »', '“Here’s the exact error: [paste]. Explain the cause before fixing.”', '«هذا هو الخطأ بالضبط: [نسخ]. اشرح السبب قبل التصحيح.»')],
            [('Quand il tourne en rond', 'When it goes in circles', 'عندما يدور في حلقة'), ('« Arrête. Reviens à la dernière version qui marchait et propose une autre piste. »', '“Stop. Go back to the last working version and suggest another approach.”', '«توقف. عُد إلى آخر نسخة تعمل واقترح طريقة أخرى.»')],
            [('Pour le design', 'For design', 'للتصميم'), ('« Garde les textes. Change seulement l’espacement et les tailles sur téléphone. »', '“Keep the text. Only change spacing and sizes on phones.”', '«أبقِ النصوص. غيّر فقط المسافات والأحجام على الهاتف.»')],
            [('Pour vérifier', 'To check', 'للتحقق'), ('« Ouvre le site en 375 px, clique partout, donne-moi la liste des problèmes. »', '“Open the site at 375 px, click everywhere, list the problems.”', '«افتح الموقع بعرض 375 بكسل، اضغط على كل شيء، وأعطني قائمة المشاكل.»')],
            [('Avant de sauvegarder', 'Before saving', 'قبل الحفظ'), ('« Résume ce qui a changé en 5 lignes, puis fais un commit. »', '“Sum up the changes in 5 lines, then commit.”', '«لخّص ما تغيّر في 5 أسطر ثم اعمل commit.»')],
            [('Pour la sécurité', 'For security', 'للأمان'), ('« Cherche les clés, les tables sans RLS et les pages ouvertes à tous. »', '“Look for keys, tables without RLS and pages open to everyone.”', '«ابحث عن المفاتيح والجداول دون RLS والصفحات المفتوحة للجميع.»')],
            [('Pour comprendre', 'To understand', 'للفهم'), ('« Explique ce fichier comme à un débutant, en 6 phrases. »', '“Explain this file to a beginner, in 6 sentences.”', '«اشرح هذا الملف لمبتدئ في 6 جمل.»')],
            [('Avant une dépendance', 'Before a dependency', 'قبل إضافة مكتبة'), ('« Est-ce qu’on peut s’en passer ? Sinon, vérifie qu’elle existe et qu’elle est maintenue. »', '“Can we do without it? If not, check that it exists and is maintained.”', '«هل يمكن الاستغناء عنها؟ وإلا تحقق من وجودها ومن صيانتها.»')],
            [('En fin de journée', 'End of the day', 'نهاية اليوم'), ('« Écris dans CLAUDE.md ce qu’il faut savoir pour reprendre demain. »', '“Write in CLAUDE.md what we need to pick this up tomorrow.”', '«اكتب في CLAUDE.md ما يلزم للمواصلة غدًا.»')]], [26, 74]),
        ('h', ('7 règles de sécurité', '7 security rules', '7 قواعد للأمان')),
        ('check', [('Une clé secrète ne va jamais dans le navigateur ni sur GitHub : elle reste dans les variables de l’hébergeur.', 'A secret key never goes in the browser or on GitHub: it stays in the host’s variables.', 'المفتاح السري لا يوضع في المتصفح ولا على GitHub: يبقى في متغيرات الاستضافة.'), ('Le fichier .gitignore contient .env **avant** la première sauvegarde.', 'The .gitignore file lists .env **before** the first save.', 'ملف .gitignore يحتوي .env **قبل** أول حفظ.'), ('Une clé publiée par erreur se remplace tout de suite : l’effacer ne suffit pas.', 'A key published by mistake is replaced at once: deleting it isn’t enough.', 'المفتاح المنشور بالخطأ يُستبدل فورًا: حذفه لا يكفي.'), ('RLS activée sur chaque table Supabase, avec la règle « chacun ne voit que ses lignes ».', 'RLS on for every Supabase table, with “each user only sees their own rows”.', 'تفعيل RLS على كل جدول Supabase بقاعدة «كل واحد يرى أسطره فقط».'), ('Les droits se vérifient côté serveur, jamais en cachant un bouton.', 'Permissions are checked on the server, never by hiding a button.', 'الصلاحيات تُراجع في الخادم وليس بإخفاء زر.'), ('Le montant d’un paiement est calculé par le serveur, jamais envoyé par la page.', 'A payment amount is worked out by the server, never sent by the page.', 'مبلغ الدفع يحسبه الخادم ولا ترسله الصفحة أبدًا.'), ('Double authentification sur GitHub, l’hébergeur, le domaine et la base.', 'Two-factor on GitHub, host, domain and database.', 'التحقق بخطوتين على GitHub والاستضافة والنطاق والقاعدة.')]),
        ('h', ('Les commandes, si tu en as besoin', 'Commands, if you need them', 'الأوامر عند الحاجة')),
        ('html', tuple('<table dir="ltr"><colgroup><col style="width:46%"><col></colgroup><tbody>' + ''.join(f'<tr><td><code>{a}</code></td><td dir="{"rtl" if i == 2 else "ltr"}">{b[i]}</td></tr>' for a, b in [
            ('python3 -m http.server 8000', ('voir un site simple sur http://localhost:8000', 'preview a simple site at http://localhost:8000', 'معاينة موقع بسيط على localhost:8000')), ('npm install', ('installer ce dont le projet a besoin', 'install what the project needs', 'تثبيت ما يحتاجه المشروع')), ('npm run dev', ('lancer le projet sur ton ordinateur', 'run the project on your computer', 'تشغيل المشروع على حاسوبك')), ('git status', ('voir ce qui a changé', 'see what changed', 'رؤية ما تغيّر')), ('git add . &amp;&amp; git commit -m "message"', ('sauvegarder une étape', 'save a step', 'حفظ مرحلة')), ('git push', ('envoyer sur GitHub', 'send to GitHub', 'إرسال إلى GitHub')), ('git log --oneline -10', ('voir les 10 dernières sauvegardes', 'see the last 10 saves', 'رؤية آخر 10 عمليات حفظ'))]) + '</tbody></table>' for i in range(3))),
        ('note', ('Tu n’as pas à les apprendre : demande à ton agent de les lancer pour toi et de t’expliquer le résultat.', 'You don’t need to learn them: ask your agent to run them and explain the result.', 'لست مضطرًا لحفظها: اطلب من وكيلك تشغيلها وشرح النتيجة.')),
    ])


def zip_kit(chemin):
    lisez = '''KIT DE DÉPART D'UN PROJET — Hooked Academy

1. Copie ces fichiers à la racine de ton projet, AVANT la première sauvegarde Git.
2. Renomme « gitignore.txt » en « .gitignore » et « env.example.txt » en « .env.example » (avec le point).
3. Ouvre CLAUDE.md et remplace ce qui est entre < et >. Ton agent IA le relit à chaque session.
4. Copie .env.example en .env, puis mets tes vraies clés dans .env. Ne l'envoie jamais à personne.

Tu peux aussi demander à ton agent : « Installe ce kit dans mon projet et explique-moi chaque fichier. »
'''
    claude = (MODELES / 'CLAUDE-modele.md').read_text('utf8')
    lignes = claude.split('\n')
    i = next(k for k, x in enumerate(lignes) if x.startswith('> Modèle'))
    claude = '\n'.join(lignes[:i] + ['> Remplace ce qui est entre `<` et `>`. L’agent relit ce fichier au début de chaque session :', '> écris des règles **courtes et vérifiables**.'] + lignes[i + 3:])
    with zipfile.ZipFile(chemin, 'w', zipfile.ZIP_DEFLATED) as z:
        for nom, txt in (('LISEZ-MOI.txt', lisez), ('CLAUDE.md', claude), ('gitignore.txt', (MODELES / 'gitignore.txt').read_text('utf8')), ('env.example.txt', (MODELES / 'env.example.txt').read_text('utf8'))):
            z.writestr('kit-de-depart/' + nom, txt)


KIT = dict(id='kit-de-depart', cat='sites', t='dev', les=['dv12-l1', 'dv5-l4', 'dv0-l4'], formats=['zip'], langues=['fr'], fichier_zip=zip_kit,
           titre=('Kit de départ d’un projet', 'Project starter kit', 'حزمة بداية مشروع'), sous=('CLAUDE.md, .gitignore et .env.example prêts à copier.', 'CLAUDE.md, .gitignore and .env.example ready to copy (in French).', 'ملفات CLAUDE.md و.gitignore و.env.example جاهزة للنسخ (بالفرنسية).'))

DOCS = [BRIEF, LIVR, AIDE, KIT]
