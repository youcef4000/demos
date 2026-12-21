// Les métiers de Référini : nom français, nom arabe, et les mots que les gens emploient vraiment
// (darija en lettres latines, en arabe, fautes courantes) pour que la recherche tombe juste.
export const FAMILLES = [
  ['batiment', 'Bâtiment', 'البناء'],
  ['maison', 'Maison et famille', 'البيت والعائلة'],
  ['cuisine', 'Cuisine et salle', 'المطبخ والخدمة'],
  ['transport', 'Transport et dépôt', 'النقل والمخازن'],
  ['atelier', 'Réparation et soins', 'التصليح والعناية'],
  ['commerce', 'Commerce', 'التجارة'],
  ['terre', 'Agriculture', 'الفلاحة'],
  ['bureau', 'Bureau et numérique', 'المكتب والرقمنة'],
];

// [id, famille, français, arabe, icône, mots associés]
const LISTE = [
  ['macon', 'batiment', 'Maçon', 'بنّاء', 'brick-wall', 'maçonnerie masson maçoun bennay banay mur brique parpaing بناي بناء ماصو ماسون'],
  ['manoeuvre', 'batiment', 'Manœuvre', 'عامل بناء', 'shovel', 'manoeuvre manouvre manovri manouvri journalier khedam zoufri ouvrier aide مانوفري خدام زوفري عامل يومي'],
  ['plombier', 'batiment', 'Plombier', 'سبّاك (بلومبي)', 'shower-head', 'plomberie plombi blombi fuite robinet sanitaire chauffe-eau بلومبي سباك ترصيص رصاص'],
  ['electricien', 'batiment', 'Électricien', 'كهربائي', 'zap', 'electricité trisian trisyan tricien tableau prise courant تريسيان كهربائي ضو'],
  ['peintre', 'batiment', 'Peintre', 'دهّان', 'paint-roller', 'peinture bantar pintar bantour enduit façade بنتار دهان صباغ'],
  ['carreleur', 'batiment', 'Carreleur', 'مبلّط', 'layout-grid', 'carrelage faience faïence fayanci dalle de sol carro كارولاج فايونس بلاط مبلط'],
  ['platrier', 'batiment', 'Plâtrier, BA13', 'جبّاس', 'panel-top', 'platre placo ba13 faux plafond jebs jebsa جبس بلاكو جباس'],
  ['menuisier', 'batiment', 'Menuisier', 'نجّار', 'hammer', 'menuiserie bois najar nedjar porte cuisine meuble نجار نجارة'],
  ['soudeur', 'batiment', 'Soudeur', 'لحّام', 'flame', 'soudure soudour ferronnier hadad forgeron portail سودور حداد لحام'],
  ['aluminium', 'batiment', 'Menuisier aluminium', 'نجّار ألمنيوم', 'door-open', 'alu aluminium pvc fenetre baie vitrée vitrier ألمنيوم نوافذ'],
  ['ferrailleur', 'batiment', 'Ferrailleur, coffreur', 'حدّاد خرسانة', 'construction', 'ferraillage coffrage coffreur beton dalle béton فيرايور كوفراج'],
  ['etancheite', 'batiment', 'Étanchéité', 'عازل أسطح', 'umbrella', 'etancheur terrasse toiture paxalu infiltration عزل سطح'],
  ['climatisation', 'batiment', 'Climatisation, froid', 'تقني تكييف', 'snowflake', 'clim climatiseur frigoriste froid gaz chambre froide كليم كليماتيزور تبريد مكيف'],
  ['chauffagiste', 'batiment', 'Chauffagiste', 'تقني تدفئة', 'heater', 'chauffage chaudiere central radiateur شوفاج تدفئة'],
  ['engins', 'batiment', 'Conducteur d’engins', 'سائق آليات', 'tractor', 'engin pelle grue retro chargeur clarkiste grutier كلارك جرافة رافعة'],
  ['chefchantier', 'batiment', 'Chef de chantier', 'رئيس ورشة', 'hard-hat', 'conducteur de travaux chantier métreur شاف شانتي ورشة'],
  ['menage', 'maison', 'Ménage', 'عاملة تنظيف', 'spray-can', 'femme de menage nettoyage tandif khedama entretien فام دو ميناج تنظيف خدامة'],
  ['gardeenfant', 'maison', 'Garde d’enfants', 'جليسة أطفال', 'baby', 'nounou nourrice baby-sitter creche مربية نونو حضانة'],
  ['gardemalade', 'maison', 'Garde-malade', 'مرافق مريض', 'heart-pulse', 'aide soignant infirmier personne agée auxiliaire ممرض مرافقة مسن'],
  ['jardinier', 'maison', 'Jardinier', 'بستاني', 'trees', 'jardin jardinage gazon taille جردان بستاني حديقة'],
  ['gardien', 'maison', 'Gardien, agent de sécurité', 'حارس', 'shield', 'assas securite veilleur nuit agent عساس حارس سيكيريتي أمن'],
  ['demenageur', 'maison', 'Déménageur', 'عامل نقل أثاث', 'package', 'demenagement porteur hammal رحيل حمال ترحيل'],
  ['couture', 'maison', 'Couturière / couturier', 'خيّاطة / خيّاط', 'shirt', 'couture khayata khayat retouche robe rideau خياطة خياط'],
  ['desinsect', 'maison', 'Désinsectisation', 'مكافحة الحشرات', 'bug', 'cafard rat nuisible insecte desinfection حشرات فئران'],
  ['cuisinier', 'cuisine', 'Cuisinier / cuisinière', 'طبّاخ / طبّاخة', 'chef-hat', 'cuisine cuistot koujini tabakh chef طباخ كوجيني شاف'],
  ['serveur', 'cuisine', 'Serveur / serveuse', 'نادل / نادلة', 'utensils', 'service salle servour garcon restaurant سيرفور نادل'],
  ['plongeur', 'cuisine', 'Plongeur, aide-cuisine', 'مساعد مطبخ', 'glass-water', 'plonge vaisselle commis بلونجور مساعد'],
  ['patissier', 'cuisine', 'Pâtissier / pâtissière', 'حلواني / حلوانية', 'cake-slice', 'patisserie gateau halawiyat حلويات باتيسيي'],
  ['boulanger', 'cuisine', 'Boulanger', 'خبّاز', 'croissant', 'boulangerie pain khabaz خباز مخبزة خبز'],
  ['pizzaiolo', 'cuisine', 'Pizzaïolo', 'صانع بيتزا', 'pizza', 'pizza pizzayolo fast food بيتزا بيتزايولو'],
  ['barista', 'cuisine', 'Barista, caféterie', 'عامل مقهى', 'coffee', 'cafe cafetier kahwadji قهواجي مقهى قهوة'],
  ['chauffeur', 'transport', 'Chauffeur', 'سائق', 'car', 'chifour conducteur permis b taxi شيفور سائق'],
  ['livreur', 'transport', 'Livreur', 'عامل توصيل', 'bike', 'livraison colis moto delivery ليفرور توصيل'],
  ['poidslourd', 'transport', 'Chauffeur poids lourd', 'سائق شاحنة', 'truck', 'camion semi remorque permis c كاميون شاحنة'],
  ['magasinier', 'transport', 'Magasinier', 'أمين مخزن', 'warehouse', 'depot stock inventaire ماغازينيي مخزن'],
  ['preparateur', 'transport', 'Préparateur de commandes', 'محضّر طلبيات', 'package-check', 'emballage colis e-commerce cartons تحضير طلبيات تغليف'],
  ['mecanicien', 'atelier', 'Mécanicien', 'ميكانيكي', 'wrench', 'mecanique mikanisian auto voiture garage ميكانيسيان ميكانيكي'],
  ['tolier', 'atelier', 'Tôlier, peintre auto', 'تولي (هيكل السيارات)', 'paintbrush', 'tolerie carrosserie taulier طولي تولي'],
  ['electroauto', 'atelier', 'Électricien auto', 'كهربائي سيارات', 'battery-charging', 'batterie scanner diagnostic سكانير كهرباء سيارات'],
  ['electromenager', 'atelier', 'Réparateur électroménager', 'مصلّح أجهزة منزلية', 'washing-machine', 'machine a laver frigo four تصليح غسالة ثلاجة'],
  ['telephone', 'atelier', 'Réparateur de téléphones', 'مصلّح هواتف', 'smartphone', 'portable ecran gsm reparation هاتف تليفون بورتابل'],
  ['coiffeur', 'atelier', 'Coiffeur / coiffeuse', 'حلّاق / حلّاقة', 'scissors', 'coiffure hafaf hadjam barbier حلاق حفاف كوافيرة'],
  ['esthetique', 'atelier', 'Esthéticienne', 'خبيرة تجميل', 'flower-2', 'esthetique maquillage onglerie beaute تجميل ماكياج'],
  ['vendeur', 'commerce', 'Vendeur / vendeuse', 'بائع / بائعة', 'store', 'vente magasin boutique biaa vendour بائع فوندور محل'],
  ['caissier', 'commerce', 'Caissier / caissière', 'أمين صندوق', 'receipt', 'caisse superette كاسة كيسيي صندوق'],
  ['commercial', 'commerce', 'Commercial', 'مندوب مبيعات', 'handshake', 'delegue representant prospection كوميرسيال مندوب'],
  ['agricole', 'terre', 'Ouvrier agricole', 'عامل فلاحي', 'wheat', 'fellah recolte cueillette olive tomate serre فلاح جني محصول'],
  ['eleveur', 'terre', 'Berger, éleveur', 'راعي، مربّي', 'beef', 'berger mouton vache elevage poulailler راعي سراح مواشي دجاج'],
  ['pepiniere', 'terre', 'Taille et irrigation', 'تقليم وسقي', 'sprout', 'taille arbre goutte irrigation pepiniere تقليم سقي'],
  ['secretaire', 'bureau', 'Secrétaire, assistante', 'سكرتيرة، مساعد إداري', 'keyboard', 'secretariat administration saisie accueil سكرتيرة إدارة'],
  ['comptable', 'bureau', 'Comptable', 'محاسب', 'calculator', 'comptabilite facture paie declaration محاسبة كونتابل'],
  ['informaticien', 'bureau', 'Informaticien', 'تقني إعلام آلي', 'laptop', 'informatique ordinateur reseau developpeur site إعلام آلي حاسوب مبرمج'],
  ['graphiste', 'bureau', 'Graphiste', 'مصمّم', 'pen-tool', 'design logo infographe photoshop تصميم انفوغراف'],
  ['reseaux', 'bureau', 'Réseaux sociaux', 'تسيير صفحات', 'megaphone', 'community manager facebook instagram marketing تسويق صفحة'],
  ['photographe', 'bureau', 'Photographe, vidéaste', 'مصوّر', 'camera', 'photo video mariage montage تصوير مصور'],
  ['professeur', 'bureau', 'Cours particuliers', 'دروس خصوصية', 'graduation-cap', 'professeur prof soutien cours bac bem أستاذ دروس'],
  ['dessinateur', 'bureau', 'Dessinateur, architecte', 'رسّام معماري', 'ruler', 'architecte plan autocad ingenieur topographe مهندس مخطط'],
];

export const METIERS = LISTE.map(([id, famille, fr, ar, icone, mots]) => ({ id, famille, fr, ar, icone, mots }));
const PAR_ID = new Map(METIERS.map((m) => [m.id, m]));
export const metier = (id) => PAR_ID.get(id) || null;

// Un métier hors liste s'écrit « autre:Forgeron ».
export const estLibre = (id) => typeof id === 'string' && id.startsWith('autre:');
export const nomMetier = (id, langue = 'fr') => {
  if (estLibre(id)) return id.slice(6);
  const m = PAR_ID.get(id);
  return m ? m[langue === 'ar' ? 'ar' : 'fr'] : '';
};
// « Je cherche … » : le métier dans une phrase.
const PHRASES = {
  menage: 'quelqu’un pour le ménage', gardeenfant: 'quelqu’un pour garder des enfants', ferrailleur: 'un ferrailleur coffreur',
  etancheite: 'quelqu’un pour l’étanchéité', climatisation: 'un technicien en climatisation', couture: 'une couturière',
  desinsect: 'quelqu’un pour une désinsectisation', plongeur: 'un aide-cuisine', esthetique: 'une esthéticienne',
  pepiniere: 'quelqu’un pour la taille et l’irrigation', secretaire: 'quelqu’un pour le secrétariat',
  reseaux: 'quelqu’un pour les réseaux sociaux', professeur: 'un professeur particulier',
};
export function phraseMetier(id, langue = 'fr') {
  if (langue === 'ar') return estLibre(id) ? id.slice(6) : nomMetier(id, 'ar').split(/[/(،]/)[0].trim();
  if (estLibre(id)) return `quelqu’un (${id.slice(6)})`;
  const n = nomMetier(id).split(/,| \//)[0];
  return PHRASES[id] || `un ${n.charAt(0).toLowerCase()}${n.slice(1)}`;
}
// Pour une personne dont on connaît le genre, une seule forme : « Cuisinière ».
export function metierAccorde(id, femme, langue = 'fr') {
  const n = nomMetier(id, langue), formes = n.split(' / ');
  if (formes.length < 2 || femme === undefined) return n;
  const [h, f] = id === 'couture' ? [formes[1], formes[0]] : formes, x = femme ? f : h;
  return x.charAt(0).toUpperCase() + x.slice(1);
}
export const iconeMetier = (id) => PAR_ID.get(id)?.icone || 'briefcase';

export const plat = (s) => String(s ?? '')
  .toLowerCase()
  .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
  .normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
  .trim();

const VIDES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'et', 'ou', 'un', 'une', 'a', 'en', 'pour', 'cherche', 'besoin', 'في', 'من', 'واحد']);
const INDEX = METIERS.map((m) => ({
  m,
  noms: [plat(m.fr), plat(m.ar)],
  mots: [...new Set(`${plat(m.fr)} ${plat(m.ar)} ${plat(m.mots)}`.split(' '))].filter((x) => x.length > 1 && !VIDES.has(x)),
}));

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const c = [i];
    for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = c;
  }
  return p[b.length];
}

// Classe les métiers qui répondent au texte tapé : début de nom, puis début de mot, puis faute de frappe.
export function trouverMetiers(texte, max = 8) {
  const q = plat(texte);
  if (!q) return [];
  const qs = q.split(' ').filter((w) => w.length > 1 && !VIDES.has(w));
  if (!qs.length) return [];
  const notes = [];
  for (const { m, noms, mots } of INDEX) {
    let n = 0;
    if (noms.some((x) => x.startsWith(q))) n += 12;
    for (const w of qs) {
      if (mots.includes(w)) n += 8;
      else if (mots.some((x) => x.startsWith(w))) n += 5;
      else if (w.length >= 5 && mots.some((x) => x.length >= 5 && distance(w, x) <= 1)) n += 3;
    }
    if (n) notes.push([n, m]);
  }
  return notes.sort((a, b) => b[0] - a[0]).slice(0, max).map(([, m]) => m);
}
