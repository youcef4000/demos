// Hooked Lab n'est pas encore ouvert (novembre 2026) : la plateforme n'en parle nulle part pour l'instant.
// Rien n'est supprimé : les leçons, la FAQ et les pages gardent leurs textes d'origine dans leurs fichiers ;
// tant que LAB vaut false, les éléments qui citent Hooked Lab sont cachés (landing, /ia/, espace étudiant)
// et les passages des leçons et de la FAQ sont remplacés à l'affichage (français, anglais, arabe, darija du
// prompteur) : ceux de la FAQ et les libellés généraux par MASQUE (ici, chargé par les pages), ceux des leçons par
// MASQUE_LECONS (data/hooked-lab-lecons.js, réservé au serveur comme le programme : il cite des phrases des leçons).
// Pour tout remettre : LAB = true, puis regénérer les fiches PDF des leçons (node tools/hooked-academy/fiches-lecons.mjs,
// voir sa notice).

export const LAB = false;

const RE = /hooked[\s-]?lab/i;
/** Le texte cite-t-il Hooked Lab ? */
export const citeLab = (s) => RE.test(String(s ?? ''));

/** Remplacements de la FAQ et libellés généraux, du plus précis au plus général (chaque passage est remplacé tel quel,
    partout). Le programme applique d'abord MASQUE_LECONS (data/hooked-lab-lecons.js), puis cette liste. */
export const MASQUE = [
  // Français : FAQ réservée aux membres
  ['analyse Hooked Lab, rapport mensuel', 'analyse des résultats, rapport mensuel'],
  [' de ta niche avec Hooked Lab', ' de ta niche'],
  ['Avec Hooked Lab', 'Hook, séquences, angle'],
  // Anglais
  ['Hooked Lab analysis, monthly report', 'results analysis, monthly report'],
  ['Hooked Lab analysis', 'Creative analysis'],
  [' from your niche with Hooked Lab', ' from your niche'],
  ['With Hooked Lab', 'Hook, sequences, angle'],
  // Arabe
  ['تحليل بـ Hooked Lab، تقرير شهري', 'تحليل النتائج، تقرير شهري'],
  [' بـ Hooked Lab', ''],
  ['مع Hooked Lab', 'الهوك، المقاطع، الزاوية'],
];

/** Le texte sans Hooked Lab (inchangé si LAB vaut true) ; liste : les remplacements (MASQUE par défaut). */
export function sansLab(s, liste = MASQUE) {
  if (LAB || typeof s !== 'string' || !citeLab(s)) return s;
  for (const [a, b] of liste) if (s.includes(a)) s = s.split(a).join(b);
  return s;
}

/** Applique sansLab à toutes les chaînes d'un objet (sur place) ; renvoie l'objet. */
export function masquer(o, liste = MASQUE, seen = new Set()) {
  if (LAB || !o || typeof o !== 'object' || seen.has(o)) return o;
  seen.add(o);
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') o[k] = sansLab(v, liste);
    else if (v && typeof v === 'object') masquer(v, liste, seen);
  }
  return o;
}
