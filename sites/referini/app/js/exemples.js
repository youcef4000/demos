// Personnes et répertoire d'exemple : tout est inventé, affiché avec l'étiquette « Exemple », et ne peut pas être appelé.
// Les exemples se placent dans la wilaya choisie, pour que chacun voie l'application chez lui.
import { METIERS, metier } from './metiers.js';
import { lieux, voisines } from './wilayas.js';

function hasard(graine) {
  let s = graine >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// [id, nom dans le téléphone, nom court, arabe, arabe court, familles de métiers où il connaît du monde]
const REPERTOIRE = [
  ['karim', 'Karim voisin', 'Karim', 'كريم الجار', 'كريم', ['batiment', 'transport', 'maison']],
  ['hamid', 'Hamid quincaillerie', 'Hamid', 'حميد كانكايري', 'حميد', ['batiment', 'atelier']],
  ['rachid', 'Tonton Rachid', 'Rachid', 'خالي رشيد', 'رشيد', ['terre', 'transport', 'batiment']],
  ['samira', 'Samira travail', 'Samira', 'سميرة الخدمة', 'سميرة', ['bureau', 'maison', 'commerce']],
  ['walid', 'Walid cousin', 'Walid', 'وليد ولد عمي', 'وليد', ['commerce', 'atelier', 'transport']],
  ['nadia', 'Nadia école', 'Nadia', 'نادية المدرسة', 'نادية', ['maison', 'bureau']],
  ['mourad', 'Mourad garage', 'Mourad', 'مراد الكراج', 'مراد', ['atelier', 'transport']],
  ['fatiha', 'Khalti Fatiha', 'Fatiha', 'خالتي فتيحة', 'فتيحة', ['maison', 'cuisine']],
  ['sofiane', 'Sofiane chantier', 'Sofiane', 'سفيان الشانتي', 'سفيان', ['batiment']],
  ['brahim', 'Ammi Brahim', 'Brahim', 'عمّي إبراهيم', 'إبراهيم', ['terre', 'maison', 'batiment']],
  ['yasmine', 'Yasmine pâtisserie', 'Yasmine', 'ياسمين الحلويات', 'ياسمين', ['cuisine', 'commerce']],
  ['lotfi', 'Lotfi café', 'Lotfi', 'لطفي القهوة', 'لطفي', ['cuisine', 'commerce']],
  ['djamel', 'Djamel syndic', 'Djamel', 'جمال السانديك', 'جمال', ['maison', 'batiment']],
  ['amel', 'Amel pharmacie', 'Amel', 'أمال الصيدلية', 'أمال', ['bureau', 'maison', 'commerce']],
];

const HOMMES = [['Yacine', 'ياسين'], ['Amine', 'أمين'], ['Bilal', 'بلال'], ['Nassim', 'نسيم'], ['Abdelkader', 'عبد القادر'], ['Hichem', 'هشام'], ['Farid', 'فريد'], ['Zakaria', 'زكرياء'], ['Reda', 'رضا'], ['Toufik', 'توفيق'], ['Salim', 'سليم'], ['Ismaïl', 'إسماعيل'], ['Kamel', 'كمال'], ['Anis', 'أنيس'], ['Mohamed', 'محمد'], ['Redouane', 'رضوان'], ['Adel', 'عادل'], ['Oussama', 'أسامة'], ['Fouad', 'فؤاد'], ['Tarek', 'طارق'], ['Samir', 'سمير'], ['Lyes', 'إلياس'], ['Noureddine', 'نور الدين'], ['Khaled', 'خالد'], ['Slimane', 'سليمان'], ['Djaafar', 'جعفر'], ['Aghiles', 'أغيلاس'], ['Massinissa', 'ماسينيسا'], ['Larbi', 'العربي'], ['Messaoud', 'مسعود']];
const FEMMES = [['Meriem', 'مريم'], ['Houria', 'حورية'], ['Sabrina', 'صبرينة'], ['Imane', 'إيمان'], ['Linda', 'ليندة'], ['Warda', 'وردة'], ['Soumia', 'سمية'], ['Khadidja', 'خديجة'], ['Lamia', 'لمياء'], ['Rym', 'ريم'], ['Zohra', 'زهرة'], ['Thiziri', 'ثيزيري'], ['Hanane', 'حنان'], ['Naïma', 'نعيمة'], ['Chahinez', 'شهيناز'], ['Dalila', 'دليلة']];
const INITIALES = [['B.', 'ب.'], ['M.', 'م.'], ['K.', 'ق.'], ['H.', 'ح.'], ['S.', 'س.'], ['Z.', 'ز.'], ['T.', 'ت.'], ['A.', 'ع.'], ['D.', 'د.'], ['L.', 'ل.']];

const PART_FEMMES = { menage: 0.9, gardeenfant: 1, couture: 0.75, esthetique: 1, secretaire: 0.8, gardemalade: 0.6, patissier: 0.6, cuisinier: 0.45, vendeur: 0.45, caissier: 0.55, comptable: 0.5, professeur: 0.55, graphiste: 0.45, reseaux: 0.5, coiffeur: 0.4, preparateur: 0.5, photographe: 0.3, dessinateur: 0.4, informaticien: 0.3, serveur: 0.2 };
const COURANTS = ['macon', 'manoeuvre', 'plombier', 'electricien', 'peintre', 'menage', 'cuisinier', 'serveur', 'chauffeur', 'livreur', 'vendeur', 'mecanicien', 'climatisation', 'gardien', 'gardeenfant', 'agricole'];
const POINTS = ['travaille', 'propre', 'ponctuel', 'honnete', 'prix'];

const CACHE = new Map();

export function mondeExemple(numWilaya, langue = 'fr') {
  const id = `${numWilaya}-${langue}`;
  if (CACHE.has(id)) return CACHE.get(id);
  const h = hasard(7919 * Number(numWilaya) + 11), un = (t) => t[Math.floor(h() * t.length)];
  const ar = langue === 'ar', L = ar ? 1 : 0;
  const maintenant = Date.now();

  const contacts = REPERTOIRE.map(([k, nom, court, nomAr, courtAr, familles]) => ({
    id: `ex:${k}`, cle: `ex:${k}`, nom: ar ? nomAr : nom, court: ar ? courtAr : court, familles, exemple: true,
  }));
  const carnets = new Map([['moi', new Set(contacts.map((c) => c.cle))]]);
  const avis = new Map();
  const carnet = (k) => { if (!carnets.has(k)) carnets.set(k, new Set()); return carnets.get(k); };
  const autour = [numWilaya, ...voisines(numWilaya).slice(0, 3)];

  const personnes = [], pris = new Set();
  const nommer = (femme) => {
    for (let i = 0; i < 40; i++) {
      const [p, f] = [un(femme ? FEMMES : HOMMES), un(INITIALES)];
      const nom = `${p[L]} ${f[L]}`;
      if (!pris.has(nom)) { pris.add(nom); return { nom, prenom: p[L] }; }
    }
    const p = un(femme ? FEMMES : HOMMES);
    return { nom: `${p[L]} ${un(INITIALES)[L]}`, prenom: p[L] };
  };

  for (const m of METIERS) {
    const combien = COURANTS.includes(m.id) ? 5 : 2;
    const connus = contacts.filter((c) => c.familles.includes(m.famille));
    for (let i = 0; i < combien; i++) {
      const cle = `ex:p${personnes.length}`;
      const femme = h() < (PART_FEMMES[m.id] || 0);
      const w = i === 0 || h() < 0.7 ? Number(numWilaya) : un(autour);
      const tirage = h();
      const degre = i === 0 ? 2 : i === 4 ? 3 : tirage < 0.12 ? 1 : 2;
      const etat = i === 0 ? 'oui' : un(['oui', 'oui', 'semaine', 'semaine', 'non']);
      const second = h() < 0.25 ? un(METIERS.filter((x) => x.famille === m.famille && x.id !== m.id))?.id : null;
      personnes.push({
        id: cle, cle, ...nommer(femme), femme, exemple: true, cherche: true, visibilite: 3,
        metiers: second ? [m.id, second] : [m.id], wilaya: w, commune: un(lieux(w)),
        experience: 1 + Math.floor(h() * 17), deplacement: h() < 0.4,
        dispo: etat, dispoLe: maintenant - Math.floor(h() * 5) * 864e5,
        // Certaines personnes préfèrent qu'on passe par le contact en commun plutôt que d'afficher leur numéro.
        joindre: degre === 2 && h() < (femme ? 0.5 : 0.1) ? 'contact' : 'direct',
      });
      const sien = carnet(cle);
      if (degre === 1) { carnet('moi').add(cle); if (connus.length) sien.add(un(connus).cle); }
      if (degre === 2) {
        const n = 1 + Math.floor(h() * Math.min(3, connus.length)), t = [...connus].sort(() => h() - 0.5).slice(0, n);
        t.forEach((c, j) => {
          sien.add(c.cle);
          if (h() < 0.55) carnet(c.cle).add(cle);
          if ((i === 1 && j === 0) || h() < 0.28) {
            carnet(c.cle).add(cle);
            if (!avis.has(cle)) avis.set(cle, new Map());
            avis.get(cle).set(c.cle, { points: POINTS.filter((_, x) => x === 0 || h() < 0.5), le: maintenant - Math.floor(h() * 200) * 864e5, exemple: true });
          }
        });
      }
      if (degre === 3) {
        const pont = `ex:pont${personnes.length}`;
        carnet(un(connus.length ? connus : contacts).cle).add(pont);
        carnet(pont).add(cle);
      }
    }
  }

  const monde = { contacts, personnes, carnets, avis, demandesPour: (metiers) => demandesExemple({ h: hasard(4242 + Number(numWilaya)), metiers, contacts, numWilaya, L, maintenant }) };
  CACHE.set(id, monde);
  return monde;
}

const PATRONS = [
  [['Riad, restaurant', 'رياض، مطعم'], 'cuisine'], [['Mme Belkacem', 'السيدة بلقاسم'], 'maison'], [['Fodil, promotion immobilière', 'فوضيل، ترقية عقارية'], 'batiment'],
  [['Atelier Nour', 'ورشة نور'], 'atelier'], [['Superette El Amel', 'سوبيرات الأمل'], 'commerce'], [['Ferme Haddad', 'مزرعة حداد'], 'terre'],
  [['Cabinet Selmi', 'مكتب سلمي'], 'bureau'], [['Dépôt Atlas', 'مخزن الأطلس'], 'transport'], [['M. Ouali', 'السيد والي'], 'batiment'],
];
function demandesExemple({ h, metiers, contacts, numWilaya, L, maintenant }) {
  const un = (t) => t[Math.floor(h() * t.length)];
  const vises = [...metiers.filter((m) => metier(m)), 'manoeuvre', 'menage', 'serveur', 'agricole', 'peintre'].filter((m, i, t) => t.indexOf(m) === i).slice(0, 5);
  return vises.map((m, i) => {
    const f = metier(m).famille, patrons = PATRONS.filter((p) => p[1] === f), via = contacts.filter((c) => c.familles.includes(f));
    return {
      id: `ex:d${i}`, exemple: true, metier: m, nombre: ['manoeuvre', 'agricole', 'serveur'].includes(m) ? 2 + Math.floor(h() * 3) : 1,
      quand: un(['demain', 'semaine', 'aujourdhui', 'semaine']), forme: f === 'bureau' || f === 'commerce' ? 'contrat' : un(['journee', 'tache']),
      wilaya: numWilaya, commune: un(lieux(numWilaya)), note: '', de: (patrons.length ? un(patrons) : PATRONS[0])[0][L], via: un(via.length ? via : contacts), le: maintenant - (i + 1) * 5 * 36e5,
    };
  });
}
