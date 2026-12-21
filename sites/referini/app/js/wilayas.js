// Les 69 wilayas (loi n° 26-06 du 4 avril 2026, numéros fixés par le décret n° 26-206).
// [numéro, français, arabe, latitude, longitude] : position approchée du chef-lieu, pour trier « autour de moi ».
const L = [
  [1, 'Adrar', 'أدرار', 27.87, -0.29], [2, 'Chlef', 'الشلف', 36.17, 1.33], [3, 'Laghouat', 'الأغواط', 33.8, 2.87],
  [4, 'Oum El Bouaghi', 'أم البواقي', 35.88, 7.11], [5, 'Batna', 'باتنة', 35.56, 6.17], [6, 'Béjaïa', 'بجاية', 36.75, 5.07],
  [7, 'Biskra', 'بسكرة', 34.85, 5.73], [8, 'Béchar', 'بشار', 31.62, -2.22], [9, 'Blida', 'البليدة', 36.47, 2.83],
  [10, 'Bouira', 'البويرة', 36.37, 3.9], [11, 'Tamanrasset', 'تمنراست', 22.79, 5.53], [12, 'Tébessa', 'تبسة', 35.4, 8.12],
  [13, 'Tlemcen', 'تلمسان', 34.88, -1.32], [14, 'Tiaret', 'تيارت', 35.37, 1.32], [15, 'Tizi Ouzou', 'تيزي وزو', 36.71, 4.05],
  [16, 'Alger', 'الجزائر', 36.75, 3.06], [17, 'Djelfa', 'الجلفة', 34.67, 3.26], [18, 'Jijel', 'جيجل', 36.82, 5.77],
  [19, 'Sétif', 'سطيف', 36.19, 5.41], [20, 'Saïda', 'سعيدة', 34.83, 0.15], [21, 'Skikda', 'سكيكدة', 36.88, 6.91],
  [22, 'Sidi Bel Abbès', 'سيدي بلعباس', 35.19, -0.63], [23, 'Annaba', 'عنابة', 36.9, 7.76], [24, 'Guelma', 'قالمة', 36.46, 7.43],
  [25, 'Constantine', 'قسنطينة', 36.36, 6.61], [26, 'Médéa', 'المدية', 36.26, 2.75], [27, 'Mostaganem', 'مستغانم', 35.93, 0.09],
  [28, 'M’Sila', 'المسيلة', 35.7, 4.54], [29, 'Mascara', 'معسكر', 35.4, 0.14], [30, 'Ouargla', 'ورقلة', 31.95, 5.32],
  [31, 'Oran', 'وهران', 35.7, -0.63], [32, 'El Bayadh', 'البيض', 33.68, 1.02], [33, 'Illizi', 'إليزي', 26.48, 8.47],
  [34, 'Bordj Bou Arréridj', 'برج بوعريريج', 36.07, 4.76], [35, 'Boumerdès', 'بومرداس', 36.76, 3.48], [36, 'El Tarf', 'الطارف', 36.77, 8.31],
  [37, 'Tindouf', 'تندوف', 27.67, -8.15], [38, 'Tissemsilt', 'تيسمسيلت', 35.61, 1.81], [39, 'El Oued', 'الوادي', 33.37, 6.86],
  [40, 'Khenchela', 'خنشلة', 35.44, 7.14], [41, 'Souk Ahras', 'سوق أهراس', 36.29, 7.95], [42, 'Tipaza', 'تيبازة', 36.59, 2.45],
  [43, 'Mila', 'ميلة', 36.45, 6.26], [44, 'Aïn Defla', 'عين الدفلى', 36.26, 1.97], [45, 'Naâma', 'النعامة', 33.27, -0.31],
  [46, 'Aïn Témouchent', 'عين تموشنت', 35.3, -1.14], [47, 'Ghardaïa', 'غرداية', 32.49, 3.67], [48, 'Relizane', 'غليزان', 35.74, 0.56],
  [49, 'Timimoun', 'تيميمون', 29.26, 0.23], [50, 'Bordj Badji Mokhtar', 'برج باجي مختار', 21.33, 0.95], [51, 'Ouled Djellal', 'أولاد جلال', 34.42, 5.07],
  [52, 'Béni Abbès', 'بني عباس', 30.13, -2.17], [53, 'In Salah', 'عين صالح', 27.2, 2.48], [54, 'In Guezzam', 'عين قزام', 19.57, 5.77],
  [55, 'Touggourt', 'تقرت', 33.1, 6.06], [56, 'Djanet', 'جانت', 24.55, 9.48], [57, 'El M’Ghair', 'المغير', 33.95, 5.92],
  [58, 'El Meniaa', 'المنيعة', 30.58, 2.88], [59, 'Aflou', 'أفلو', 34.11, 2.1], [60, 'Barika', 'بريكة', 35.39, 5.37],
  [61, 'El Kantara', 'القنطرة', 35.22, 5.71], [62, 'Bir El Ater', 'بئر العاتر', 34.74, 8.06], [63, 'El Aricha', 'العريشة', 34.22, -1.26],
  [64, 'Ksar Chellala', 'قصر الشلالة', 35.21, 2.32], [65, 'Aïn Ouessara', 'عين وسارة', 35.45, 2.9], [66, 'Messaad', 'مسعد', 34.15, 3.5],
  [67, 'Ksar El Boukhari', 'قصر البخاري', 35.89, 2.75], [68, 'Bou Saâda', 'بوسعادة', 35.21, 4.18], [69, 'El Abiodh Sidi Cheikh', 'الأبيض سيدي الشيخ', 32.89, 0.55],
];
export const WILAYAS = L.map(([n, fr, ar, lat, lon]) => ({ n, fr, ar, lat, lon }));
const PAR_N = new Map(WILAYAS.map((w) => [w.n, w]));
export const wilaya = (n) => PAR_N.get(Number(n)) || null;
export const nomWilaya = (n, langue = 'fr') => wilaya(n)?.[langue === 'ar' ? 'ar' : 'fr'] || '';

export function distanceKm(a, b) {
  const x = wilaya(a), y = wilaya(b);
  if (!x || !y) return Infinity;
  const r = Math.PI / 180, dl = (y.lon - x.lon) * r * Math.cos(((x.lat + y.lat) / 2) * r), dp = (y.lat - x.lat) * r;
  return Math.hypot(dl, dp) * 6371;
}
// Wilayas à moins de ~90 km de chef-lieu à chef-lieu, la plus proche d'abord ; au moins deux.
export function voisines(n, max = 90) {
  const t = WILAYAS.filter((w) => w.n !== Number(n)).map((w) => [distanceKm(n, w.n), w.n]).sort((a, b) => a[0] - b[0]);
  const pres = t.filter(([d]) => d <= max);
  return (pres.length >= 2 ? pres : t.slice(0, 2)).map(([, w]) => w);
}

// Communes et quartiers connus, proposés à la saisie et utilisés par les exemples.
export const LIEUX = {
  16: ['Bab Ezzouar', 'Kouba', 'Hydra', 'Chéraga', 'Bab El Oued', 'Birkhadem', 'Dar El Beïda', 'El Harrach', 'Draria', 'Rouïba', 'Bir Mourad Raïs', 'Aïn Benian', 'Bordj El Kiffan', 'Ouled Fayet', 'Zéralda'],
  31: ['Bir El Djir', 'Es Sénia', 'Arzew', 'Aïn El Turck', 'Sidi Chami', 'Akid Lotfi', 'Gdyel', 'Les Amandiers'],
  25: ['Ali Mendjeli', 'El Khroub', 'Hamma Bouziane', 'Sidi Mabrouk', 'Zouaghi', 'Didouche Mourad'],
  9: ['Boufarik', 'Ouled Yaïch', 'Beni Mered', 'Larbaâ', 'Bougara', 'Mouzaïa'],
  35: ['Boudouaou', 'Khemis El Khechna', 'Bordj Menaïel', 'Dellys', 'Corso', 'Thenia'],
  42: ['Koléa', 'Bou Ismaïl', 'Hadjout', 'Cherchell', 'Fouka', 'Bou Haroun'],
  19: ['El Eulma', 'Aïn Oulmene', 'Aïn Arnat', 'El Hidhab', 'Bougaâ'],
  23: ['El Bouni', 'El Hadjar', 'Sidi Amar', 'Seraïdi', 'Berrahal'],
  15: ['Draâ Ben Khedda', 'Azazga', 'Tigzirt', 'Nouvelle Ville', 'Draâ El Mizan'],
  6: ['Akbou', 'El Kseur', 'Amizour', 'Tichy', 'Sidi Aïch'],
  13: ['Mansourah', 'Chetouane', 'Maghnia', 'Remchi', 'Ghazaouet'],
  5: ['Aïn Touta', 'Tazoult', 'Arris', 'N’Gaous', 'Merouana'],
  7: ['Tolga', 'Sidi Okba', 'El Alia', 'Chetma'],
  30: ['Hassi Messaoud', 'Rouissat', 'N’Goussa', 'Aïn Beïda'],
};
export const lieux = (n) => LIEUX[n] || [nomWilaya(n)];

const LIEUX_AR = {
  'Bab Ezzouar': 'باب الزوار', Kouba: 'القبة', Hydra: 'حيدرة', 'Chéraga': 'الشراقة', 'Bab El Oued': 'باب الوادي', Birkhadem: 'بئر خادم', 'Dar El Beïda': 'الدار البيضاء', 'El Harrach': 'الحراش', Draria: 'الدرارية', 'Rouïba': 'الرويبة', 'Bir Mourad Raïs': 'بئر مراد رايس', 'Aïn Benian': 'عين البنيان', 'Bordj El Kiffan': 'برج الكيفان', 'Ouled Fayet': 'أولاد فايت', 'Zéralda': 'زرالدة',
  'Bir El Djir': 'بئر الجير', 'Es Sénia': 'السانية', Arzew: 'أرزيو', 'Aïn El Turck': 'عين الترك', 'Sidi Chami': 'سيدي الشحمي', 'Akid Lotfi': 'العقيد لطفي', Gdyel: 'قديل', 'Les Amandiers': 'حي اللوز',
  'Ali Mendjeli': 'علي منجلي', 'El Khroub': 'الخروب', 'Hamma Bouziane': 'حامة بوزيان', 'Sidi Mabrouk': 'سيدي مبروك', Zouaghi: 'زواغي', 'Didouche Mourad': 'ديدوش مراد',
  Boufarik: 'بوفاريك', 'Ouled Yaïch': 'أولاد يعيش', 'Beni Mered': 'بني مراد', 'Larbaâ': 'الأربعاء', Bougara: 'بوقرة', 'Mouzaïa': 'موزاية',
  Boudouaou: 'بودواو', 'Khemis El Khechna': 'خميس الخشنة', 'Bordj Menaïel': 'برج منايل', Dellys: 'دلس', Corso: 'قورصو', Thenia: 'الثنية',
  'Koléa': 'القليعة', 'Bou Ismaïl': 'بواسماعيل', Hadjout: 'حجوط', Cherchell: 'شرشال', Fouka: 'فوكة', 'Bou Haroun': 'بوهارون',
  'El Eulma': 'العلمة', 'Aïn Oulmene': 'عين ولمان', 'Aïn Arnat': 'عين أرنات', 'El Hidhab': 'الهضاب', 'Bougaâ': 'بوقاعة',
  'El Bouni': 'البوني', 'El Hadjar': 'الحجار', 'Sidi Amar': 'سيدي عمار', 'Seraïdi': 'سرايدي', Berrahal: 'برحال',
  'Draâ Ben Khedda': 'ذراع بن خدة', Azazga: 'عزازقة', Tigzirt: 'تيقزيرت', 'Nouvelle Ville': 'المدينة الجديدة', 'Draâ El Mizan': 'ذراع الميزان',
  Akbou: 'أقبو', 'El Kseur': 'القصر', Amizour: 'أميزور', Tichy: 'تيشي', 'Sidi Aïch': 'سيدي عيش',
  Mansourah: 'المنصورة', Chetouane: 'شتوان', Maghnia: 'مغنية', Remchi: 'الرمشي', Ghazaouet: 'الغزوات',
  'Aïn Touta': 'عين التوتة', Tazoult: 'تازولت', Arris: 'آريس', 'N’Gaous': 'نقاوس', Merouana: 'مروانة',
  Tolga: 'طولقة', 'Sidi Okba': 'سيدي عقبة', 'El Alia': 'العالية', Chetma: 'شتمة',
  'Hassi Messaoud': 'حاسي مسعود', Rouissat: 'الرويسات', 'N’Goussa': 'أنقوسة', 'Aïn Beïda': 'عين البيضاء',
};
export const nomLieu = (c, langue = 'fr') => (langue === 'ar' ? LIEUX_AR[c] || WILAYAS.find((w) => w.fr === c)?.ar : null) || c || '';
