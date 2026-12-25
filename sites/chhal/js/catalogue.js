// Le catalogue : tout ce que Chhal sait compter. Un seul endroit, pour l'application, le collecteur de prix et le serveur.
// base : l'unité des prix (kg, L, ou u = pièce). vente : la quantité affichée. pas : la plus petite quantité qu'on achète vraiment.
// kcal et prot : pour 100 g ou 100 ml (pour une pièce quand base = u), valeurs usuelles des tables de composition (Ciqual), arrondies.
// mots : ce que les gens écrivent sur Facebook ou sur une ardoise, en français, en darja et en arabe.
export const RAYONS = {
  legumes: ['Légumes', 'خضر'], fruits: ['Fruits', 'فواكه'], viandes: ['Viandes, œufs, poisson', 'لحوم، بيض وسمك'],
  secs: ['Semoule, pâtes, légumes secs', 'سميد، عجائن وبقول'], cremerie: ['Lait, yaourt, fromage', 'حليب، ياغورت وجبن'], epicerie: ['Huile, sucre, café', 'زيت، سكر وقهوة'], boissons: ['Eau et boissons', 'ماء ومشروبات'], fruitssecs: ['Fruits secs', 'فواكه جافة'],
};
const P = (id, rayon, fr, ar, base, vente, pas, kcal, prot, mots) => ({ id, rayon, fr, ar, base, vente, pas, kcal, prot, mots });
export const PRODUITS = [
  // ── Légumes
  P('pomme-de-terre', 'legumes', 'Pomme de terre', 'بطاطا', 'kg', 1, 0.5, 77, 2, 'pomme de terre|pommes de terre|patate|batata|البطاطا|بطاطا|بطاطس'),
  P('tomate', 'legumes', 'Tomate', 'طماطم', 'kg', 1, 0.5, 18, 0.9, 'tomate fraiche|tomates|tomate|tomatich|matich|الطماطم|طماطم|طوماطيش'),
  P('oignon', 'legumes', 'Oignon sec', 'بصل جاف', 'kg', 1, 0.5, 40, 1.1, 'oignon sec|oignons|oignon|besla|bsal|البصل|بصل'),
  P('oignon-vert', 'legumes', 'Oignon vert', 'بصل أخضر', 'kg', 1, 0.5, 32, 1.8, 'oignon vert|بصل أخضر|البصل الأخضر'),
  P('carotte', 'legumes', 'Carotte', 'جزر', 'kg', 1, 0.5, 41, 0.9, 'carottes|carotte|zrodia|zroudia|jazar|الجزر|جزر|زرودية'),
  P('courgette', 'legumes', 'Courgette', 'كوسة', 'kg', 1, 0.5, 17, 1.2, 'courgettes|courgette|qar3a|kar3a|القرعة|قرعة|كوسة'),
  P('salade', 'legumes', 'Salade', 'خس', 'kg', 1, 0.25, 15, 1.4, 'salade|laitue|chlada|الخس|خس|سلاطة'),
  P('poivron', 'legumes', 'Poivron', 'فلفل حلو', 'kg', 1, 0.5, 26, 1, 'poivrons|poivron|felfel hlou|فلفل حلو'),
  P('piment', 'legumes', 'Piment', 'فلفل حار', 'kg', 1, 0.1, 40, 1.9, 'piments|piment|felfel har|فلفل حار'),
  P('haricot-vert', 'legumes', 'Haricot vert', 'فاصولياء خضراء', 'kg', 1, 0.5, 31, 1.8, 'haricots verts|haricot vert|loubia khadra|فاصولياء خضراء|لوبيا خضراء'),
  P('betterave', 'legumes', 'Betterave', 'بطراف', 'kg', 1, 0.5, 43, 1.6, 'betteraves|betterave|البطراف|بطراف|شمندر'),
  P('ail', 'legumes', 'Ail', 'ثوم', 'kg', 1, 0.1, 149, 6.4, 'ail sec|ail|thoum|toum|الثوم|ثوم'),
  P('fenouil', 'legumes', 'Fenouil', 'بسباس', 'kg', 1, 0.5, 31, 1.2, 'fenouil|besbes|البسباس|بسباس'),
  P('aubergine', 'legumes', 'Aubergine', 'باذنجان', 'kg', 1, 0.5, 25, 1, 'aubergines|aubergine|badendjel|باذنجان|بدنجان'),
  P('concombre', 'legumes', 'Concombre', 'خيار', 'kg', 1, 0.5, 15, 0.7, 'concombres|concombre|khyar|الخيار|خيار'),
  P('chou-fleur', 'legumes', 'Chou-fleur', 'قرنبيط', 'kg', 1, 1, 25, 1.9, 'chou fleur|choux fleur|chou-fleur|chiflour|القرنبيط|قرنبيط|شيفلور'),
  P('chou', 'legumes', 'Chou', 'كرنب', 'kg', 1, 1, 25, 1.3, 'choux|chou|kromb|الكرنب|كرنب'),
  P('navet', 'legumes', 'Navet', 'لفت', 'kg', 1, 0.5, 28, 0.9, 'navets|navet|left|اللفت|لفت'),
  P('carde', 'legumes', 'Cardon', 'خرشف', 'kg', 1, 1, 17, 0.7, 'cardes|carde|cardon|khorchef|خرشف|قرنينة'),
  P('feve', 'legumes', 'Fève', 'فول', 'kg', 1, 0.5, 35, 3, 'feves|feve|foul|الفول|فول'),
  P('petit-pois', 'legumes', 'Petit pois', 'جلبانة', 'kg', 1, 0.5, 32, 2.2, 'petits pois|petit pois|djelbana|jelbana|الجلبانة|جلبانة'),
  P('artichaut', 'legumes', 'Artichaut', 'قرنون', 'kg', 1, 0.5, 20, 1.3, 'artichauts|artichaut|garnoun|qarnoun|القرنون|قرنون'),
  // ── Fruits
  P('orange', 'fruits', 'Orange', 'برتقال', 'kg', 1, 0.5, 35, 0.7, 'oranges|orange|tchina|china|البرتقال|برتقال|تشينة'),
  P('mandarine', 'fruits', 'Mandarine', 'مندرين', 'kg', 1, 0.5, 39, 0.6, 'mandarines|mandarine|clementine|المندرين|مندرين'),
  P('banane', 'fruits', 'Banane', 'موز', 'kg', 1, 0.5, 57, 0.7, 'bananes|banane|banan|الموز|موز'),
  P('pomme', 'fruits', 'Pomme locale', 'تفاح محلي', 'kg', 1, 0.5, 47, 0.3, 'pommes locales|pomme locale|pommes|pomme|toffah|التفاح|تفاح'),
  P('datte', 'fruits', 'Dattes', 'تمر', 'kg', 1, 0.5, 240, 2, 'dattes|datte|tmar|deglet nour|التمر|تمر|دقلة نور'),
  P('pasteque', 'fruits', 'Pastèque', 'دلاع', 'kg', 1, 3, 17, 0.4, 'pasteques|pasteque|dellaa|الدلاع|دلاع'),
  P('melon', 'fruits', 'Melon', 'بطيخ', 'kg', 1, 1, 20, 0.5, 'melons|melon|bettikh|البطيخ|بطيخ'),
  P('peche', 'fruits', 'Pêche', 'خوخ', 'kg', 1, 0.5, 35, 0.8, 'peches|peche|khoukh|الخوخ|خوخ'),
  P('prune', 'fruits', 'Prune', 'برقوق', 'kg', 1, 0.5, 42, 0.6, 'prunes|prune|برقوق'),
  P('nefle', 'fruits', 'Nèfle', 'زعرور', 'kg', 1, 0.5, 31, 0.3, 'nefles|nefle|mchimcha|الزعرور|مشيمشة'),
  P('abricot', 'fruits', 'Abricot', 'مشمش', 'kg', 1, 0.5, 45, 1.2, 'abricots|abricot|mechmach|المشمش|مشمش'),
  P('fraise', 'fruits', 'Fraise', 'فراولة', 'kg', 1, 0.5, 31, 0.6, 'fraises|fraise|frez|الفراولة|فراولة'),
  P('nectarine', 'fruits', 'Nectarine', 'نكتارين', 'kg', 1, 0.5, 40, 1, 'nectarines|nectarine|نكتارين'),
  P('cerise', 'fruits', 'Cerise', 'حب الملوك', 'kg', 1, 0.5, 57, 1, 'cerises|cerise|حب الملوك|كرز'),
  P('raisin', 'fruits', 'Raisin', 'عنب', 'kg', 1, 0.5, 66, 0.6, 'raisins|raisin|3neb|العنب|عنب'),
  P('poire', 'fruits', 'Poire', 'إجاص', 'kg', 1, 0.5, 50, 0.4, 'poires|poire|bouawida|الإجاص|إجاص|اجاص'),
  // ── Viandes, œufs, poisson
  P('oeuf', 'viandes', 'Œufs', 'بيض', 'u', 30, 1, 76, 6.7, 'oeufs|oeuf|œufs|œuf|beid|bayd|plateau|البيض|بيض|بلاطو'),
  P('poulet', 'viandes', 'Poulet', 'دجاج', 'kg', 1, 0.5, 130, 13, 'poulets|poulet|djedj|djadj|الدجاج|دجاج'),
  P('poulet-congele', 'viandes', 'Poulet congelé importé', 'دجاج مجمد مستورد', 'kg', 1, 1, 130, 13, 'poulet congele|دجاج مجمد'),
  P('dinde', 'viandes', 'Dinde', 'ديك رومي', 'kg', 1, 0.5, 110, 22, 'escalope|dinde|dik roumi|ديك رومي'),
  P('boeuf', 'viandes', 'Bœuf local', 'لحم بقر محلي', 'kg', 1, 0.25, 190, 18, 'viande bovine locale|boeuf local|boeuf|bœuf|lham bagri|لحم بقر|لحم البقر'),
  P('boeuf-importe', 'viandes', 'Bœuf importé avec os', 'لحم بقر مستورد بالعظم', 'kg', 1, 0.5, 160, 15, 'boeuf importe|bœuf importe|viande importee|لحم مستورد'),
  P('boeuf-sous-vide', 'viandes', 'Bœuf importé sous vide', 'لحم بقر مستورد تحت الفراغ', 'kg', 1, 0.5, 170, 20, 'sous vide|sous-vide|تحت الفراغ'),
  P('mouton', 'viandes', 'Mouton local', 'لحم غنم محلي', 'kg', 1, 0.25, 220, 16, 'viande ovine locale|mouton|agneau|lham ghenmi|لحم غنم|لحم الغنم|خروف'),
  P('mouton-importe', 'viandes', 'Mouton importé', 'لحم غنم مستورد', 'kg', 1, 0.5, 220, 16, 'mouton importe|لحم غنم مستورد'),
  P('poisson', 'viandes', 'Poisson', 'سمك', 'kg', 1, 0.5, 90, 13, 'poissons|poisson|hout|السمك|سمك|حوت'),
  P('sardine', 'viandes', 'Sardine', 'سردين', 'kg', 1, 0.5, 100, 13, 'sardines|sardine|serdine|السردين|سردين'),
  P('thon', 'viandes', 'Thon en boîte (3 × 65 g)', 'تونة (3 × 65 غ)', 'u', 1, 1, 330, 38, 'thon entier|thon|toun|التونة|تونة|طون'),
  // ── Semoule, pâtes, légumes secs
  P('semoule', 'secs', 'Semoule supérieure', 'سميد ممتاز', 'kg', 25, 5, 350, 12, 'semoule superieure|semoule|smid|السميد|سميد'),
  P('semoule-ordinaire', 'secs', 'Semoule ordinaire', 'سميد عادي', 'kg', 25, 5, 350, 12, 'semoule ordinaire|سميد عادي'),
  P('farine', 'secs', 'Farine subventionnée', 'فرينة مدعمة', 'kg', 1, 1, 350, 10, 'farine|frina|الفرينة|فرينة|دقيق'),
  P('farine-sup', 'secs', 'Farine supérieure', 'فرينة رفيعة', 'kg', 1, 1, 350, 10, 'farine superieure'),
  P('couscous', 'secs', 'Couscous ordinaire', 'كسكس عادي', 'kg', 1, 1, 355, 12, 'couscous|kousksi|seksou|الكسكس|كسكس|كسكسي'),
  P('pates', 'secs', 'Pâtes', 'عجائن غذائية', 'kg', 0.5, 0.5, 355, 12, 'pates alimentaires|pates|pate|spaghetti|macaroni|coude|maqarouna|العجائن|عجائن|مقارون'),
  P('riz', 'secs', 'Riz étuvé', 'أرز مبخر', 'kg', 1, 0.5, 350, 7.5, 'riz etuve|riz basmati|riz|rouz|الأرز|أرز|ارز|روز'),
  P('riz-blanc', 'secs', 'Riz blanc', 'أرز أبيض', 'kg', 1, 0.5, 350, 7, 'riz blanc|أرز أبيض'),
  P('lentilles', 'secs', 'Lentilles', 'عدس', 'kg', 1, 0.5, 340, 25, 'lentilles|lentille|3dess|adess|العدس|عدس'),
  P('pois-chiches', 'secs', 'Pois chiches', 'حمص', 'kg', 1, 0.5, 350, 20, 'pois chiches|pois chiche|hommos|houmous|الحمص|حمص'),
  P('haricots', 'secs', 'Haricots blancs', 'فاصولياء جافة', 'kg', 1, 0.5, 330, 21, 'haricots secs|haricots blancs|haricot sec|haricot blanc|loubia|اللوبيا|لوبيا|فاصولياء'),
  P('haricots-rouges', 'secs', 'Haricots rouges', 'فاصولياء حمراء', 'kg', 1, 0.5, 330, 22, 'haricots rouges|haricot rouge|فاصولياء حمراء'),
  P('pain', 'secs', 'Pain (baguette)', 'خبز', 'u', 1, 1, 650, 21, 'baguettes|baguette|pain|khobz|الخبز|خبز'),
  // ── Crèmerie
  P('lait', 'cremerie', 'Lait en sachet', 'حليب في كيس', 'L', 1, 1, 45, 3.2, 'lait en sachet|lait sachet|sachet de lait|hlib chkara|حليب الشكارة|حليب الأكياس|حليب|لحليب|lait|hlib'),
  P('lait-poudre', 'cremerie', 'Lait en poudre', 'حليب غبرة', 'kg', 0.5, 0.5, 480, 25, 'lait en poudre|lait poudre|hlib ghobra|حليب غبرة|حليب مسحوق'),
  P('lait-bebe', 'cremerie', 'Lait infantile', 'حليب الرضع', 'kg', 0.4, 0.4, 500, 11, 'lait infantile|lait bebe|lait 1er age|حليب الرضع|حليب الأطفال'),
  P('yaourt', 'cremerie', 'Yaourt aromatisé', 'ياغورت معطر', 'u', 1, 1, 100, 3.8, 'yaourts|yaourt aromatise|yaourt|yaghourt|الياغورت|ياغورت|ياوورت'),
  P('yaourt-fruits', 'cremerie', 'Yaourt aux fruits', 'ياغورت بالفواكه', 'u', 1, 1, 115, 3.8, 'yaourt aux fruits|yaourt fruite|ياغورت بالفواكه'),
  P('fromage-portions', 'cremerie', 'Fromage en portions (16)', 'جبن مثلثات (16)', 'u', 1, 1, 640, 26, 'fromage portion|fromage en portions|portions|fromage|frmaj|جبن 16|الجبن|جبن'),
  P('fromage-fondu', 'cremerie', 'Fromage fondu', 'جبن ذائب', 'kg', 0.5, 0.5, 260, 12, 'fromage fondu|barre de fromage|جبن ذائب'),
  P('camembert', 'cremerie', 'Camembert', 'كاممبير', 'kg', 0.25, 0.25, 290, 20, 'camembert|كاممبير|كمومبير'),
  // ── Épicerie
  P('huile', 'epicerie', 'Huile de table', 'زيت المائدة', 'L', 5, 1, 820, 0, 'huile de table|huile alimentaire|huile|zit|elio|fleurial|الزيت|زيت'),
  P('sucre', 'epicerie', 'Sucre blanc', 'سكر أبيض', 'kg', 1, 1, 400, 0, 'sucre blanc|sucre|soukar|sokor|السكر|سكر'),
  P('cafe', 'epicerie', 'Café moulu', 'قهوة', 'kg', 0.25, 0.25, 0, 0, 'cafe|qahwa|kahwa|القهوة|قهوة'),
  P('the', 'epicerie', 'Thé vert', 'شاي أخضر', 'kg', 0.125, 0.125, 0, 0, 'the vert|latay|tay|الشاي|شاي|لاتاي'),
  P('tomate-concentree', 'epicerie', 'Concentré de tomate', 'طماطم مصبرة', 'kg', 0.8, 0.4, 85, 4, 'concentre de tomate|tomate concentree|tomate en boite|tomate conserve|طماطم مصبرة|طماطم معلبة|طماطيش الحك'),
  P('levure', 'epicerie', 'Levure sèche', 'خميرة جافة', 'kg', 0.5, 0.125, 300, 40, 'levure|khmira|الخميرة|خميرة'),
  // ── Boissons
  P('eau', 'boissons', 'Eau minérale 1,5 L', 'ماء معدني 1.5 ل', 'u', 1, 1, 0, 0, 'eau minerale|eau|ma ma3dani|ماء معدني|الماء|ماء'),
  P('jus', 'boissons', 'Jus 1 L', 'عصير 1 ل', 'u', 1, 1, 450, 2, 'jus|3assir|عصير'),
  P('soda', 'boissons', 'Boisson gazeuse 1 L', 'مشروب غازي 1 ل', 'u', 1, 1, 420, 0, 'boisson gazeuse|gazouz|soda|limonade|مشروبات غازية|قازوز'),
  // ── Fruits secs
  P('pruneau', 'fruitssecs', 'Pruneaux', 'برقوق جاف', 'kg', 1, 0.25, 240, 2.2, 'pruneaux|pruneau|3ayn bgar|برقوق جاف|عين بقرة'),
  P('raisin-sec', 'fruitssecs', 'Raisins secs', 'زبيب', 'kg', 1, 0.25, 300, 3, 'raisins secs|raisin sec|zbib|الزبيب|زبيب'),
  P('abricot-sec', 'fruitssecs', 'Abricots secs', 'مشمش جاف', 'kg', 1, 0.25, 240, 3.4, 'abricots secs|abricot sec|مشمش جاف'),
  P('amande', 'fruitssecs', 'Amandes', 'لوز', 'kg', 1, 0.25, 580, 21, 'amandes|amande|louz|اللوز|لوز'),
  P('arachide', 'fruitssecs', 'Cacahuètes', 'كاوكاو', 'kg', 1, 0.25, 570, 26, 'cacahuetes|cacahuete|arachides|arachide|kawkaw|كاوكاو|فول سوداني'),
];
export const PAR_ID = Object.assign(Object.create(null), Object.fromEntries(PRODUITS.map((p) => [p.id, p]))); // sans prototype : un lien ne peut pas y trouver « __proto__ »

// Ce que l'État fixe ou subventionne. Prix par unité de base. « exact » : un prix fixe, pas un maximum.
const DECRETS = 'https://recupeat.com/prix-nourriture-algerie-2026/', VIANDE = 'https://www.algerie360.com/importation-bovins-suspendue-prix-viande/';
export const PLAFONDS = {
  huile: { max: 130, detail: ['5 L : 650 DA · 2 L : 250 DA · 1 L : 125 DA', '5 ل: 650 دج · 2 ل: 250 دج · 1 ل: 125 دج'], texte: ['Décret exécutif 21-383', 'المرسوم التنفيذي 21-383'], url: DECRETS },
  sucre: { max: 95, detail: ['95 DA le kilo emballé, 90 DA en vrac', '95 دج للكيلو المعبأ، 90 دج بالوزن'], texte: ['Décret exécutif 11-108', 'المرسوم التنفيذي 11-108'], url: DECRETS },
  lait: { max: 25, detail: ['25 DA le litre', '25 دج للتر'], texte: ['Décret exécutif 22-186', 'المرسوم التنفيذي 22-186'], url: DECRETS },
  'pomme-de-terre': { max: 90, detail: ['Entre 80 et 90 DA le kilo au détail', 'بين 80 و90 دج للكيلو عند التجزئة'], texte: ['Ministère du Commerce, 1er octobre 2026', 'وزارة التجارة، 1 أكتوبر 2026'], url: 'https://www.algerie360.com/prix-pomme-de-terre-plafond-90-da/' },
  'boeuf-importe': { max: 1350, detail: ['1 350 DA le kilo avec os', '1350 دج للكيلو بالعظم'], texte: ['Ministère du Commerce', 'وزارة التجارة'], url: VIANDE },
  'boeuf-sous-vide': { max: 1200, detail: ['1 200 DA le kilo sans os', '1200 دج للكيلو بدون عظم'], texte: ['Ministère du Commerce', 'وزارة التجارة'], url: VIANDE },
};
// Les coopératives de l'OAIC vendent les légumes secs moins cher (liste du 17 octobre 2026).
export const OAIC = { date: '2026-10-17', url: 'https://www.algerie360.com/prix-legumes-secs-oaic-algerie/', prix: { lentilles: [110, 150], haricots: [210, 310], 'haricots-rouges': [260, 260], 'pois-chiches': [190, 360], riz: [100, 120], 'riz-blanc': [140, 140] } };
// Le pain n'est pas dans les relevés : prix réglementé 7,50 DA, presque partout vendu 10 DA.
export const FIXES = { pain: { prix: 10, texte: ['Vendu 10 DA presque partout (prix réglementé : 7,50 DA)', 'يباع بـ10 دج في أغلب الأماكن (السعر المقنن: 7.50 دج)'], url: 'https://econostrum.info/algerie/?p=3305' }, lait: { prix: 25, texte: ['Prix fixé par l’État', 'سعر محدد من الدولة'], url: DECRETS } };

export const sansAccents = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652\u0640]/g, '').toLowerCase();
