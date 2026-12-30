"""Rubrique « Écrire une pub »."""

F = [  # famille (fr, en, ar), puis 10 hooks (fr, en, darija)
    (('Le problème', 'The problem', 'المشكل'), [
        ('Marre de [problème] ?', 'Tired of [problem]?', 'عييت من [المشكل]؟'),
        ('Si tu as [problème], regarde ça.', 'If you have [problem], watch this.', 'إذا عندك [المشكل]، شوف هاذي.'),
        ('[Problème] : on fait tous la même erreur.', '[Problem]: we all make the same mistake.', '[المشكل]: كامل نديرو نفس الغلطة.'),
        ('Chaque [moment], c’est la même galère.', 'Every [moment], it’s the same struggle.', 'كل [وقت]، نفس الهم.'),
        ('Tu perds [durée] par jour à cause de [problème].', 'You lose [duration] a day because of [problem].', 'راك تضيّع [المدة] كل يوم على جال [المشكل].'),
        ('Personne ne te dit pourquoi [problème] revient.', 'Nobody tells you why [problem] keeps coming back.', 'حتى واحد ما قالك علاش [المشكل] يعاود يرجع.'),
        ('Ce petit détail te gâche [moment].', 'This small detail ruins your [moment].', 'هاذ الحاجة الصغيرة راهي تفسدلك [الوقت].'),
        ('J’ai arrêté de supporter [problème].', 'I stopped putting up with [problem].', 'أنا حبست نصبر على [المشكل].'),
        ('[Problème] ? Ce n’est pas ta faute.', '[Problem]? It’s not your fault.', '[المشكل]؟ ماشي غلطتك.'),
        ('Avant d’acheter un autre [produit], écoute.', 'Before you buy another [product], listen.', 'قبل ما تشري [منتج] واحد آخر، اسمع.'),
    ]),
    (('La question', 'The question', 'السؤال'), [
        ('Tu fais comment, toi, pour [tâche] ?', 'How do you handle [task]?', 'نتا كيفاش تدير باش [المهمة]؟'),
        ('Tu paies encore pour [chose] ?', 'Still paying for [thing]?', 'مازالك تخلّص على [الحاجة]؟'),
        ('Et si [tâche] prenait 2 minutes ?', 'What if [task] took 2 minutes?', 'وكون [المهمة] تاخذلك زوج دقايق برك؟'),
        ('Tu reconnais ce bruit ?', 'Do you recognise this sound?', 'عرفت هاذ الصوت؟'),
        ('Lequel tu choisis : [A] ou [B] ?', 'Which one: [A] or [B]?', 'واش تختار: [أ] ولا [ب]؟'),
        ('Combien de fois tu as racheté [produit] cette année ?', 'How many times did you rebuy [product] this year?', 'شحال من مرة عاودت شريت [المنتج] هاذ العام؟'),
        ('C’est normal que [problème] ?', 'Is it normal that [problem]?', 'نورمال [المشكل]؟'),
        ('Tu cherches un cadeau pour [personne] ?', 'Looking for a gift for [person]?', 'راك تحوّس على كادو لـ[الشخص]؟'),
        ('Tu saurais voir la différence ?', 'Could you tell the difference?', 'تقدر تفرّق بيناتهم؟'),
        ('Pourquoi tout le monde demande [produit] ?', 'Why is everyone asking for [product]?', 'علاش الناس كامل تسقسي على [المنتج]؟'),
    ]),
    (('La curiosité', 'Curiosity', 'الفضول'), [
        ('Attends de voir ce qui se passe à la fin.', 'Wait until you see the end.', 'استنّى تشوف واش يصرا في اللخر.'),
        ('Je ne pensais pas que ça marcherait.', 'I didn’t think this would work.', 'ما كنتش حاسب بلي تمشي.'),
        ('Regarde bien [détail].', 'Look closely at [detail].', 'شوف مليح [التفصيل].'),
        ('Voilà ce qu’il y a vraiment dans [produit].', 'Here’s what’s really inside [product].', 'هاذا واش كاين بصح في [المنتج].'),
        ('Ce truc à [prix] m’a surpris.', 'This [price] thing surprised me.', 'هاذ الحاجة بـ[السعر] دهشتني.'),
        ('On m’a posé la question 20 fois, je réponds.', 'I get asked this all the time, so here’s the answer.', 'سقسيتوني بزاف على هاذي، هاني نجاوب.'),
        ('Il y a une raison si [observation].', 'There’s a reason why [observation].', 'كاين سبب علاش [الملاحظة].'),
        ('Ne scrolle pas : ça dure 10 secondes.', 'Don’t scroll: it takes 10 seconds.', 'ما تسكروليش: عشر ثواني برك.'),
        ('Le geste que je fais avant [moment].', 'The one thing I do before [moment].', 'الحاجة لي نديرها قبل [الوقت].'),
        ('J’ouvre la boîte avec toi.', 'I’m opening the box with you.', 'نحلّو الباطة مع بعض.'),
    ]),
    (('La démonstration', 'The demo', 'التجربة'), [
        ('On teste [produit] en direct.', 'Testing [product] live.', 'نجرّبو [المنتج] قدّامكم.'),
        ('Une goutte, et regarde.', 'One drop, and watch.', 'قطرة وحدة، وشوف.'),
        ('Je verse [liquide] dessus, exprès.', 'I’m pouring [liquid] on it, on purpose.', 'نكب عليه [السائل] بالعاني.'),
        ('Chrono : [tâche] en [durée].', 'Timer on: [task] in [duration].', 'الكرونو: [المهمة] في [المدة].'),
        ('Sans montage, sans coupe.', 'No editing, no cuts.', 'بلا مونتاج، بلا تقطاع.'),
        ('Voilà comment on l’utilise.', 'Here’s how you use it.', 'هاكذا تستعملو.'),
        ('Avec une seule main.', 'With one hand.', 'بيد وحدة برك.'),
        ('Le test de [objet du quotidien].', 'The [everyday object] test.', 'تجربة [حاجة تاع كل يوم].'),
        ('On le fait tomber de [hauteur].', 'Dropping it from [height].', 'نطيّحوه من [العلو].'),
        ('Écoute le bruit que ça fait.', 'Listen to the sound it makes.', 'اسمع الحس تاعو.'),
    ]),
    (('L’erreur à éviter', 'The mistake', 'الغلطة'), [
        ('N’achète pas [produit] avant de savoir ça.', 'Don’t buy [product] before knowing this.', 'ما تشريش [المنتج] قبل ما تعرف هاذي.'),
        ('3 erreurs que tout le monde fait avec [produit].', '3 mistakes everyone makes with [product].', '3 غلطات كامل نديروهم مع [المنتج].'),
        ('Arrête de [mauvaise habitude].', 'Stop [bad habit].', 'حبّس [العادة لي ماشي مليحة].'),
        ('Tu l’utilises à l’envers.', 'You’re using it the wrong way.', 'راك تستعمل فيه بالمقلوب.'),
        ('Si l’étiquette dit ça, repose-le.', 'If the label says this, put it back.', 'إذا مكتوب فيه هاذي، رجّعو.'),
        ('Le moins cher peut te coûter plus cher.', 'The cheapest can cost you more.', 'الرخيص يقدر يخرجلك غالي.'),
        ('Avant de commander, vérifie ces 2 points.', 'Before you order, check these 2 things.', 'قبل ما تكوموندي، شوف هاذ الزوج صوالح.'),
        ('J’ai fait cette erreur pendant [durée].', 'I made this mistake for [duration].', 'درت هاذ الغلطة [المدة].'),
        ('Ce n’est pas [cause supposée], le problème.', 'The problem isn’t [assumed cause].', 'المشكل ماشي [السبب لي نحسبوه].'),
        ('Le détail à regarder avant de payer.', 'The detail to check before paying.', 'الحاجة لي لازم تشوفها قبل ما تخلّص.'),
    ]),
    (('Avant / après', 'Before / after', 'قبل / بعد'), [
        ('Avant. Après. Même endroit, même lumière.', 'Before. After. Same place, same light.', 'قبل. بعد. نفس البلاصة، نفس الضو.'),
        ('Voilà à quoi ça ressemblait ce matin.', 'This is what it looked like this morning.', 'هاكذا كانت الصباح.'),
        ('Je n’ai changé qu’une chose.', 'I changed only one thing.', 'بدّلت حاجة وحدة برك.'),
        ('[Durée] plus tard…', '[Duration] later…', 'من بعد [المدة]…'),
        ('Côté gauche : sans. Côté droit : avec.', 'Left: without. Right: with.', 'اليسار: بلا بيه. اليمين: بيه.'),
        ('On range [endroit] ensemble.', 'Let’s tidy [place] together.', 'نسگمو [البلاصة] مع بعض.'),
        ('Même personne, même tenue, un seul ajout.', 'Same person, same outfit, one addition.', 'نفس الشخص، نفس اللبسة، زدنا حاجة وحدة.'),
        ('J’ai repris exactement la même photo.', 'I retook the exact same photo.', 'عاودت خذيت نفس التصويرة.'),
        ('Tu vois la différence, là ?', 'See the difference, right there?', 'راك تشوف الفرق هنا؟'),
        ('Premier jour contre [nombre] jours.', 'Day one versus day [number].', 'النهار الأول ضد [العدد] يوم.'),
    ]),
    (('Parler à quelqu’un', 'Calling someone out', 'نهدرو مع واحد'), [
        ('Toi qui [situation], c’est pour toi.', 'You who [situation], this is for you.', 'نتا لي [الوضعية]، هاذي ليك.'),
        ('Si tu habites à [ville], écoute.', 'If you live in [city], listen.', 'إذا راك ساكن في [المدينة]، اسمع.'),
        ('Les mamans qui [situation], regardez.', 'Mums who [situation], look.', 'يا الأمهات لي [الوضعية]، شوفو.'),
        ('Tu as une boutique en ligne ? Note ça.', 'You run an online shop? Write this down.', 'عندك حانوت أونلاين؟ سجّل هاذي.'),
        ('Pour ceux qui n’ont pas le temps.', 'For people with no time.', 'للي ما عندهمش الوقت.'),
        ('Envoie ça à [personne] qui [habitude].', 'Send this to [person] who [habit].', 'ابعث هاذي لـ[الشخص] لي [العادة].'),
        ('Tu débutes en [domaine] ? Commence ici.', 'New to [field]? Start here.', 'راك تبدا في [المجال]؟ ابدا من هنا.'),
        ('Étudiant avec un petit budget ?', 'Student on a small budget?', 'طالب وميزانيتك صغيرة؟'),
        ('Si tu pars en [saison], prends ça.', 'If you’re travelling this [season], take this.', 'إذا راك رايح في [الموسم]، ادّي هاذي.'),
        ('Fans de [univers], vous allez comprendre.', 'Fans of [world], you’ll get it.', 'لي يحبّو [العالم]، راح تفهمو.'),
    ]),
    (('L’objection', 'The objection', 'الاعتراض'), [
        ('« C’est trop cher. » On fait le calcul.', '“It’s too expensive.” Let’s do the maths.', '«غالي». أيا نحسبو.'),
        ('« Et si ça ne me va pas ? »', '“What if it doesn’t fit me?”', '«وإذا ما جاتنيش؟»'),
        ('« C’est la même chose partout. » Pas exactement.', '“It’s the same everywhere.” Not quite.', '«كيف كيف في كل بلاصة». ماشي بالضبط.'),
        ('Tu as peur de commander en ligne ? Normal.', 'Nervous about ordering online? That’s normal.', 'تخاف تكوموندي من الأنترنت؟ نورمال.'),
        ('« Ça marche vraiment ? » Je te montre.', '“Does it really work?” Let me show you.', '«تمشي بصح؟» نوريلك.'),
        ('Tu ne paies qu’à la réception.', 'You only pay on delivery.', 'تخلّص غير كي تلحقك.'),
        ('« Je n’ai pas le temps. » Il faut [durée].', '“I don’t have time.” It takes [duration].', '«ما عنديش الوقت». تاخذ [المدة].'),
        ('« Ça va casser. » On essaie de le casser.', '“It’ll break.” Let’s try to break it.', '«راح تتكسّر». نجرّبو نكسّروها.'),
        ('J’avais le même doute que toi.', 'I had the same doubt.', 'كان عندي نفس الشك كيما نتا.'),
        ('« Je verrai plus tard. » Voilà ce que ça change.', '“I’ll see later.” Here’s what waiting costs.', '«من بعد نشوف». هاذا واش يتبدّل.'),
    ]),
    (('La comparaison', 'The comparison', 'المقارنة'), [
        ('[Produit A] contre [produit B] : on compare.', '[Product A] vs [product B]: let’s compare.', '[المنتج أ] ضد [المنتج ب]: نقارنو.'),
        ('Le prix d’un [objet courant], mais pour [bénéfice].', 'The price of a [common item], but for [benefit].', 'بسومة [حاجة عادية]، بصح لـ[الفايدة].'),
        ('J’ai pris le moins cher et le plus cher.', 'I bought the cheapest and the priciest.', 'شريت الأرخص والأغلى.'),
        ('À la main : [durée]. Avec ça : [durée].', 'By hand: [duration]. With this: [duration].', 'باليد: [المدة]. بهاذي: [المدة].'),
        ('Ce que tu vois. Ce que tu reçois.', 'What you see. What you get.', 'واش تشوف. واش يلحقك.'),
        ('Un vrai. Un faux. Tu trouves ?', 'One real. One fake. Can you tell?', 'واحد أصلي. واحد تقليد. عرفتهم؟'),
        ('La version d’avant et la nouvelle, côte à côte.', 'Old version and new one, side by side.', 'القديمة والجديدة، وحدة جنب وحدة.'),
        ('3 façons de [tâche], une seule est rapide.', '3 ways to [task], only one is fast.', '3 طرق باش [المهمة]، وحدة برك سريعة.'),
        ('Petit, moyen ou grand : lequel te faut-il ?', 'Small, medium or large: which do you need?', 'صغير، متوسط، كبير: واش يخصّك؟'),
        ('Au magasin ou chez nous : la différence.', 'In store or from us: the difference.', 'في الحانوت ولا من عندنا: الفرق.'),
    ]),
    (('L’histoire', 'The story', 'الحكاية'), [
        ('J’ai commencé avec [point de départ].', 'I started with [starting point].', 'بديت بـ[البداية].'),
        ('On prépare ta commande, viens.', 'We’re packing your order, come see.', 'نوجّدو الكوموند تاعك، أرواح.'),
        ('Le message qu’on a reçu ce matin.', 'The message we got this morning.', 'الميساج لي لحقنا الصباح.'),
        ('Pourquoi j’ai créé [marque].', 'Why I created [brand].', 'علاش درت [العلامة].'),
        ('Une journée avec [métier].', 'A day with a [job].', 'نهار كامل مع [الحرفة].'),
        ('On a failli arrêter [produit].', 'We almost dropped [product].', 'كنّا رايحين نحبسو [المنتج].'),
        ('Voilà comment on fabrique [produit].', 'Here’s how we make [product].', 'هاكذا نصنعو [المنتج].'),
        ('La première fois que j’ai essayé…', 'The first time I tried it…', 'أول مرة جرّبتها…'),
        ('Ma mère m’a demandé où je l’ai acheté.', 'My mum asked where I got it.', 'ما قاتلي منين شريتها.'),
        ('Ce qu’on ne montre jamais : [coulisse].', 'What we never show: [behind the scenes].', 'واش ما نوريوهش كامل: [الكواليس].'),
    ]),
]


_blocs_hooks = [('note', (
    'Remplace ce qui est entre crochets par **ton** produit, puis lis à voix haute. Moins de 10 mots, c’est mieux. N’utilise un chiffre, un avis ou un résultat que s’il est vrai.',
    'Replace what’s in brackets with **your** product, then read it out loud. Under 10 words is best. Only use a number, a review or a result if it’s true.',
    'عوّض ما بين القوسين بمنتجك **أنت**، ثم اقرأه بصوت عالٍ. أقل من 10 كلمات أفضل. لا تستعمل رقمًا أو رأيًا أو نتيجة إلا إذا كانت صحيحة.'))]
_n = 0
for nom, hs in F:
    rows = []
    for fr, en, dz in hs:
        _n += 1
        rows.append([str(_n), (fr, en, dz), (dz, dz, '')])
    _blocs_hooks += [('h', nom), ('phrases', rows)]

HOOKS = dict(
    id='100-hooks', pages=4, cat='ecrire', t='tous', les=['m2-l8', 'ia1-l3'], formats=['pdf'],
    titre=('100 hooks à compléter', '100 hooks to fill in', '100 هوك جاهز للملء'),
    sous=('10 familles, en français et en darija. Pioche, complète, filme.', '10 types, in English and Algerian darija. Pick, fill in, film.', '10 أنواع بالدارجة. اختر، أكمل، صوّر.'),
    blocs=_blocs_hooks)

CLIENT = dict(
    id='fiche-client-ideal', pages=1, cat='ecrire', t='tous', les=['m10-l2'], formats=['docx', 'pdf'],
    titre=('Fiche client idéal', 'Ideal customer sheet', 'بطاقة الزبون المثالي'),
    sous=('Une page à remplir avant d’écrire la moindre pub.', 'One page to fill in before writing any ad.', 'صفحة واحدة تملؤها قبل كتابة أي إعلان.'),
    blocs=[
        ('note', ('Remplis-la avec de vrais mots de clients : commentaires, messages reçus, avis sous les produits concurrents. Si tu inventes, la pub sonnera faux.',
                  'Fill it in with real customer words: comments, messages you received, reviews under competing products. If you make it up, the ad will ring false.',
                  'املأها بكلمات حقيقية من الزبائن: تعليقات، رسائل وصلتك، آراء تحت منتجات المنافسين. إذا اخترعت، سيبدو الإعلان مزيفًا.')),
        ('h', ('Qui est-ce ?', 'Who are they?', 'من هو؟')),
        ('table', None, [
            [('Âge et ville', 'Age and city', 'العمر والمدينة'), ''], [('Situation (travail, famille)', 'Situation (work, family)', 'الوضعية (العمل، العائلة)'), ''],
            [('Où il passe du temps en ligne', 'Where they spend time online', 'أين يقضي وقته على الإنترنت'), ''], [('Ce qu’il achète déjà', 'What they already buy', 'ما يشتريه حاليًا'), ''],
            [('Budget pour ce type de produit', 'Budget for this kind of product', 'ميزانيته لهذا النوع من المنتجات'), '']], [38, 62]),
        ('h', ('Ce qu’il vit', 'What they’re going through', 'ما يعيشه')),
        ('champs', [(('Son problème, avec ses mots à lui', 'Their problem, in their own words', 'مشكلته بكلماته هو'), 2),
                    (('Le moment précis où ça l’énerve', 'The exact moment it annoys them', 'اللحظة التي يزعجه فيها ذلك'), 1),
                    (('Ce qu’il a déjà essayé, et pourquoi ça n’a pas marché', 'What they already tried, and why it failed', 'ما جرّبه من قبل ولماذا لم ينجح'), 2)]),
        ('h', ('Ce qu’il veut', 'What they want', 'ما يريده')),
        ('champs', [(('« Je voudrais juste… »', '“I just want to…”', '«أريد فقط أن…»'), 1),
                    (('Ce que les autres verront de différent', 'What others will notice', 'ما سيلاحظه الآخرون من تغيير'), 1)]),
        ('h', ('Ce qui le bloque', 'What holds them back', 'ما يمنعه')),
        ('table', [('Sa peur', 'Their fear', 'خوفه'), ('Ma réponse vraie', 'My true answer', 'إجابتي الصادقة')], [
            [('Le prix', 'The price', 'السعر'), ''], [('La qualité', 'The quality', 'الجودة'), ''], [('La livraison', 'Delivery', 'التوصيل'), ''], [('Se faire arnaquer', 'Getting scammed', 'التعرّض للاحتيال'), ''], ['', '']], [34, 66]),
        ('h', ('En une phrase', 'In one sentence', 'في جملة واحدة')),
        ('p', ('Je vends [produit] à [personne] qui en a marre de [problème] et qui veut [résultat].', 'I sell [product] to [person] who is tired of [problem] and wants [result].', 'أبيع [المنتج] لـ[الشخص] الذي سئم من [المشكل] ويريد [النتيجة].')),
    ])

BRIEF = dict(
    id='brief-pub', pages=1, cat='ecrire', t='tous', les=['m7-l2', 'ia9-l1'], formats=['docx', 'pdf'],
    titre=('Brief d’une pub', 'Ad brief', 'ملخص الإعلان (بريف)'),
    sous=('Tout décider sur une page avant de filmer ou de générer.', 'Decide everything on one page before filming or generating.', 'قرّر كل شيء في صفحة واحدة قبل التصوير أو التوليد.'),
    blocs=[
        ('table', None, [
            [('Produit', 'Product', 'المنتج'), ''], [('Prix et livraison', 'Price and delivery', 'السعر والتوصيل'), ''], [('Client visé (1 personne)', 'Target customer (1 person)', 'الزبون المستهدف (شخص واحد)'), ''],
            [('Objectif', 'Goal', 'الهدف'), ('☐ commandes   ☐ messages   ☐ visites   ☐ notoriété', '☐ orders   ☐ messages   ☐ visits   ☐ awareness', '☐ طلبات   ☐ رسائل   ☐ زيارات   ☐ شهرة')],
            [('Où ça sera publié', 'Where it will run', 'أين سيُنشر'), ('☐ Facebook   ☐ Instagram   ☐ TikTok   ☐ WhatsApp', '☐ Facebook   ☐ Instagram   ☐ TikTok   ☐ WhatsApp', '☐ فيسبوك   ☐ إنستغرام   ☐ تيك توك   ☐ واتساب')],
            [('Format et durée', 'Format and length', 'الشكل والمدة'), ('☐ vidéo … s   ☐ image   ☐ carrousel … images', '☐ video … s   ☐ image   ☐ carousel … images', '☐ فيديو … ث   ☐ صورة   ☐ كاروسيل … صور')]], [34, 66]),
        ('h', ('L’idée', 'The idea', 'الفكرة')),
        ('champs', [(('La seule chose à retenir', 'The one thing to remember', 'الشيء الوحيد الذي يجب تذكّره'), 1), (('L’angle (problème, désir, preuve, comparaison…)', 'The angle (problem, desire, proof, comparison…)', 'الزاوية (مشكل، رغبة، دليل، مقارنة…)'), 1),
                    (('Hook : 3 versions', 'Hook: 3 versions', 'الهوك: 3 نسخ'), 3), (('La preuve que je peux montrer', 'The proof I can show', 'الدليل الذي يمكنني إظهاره'), 1), (('L’action demandée à la fin', 'The action asked at the end', 'الفعل المطلوب في النهاية'), 1)]),
        ('h', ('Ce qu’il me faut', 'What I need', 'ما أحتاجه')),
        ('table', [('Élément', 'Item', 'العنصر'), ('Qui / où', 'Who / where', 'من / أين'), ('Prêt', 'Ready', 'جاهز')], [
            [('Produit propre et complet', 'Clean, complete product', 'المنتج نظيف وكامل'), '', '☐'], [('Lieu et lumière', 'Place and light', 'المكان والإضاءة'), '', '☐'], [('Personne à l’image', 'Person on screen', 'الشخص الظاهر في الصورة'), '', '☐'],
            [('Musique et sons', 'Music and sounds', 'الموسيقى والأصوات'), '', '☐'], [('Texte à l’écran, logo', 'On-screen text, logo', 'النص على الشاشة، الشعار'), '', '☐']], [44, 42, 14]),
        ('h', ('Interdits', 'Off limits', 'ممنوع')),
        ('ul', [('Promettre un résultat que le produit ne donne pas.', 'Promising a result the product doesn’t give.', 'الوعد بنتيجة لا يحققها المنتج.'), ('Inventer un avis, un chiffre ou une fausse urgence.', 'Inventing a review, a number or fake urgency.', 'اختراع رأي أو رقم أو استعجال وهمي.'), ('Utiliser une image ou une musique sans en avoir le droit.', 'Using an image or music without the right to do so.', 'استعمال صورة أو موسيقى دون حق.')]),
    ])

_C = [('Temps', 'Time', 'الوقت'), ('On voit', 'We see', 'نرى'), ('On dit', 'We say', 'نقول'), ('Texte à l’écran', 'On-screen text', 'النص على الشاشة')]


def _trame(nom, quand, lignes):
    return [('h', nom), ('p', quand), ('table', _C, lignes, [15, 31, 33, 21])]


TRAMES = dict(
    id='trames-script', pages=2, cat='ecrire', t='tous', les=['m3-l6', 'ia5-l2'], formats=['docx', 'pdf'],
    titre=('6 trames de script minutées', '6 timed script outlines', '6 قوالب سكريبت بالتوقيت'),
    sous=('Choisis une trame, remplace les crochets, filme dans l’ordre.', 'Pick an outline, replace the brackets, film in order.', 'اختر قالبًا، عوّض ما بين القوسين، وصوّر بالترتيب.'),
    blocs=[
        *_trame(('1. Problème → solution · 20 s', '1. Problem → solution · 20 s', '1. مشكل ← حل · 20 ث'), ('Quand le produit règle un souci que tout le monde connaît.', 'When the product fixes something everyone knows.', 'عندما يحلّ المنتج مشكلًا يعرفه الجميع.'), [
            ['0–3 s', ('Le problème, en gros plan', 'The problem, close up', 'المشكل عن قرب'), ('« Marre de [problème] ? »', '“Tired of [problem]?”', '«عييت من [المشكل]؟»'), ('[Problème] ?', '[Problem]?', '[المشكل]؟')],
            ['3–8 s', ('La mauvaise solution habituelle', 'The usual bad fix', 'الحل المعتاد غير الناجح'), ('« J’ai tout essayé : [A], [B]… »', '“I tried it all: [A], [B]…”', '«جرّبت كلش: [أ]، [ب]…»'), ('Ça ne marche pas', 'Not working', 'ما تمشيش')],
            ['8–16 s', ('Le produit en action, 3 plans', 'The product in action, 3 shots', 'المنتج أثناء الاستعمال، 3 لقطات'), ('« Avec [produit], je [geste], et c’est fait. »', '“With [product], I [action], and it’s done.”', '«بـ[المنتج]، [الحركة] وخلاص.»'), ('[Bénéfice]', '[Benefit]', '[الفائدة]')],
            ['16–20 s', ('Produit + prix + bouton', 'Product + price + button', 'المنتج + السعر + الزر'), ('« Écris-nous, on te livre. »', '“Message us, we deliver.”', '«اكتبلنا، نوصّلوهلك.»'), ('[Prix] · Livraison [zone]', '[Price] · Delivery [area]', '[السعر] · توصيل [المنطقة]')]]),
        *_trame(('2. Démonstration · 15 s', '2. Demo · 15 s', '2. تجربة مباشرة · 15 ث'), ('Quand le résultat se voit à l’œil nu.', 'When the result is visible.', 'عندما تُرى النتيجة بالعين.'), [
            ['0–2 s', ('Le geste le plus étonnant', 'The most surprising action', 'الحركة الأكثر إثارة'), ('« Regarde ça. »', '“Watch this.”', '«شوف هاذي.»'), ('Sans montage', 'No editing', 'بلا مونتاج')],
            ['2–10 s', ('Le test complet, sans couper', 'The full test, uncut', 'التجربة كاملة دون قطع'), ('« Je mets [quantité], j’attends [durée]. »', '“I add [amount], wait [duration].”', '«نحط [الكمية]، نستنّى [المدة].»'), ('[Durée]', '[Duration]', '[المدة]')],
            ['10–15 s', ('Résultat, puis produit', 'Result, then product', 'النتيجة ثم المنتج'), ('« Voilà. Le lien est en dessous. »', '“There. Link below.”', '«هاهي. الرابط لتحت.»'), ('Commander', 'Order', 'اطلب الآن')]]),
        *_trame(('3. Réponse à une objection · 20 s', '3. Answering an objection · 20 s', '3. الرد على اعتراض · 20 ث'), ('Quand les gens commentent toujours la même chose.', 'When people always comment the same thing.', 'عندما يكرّر الناس التعليق نفسه.'), [
            ['0–3 s', ('Capture d’un vrai commentaire, nom masqué', 'A real comment, name hidden', 'تعليق حقيقي مع إخفاء الاسم'), ('« On me dit : [objection]. »', '“People tell me: [objection].”', '«يقولولي: [الاعتراض].»'), ('« [Objection] »', '“[Objection]”', '«[الاعتراض]»')],
            ['3–14 s', ('La preuve à l’écran', 'The proof on screen', 'الدليل على الشاشة'), ('« Je comprends. Alors voilà : [preuve]. »', '“Fair enough. So here: [proof].”', '«عندك الحق. هاهي: [الدليل].»'), ('[Fait vrai]', '[True fact]', '[معلومة صحيحة]')],
            ['14–20 s', ('Produit en main, face caméra', 'Product in hand, facing camera', 'المنتج في اليد أمام الكاميرا'), ('« Une autre question ? Demande. »', '“Another question? Ask.”', '«عندك سؤال آخر؟ سقسي.»'), ('Pose ta question', 'Ask us', 'اسأل')]]),
        *_trame(('4. Déballage · 15 s', '4. Unboxing · 15 s', '4. فتح العلبة · 15 ث'), ('Quand l’emballage ou le contenu fait envie.', 'When the packaging or contents look great.', 'عندما يكون التغليف أو المحتوى جذابًا.'), [
            ['0–2 s', ('Le colis fermé, posé d’un coup', 'Closed parcel, dropped on the table', 'الطرد مغلق يوضع على الطاولة'), ('« Il vient d’arriver. »', '“It just arrived.”', '«دوك وصل.»'), ('On ouvre ?', 'Shall we open it?', 'نحلّوها؟')],
            ['2–10 s', ('Ouverture, matières, bruits', 'Opening, textures, sounds', 'الفتح، الملمس، الأصوات'), ('Peu de mots : laisse le son', 'Few words: keep the sound', 'كلام قليل: اترك الصوت'), ('Dedans : [liste]', 'Inside: [list]', 'فيها: [القائمة]')],
            ['10–15 s', ('Tout le contenu à plat', 'Everything laid flat', 'كل المحتوى مفروش'), ('« Tout ça pour [prix]. »', '“All this for [price].”', '«هاذ الكل بـ[السعر].»'), ('[Prix]', '[Price]', '[السعر]')]]),
        *_trame(('5. Comparaison · 20 s', '5. Comparison · 20 s', '5. مقارنة · 20 ث'), ('Quand le client hésite entre deux choix. Ne cite aucune marque.', 'When the customer hesitates between two options. Don’t name a brand.', 'عندما يتردّد الزبون بين خيارين. لا تذكر أي علامة.'), [
            ['0–3 s', ('Les deux objets côte à côte', 'Both items side by side', 'الشيئان جنبًا إلى جنب'), ('« Lequel tu prends ? »', '“Which one would you take?”', '«واش تختار؟»'), ('A ou B ?', 'A or B?', 'أ ولا ب؟')],
            ['3–15 s', ('Le même test sur les deux', 'The same test on both', 'التجربة نفسها على الاثنين'), ('« Même test, regarde [différence]. »', '“Same test, look at [difference].”', '«نفس التجربة، شوف [الفرق].»'), ('[Différence]', '[Difference]', '[الفرق]')],
            ['15–20 s', ('Le produit choisi', 'The chosen product', 'المنتج المختار'), ('« Pour [usage], c’est celui-là. »', '“For [use], it’s this one.”', '«لـ[الاستعمال]، هاذي هي.»'), ('Voir le produit', 'See the product', 'شاهد المنتج')]]),
        *_trame(('6. Face caméra (UGC) · 30 s', '6. Facing camera (UGC) · 30 s', '6. أمام الكاميرا (UGC) · 30 ث'), ('Quand il faut de la confiance. Si la personne est payée, elle ne se présente pas comme cliente.', 'When you need trust. If the person is paid, they don’t pose as a customer.', 'عندما تحتاج إلى الثقة. إذا كان الشخص مدفوع الأجر، لا يقدّم نفسه كزبون.'), [
            ['0–3 s', ('Visage proche, lumière de fenêtre', 'Close face, window light', 'وجه قريب، ضوء النافذة'), ('« Bon, faut que je vous montre. »', '“OK, I have to show you this.”', '«أيا، لازم نوريلكم حاجة.»'), ('[Sujet en 3 mots]', '[Topic in 3 words]', '[الموضوع في 3 كلمات]')],
            ['3–12 s', ('Elle explique, produit en main', 'They explain, product in hand', 'يشرح والمنتج في يده'), ('« Avant, [situation]. »', '“Before, [situation].”', '«من قبل، [الوضعية].»'), ('Avant', 'Before', 'قبل')],
            ['12–24 s', ('Utilisation réelle, 3 plans', 'Real use, 3 shots', 'استعمال حقيقي، 3 لقطات'), ('« Je l’utilise [moment], et [ce qu’on voit]. »', '“I use it [moment], and [what we see].”', '«نستعملها [الوقت]، و[ما نراه].»'), ('[Bénéfice visible]', '[Visible benefit]', '[فائدة مرئية]')],
            ['24–30 s', ('Sourire, produit, adresse', 'Smile, product, handle', 'ابتسامة، المنتج، الحساب'), ('« Si ça t’intéresse, c’est chez [marque]. »', '“If you’re interested, it’s at [brand].”', '«إذا عجباتك، راهي عند [العلامة].»'), ('@[marque]', '@[brand]', '@[العلامة]')]]),
    ])

_cta = [
    (('Pour faire commander', 'To get orders', 'للحصول على طلبات'), [
        ('Commande maintenant, paie à la livraison.', 'Order now, pay on delivery.', 'كوموندي دوك، وخلّص كي توصلك.'), ('Laisse ton nom et ton numéro, on t’appelle.', 'Leave your name and number, we’ll call you.', 'خلّي اسمك ونمرتك، نعيّطولك.'),
        ('Choisis ta couleur et écris-la en message.', 'Pick your colour and message it to us.', 'اختار اللون واكتبهولنا في ميساج.'), ('Livraison dans [zones] en [délai].', 'Delivery in [areas] within [time].', 'التوصيل لـ[المناطق] في [المدة].'),
        ('Le formulaire prend 30 secondes.', 'The form takes 30 seconds.', 'الفورمولار تاخذ 30 ثانية.'), ('Tu vérifies ton colis avant de payer.', 'Check your parcel before paying.', 'تشوف الكولي تاعك قبل ما تخلّص.')]),
    (('Pour recevoir des messages', 'To get messages', 'لتلقي الرسائل'), [
        ('Écris « [mot] » et on t’envoie le prix.', 'Write “[word]” and we’ll send the price.', 'اكتب «[كلمة]» ونبعثولك السومة.'), ('Une question sur la taille ? Demande-nous.', 'A question about size? Ask us.', 'عندك سؤال على الطاي؟ سقسينا.'),
        ('Envoie-nous une photo, on te conseille.', 'Send us a photo, we’ll advise you.', 'ابعثلنا تصويرة، ننصحوك.'), ('On répond de [heure] à [heure].', 'We reply from [time] to [time].', 'نجاوبو من [الساعة] حتى [الساعة].'),
        ('Dis-nous ton budget, on te propose.', 'Tell us your budget, we’ll suggest.', 'قولنا الميزانية تاعك، نقترحو عليك.')]),
    (('Pour faire visiter', 'To get visits', 'لجلب الزيارات'), [
        ('Tous les modèles sont sur la page.', 'All models are on the page.', 'كامل الموديلات في الصفحة.'), ('Regarde les tailles disponibles.', 'See the available sizes.', 'شوف الطايات الموجودين.'),
        ('Passe nous voir à [adresse].', 'Come see us at [address].', 'أرواح تشوفنا في [العنوان].'), ('Le guide complet est dans le lien.', 'The full guide is in the link.', 'الدليل كامل في الرابط.'), ('Réserve ta place ici.', 'Book your spot here.', 'احجز بلاصتك هنا.')]),
    (('Pour faire suivre ou enregistrer', 'To get follows or saves', 'للمتابعة أو الحفظ'), [
        ('Enregistre pour le retrouver.', 'Save it for later.', 'سجّلها باش تلقاها.'), ('Envoie-le à quelqu’un qui en a besoin.', 'Send it to someone who needs it.', 'ابعثها لواحد يسحقّها.'),
        ('Abonne-toi, la suite est demain.', 'Follow, part two is tomorrow.', 'دير أبوني، التكملة غدوة.'), ('Dis-moi en commentaire : A ou B ?', 'Tell me in the comments: A or B?', 'قولّي في الكومنتار: أ ولا ب؟')]),
    (('Pour rassurer juste avant', 'To reassure just before', 'للطمأنة قبل الطلب'), [
        ('Échange possible sous [nombre] jours.', 'Exchange possible within [number] days.', 'تقدر تبدّلها في [العدد] أيام.'), ('On t’envoie une photo avant l’envoi.', 'We send you a photo before shipping.', 'نبعثولك تصويرة قبل ما نرسلوها.'),
        ('Un vrai numéro : [téléphone].', 'A real number: [phone].', 'نمرة حقيقية: [الهاتف].'), ('Stock réel : [nombre] pièces.', 'Real stock: [number] pieces.', 'الستوك الحقيقي: [العدد] قطعة.'), ('Pas satisfait ? Voilà ce qu’on fait : [règle].', 'Not happy? Here’s what we do: [policy].', 'ما عجبتكش؟ هاذا واش نديرو: [القاعدة].')]),
]
_blocs_cta = [('note', ('Une pub = une seule action. Écris-la à l’écran **et** dis-la à voix haute. N’annonce une condition (échange, délai, stock) que si tu la respectes vraiment.', 'One ad = one action. Write it on screen **and** say it out loud. Only announce a condition (exchange, time, stock) if you really honour it.', 'إعلان واحد = فعل واحد. اكتبه على الشاشة **و**قله بصوت عالٍ. لا تعلن شرطًا (استبدال، مدة، مخزون) إلا إذا كنت تلتزم به فعلًا.'))]
_k = 0
for nom, hs in _cta:
    rows = []
    for fr, en, dz in hs:
        _k += 1
        rows.append([str(_k), (fr, en, dz), (dz, dz, '')])
    _blocs_cta += [('h', nom), ('phrases', rows)]
CTA = dict(
    id='appels-action', pages=1, cat='ecrire', t='tous', les=['m2-l6'], formats=['pdf'],
    titre=(f'{_k} appels à l’action', f'{_k} calls to action', f'{_k} دعوة إلى الفعل'),
    sous=('Des fins de pub prêtes à dire, adaptées au paiement à la livraison.', 'Ready-to-say ad endings, suited to cash on delivery.', 'نهايات إعلان جاهزة، مناسبة للدفع عند الاستلام.'),
    blocs=_blocs_cta)

DOCS = [HOOKS, CTA, TRAMES, CLIENT, BRIEF]
