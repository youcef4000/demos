// Suivi des inscriptions dans l'espace équipe (/admin/) : la seule liste des motifs de refus et des tranches d'âge.
// Lue par l'espace équipe (assets/js/admin.js) et par le serveur (server/index.mjs → server/plateforme.js), qui refuse
// toute autre valeur. Ajouter un motif : une ligne ici (clé courte en minuscules, libellés fr / en / ar), puis pousser.
//  - note: true    → le texte libre devient obligatoire (« Autre »)
//  - ancien: true  → motif des fiches refusées avant le 9 décembre 2026 : affiché, plus proposé
// Ne jamais retirer une clé déjà utilisée : la passer en « ancien: true ».

export const MOTIFS_REFUS = [
  { k: 'injoignable', fr: 'Injoignable', en: 'Unreachable', ar: 'لا يمكن الوصول إليه' },
  { k: 'doublon', fr: 'Doublon', en: 'Duplicate', ar: 'تسجيل مكرّر' },
  { k: 'budget', fr: 'Pas le budget', en: 'No budget', ar: 'لا يملك الميزانية' },
  { k: 'gratuit', fr: 'Voulait du gratuit', en: 'Wanted it for free', ar: 'كان يريد شيئًا مجانيًا' },
  { k: 'moment', fr: 'Pas le bon moment', en: 'Not the right time', ar: 'ليس الوقت المناسب' },
  { k: 'pas_interesse', fr: 'Pas intéressé', en: 'Not interested', ar: 'غير مهتم' },
  { k: 'autre', fr: 'Autre', en: 'Other', ar: 'سبب آخر', note: true },
  // Motifs d'avant le 9 décembre 2026
  { k: 'inconnu', fr: 'Ne savait pas / ne s’est pas inscrit', en: 'Didn’t know / didn’t sign up', ar: 'لم يكن يعلم / لم يسجّل', ancien: true },
  { k: 'prix', fr: 'Prix', en: 'Price', ar: 'السعر', ancien: true },
  { k: 'temps', fr: 'Pas le temps', en: 'No time', ar: 'ليس لديه وقت', ancien: true },
  { k: 'voir', fr: 'Veut voir avant', en: 'Wants to see first', ar: 'يريد أن يرى قبل', ancien: true },
];

// Âge, demandé pendant l'appel et noté dans la fiche
export const AGES = ['18-24', '25-34', '35-44', '45+'];
