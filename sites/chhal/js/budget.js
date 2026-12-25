// Le mois : ce qui rentre, ce qui est déjà pris, ce qui reste par jour jusqu'à la prochaine paie. Le kridi et les projets aussi.
export const JOUR = 864e5;
export const CATEGORIES = { courses: ['Courses', 'القضيان'], transport: ['Transport', 'النقل'], factures: ['Factures et loyer', 'الفواتير والكراء'], maison: ['Hygiène et maison', 'النظافة والدار'], sante: ['Santé', 'الصحة'], ecole: ['École', 'المدرسة'], sorties: ['Dehors et sorties', 'برّا والخرجات'], habits: ['Habits', 'الملابس'], cadeaux: ['Famille et dons', 'العائلة والصدقة'], autre: ['Autre', 'أشياء أخرى'] };
const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; }, dernier = (a, m) => new Date(a, m + 1, 0).getDate(), le = (a, m, j) => new Date(a, m, Math.min(j, dernier(a, m)));
// Du jour de paie au jour de paie : le 25, ou le dernier jour quand le mois est trop court.
export function cycle(jourPaie, t = Date.now()) {
  const d = minuit(t), a = d.getFullYear(), m = d.getMonth(), ce = le(a, m, jourPaie), debut = d >= ce ? ce : le(a, m - 1, jourPaie), fin = d >= ce ? le(a, m + 1, jourPaie) : ce;
  return { debut: debut.getTime(), fin: fin.getTime(), jours: Math.round((fin - debut) / JOUR), restants: Math.max(1, Math.round((fin - d) / JOUR)), passes: Math.round((d - debut) / JOUR) + 1 };
}
export function mois(e, t = Date.now()) {
  const c = cycle(e.jourPaie || 1, t), l = e.depenses.filter((d) => d.t >= c.debut && d.t < c.fin), depense = l.reduce((s, d) => s + d.montant, 0), fixes = e.charges.reduce((s, x) => s + x.montant, 0), epargne = e.projets.filter((p) => p.mis < p.cible).reduce((s, p) => s + parSemaine(p, t).semaine * (c.jours / 7), 0);
  const libre = (e.revenu || 0) - fixes - epargne, reste = libre - depense, jour0 = minuit(t).getTime(), aujourdhui = l.filter((d) => d.t >= jour0).reduce((s, d) => s + d.montant, 0), cats = {}; for (const d of l) cats[d.cat] = (cats[d.cat] || 0) + d.montant;
  // ce qu'on peut dépenser par jour, calculé ce matin : il ne bouge pas pendant la journée
  const parJour = (reste + aujourdhui) / c.restants, rythme = depense / c.passes;
  return { ...c, liste: l, depense, fixes, epargne, libre, reste, aujourdhui, parJour, resteDuJour: parJour - aujourdhui, cats, finPrevue: libre > 0 && rythme * c.jours > libre && depense > 0 ? c.debut + (libre / rythme) * JOUR : null };
}
export function parSemaine(p, t = Date.now()) { const reste = Math.max(0, p.cible - p.mis), s = Math.max(1, (p.date - t) / (7 * JOUR)); return { reste, semaines: Math.ceil(s), semaine: Math.ceil(reste / s / 10) * 10, pct: Math.min(100, Math.round((p.mis / p.cible) * 100)) }; }
export const kridi = (l) => l.filter((x) => !x.regle).reduce((s, x) => ({ ...s, [x.sens]: s[x.sens] + x.montant }), { jedois: 0, onmedoit: 0 });
// Une économie n'est comptée que si elle est vraie : un achat noté sous le prix de référence du jour, ou une dépense qu'on a choisi d'éviter.
export function gainDe(d, ref) { if (!d.p || !d.q || !ref) return 0; const g = ref * d.q - d.montant; return g >= 5 && d.montant / (ref * d.q) > 0.35 ? Math.round(g) : 0; }
export const gains = (e, depuis = 0) => e.gains.filter((g) => g.t >= depuis).reduce((s, g) => s + g.montant, 0);
// Les grandes dépenses de l'année algérienne. Dates religieuses : prévisions astronomiques, confirmées par l'observation du croissant.
export const RENDEZVOUS = [
  { id: 'ramadan', nom: ['Ramadan 2027', 'رمضان 2027'], date: '2027-02-08', prevu: true, conseil: 15000 }, { id: 'aid-fitr', nom: ['Aïd el-Fitr : habits et gâteaux', 'عيد الفطر: الملابس والحلويات'], date: '2027-03-09', prevu: true, conseil: 20000 },
  { id: 'aid-adha', nom: ['Kebch el-Aïd', 'كبش العيد'], date: '2027-05-16', prevu: true, conseil: 60000 }, { id: 'rentree', nom: ['Rentrée scolaire', 'الدخول المدرسي'], date: '2027-09-05', prevu: true, conseil: 15000 },
];
