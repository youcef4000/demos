// Villes proposées pour calculer l'heure du coucher du soleil : nom, latitude, longitude.
const n = (fr, ar, en = fr) => ({ fr, ar, en });

export const VILLES = {
  alger: [n('Alger', 'الجزائر العاصمة', 'Algiers'), 36.754, 3.059],
  oran: [n('Oran', 'وهران'), 35.697, -0.633],
  constantine: [n('Constantine', 'قسنطينة'), 36.365, 6.614],
  annaba: [n('Annaba', 'عنابة'), 36.9, 7.767],
  setif: [n('Sétif', 'سطيف'), 36.19, 5.414],
  batna: [n('Batna', 'باتنة'), 35.556, 6.174],
  bejaia: [n('Béjaïa', 'بجاية'), 36.753, 5.084],
  'tizi-ouzou': [n('Tizi Ouzou', 'تيزي وزو'), 36.717, 4.05],
  blida: [n('Blida', 'البليدة'), 36.47, 2.827],
  tlemcen: [n('Tlemcen', 'تلمسان'), 34.878, -1.315],
  mostaganem: [n('Mostaganem', 'مستغانم'), 35.931, 0.089],
  djelfa: [n('Djelfa', 'الجلفة'), 34.673, 3.263],
  biskra: [n('Biskra', 'بسكرة'), 34.85, 5.733],
  ghardaia: [n('Ghardaïa', 'غرداية'), 32.491, 3.673],
  ouargla: [n('Ouargla', 'ورقلة'), 31.949, 5.325],
  bechar: [n('Béchar', 'بشار'), 31.617, -2.217],
  tamanrasset: [n('Tamanrasset', 'تمنراست'), 22.785, 5.523],
  tunis: [n('Tunis', 'تونس'), 36.806, 10.181],
  casablanca: [n('Casablanca', 'الدار البيضاء'), 33.573, -7.589],
  paris: [n('Paris', 'باريس'), 48.857, 2.352],
  lyon: [n('Lyon', 'ليون'), 45.764, 4.836],
  marseille: [n('Marseille', 'مرسيليا'), 43.297, 5.37],
  lille: [n('Lille', 'ليل'), 50.629, 3.057],
  toulouse: [n('Toulouse', 'تولوز'), 43.605, 1.444],
  bruxelles: [n('Bruxelles', 'بروكسل', 'Brussels'), 50.85, 4.352],
  londres: [n('Londres', 'لندن', 'London'), 51.507, -0.128],
  montreal: [n('Montréal', 'مونتريال', 'Montreal'), 45.502, -73.567],
  quebec: [n('Québec', 'كيبك', 'Quebec City'), 46.813, -71.208],
  ottawa: [n('Ottawa', 'أوتاوا'), 45.421, -75.697],
  toronto: [n('Toronto', 'تورونتو'), 43.653, -79.383],
};

export const villeParDefaut = (region) => ({ fr: 'paris', ca: 'montreal' })[region] || 'alger';
