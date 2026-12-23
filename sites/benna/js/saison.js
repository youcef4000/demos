// Saison des produits frais, autour de la Méditerranée. Mois de 1 à 12.
// [ingrédients concernés, dessin, nom, mois]

const de = (a, b) => Array.from({ length: ((b - a + 12) % 12) + 1 }, (_, i) => ((a - 1 + i) % 12) + 1);

export const PRODUITS = [
  [['tomate'], 'tomate', { fr: 'Tomate', ar: 'طماطم', en: 'Tomato' }, de(6, 10)],
  [['courgette'], 'courgette', { fr: 'Courgette', ar: 'كوسة (قرعة)', en: 'Zucchini' }, de(5, 10)],
  [['aubergine'], 'aubergine', { fr: 'Aubergine', ar: 'باذنجان', en: 'Eggplant' }, de(6, 10)],
  [['poivron', 'piment-vert'], 'piment', { fr: 'Poivron et piment', ar: 'فلفل حلو وحار', en: 'Peppers and chillies' }, de(6, 10)],
  [['basilic'], 'basilic', { fr: 'Basilic', ar: 'حبق (ريحان)', en: 'Basil' }, de(5, 9)],
  [['fraise'], 'fraise', { fr: 'Fraise', ar: 'فراولة', en: 'Strawberry' }, de(3, 6)],
  [[], 'figue', { fr: 'Figue', ar: 'تين (كرموس)', en: 'Fig' }, de(7, 10)],
  [[], 'grenade', { fr: 'Grenade', ar: 'رمّان', en: 'Pomegranate' }, de(9, 12)],
  [['datte'], 'datte', { fr: 'Datte', ar: 'تمر', en: 'Date' }, de(10, 2)],
  [['potiron'], 'potiron', { fr: 'Potiron', ar: 'قرع أحمر (كابويا)', en: 'Pumpkin' }, de(9, 2)],
  [['champignon'], 'champignon', { fr: 'Champignon', ar: 'فطر', en: 'Mushroom' }, de(9, 12)],
  [['olive-verte'], 'olive', { fr: 'Olive fraîche', ar: 'زيتون جديد', en: 'Fresh olive' }, de(10, 1)],
  [['pomme'], 'pomme', { fr: 'Pomme', ar: 'تفاح', en: 'Apple' }, de(9, 3)],
  [['cerise'], 'cerise', { fr: 'Cerise', ar: 'كرز (حب الملوك)', en: 'Cherry' }, de(5, 7)],
  [['orange'], 'orange', { fr: 'Orange', ar: 'برتقال', en: 'Orange' }, de(11, 4)],
  [['citron'], 'citron', { fr: 'Citron', ar: 'ليمون', en: 'Lemon' }, de(11, 5)],
  [['carotte', 'navet'], 'carotte', { fr: 'Carotte et navet', ar: 'جزر ولفت', en: 'Carrot and turnip' }, de(10, 5)],
  [['ail'], 'ail', { fr: 'Ail nouveau', ar: 'ثوم جديد', en: 'New garlic' }, de(5, 8)],
  [['oignon'], 'oignon', { fr: 'Oignon nouveau', ar: 'بصل جديد', en: 'New onion' }, de(4, 9)],
  [['sardine'], 'poisson', { fr: 'Sardine', ar: 'سردين', en: 'Sardine' }, de(5, 10)],
];

export const enSaison = (mois) => PRODUITS.filter((p) => p[3].includes(mois));

// Produits qui font vraiment la saison d'un plat : l'ail, l'oignon ou le citron se trouvent toute l'année.
const MARQUANTS = new Map(PRODUITS.filter((p) => !['ail', 'oignon', 'citron', 'olive', 'carotte'].includes(p[1])).flatMap(([ids, , , mois]) => ids.map((id) => [id, mois])));
const HIVER = new Set(['navet', 'chou', 'lentille', 'haricot-blanc', 'pois-chiche-sec']);

// Un plat est de saison s'il contient un produit du moment et aucun produit hors saison.
export function platDeSaison(r, mois = new Date().getMonth() + 1) {
  const ids = r.ing.map(([id]) => id);
  if (ids.some((id) => MARQUANTS.has(id) && !MARQUANTS.get(id).includes(mois))) return false;
  if (ids.some((id) => MARQUANTS.has(id))) return true;
  return (mois >= 11 || mois <= 3) && ids.some((id) => HIVER.has(id));
}
