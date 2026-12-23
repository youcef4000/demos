// Valeurs nutritionnelles moyennes et allergènes des ingrédients.
// Pour 100 g : [kcal, protéines, glucides, lipides]. Ce sont des moyennes de tables usuelles, arrondies :
// elles servent à donner un ordre de grandeur par personne, pas un avis médical.
// Un ingrédient ajouté par l'administration sans valeur ici est simplement ignoré dans le calcul.

export const NUTRITION = {
  oignon: [40, 1.1, 8, 0.1], tomate: [18, 0.9, 3, 0.2], ail: [130, 6, 26, 0.5], carotte: [40, 0.9, 8, 0.2], navet: [28, 0.9, 5, 0.1],
  courgette: [17, 1.2, 2.5, 0.3], poivron: [27, 1, 5, 0.3], 'pomme-de-terre': [77, 2, 16, 0.1], citron: [30, 1, 6, 0.3], champignon: [22, 3, 2, 0.3],
  concombre: [13, 0.6, 2.2, 0.1], avocat: [160, 2, 2, 15], potiron: [26, 1, 5, 0.1], chou: [25, 1.3, 4, 0.1], laitue: [15, 1.3, 1.6, 0.2],
  fraise: [32, 0.7, 6, 0.3], persil: [36, 3, 3, 0.8], coriandre: [23, 2, 1, 0.5], basilic: [23, 3, 1.5, 0.6], 'celeri-branche': [15, 0.7, 1.6, 0.2],
  aubergine: [25, 1, 3.5, 0.2], 'haricot-vert': [31, 1.8, 4, 0.2], 'petit-pois': [81, 5.4, 10, 0.4], 'piment-vert': [40, 2, 7, 0.2], menthe: [44, 3.3, 5, 0.7],
  banane: [89, 1.1, 21, 0.3], orange: [47, 0.9, 9, 0.1], datte: [282, 2.5, 68, 0.4],
  agneau: [230, 18, 0, 17], 'viande-hachee': [220, 19, 0, 16], poulet: [190, 18, 0, 13], 'poulet-blanc': [110, 23, 0, 1.6], thon: [116, 26, 0, 1],
  surimi: [95, 8, 13, 1], sardine: [165, 20, 0, 9], crevette: [85, 19, 0.5, 0.7],
  oeuf: [143, 12.6, 0.7, 9.9], lait: [47, 3.3, 4.8, 1.6], beurre: [745, 0.7, 0.7, 82], 'creme-liquide': [292, 2.2, 3.2, 30], yaourt: [60, 3.8, 5, 3],
  'fromage-portion': [240, 10, 6, 19], 'fromage-frais': [250, 6, 4, 24], mascarpone: [400, 4, 4, 41], mozzarella: [250, 18, 2, 19], 'fromage-tranche': [330, 18, 5, 26],
  'fromage-rape': [390, 27, 1, 31], parmesan: [430, 36, 1, 31], smen: [880, 0, 0, 99], 'lait-concentre': [325, 8, 55, 8.5],
  farine: [350, 10, 71, 1], 'semoule-fine': [350, 12, 70, 1.2], 'semoule-moyenne': [350, 12, 70, 1.2], 'semoule-grosse': [350, 12, 70, 1.2], couscous: [355, 12, 71, 1.5],
  frik: [340, 13, 63, 2.5], 'farine-pois-chiche': [370, 21, 50, 6], 'farine-riz': [360, 6, 79, 1.2], maizena: [355, 0.3, 87, 0.1], 'riz-basmati': [350, 8, 77, 0.8],
  'riz-rond': [350, 7, 78, 0.6], lentille: [340, 25, 50, 1.5], 'pois-chiche-sec': [360, 20, 48, 6], 'pois-chiches-cuits': [135, 8, 17, 2.5], 'haricot-blanc': [330, 22, 46, 1.5],
  vermicelle: [355, 12, 71, 1.5], nouille: [355, 12, 71, 1.5], rechta: [290, 9, 58, 1.5], berkoukes: [355, 12, 71, 1.5], rougag: [320, 10, 64, 2],
  boulgour: [345, 12, 65, 1.5], lasagne: [355, 12, 71, 1.5], 'nouille-riz': [360, 6, 82, 0.6], 'the-vert': [1, 0, 0, 0],
  sucre: [400, 0, 100, 0], 'sucre-glace': [398, 0, 99, 0], 'sucre-roux': [390, 0, 97, 0], miel: [320, 0.3, 80, 0], huile: [900, 0, 0, 100], 'huile-olive': [900, 0, 0, 100],
  'concentre-tomate': [90, 4.5, 15, 0.5], 'tomate-concassee': [25, 1.2, 4, 0.2], 'olive-verte': [145, 1.2, 1, 15], harissa: [80, 3, 9, 3], vinaigre: [20, 0, 0.5, 0],
  moutarde: [150, 7, 6, 10], mayonnaise: [690, 1, 2, 76], ketchup: [110, 1.2, 25, 0.2], 'sauce-soja': [60, 8, 6, 0], tahini: [630, 18, 12, 56],
  confiture: [250, 0.4, 61, 0.1], cafe: [2, 0.1, 0.3, 0], eau: [0, 0, 0, 0], sel: [0, 0, 0, 0],
  'feuille-brick': [300, 9, 60, 2], baguette: [270, 9, 55, 1.4], tortilla: [310, 8, 50, 8], 'pain-burger': [285, 9, 49, 5], nori: [300, 40, 10, 3],
  'biscuit-cuillere': [385, 8, 78, 4], 'biscuit-sec': [440, 7, 74, 12], 'pain-pita': [270, 9, 55, 1.5],
  'levure-chimique': [100, 0, 25, 0], 'levure-boulangere': [320, 40, 20, 6], vanille: [395, 0, 98, 0], bicarbonate: [0, 0, 0, 0], cacao: [350, 20, 15, 20],
  'chocolat-noir': [540, 7, 46, 35], 'amande-poudre': [610, 22, 8, 52], 'amande-entiere': [610, 22, 8, 52], 'amande-effilee': [610, 22, 8, 52], pistache: [580, 20, 17, 46],
  'raisin-sec': [300, 3, 69, 0.5], 'cerise-confite': [300, 0.3, 74, 0.1], 'pate-dattes': [285, 2.5, 67, 0.4], 'eau-fleur-oranger': [2, 0, 0.5, 0], sesame: [590, 18, 10, 52],
  pruneau: [240, 2.2, 56, 0.4], 'abricot-sec': [240, 3.4, 52, 0.5], noix: [680, 15, 7, 65], cacahuete: [600, 26, 12, 49], 'vermicelle-chocolat': [450, 5, 70, 15],
  paprika: [280, 14, 20, 13], 'poivre-noir': [250, 10, 38, 3], cannelle: [245, 4, 27, 1], cumin: [375, 18, 34, 22], curcuma: [310, 10, 45, 3], gingembre: [335, 9, 58, 4],
  'ras-el-hanout': [300, 10, 40, 8], 'coriandre-moulue': [300, 12, 13, 18], cardamome: [310, 11, 40, 7], 'clou-girofle': [270, 6, 32, 13], muscade: [525, 6, 28, 36],
  origan: [265, 9, 26, 4], 'menthe-seche': [285, 20, 22, 6], laurier: [310, 8, 49, 8], nigelle: [345, 16, 40, 15], safran: [310, 11, 61, 6], thym: [275, 9, 27, 7],
  pomme: [52, 0.3, 12, 0.2], cerise: [63, 1, 14, 0.3], myrtille: [57, 0.7, 12, 0.3], mangue: [60, 0.8, 14, 0.4], 'oignon-rouge': [40, 1.1, 8, 0.1], 'tomate-cerise': [20, 1, 3.5, 0.2],
  'citron-vert': [30, 0.7, 7, 0.2], epinard: [23, 2.9, 1.5, 0.4], ciboule: [32, 1.8, 5, 0.2], 'patate-douce': [86, 1.6, 18, 0.1], 'gingembre-frais': [80, 1.8, 16, 0.8], romarin: [130, 3.3, 7, 6], 'thym-frais': [100, 5.6, 10, 1.7],
  'cuisse-poulet': [190, 18, 0, 13], 'boeuf-braiser': [190, 20, 0, 12], 'boeuf-tendre': [160, 21, 0, 8], 'veau-escalope': [110, 21, 0, 2.5], fume: [110, 20, 1.5, 3], 'poisson-blanc': [82, 18, 0, 0.8], anchois: [200, 28, 0, 9.5],
  'creme-fraiche': [292, 2.4, 3, 30], lben: [40, 3.3, 4.5, 1], ricotta: [165, 9, 3.5, 12.5], feta: [270, 15, 2, 22], 'lait-poudre': [490, 26, 38, 26],
  spaghetti: [355, 12, 71, 1.5], macaroni: [355, 12, 71, 1.5], 'riz-gluant': [355, 7, 79, 0.6], 'farine-riz-gluant': [360, 6, 80, 0.8], 'haricot-rouge': [105, 7.5, 13, 0.6], mais: [85, 2.8, 15, 1.3],
  'lait-coco': [190, 2, 3, 19], bouillon: [230, 9, 17, 14], 'sauce-poisson': [45, 7, 3.5, 0], 'huile-sesame': [900, 0, 0, 100], 'olive-noire': [160, 1.2, 2, 16], cornichon: [15, 0.6, 2, 0.2], 'jus-raisin': [65, 0.4, 15.5, 0.1], 'eau-gazeuse': [0, 0, 0, 0],
  'pain-mie': [275, 8, 49, 4.5], 'pain-tranche': [250, 8.5, 50, 1.3], chapelure: [370, 12, 71, 3], 'pate-feuilletee': [400, 5.5, 37, 25], filo: [300, 8, 60, 3], kadaif: [310, 9, 63, 2],
  noisette: [640, 15, 7, 61], 'noix-coco': [660, 6, 8, 64], 'chocolat-lait': [540, 7, 57, 31], 'pate-pistache': [590, 18, 22, 46], agar: [180, 1, 5, 0.3], colorant: [0, 0, 0, 0], 'eau-rose': [0, 0, 0, 0],
  anis: [340, 18, 35, 16], 'ail-poudre': [340, 17, 63, 0.7], 'garam-masala': [330, 13, 35, 14], 'piment-poudre': [300, 13, 25, 15],
};

// Allergènes à déclarer présents dans chaque ingrédient.
export const ALLERGENES = {
  gluten: ['farine', 'semoule-fine', 'semoule-moyenne', 'semoule-grosse', 'couscous', 'frik', 'vermicelle', 'nouille', 'rechta', 'berkoukes', 'rougag', 'boulgour', 'lasagne', 'feuille-brick', 'baguette', 'tortilla', 'pain-burger', 'pain-pita', 'biscuit-cuillere', 'biscuit-sec', 'sauce-soja', 'surimi', 'spaghetti', 'macaroni', 'pain-mie', 'pain-tranche', 'chapelure', 'pate-feuilletee', 'filo', 'kadaif'],
  lait: ['lait', 'beurre', 'creme-liquide', 'yaourt', 'fromage-portion', 'fromage-frais', 'mascarpone', 'mozzarella', 'fromage-tranche', 'fromage-rape', 'parmesan', 'smen', 'lait-concentre', 'biscuit-sec', 'chocolat-noir', 'vermicelle-chocolat', 'pain-burger', 'creme-fraiche', 'lben', 'ricotta', 'feta', 'lait-poudre', 'chocolat-lait', 'pate-feuilletee'],
  oeuf: ['oeuf', 'mayonnaise', 'biscuit-cuillere', 'surimi', 'nouille', 'lasagne'],
  'fruits-coque': ['amande-poudre', 'amande-entiere', 'amande-effilee', 'pistache', 'noix', 'noisette', 'pate-pistache'],
  arachide: ['cacahuete'],
  sesame: ['sesame', 'tahini', 'pain-burger', 'huile-sesame'],
  poisson: ['thon', 'surimi', 'sardine', 'poisson-blanc', 'anchois', 'sauce-poisson'],
  crustaces: ['crevette', 'surimi'],
  soja: ['sauce-soja', 'chocolat-noir', 'vermicelle-chocolat', 'chocolat-lait', 'pain-mie'],
  moutarde: ['moutarde', 'mayonnaise'],
  celeri: ['celeri-branche', 'ketchup', 'bouillon'],
};

// Au-delà de cette quantité, l'huile est un bain de friture : on ne compte que ce que l'aliment absorbe.
export const FRITURE = { seuil: 250, absorbe: 0.12 };

// Part qui se mange quand l'ingrédient est pesé avec ses os, sa peau ou son noyau.
export const COMESTIBLE = {
  poulet: 0.65, agneau: 0.75, sardine: 0.6, crevette: 0.6, banane: 0.65, orange: 0.7, avocat: 0.7, potiron: 0.8, citron: 0.4,
  datte: 0.88, courgette: 0.95, 'pomme-de-terre': 0.85,
  'cuisse-poulet': 0.65, mangue: 0.65, cerise: 0.88, pomme: 0.88, 'citron-vert': 0.45,
};
