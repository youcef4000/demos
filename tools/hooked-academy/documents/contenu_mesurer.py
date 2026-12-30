"""Rubrique « Publier et mesurer » : tableurs."""
from moteur import L


def _q(ws):
    return "'" + ws.title + "'!"


def suivi(c):
    lang = c.lang
    ws = c.feuille(('Mes pubs', 'My ads', 'إعلاناتي'), [12, 24, 24, 13, 12, 12, 12, 11, 12, 11, 11, 13, 14, 20])
    ent = [('Date', 'Date', 'التاريخ'), ('Nom de la pub', 'Ad name', 'اسم الإعلان'), ('Hook utilisé', 'Hook used', 'الهوك المستعمل'), ('Dépensé (DA)', 'Spent (DA)', 'المصروف (دج)'), ('Affichages', 'Impressions', 'مرات الظهور'), ('Vues 3 s', '3-s views', 'مشاهدات 3 ث'), ('Vues complètes', 'Full views', 'مشاهدات كاملة'), ('Clics', 'Clicks', 'النقرات'), ('Commandes', 'Orders', 'الطلبات'),
           ('Accroche', 'Hook rate', 'نسبة الجذب'), ('Clic', 'Click rate', 'نسبة النقر'), ('Coût d’un clic (DA)', 'Cost per click (DA)', 'كلفة النقرة (دج)'), ('Coût d’une commande (DA)', 'Cost per order (DA)', 'كلفة الطلب (دج)'), ('Décision', 'Decision', 'القرار')]
    c.entete(ws, 4, ent)
    for r in range(5, 65):
        for k in range(1, 10):
            c.case(ws, (r, k), fmt={1: 'yyyy-mm-dd', 2: None, 3: None}.get(k, '#,##0'))
        c.case(ws, (r, 10), f'=IF(OR(E{r}="",E{r}=0,F{r}=""),"",F{r}/E{r})', calcul=True, fmt='0.0%')
        c.case(ws, (r, 11), f'=IF(OR(E{r}="",E{r}=0,H{r}=""),"",H{r}/E{r})', calcul=True, fmt='0.00%')
        c.case(ws, (r, 12), f'=IF(OR(D{r}="",H{r}="",H{r}=0),"",D{r}/H{r})', calcul=True, fmt='#,##0.0')
        c.case(ws, (r, 13), f'=IF(OR(D{r}="",I{r}="",I{r}=0),"",D{r}/I{r})', calcul=True, fmt='#,##0')
        c.case(ws, (r, 14))
    c.choix(ws, 'N5:N64', [('Garder', 'Keep', 'أبقِ'), ('Changer le hook', 'Change hook', 'غيّر الهوك'), ('Changer l’offre', 'Change offer', 'غيّر العرض'), ('Arrêter', 'Stop', 'أوقف')])
    ws.freeze_panes = 'C5'
    ws.print_area = 'A1:N34'
    from openpyxl.formatting.rule import ColorScaleRule
    for col, sens in (('J', 1), ('K', 1), ('M', 0)):
        a, z = ('F8D7DA', 'CDEAD5') if sens else ('CDEAD5', 'F8D7DA')
        ws.conditional_formatting.add(f'{col}5:{col}64', ColorScaleRule(start_type='min', start_color=a, end_type='max', end_color=z))
    a = c.feuille(('Lire mes chiffres', 'Read my numbers', 'قراءة أرقامي'), [34, 48, 60], titre=('Lire mes chiffres', 'Read my numbers', 'قراءة أرقامي'), aide=('Compare tes pubs entre elles : même produit, même budget, même durée.', 'Compare your ads with each other: same product, same budget, same duration.', 'قارن إعلاناتك ببعضها: المنتج نفسه، الميزانية نفسها، المدة نفسها.'))
    c.entete(a, 4, [('Ce que je vois', 'What I see', 'ما أراه'), ('Ce que ça veut dire', 'What it means', 'ماذا يعني'), ('Ce que je change', 'What I change', 'ما الذي أغيّره')])
    for i, li in enumerate([
        (('Accroche plus basse que mes autres pubs', 'Hook rate lower than my other ads', 'جذب أقل من إعلاناتي الأخرى'), ('Les 3 premières secondes n’arrêtent personne', 'The first 3 seconds stop nobody', 'أول 3 ثوانٍ لا توقف أحدًا'), ('Seulement le hook et la première image. Le reste ne bouge pas.', 'Only the hook and first frame. Leave the rest alone.', 'الهوك والصورة الأولى فقط. لا تغيّر الباقي.')),
        (('Bonne accroche, peu de vues complètes', 'Good hook rate, few full views', 'جذب جيد ومشاهدات كاملة قليلة'), ('Le milieu est trop long ou répète la même chose', 'The middle is too long or repetitive', 'الوسط طويل أو مكرّر'), ('Couper le milieu, montrer le produit plus tôt.', 'Cut the middle, show the product earlier.', 'قصّر الوسط وأظهر المنتج أبكر.')),
        (('Beaucoup de vues, peu de clics', 'Many views, few clicks', 'مشاهدات كثيرة ونقرات قليلة'), ('L’offre ou l’action demandée n’est pas claire', 'The offer or action isn’t clear', 'العرض أو الفعل المطلوب غير واضح'), ('Une seule action à la fin, prix et livraison affichés.', 'One action at the end, show price and delivery.', 'فعل واحد في النهاية مع إظهار السعر والتوصيل.')),
        (('Beaucoup de clics, peu de commandes', 'Many clicks, few orders', 'نقرات كثيرة وطلبات قليلة'), ('Le problème vient après la pub : page, prix, réponse aux messages', 'The issue comes after the ad: page, price, replies', 'المشكل بعد الإعلان: الصفحة، السعر، الرد على الرسائل'), ('Tester la page sur un téléphone, répondre plus vite.', 'Test the page on a phone, reply faster.', 'جرّب الصفحة على الهاتف وردّ أسرع.')),
        (('Beaucoup de commandes, peu de livrées', 'Many orders, few delivered', 'طلبات كثيرة وتسليم قليل'), ('Clients pas assez rassurés ou pas rappelés', 'Customers not reassured or not called back', 'زبائن غير مطمئنين أو لم يُتّصل بهم'), ('Confirmer par téléphone, montrer le vrai produit.', 'Confirm by phone, show the real product.', 'أكّد بالهاتف وأظهر المنتج الحقيقي.'))]):
        for k, x in enumerate(li):
            c.case(a, (5 + i, 1 + k), x, gras=k == 0)
        a.row_dimensions[5 + i].height = 44


SUIVI = dict(id='suivi-des-pubs', cat='mesurer', t='tous', les=['ia7-l1', 'ia7-l3', 'm10-l1'], formats=['xlsx'], excel=suivi,
             titre=('Suivi de mes pubs', 'My ads tracker', 'متابعة إعلاناتي'),
             sous=('Recopie les chiffres du Gestionnaire de publicités : les taux et les coûts se calculent seuls.', 'Copy your Ads Manager numbers: rates and costs calculate themselves.', 'انقل أرقام مدير الإعلانات: النسب والتكاليف تُحسب تلقائيًا.'))


def rentab(c):
    ws = c.feuille(('Calcul', 'Calculator', 'الحساب'), [46, 18, 4, 46, 18], aide=('Remplis les cases crème avec tes vrais chiffres. Les cases grises se calculent. Les nombres déjà écrits sont un exemple inventé.', 'Fill the cream cells with your real numbers. Grey cells calculate. The numbers already there are a made-up example.', 'املأ الخانات الفاتحة بأرقامك الحقيقية. الرمادية تُحسب تلقائيًا. الأرقام الموجودة مثال مخترع.'))
    c.entete(ws, 4, [('Mes chiffres', 'My numbers', 'أرقامي'), ('DA / %', 'DZD / %', 'دج / %')])
    lig = [(('Prix de vente', 'Selling price', 'سعر البيع'), 4000, '#,##0'), (('Prix d’achat du produit', 'Product cost', 'سعر شراء المنتج'), 1500, '#,##0'), (('Emballage par colis', 'Packaging per parcel', 'التغليف لكل طرد'), 80, '#,##0'), (('Livraison à ma charge (colis livré)', 'Delivery I pay (delivered parcel)', 'التوصيل على حسابي (طرد مُسلَّم)'), 0, '#,##0'),
           (('Coût d’un colis retourné', 'Cost of a returned parcel', 'كلفة طرد مُرجَع'), 300, '#,##0'), (('Budget pub sur la période', 'Ad budget for the period', 'ميزانية الإعلان للفترة'), 20000, '#,##0'), (('Commandes reçues', 'Orders received', 'الطلبات المستلمة'), 50, '#,##0'), (('Commandes confirmées par téléphone (%)', 'Orders confirmed by phone (%)', 'الطلبات المؤكّدة بالهاتف (%)'), .7, '0%'), (('Colis livrés parmi les confirmés (%)', 'Delivered among confirmed (%)', 'الطرود المُسلَّمة من المؤكّدة (%)'), .75, '0%'), (('Autres frais (confirmation, outils…)', 'Other costs (confirmation, tools…)', 'مصاريف أخرى (التأكيد، الأدوات…)'), 0, '#,##0')]
    for i, (t, v, f) in enumerate(lig):
        c.texte(ws, (5 + i, 1), t)
        c.case(ws, (5 + i, 2), v, fmt=f, centre=True)
    c.entete(ws, 4, [('Résultat', 'Result', 'النتيجة'), 'DA'], col=4)
    out = [(('Colis envoyés', 'Parcels sent', 'الطرود المُرسَلة'), '=B11*B12', '#,##0.0'), (('Colis livrés et payés', 'Parcels delivered and paid', 'الطرود المُسلَّمة والمدفوعة'), '=E5*B13', '#,##0.0'), (('Colis retournés', 'Parcels returned', 'الطرود المُرجَعة'), '=E5-E6', '#,##0.0'), (('Argent encaissé', 'Money received', 'المبلغ المحصَّل'), '=E6*B5', '#,##0'),
           (('Produits + emballage + livraison', 'Products + packaging + delivery', 'المنتجات + التغليف + التوصيل'), '=E6*(B6+B8)+E5*B7', '#,##0'), (('Retours', 'Returns', 'المرتجعات'), '=E7*B9', '#,##0'), (('Pub et autres frais', 'Ads and other costs', 'الإعلان ومصاريف أخرى'), '=B10+B14', '#,##0'), (('Bénéfice', 'Profit', 'الربح'), '=E8-E9-E10-E11', '#,##0'), (('Bénéfice par colis livré', 'Profit per delivered parcel', 'الربح لكل طرد مُسلَّم'), '=IF(E6=0,"",E12/E6)', '#,##0'), (('Coût pub par commande', 'Ad cost per order', 'كلفة الإعلان لكل طلب'), '=IF(B11=0,"",B10/B11)', '#,##0'), (('Coût pub maximum par commande pour ne rien perdre', 'Highest ad cost per order before losing money', 'أقصى كلفة إعلان لكل طلب دون خسارة'), '=IF(B11=0,"",(E8-E9-E10-B14)/B11)', '#,##0')]
    for i, (t, f, nf) in enumerate(out):
        c.texte(ws, (5 + i, 4), t, gras=i in (7, 10))
        c.case(ws, (5 + i, 5), f, calcul=True, fmt=nf)
    from openpyxl.formatting.rule import CellIsRule
    from openpyxl.styles import Font, PatternFill
    ws.conditional_formatting.add('E12', CellIsRule(operator='lessThan', formula=['0'], fill=PatternFill('solid', bgColor='F8D7DA'), font=Font(bold=True, color='A61B1B')))
    ws.conditional_formatting.add('E12', CellIsRule(operator='greaterThan', formula=['0'], fill=PatternFill('solid', bgColor='CDEAD5'), font=Font(bold=True, color='1F6B3A')))
    c.texte(ws, 'A18', ('Et si la livraison marche moins bien ?', 'What if fewer parcels are delivered?', 'وماذا لو نقص عدد الطرود المُسلَّمة؟'), gras=True, taille=12)
    c.entete(ws, 19, [('Colis livrés parmi les confirmés', 'Delivered among confirmed', 'المُسلَّمة من المؤكّدة'), ('Bénéfice (DA)', 'Profit (DA)', 'الربح (دج)')])
    for i, p in enumerate((.9, .8, .7, .6, .5, .4)):
        r = 20 + i
        c.case(ws, (r, 1), p, fmt='0%', centre=True)
        c.case(ws, (r, 2), f'=$E$5*A{r}*($B$5-$B$6-$B$8)-$E$5*$B$7-$E$5*(1-A{r})*$B$9-$B$10-$B$14', calcul=True, fmt='#,##0')
    c.texte(ws, 'D19', ('Un colis retourné revient en stock : seul son coût de retour est compté ici. Si tes produits reviennent abîmés, ajoute leur prix d’achat dans « Coût d’un colis retourné ».', 'A returned parcel goes back to stock: only its return cost is counted here. If products come back damaged, add their cost to “Cost of a returned parcel”.', 'الطرد المُرجَع يعود إلى المخزون: تُحسب هنا كلفة الإرجاع فقط. إذا رجعت المنتجات تالفة أضف سعر شرائها إلى «كلفة طرد مُرجَع».'))
    ws.merge_cells('D19:E23')


RENTA = dict(id='rentabilite-livraison', cat='mesurer', t='tous', les=['m10-l5', 'ia7-l1'], formats=['xlsx'], excel=rentab,
             titre=('Est-ce que je gagne de l’argent ? (paiement à la livraison)', 'Am I making money? (cash on delivery)', 'هل أربح فعلًا؟ (الدفع عند الاستلام)'),
             sous=('Retours, confirmation, pub : le vrai bénéfice par colis.', 'Returns, confirmation, ads: your real profit per parcel.', 'المرتجعات، التأكيد، الإعلان: الربح الحقيقي لكل طرد.'))

_IDEES = [
    (('Produit', 'Product', 'المنتج'), ('Le produit en 5 secondes, sans parler', 'The product in 5 seconds, no talking', 'المنتج في 5 ثوانٍ دون كلام')), (('Conseil', 'Tip', 'نصيحة'), ('L’erreur que tout le monde fait avec [produit]', 'The mistake everyone makes with [product]', 'الغلطة التي يرتكبها الجميع مع [المنتج]')), (('Coulisses', 'Backstage', 'الكواليس'), ('Comment tu prépares une commande', 'How you prepare an order', 'كيف تجهّز طلبية')), (('Échange', 'Community', 'تفاعل'), ('Sondage : modèle A ou B ?', 'Poll: model A or B?', 'استطلاع: الموديل أ أم ب؟')), (('Produit', 'Product', 'المنتج'), ('Démonstration en plan fixe', 'Demo in one static shot', 'تجربة بلقطة ثابتة')),
    (('Conseil', 'Tip', 'نصيحة'), ('Comment bien choisir sa taille ou son modèle', 'How to choose the right size or model', 'كيف تختار المقاس أو الموديل')), (('Coulisses', 'Backstage', 'الكواليس'), ('Pourquoi tu as commencé', 'Why you started', 'لماذا بدأت')), (('Produit', 'Product', 'المنتج'), ('Avant / après, même lumière', 'Before / after, same light', 'قبل / بعد بالإضاءة نفسها')), (('Échange', 'Community', 'تفاعل'), ('Réponds à une vraie question reçue', 'Answer a real question you received', 'أجب عن سؤال حقيقي وصلك')), (('Conseil', 'Tip', 'نصيحة'), ('Entretenir [produit] pour qu’il dure', 'Look after [product] so it lasts', 'العناية بـ[المنتج] ليدوم')),
    (('Produit', 'Product', 'المنتج'), ('3 façons de l’utiliser', '3 ways to use it', '3 طرق لاستعماله')), (('Coulisses', 'Backstage', 'الكواليس'), ('Le contrôle avant l’envoi', 'The check before shipping', 'المراجعة قبل الإرسال')), (('Échange', 'Community', 'تفاعل'), ('Vrai ou faux sur [sujet]', 'True or false about [topic]', 'صح أم خطأ حول [الموضوع]')), (('Produit', 'Product', 'المنتج'), ('Déballage, avec le son réel', 'Unboxing, with real sound', 'فتح العلبة بالصوت الحقيقي')), (('Conseil', 'Tip', 'نصيحة'), ('Mot de ton métier expliqué simplement', 'A word from your trade, explained', 'كلمة من مجالك بشرح بسيط')),
    (('Produit', 'Product', 'المنتج'), ('Compare deux modèles', 'Compare two models', 'قارن بين موديلين')), (('Coulisses', 'Backstage', 'الكواليس'), ('Ton espace de travail', 'Your workspace', 'مكان عملك')), (('Échange', 'Community', 'تفاعل'), ('Demande une idée de prochain produit', 'Ask for the next product idea', 'اطلب فكرة للمنتج القادم')), (('Conseil', 'Tip', 'نصيحة'), ('Check-list avant d’acheter [produit]', 'Checklist before buying [product]', 'قائمة قبل شراء [المنتج]')), (('Produit', 'Product', 'المنتج'), ('Un détail que personne ne remarque', 'A detail nobody notices', 'تفصيل لا ينتبه له أحد')),
    (('Coulisses', 'Backstage', 'الكواليس'), ('Un essai raté et ce que tu as appris', 'A failed try and what you learned', 'محاولة فاشلة وما تعلّمته')), (('Échange', 'Community', 'تفاعل'), ('Avis d’un client, avec son accord', 'A customer review, with consent', 'رأي زبون بموافقته')), (('Produit', 'Product', 'المنتج'), ('Le produit dans la vraie vie', 'The product in real life', 'المنتج في الحياة اليومية')), (('Conseil', 'Tip', 'نصيحة'), ('Une astuce en 10 secondes', 'A 10-second trick', 'حيلة في 10 ثوانٍ')), (('Coulisses', 'Backstage', 'الكواليس'), ('Une journée de travail en 20 secondes', 'A work day in 20 seconds', 'يوم عمل في 20 ثانية')),
    (('Produit', 'Product', 'المنتج'), ('Réponse à une objection (prix, qualité)', 'Answer an objection (price, quality)', 'رد على اعتراض (السعر، الجودة)')), (('Échange', 'Community', 'تفاعل'), ('« Envoie à quelqu’un qui… »', '“Send this to someone who…”', '«أرسلها لشخص…»')), (('Conseil', 'Tip', 'نصيحة'), ('Ce qu’il faut vérifier à la livraison', 'What to check on delivery', 'ما يجب مراجعته عند الاستلام')), (('Produit', 'Product', 'المنتج'), ('Le meilleur plan du mois, remonté', 'Your best clip of the month, re-edited', 'أفضل لقطة في الشهر بمونتاج جديد')), (('Coulisses', 'Backstage', 'الكواليس'), ('Le bilan du mois, avec de vrais chiffres', 'The month in review, with real numbers', 'حصيلة الشهر بأرقام حقيقية')),
]


def calendrier(c):
    ws = c.feuille(('30 jours', '30 days', '30 يومًا'), [8, 14, 15, 48, 16, 16, 40, 14, 14], aide=('Écris la date du premier jour dans la case jaune : les autres suivent. Change les idées comme tu veux.', 'Type the first day’s date in the yellow cell: the rest follows. Change the ideas as you like.', 'اكتب تاريخ اليوم الأول في الخانة الصفراء: الباقي يتبع. غيّر الأفكار كما تريد.'))
    c.entete(ws, 4, [('Jour', 'Day', 'اليوم'), ('Date', 'Date', 'التاريخ'), ('Pilier', 'Pillar', 'المحور'), ('Idée', 'Idea', 'الفكرة'), ('Format', 'Format', 'الشكل'), ('Où', 'Where', 'أين'), ('Première phrase', 'First line', 'الجملة الأولى'), ('État', 'Status', 'الحالة'), ('Vues à 7 jours', 'Views at 7 days', 'المشاهدات بعد 7 أيام')])
    fmt = [('Vidéo', 'Video', 'فيديو'), ('Carrousel', 'Carousel', 'كاروسيل'), ('Story', 'Story', 'ستوري'), ('Image', 'Image', 'صورة')]
    for i, (p, x) in enumerate(_IDEES):
        r = 5 + i
        c.case(ws, (r, 1), i + 1, calcul=True)
        cel = c.case(ws, (r, 2), None if i == 0 else f'=IF($B$5="","",$B$5+{i})', calcul=i > 0, fmt='dd/mm/yyyy', centre=True)
        if i == 0:
            from openpyxl.styles import PatternFill
            cel.fill = PatternFill('solid', fgColor='FFE58A')
        c.case(ws, (r, 3), p, centre=True)
        c.case(ws, (r, 4), x)
        c.case(ws, (r, 5), fmt[2] if L(p, 'fr') == 'Échange' else (fmt[1] if i in (5, 9, 14, 18, 27) else fmt[0]), centre=True)
        for k in (6, 7, 8, 9):
            c.case(ws, (r, k), fmt='#,##0' if k == 9 else None)
        ws.row_dimensions[r].height = 24
    c.choix(ws, 'E5:E34', fmt)
    c.choix(ws, 'F5:F34', ['Instagram', 'TikTok', 'Facebook', 'WhatsApp'])
    c.choix(ws, 'H5:H34', [('À faire', 'To do', 'للإنجاز'), ('Filmé', 'Filmed', 'مصوَّر'), ('Monté', 'Edited', 'ممنتَج'), ('Publié', 'Published', 'منشور')])
    ws.freeze_panes = 'A5'


CALEN = dict(id='calendrier-30-jours', cat='mesurer', t='tous', les=['m11-l5', 'm11-l1'], formats=['xlsx'], excel=calendrier,
             titre=('Calendrier de contenu : 30 jours, 30 idées', 'Content calendar: 30 days, 30 ideas', 'رزنامة المحتوى: 30 يومًا، 30 فكرة'),
             sous=('Une idée par jour, déjà rangée par pilier. Les dates se remplissent seules.', 'One idea a day, sorted by pillar. Dates fill in by themselves.', 'فكرة كل يوم مرتّبة حسب المحور. التواريخ تُملأ تلقائيًا.'))


def veille(c):
    ws = c.feuille(('Pubs repérées', 'Ads I spotted', 'إعلانات رصدتها'), [12, 20, 13, 34, 32, 16, 28, 28, 30, 13], aide=('Note 3 pubs par semaine. On s’inspire de la structure, on ne copie jamais les images ni les mots.', 'Log 3 ads a week. Borrow the structure, never copy the images or words.', 'سجّل 3 إعلانات أسبوعيًا. نستلهم البنية ولا ننسخ الصور أو الكلمات أبدًا.'))
    c.entete(ws, 4, [('Vue le', 'Seen on', 'شوهد في'), ('Marque', 'Brand', 'العلامة'), ('Où', 'Where', 'أين'), ('Lien', 'Link', 'الرابط'), ('Hook (mot à mot)', 'Hook (word for word)', 'الهوك (حرفيًا)'), ('Type de hook', 'Hook type', 'نوع الهوك'), ('Ce qui m’a arrêté', 'What stopped me', 'ما الذي أوقفني'), ('Preuve montrée', 'Proof shown', 'الدليل المعروض'), ('Mon idée à partir de ça', 'My idea from this', 'فكرتي انطلاقًا منه'), ('Encore en ligne après 30 jours ?', 'Still running after 30 days?', 'ما زال بعد 30 يومًا؟')])
    for r in range(5, 65):
        for k in range(1, 11):
            c.case(ws, (r, k), fmt='yyyy-mm-dd' if k == 1 else None)
    c.choix(ws, 'C5:C64', ['Instagram', 'Facebook', 'TikTok', 'YouTube'])
    c.choix(ws, 'F5:F64', [('Problème', 'Problem', 'مشكل'), ('Question', 'Question', 'سؤال'), ('Curiosité', 'Curiosity', 'فضول'), ('Démonstration', 'Demo', 'تجربة'), ('Avant / après', 'Before / after', 'قبل / بعد'), ('Histoire', 'Story', 'حكاية'), ('Autre', 'Other', 'آخر')])
    c.choix(ws, 'J5:J64', [('Oui', 'Yes', 'نعم'), ('Non', 'No', 'لا')])
    ws.freeze_panes = 'C5'
    ws.print_area = 'A1:J34'


VEILLE = dict(id='carnet-de-veille', cat='mesurer', t='tous', les=['m2-l10', 'ia7-l2'], formats=['xlsx'], excel=veille,
              titre=('Carnet de veille : les pubs qui m’arrêtent', 'Swipe file: ads that stop me', 'سجل الرصد: إعلانات أوقفتني'),
              sous=('Une pub qui tourne depuis plus de 30 jours est souvent une pub qui vend.', 'An ad running for more than 30 days is often an ad that sells.', 'الإعلان الذي يستمر أكثر من 30 يومًا غالبًا ما يبيع.'))

DOCS = [SUIVI, RENTA, CALEN, VEILLE]
