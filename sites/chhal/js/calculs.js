// Les petits calculs, sans interface : testés un par un.
// Achat par facilité : ce qu'on paie en plus, et le taux annuel que ça représente vraiment.
export function credit({ comptant, avance = 0, mois, mensualite }) {
  if (!(comptant > 0 && mois > 0 && mensualite > 0)) return null; const total = avance + mensualite * mois, finance = comptant - avance, surcout = total - comptant; let taux = null;
  if (finance > 0 && surcout > 0) { const v = (i) => mensualite * (1 - (1 + i) ** -mois) / i; let a = 1e-7, b = 1; for (let k = 0; k < 80; k++) { const m = (a + b) / 2; if (v(m) > finance) a = m; else b = m; } taux = ((1 + a) ** 12 - 1) * 100; }
  return { total, surcout, pct: (surcout / comptant) * 100, taux, moisComptant: Math.ceil(Math.max(0, comptant - avance) / mensualite) };
}
// Prix à la pompe depuis le 1er janvier 2026 (DA par litre).
export const POMPE = { essence: 47, gasoil: 31, gpl: 12 };
export function carburant({ type = 'essence', conso, km, jours = 26, kit = 0, places = 1 }) { if (!(conso > 0 && km > 0)) return null; const mois = (conso / 100) * km * jours * POMPE[type], gpl = (conso * 1.2 / 100) * km * jours * POMPE.gpl, gain = mois - gpl; return { mois, an: mois * 12, parPlace: mois / Math.max(1, places), gpl, gain, rembourse: type !== 'gpl' && kit > 0 && gain > 0 ? kit / gain : null }; }
export const petit = ({ prix, fois }) => ({ semaine: prix * fois, mois: (prix * fois * 52) / 12, an: prix * fois * 52 });
export function formats(l) { const r = l.map((x, i) => ({ i, u: x.prix > 0 && x.q > 0 ? x.prix / (x.q * (x.unite === 'g' || x.unite === 'ml' ? 0.001 : x.unite === 'cl' ? 0.01 : 1)) : null })).filter((x) => x.u); if (r.length < 2) return null; const m = r.reduce((a, x) => (x.u < a.u ? x : a)), p = r.reduce((a, x) => (x.u > a.u ? x : a)); return { l: r, meilleur: m.i, ecart: Math.round((1 - m.u / p.u) * 100) }; }
// Vendre ce qu'on fait à la maison. Quantités indicatives pour une fournée : chacun met les siennes.
export const FAITMAISON = [
  { id: 'matlou', fr: 'Matlou', ar: 'مطلوع', n: 10, ing: { semoule: 1.5, levure: 0.015, huile: 0.05 }, h: 1.5 }, { id: 'msemen', fr: 'Msemen', ar: 'مسمن', n: 20, ing: { semoule: 0.7, farine: 0.5, huile: 0.25 }, h: 1.5 }, { id: 'mhadjeb', fr: 'Mhadjeb', ar: 'محاجب', n: 12, ing: { semoule: 1, oignon: 1, tomate: 0.8, 'tomate-concentree': 0.1, piment: 0.05, huile: 0.2 }, h: 2 },
  { id: 'garantita', fr: 'Garantita (parts)', ar: 'قرنطيطة (قطع)', n: 12, ing: { 'pois-chiches': 0.5, oeuf: 2, huile: 0.15 }, h: 0.7 }, { id: 'bourek', fr: 'Bourek au poulet', ar: 'بوراك بالدجاج', n: 20, ing: { poulet: 0.8, oeuf: 4, oignon: 0.5, 'fromage-portions': 0.5, huile: 0.4 }, h: 2 }, { id: 'makrout', fr: 'Makrout', ar: 'مقروط', n: 40, ing: { semoule: 1, datte: 0.7, huile: 0.5 }, h: 2.5 }, { id: 'cake', fr: 'Cake maison (parts)', ar: 'كيك الدار (قطع)', n: 10, ing: { farine: 0.4, oeuf: 4, sucre: 0.25, huile: 0.2, yaourt: 1 }, h: 1.2 }, { id: 'autre', fr: 'Autre chose', ar: 'شيء آخر', n: 10, ing: {}, h: 1 },
];
export function vente({ matiere, autres = 0, n, prix, heures = 1, fournees = 0, objectif = 0 }) { if (!(n > 0)) return null; const cout = (matiere + autres) / n, gain = prix ? prix * n - matiere - autres : null; return { cout, gain, piece: prix ? prix - cout : null, heure: gain === null ? null : gain / Math.max(0.1, heures), mois: gain === null ? null : (gain * fournees * 52) / 12, conseille: Math.ceil((cout + (objectif * heures) / n) / 5) * 5 }; }
