"""Rubrique « Créer avec l'IA »."""

from moteur import L as L_

_V = [
    (('Lumière', 'Light', 'الإضاءة'), [
        ('soft window light', 'lumière douce de fenêtre', 'ضوء نافذة ناعم'), ('golden hour', 'fin de journée, lumière dorée', 'ضوء ذهبي قبل الغروب'), ('studio lighting', 'éclairage de studio', 'إضاءة استوديو'), ('backlit', 'à contre-jour', 'ضوء من الخلف'),
        ('rim light', 'liseré de lumière sur le contour', 'خط ضوء على الحواف'), ('hard light', 'lumière dure, ombres nettes', 'ضوء قاسٍ بظلال واضحة'), ('diffused light', 'lumière diffuse, sans ombre marquée', 'ضوء منتشر دون ظلال قوية'), ('overcast sky', 'ciel couvert', 'سماء غائمة'),
        ('low-key', 'image sombre et contrastée', 'صورة داكنة بتباين قوي'), ('high-key', 'image très claire', 'صورة فاتحة جدًا'), ('neon glow', 'lueur de néon', 'توهّج نيون'), ('candlelight', 'lumière de bougie', 'ضوء شموع')]),
    (('Cadrage', 'Framing', 'الكادر'), [
        ('extreme close-up', 'très gros plan (un détail)', 'لقطة قريبة جدًا (تفصيل)'), ('close-up', 'gros plan', 'لقطة قريبة'), ('medium shot', 'plan taille', 'لقطة متوسطة'), ('full body shot', 'plan en pied', 'لقطة كاملة للجسم'),
        ('wide shot', 'plan large', 'لقطة واسعة'), ('top view / flat lay', 'vue du dessus, objets à plat', 'منظر علوي، أغراض مفروشة'), ('eye level', 'à hauteur des yeux', 'على مستوى العين'), ('low angle', 'vu d’en bas', 'من الأسفل'),
        ('high angle', 'vu d’en haut', 'من الأعلى'), ('over the shoulder', 'par-dessus l’épaule', 'من فوق الكتف'), ('point of view (POV)', 'comme si on y était', 'كأنك أنت من يرى'), ('centered composition', 'sujet au centre', 'العنصر في الوسط'),
        ('negative space', 'espace vide pour le texte', 'مساحة فارغة للنص'), ('rule of thirds', 'sujet décalé au tiers', 'قاعدة الأثلاث')]),
    (('Objectif et netteté', 'Lens and focus', 'العدسة والوضوح'), [
        ('shallow depth of field', 'arrière-plan flou', 'خلفية ضبابية'), ('deep focus', 'tout est net', 'كل شيء واضح'), ('macro', 'détail agrandi', 'تصوير ماكرو'), ('35mm', 'champ naturel, un peu large', 'مجال طبيعي واسع قليلًا'),
        ('50mm', 'proche de l’œil humain', 'قريب من نظر العين'), ('85mm portrait', 'portrait flatteur', 'بورتريه جميل'), ('bokeh', 'ronds de lumière flous', 'دوائر ضوء ضبابية'), ('sharp focus', 'sujet bien net', 'تركيز واضح')]),
    (('Mouvement de caméra', 'Camera movement', 'حركة الكاميرا'), [
        ('static shot', 'caméra fixe', 'كاميرا ثابتة'), ('slow push-in', 'la caméra avance doucement', 'الكاميرا تقترب ببطء'), ('pull back', 'la caméra recule', 'الكاميرا تتراجع'), ('pan left / right', 'pivote à gauche ou à droite', 'تدور يسارًا أو يمينًا'),
        ('tilt up / down', 'pivote vers le haut ou le bas', 'تميل لأعلى أو لأسفل'), ('tracking shot', 'suit le sujet', 'تتبع العنصر'), ('orbit', 'tourne autour du sujet', 'تدور حول العنصر'), ('crane shot', 'monte ou descend', 'ترتفع أو تنخفض'),
        ('handheld', 'tenue à la main, naturel', 'محمولة باليد، طبيعية'), ('whip pan', 'pivot très rapide', 'دوران سريع جدًا'), ('rack focus', 'la netteté change de sujet', 'التركيز ينتقل بين عنصرين'), ('slow motion', 'ralenti', 'حركة بطيئة')]),
    (('Matières', 'Materials', 'الخامات'), [
        ('brushed metal', 'métal brossé', 'معدن مصقول'), ('frosted glass', 'verre dépoli', 'زجاج مصنفر'), ('matte finish', 'mat', 'مطفي'), ('glossy finish', 'brillant', 'لامع'), ('marble', 'marbre', 'رخام'), ('linen fabric', 'tissu en lin', 'قماش كتان'),
        ('worn leather', 'cuir usé', 'جلد مستعمل'), ('water droplets', 'gouttes d’eau', 'قطرات ماء'), ('steam', 'vapeur', 'بخار'), ('visible skin texture', 'grain de peau visible', 'ملمس بشرة ظاهر')]),
    (('Ambiance et style', 'Mood and style', 'الأجواء والأسلوب'), [
        ('minimalist', 'épuré', 'بسيط'), ('editorial', 'style magazine', 'أسلوب المجلات'), ('cinematic', 'style cinéma', 'سينمائي'), ('documentary style', 'pris sur le vif', 'أسلوب وثائقي'), ('candid', 'spontané, non posé', 'عفوي'), ('film grain', 'grain de pellicule', 'حبيبات فيلم'),
        ('muted colors', 'couleurs douces', 'ألوان هادئة'), ('vibrant colors', 'couleurs vives', 'ألوان زاهية'), ('warm tones', 'tons chauds', 'ألوان دافئة'), ('cool tones', 'tons froids', 'ألوان باردة'), ('monochrome', 'une seule couleur', 'لون واحد'), ('cozy', 'chaleureux', 'دافئ ومريح')]),
    (('Garder le contrôle', 'Staying in control', 'للتحكّم في النتيجة'), [
        ('keep the product unchanged', 'ne change pas le produit', 'لا تغيّر المنتج'), ('keep the label readable', 'garde l’étiquette lisible', 'أبقِ الملصق مقروءًا'), ('same person as the reference', 'même personne que sur la photo', 'الشخص نفسه في الصورة'), ('no text', 'aucun texte', 'دون نص'),
        ('no logo', 'aucun logo', 'دون شعار'), ('one person only', 'une seule personne', 'شخص واحد فقط'), ('natural hands', 'mains naturelles', 'يدان طبيعيتان'), ('plain background', 'fond uni', 'خلفية موحّدة'), ('vertical 9:16', 'vertical 9:16', 'عمودي 9:16'), ('real-life proportions', 'vraies proportions', 'أحجام واقعية'),
        ('slow, realistic motion', 'mouvement lent et réaliste', 'حركة بطيئة وواقعية'), ('continuous shot, no cuts', 'un seul plan, sans coupe', 'لقطة واحدة دون قطع')]),
]
_nv = sum(len(x[1]) for x in _V)
_bv = [('note', ('Les outils d’image et de vidéo comprennent mieux l’anglais. Prends **un mot par rubrique**, pas dix. Exemple : « perfume bottle on marble, close-up, soft window light, shallow depth of field, no text, vertical 9:16 ».',
                 'Pick **one word per section**, not ten. Example: “perfume bottle on marble, close-up, soft window light, shallow depth of field, no text, vertical 9:16”.',
                 'أدوات الصور والفيديو تفهم الإنجليزية أفضل. خذ **كلمة واحدة من كل قسم** وليس عشرًا. مثال: «perfume bottle on marble, close-up, soft window light, shallow depth of field, no text, vertical 9:16».'))]
_EN = {  # sens en anglais simple, pour la version anglaise
    'soft window light': 'gentle daylight from a window', 'golden hour': 'warm light before sunset', 'studio lighting': 'controlled, even light', 'backlit': 'light comes from behind', 'rim light': 'thin line of light on the edges', 'hard light': 'strong light, sharp shadows', 'diffused light': 'even light, faint shadows', 'overcast sky': 'soft grey daylight', 'low-key': 'dark, high contrast', 'high-key': 'very bright image', 'neon glow': 'coloured neon light', 'candlelight': 'warm, flickering light',
    'extreme close-up': 'one small detail', 'close-up': 'face or product fills the frame', 'medium shot': 'from the waist up', 'full body shot': 'head to toe', 'wide shot': 'subject and surroundings', 'top view / flat lay': 'from above, items laid flat', 'eye level': 'camera at eye height', 'low angle': 'from below, looks powerful', 'high angle': 'from above, looks smaller', 'over the shoulder': 'we see what they see', 'point of view (POV)': 'as if you were there', 'centered composition': 'subject in the middle', 'negative space': 'empty area for text', 'rule of thirds': 'subject off-centre',
    'shallow depth of field': 'blurred background', 'deep focus': 'everything is sharp', 'macro': 'tiny detail, enlarged', '35mm': 'natural, slightly wide', '50mm': 'close to human sight', '85mm portrait': 'flattering portrait', 'bokeh': 'soft circles of light', 'sharp focus': 'subject is crisp',
    'static shot': 'camera doesn’t move', 'slow push-in': 'camera moves closer', 'pull back': 'camera moves away', 'pan left / right': 'turns sideways', 'tilt up / down': 'turns up or down', 'tracking shot': 'follows the subject', 'orbit': 'circles the subject', 'crane shot': 'rises or lowers', 'handheld': 'natural, slightly shaky', 'whip pan': 'very fast turn', 'rack focus': 'focus shifts between two things', 'slow motion': 'slowed-down action',
    'brushed metal': 'fine lines, soft shine', 'frosted glass': 'cloudy glass', 'matte finish': 'no shine', 'glossy finish': 'shiny', 'marble': 'veined stone', 'linen fabric': 'natural, creased cloth', 'worn leather': 'used, aged leather', 'water droplets': 'fresh, wet look', 'steam': 'hot, just made', 'visible skin texture': 'real, unretouched skin',
    'minimalist': 'very few elements', 'editorial': 'magazine look', 'cinematic': 'movie look', 'documentary style': 'captured as it happens', 'candid': 'unposed', 'film grain': 'old film texture', 'muted colors': 'soft colours', 'vibrant colors': 'bright colours', 'warm tones': 'orange, yellow', 'cool tones': 'blue, green', 'monochrome': 'one colour', 'cozy': 'warm and homely',
    'keep the product unchanged': 'don’t redraw the product', 'keep the label readable': 'label text stays intact', 'same person as the reference': 'same face as your photo', 'no text': 'no invented words', 'no logo': 'no invented brand', 'one person only': 'nobody extra', 'natural hands': 'five normal fingers', 'plain background': 'simple backdrop', 'vertical 9:16': 'phone format', 'real-life proportions': 'true sizes', 'slow, realistic motion': 'fewer distortions', 'continuous shot, no cuts': 'one single take'}
for nom, ms in _V:
    lignes = [[(f'**{en}**',), (fr, _EN[en], ar)] for en, fr, ar in ms]
    if len(lignes) % 2:
        lignes.append(['', ''])
    _bv += [('h', nom), ('table', None, [lignes[i] + lignes[i + 1] for i in range(0, len(lignes), 2)], [22, 28, 22, 28])]
VOCAB = dict(id='vocabulaire-image-video', pages=2, cat='ia', t='ia', les=['ia1-l4', 'ia1-l5', 'ia6-l1', 'ia3-l2'], formats=['pdf'],
             titre=(f'{_nv} mots pour tes prompts image et vidéo', f'{_nv} words for your image and video prompts', f'{_nv} كلمة لبرومبتات الصورة والفيديو'),
             sous=('Les mots anglais que les outils comprennent, avec leur sens.', 'The words AI tools understand, with what each one does.', 'الكلمات الإنجليزية التي تفهمها الأدوات، مع معناها.'), blocs=_bv)

FICHES = dict(id='fiches-personnage-produit', pages=1, cat='ia', t='ia', les=['ia2-l4', 'ia3-l3', 'ia6-l3'], formats=['docx', 'pdf'],
    titre=('Fiches personnage et produit', 'Character and product sheets', 'بطاقتا الشخصية والمنتج'),
    sous=('Remplis une fois, recolle dans chaque prompt : même visage, même produit partout.', 'Fill in once, paste into every prompt: same face, same product everywhere.', 'املأها مرة واحدة وألصقها في كل برومبت: الوجه نفسه والمنتج نفسه دائمًا.'),
    blocs=[
        ('h', ('Le personnage', 'The character', 'الشخصية')),
        ('table', None, [
            [('Prénom de travail', 'Working name', 'اسم للعمل'), ''], [('Âge apparent, silhouette', 'Apparent age, build', 'العمر الظاهر، القامة'), ''], [('Visage (forme, yeux, sourcils)', 'Face (shape, eyes, eyebrows)', 'الوجه (الشكل، العينان، الحاجبان)'), ''], [('Cheveux, barbe ou foulard', 'Hair, beard or headscarf', 'الشعر، اللحية أو الخمار'), ''],
            [('Signe reconnaissable', 'Recognisable detail', 'علامة مميّزة'), ''], [('Tenue (matière, couleur)', 'Outfit (fabric, colour)', 'اللباس (القماش، اللون)'), ''], [('Ce qui ne change jamais', 'What never changes', 'ما لا يتغيّر أبدًا'), ''], [('Fichiers de référence (face, profil, en pied)', 'Reference files (front, side, full body)', 'ملفات مرجعية (أمام، جانب، كامل)'), '']], [40, 60]),
        ('note', ('Phrase à recoller : « same person as the reference image, [âge], [cheveux], [signe], wearing [tenue], natural skin texture ». N’utilise jamais le visage d’une vraie personne sans son accord écrit.',
                  'Sentence to paste: “same person as the reference image, [age], [hair], [detail], wearing [outfit], natural skin texture”. Never use a real person’s face without their written consent.',
                  'جملة للنسخ: «same person as the reference image, [age], [hair], [detail], wearing [outfit], natural skin texture». لا تستعمل أبدًا وجه شخص حقيقي دون موافقته المكتوبة.')),
        ('h', ('Le produit', 'The product', 'المنتج')),
        ('table', None, [
            [('Nom exact sur l’étiquette', 'Exact name on the label', 'الاسم الدقيق على الملصق'), ''], [('Taille réelle (cm)', 'Real size (cm)', 'الحجم الحقيقي (سم)'), ''], [('Forme et matière', 'Shape and material', 'الشكل والخامة'), ''], [('Couleurs exactes', 'Exact colours', 'الألوان الدقيقة'), ''], [('Détails à ne pas perdre', 'Details that must stay', 'تفاصيل لا يجب أن تضيع'), ''],
            [('Photos de référence (face, dos, 3/4, détail)', 'Reference photos (front, back, 3/4, detail)', 'صور مرجعية (أمام، خلف، 3/4، تفصيل)'), '']], [40, 60]),
        ('note', ('Phrase à recoller : « keep the product exactly as in the reference: same shape, same colors, same label, readable text, real-life size ».', 'Sentence to paste: “keep the product exactly as in the reference: same shape, same colors, same label, readable text, real-life size”.', 'جملة للنسخ: «keep the product exactly as in the reference: same shape, same colors, same label, readable text, real-life size».')),
        ('h', ('Le décor et les couleurs', 'Setting and colours', 'الديكور والألوان')),
        ('champs', [(('Lieu, heure, lumière', 'Place, time, light', 'المكان، الوقت، الإضاءة'), 1), (('3 couleurs de la pub (codes si possible)', '3 colours for the ad (codes if possible)', '3 ألوان للإعلان (الرموز إن أمكن)'), 1), (('Mots interdits dans mes prompts', 'Words I never use in my prompts', 'كلمات ممنوعة في برومبتاتي'), 1)]),
    ])

CONTROLE = dict(id='controle-qualite-ia', pages=1, cat='ia', t='ia', les=['ia2-l5', 'ia3-l3', 'ia5-l5'], formats=['pdf'],
    titre=('Contrôle qualité d’une image ou vidéo IA', 'AI image and video quality check', 'مراقبة جودة صورة أو فيديو بالذكاء الاصطناعي'),
    sous=('Le défaut, comment le voir, comment le corriger.', 'The flaw, how to spot it, how to fix it.', 'الخلل، كيف تراه، وكيف تصلحه.'),
    blocs=[
        ('note', ('Agrandis à 200 % et regarde dans cet ordre : **produit, mains, visage, texte, arrière-plan**. Un seul défaut sur le produit = on refait.', 'Zoom to 200% and check in this order: **product, hands, face, text, background**. One flaw on the product = redo it.', 'كبّر إلى 200% وراجع بهذا الترتيب: **المنتج، اليدان، الوجه، النص، الخلفية**. خلل واحد في المنتج = أعد التوليد.')),
        ('h', ('Image', 'Image', 'الصورة')),
        ('table', [('À vérifier', 'Check', 'ما يجب مراجعته'), ('Défaut fréquent', 'Common flaw', 'خلل شائع'), ('Correction', 'Fix', 'الحل')], [
            [('Étiquette, logo', 'Label, logo', 'الملصق، الشعار'), ('Lettres inventées ou déformées', 'Made-up or warped letters', 'حروف مخترعة أو مشوّهة'), ('Redonner la photo nette de l’étiquette, ou recoller la vraie dans Canva', 'Supply a sharp label photo again, or paste the real one in Canva', 'أعد تقديم صورة واضحة للملصق أو ألصق الحقيقي في كانفا')],
            [('Forme du produit', 'Product shape', 'شكل المنتج'), ('Bouchon, poignée ou bouton changé', 'Cap, handle or button changed', 'تغيّر الغطاء أو المقبض أو الزر'), ('« keep the product exactly as in the reference » + 2 photos', '“keep the product exactly as in the reference” + 2 photos', '«keep the product exactly as in the reference» + صورتان')],
            [('Taille', 'Size', 'الحجم'), ('Produit géant ou minuscule dans la main', 'Giant or tiny product in the hand', 'منتج ضخم أو صغير جدًا في اليد'), ('Donner la taille en cm et un repère (« fits in one palm »)', 'Give the size in cm and a reference (“fits in one palm”)', 'اذكر الحجم بالسنتيمتر مع مرجع («fits in one palm»)')],
            [('Mains', 'Hands', 'اليدان'), ('Doigts en trop, prise impossible', 'Extra fingers, impossible grip', 'أصابع زائدة، مسكة مستحيلة'), ('Demander un geste simple, ou recadrer', 'Ask for a simple gesture, or crop', 'اطلب حركة بسيطة أو أعد القص')],
            [('Peau, visage', 'Skin, face', 'البشرة، الوجه'), ('Peau de cire, regard vide', 'Waxy skin, empty eyes', 'بشرة شمعية، نظرة فارغة'), ('« visible skin texture, candid », lumière de fenêtre', '“visible skin texture, candid”, window light', '«visible skin texture, candid» مع ضوء نافذة')],
            [('Ombres', 'Shadows', 'الظلال'), ('Produit qui flotte', 'Floating product', 'المنتج يطفو'), ('« contact shadow under the product »', '“contact shadow under the product”', '«contact shadow under the product»')],
            [('Arrière-plan', 'Background', 'الخلفية'), ('Texte bizarre, objets fondus', 'Odd text, melted objects', 'نص غريب، أشياء ذائبة'), ('« plain background, no text »', '“plain background, no text”', '«plain background, no text»')]], [20, 33, 47]),
        ('h', ('Vidéo', 'Video', 'الفيديو')),
        ('table', [('À vérifier', 'Check', 'ما يجب مراجعته'), ('Défaut fréquent', 'Common flaw', 'خلل شائع'), ('Correction', 'Fix', 'الحل')], [
            [('Produit du début à la fin', 'Product, start to end', 'المنتج من البداية إلى النهاية'), ('Il change de forme en bougeant', 'It morphs while moving', 'يتغيّر شكله أثناء الحركة'), ('Plan plus court (3 à 5 s), mouvement lent, image de fin imposée', 'Shorter shot (3–5 s), slow motion, set an end frame', 'لقطة أقصر (3–5 ث)، حركة بطيئة، تحديد صورة النهاية')],
            [('Mouvement', 'Motion', 'الحركة'), ('Objet qui glisse tout seul', 'Object sliding by itself', 'شيء يتحرّك وحده'), ('Dire qui bouge : la caméra **ou** l’objet, pas les deux', 'Say what moves: the camera **or** the object, not both', 'حدّد ما يتحرّك: الكاميرا **أو** الشيء، وليس الاثنين')],
            [('Bouche et voix', 'Lips and voice', 'الفم والصوت'), ('Décalage', 'Out of sync', 'عدم تطابق'), ('Phrase plus courte, visage de face', 'Shorter line, face to camera', 'جملة أقصر والوجه أمام الكاميرا')],
            [('Raccord entre 2 plans', 'Match between 2 shots', 'الربط بين لقطتين'), ('Tenue ou lumière différente', 'Different outfit or light', 'لباس أو إضاءة مختلفة'), ('Partir de la dernière image du plan précédent', 'Start from the last frame of the previous shot', 'ابدأ من آخر صورة في اللقطة السابقة')]], [20, 33, 47]),
        ('h', ('Avant de publier', 'Before publishing', 'قبل النشر')),
        ('check', [('Le client reçoit exactement ce que l’image montre', 'Customers get exactly what the image shows', 'الزبون يستلم بالضبط ما تُظهره الصورة'), ('Aucun visage de personne réelle sans accord', 'No real person’s face without consent', 'لا وجه لشخص حقيقي دون موافقة'), ('Le personnage IA ne se présente pas comme un client', 'The AI character doesn’t pose as a customer', 'الشخصية المولّدة لا تُقدَّم كزبون'), ('L’étiquette « contenu créé par IA » est activée quand la plateforme la demande', 'The “AI-generated” label is on when the platform requires it', 'تفعيل علامة «محتوى بالذكاء الاصطناعي» عندما تطلبها المنصة')]),
    ])


def carnet(c):
    lang = c.lang
    ws = c.feuille(('Mes générations', 'My generations', 'توليداتي'), [12, 20, 17, 46, 24, 12, 14, 30])
    c.entete(ws, 4, [('Date', 'Date', 'التاريخ'), ('Produit / pub', 'Product / ad', 'المنتج / الإعلان'), ('Outil', 'Tool', 'الأداة'), ('Prompt (ou lien)', 'Prompt (or link)', 'البرومبت (أو الرابط)'), ('Image de départ', 'Starting image', 'صورة البداية'), ('Crédits utilisés', 'Credits used', 'الرصيد المستعمل'), ('Résultat', 'Result', 'النتيجة'), ('À changer la prochaine fois', 'Change next time', 'ما يجب تغييره لاحقًا')])
    res = [('Gardé', 'Kept', 'محفوظ'), ('À refaire', 'Redo', 'يُعاد'), ('Jeté', 'Discarded', 'مرفوض')]
    for r in range(5, 105):
        for k in range(1, 9):
            c.case(ws, (r, k), fmt='yyyy-mm-dd' if k == 1 else ('0' if k == 6 else None))
    c.choix(ws, 'G5:G104', res)
    ws.freeze_panes = 'A5'
    ws.print_area = 'A1:H34'
    n = L_(('Mes générations', 'My generations', 'توليداتي'), lang)
    b = c.feuille(('Bilan', 'Summary', 'الحصيلة'), [38, 20, 20, 24], titre=('Bilan de mes générations', 'My generations summary', 'حصيلة توليداتي'), aide=('Les cases grises se calculent toutes seules.', 'Grey cells calculate themselves.', 'الخانات الرمادية تُحسب تلقائيًا.'))
    c.entete(b, 4, [('Résultat', 'Result', 'النتيجة'), ('Nombre', 'Count', 'العدد'), ('Crédits', 'Credits', 'الرصيد')])
    for i, x in enumerate(res):
        c.texte(b, (5 + i, 1), x)
        t = L_(x, lang)
        c.case(b, (5 + i, 2), f"=COUNTIF('{n}'!G5:G104,\"{t}\")", calcul=True)
        c.case(b, (5 + i, 3), f"=SUMIF('{n}'!G5:G104,\"{t}\",'{n}'!F5:F104)", calcul=True)
    c.texte(b, 'A9', ('Crédits par résultat gardé', 'Credits per kept result', 'الرصيد لكل نتيجة محفوظة'), gras=True)
    c.case(b, 'B9', '=IF(B5=0,"",SUM(C5:C7)/B5)', calcul=True, fmt='0.0')
    c.texte(b, 'A12', ('Mes abonnements', 'My subscriptions', 'اشتراكاتي'), gras=True, taille=12)
    c.entete(b, 13, [('Outil', 'Tool', 'الأداة'), ('Prix par mois ($)', 'Price per month ($)', 'السعر شهريًا ($)'), ('Prochain paiement', 'Next payment', 'الدفع القادم'), ('Je m’en sers vraiment ?', 'Do I really use it?', 'هل أستعمله فعلًا؟')])
    for r in range(14, 22):
        c.case(b, (r, 1)); c.case(b, (r, 2), fmt='0.00'); c.case(b, (r, 3), fmt='yyyy-mm-dd'); c.case(b, (r, 4))
    c.choix(b, 'D14:D21', [('Oui', 'Yes', 'نعم'), ('Un peu', 'A little', 'قليلًا'), ('Non : à arrêter', 'No: cancel', 'لا: يُلغى')])
    c.texte(b, 'A22', ('Total par mois ($)', 'Total per month ($)', 'المجموع شهريًا ($)'), gras=True)
    c.case(b, 'B22', '=SUM(B14:B21)', calcul=True, fmt='0.00')
    c.texte(b, 'A23', ('Prix d’un dollar payé (DA)', 'Price paid per dollar (DA)', 'سعر الدولار المدفوع (دج)'))
    c.case(b, 'B23', fmt='0')
    c.texte(b, 'A24', ('Total par mois (DA)', 'Total per month (DA)', 'المجموع شهريًا (دج)'), gras=True)
    c.case(b, 'B24', '=IF(B23="","",B22*B23)', calcul=True, fmt='# ##0')




CARNET = dict(id='carnet-generations', cat='ia', t='ia', les=['ia1-l6', 'ia0-l3'], formats=['xlsx'], excel=carnet,
              titre=('Carnet de générations et budget IA', 'Generation log and AI budget', 'سجل التوليدات وميزانية الذكاء الاصطناعي'),
              sous=('Note chaque prompt, le résultat et les crédits dépensés. Le bilan se calcule tout seul.', 'Log each prompt, the result and credits spent. The summary calculates itself.', 'سجّل كل برومبت والنتيجة والرصيد المستهلك. الحصيلة تُحسب تلقائيًا.'))

DOCS = [VOCAB, FICHES, CONTROLE, CARNET]
