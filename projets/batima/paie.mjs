// Qui touche quoi. Les règles (prix, TVA, frais, moitié du net, plafond) viennent du site : un seul endroit où les changer.
import { ABOS, REGLES, recu } from '../../sites/batima/js/regles.js';

const H = 36e5, ALGER = H; // UTC+1 toute l'année
export const jourDe = (t) => new Date(t + ALGER).toISOString().slice(0, 10);
export const moisDe = (t) => new Date(t + ALGER).toISOString().slice(0, 7);
export const bornes = (mois) => { const [a, m] = mois.split('-').map(Number); return [Date.UTC(a, m - 1, 1) - ALGER, Date.UTC(a, m, 1) - ALGER]; };
// 31 janvier + 1 mois = 28 février, jamais 3 mars
export const plusMois = (t, n) => { const d = new Date(t), j = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(j, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return +d; };
export const lAbo = (id) => ABOS.find((a) => a.id === id);

/* Chaque abonnement est découpé en mois. La tranche d'un mois est partagée entre les formateurs que CET abonné a regardés ce mois-là,
   au prorata des secondes payées. S'il n'a rien regardé, sa tranche est mise de côté pour aider de nouveaux formateurs. */
export function calcule(base, mois) {
  const [d, f] = bornes(mois), vide = () => ({ tempsDa: 0, tempsEur: 0, parrainDa: 0, parrainEur: 0, secondes: 0, amenes: 0 }), F = {}, de = (k) => (F[k] ||= vide());
  const total = () => ({ produit: 0, tva: 0, frais: 0, formateurs: 0, maison: 0, reserve: 0 }), T = { da: total(), eur: total() };
  for (const a of base.tous("SELECT * FROM achats WHERE statut = 'paye' AND debut < ? AND fin > ?", f, d)) {
    const n = lAbo(a.abo).duree, S = a.monnaie === 'eur' ? 'tempsEur' : 'tempsDa', Z = T[a.monnaie];
    for (let j = 0; j < n; j++) {
      const t = plusMois(a.debut, j); if (t < d || t >= f) continue;
      const r = recu(a.montant / n); Z.produit += r.prix; Z.tva += r.tva; Z.frais += r.frais; Z.formateurs += r.formateurs; Z.maison += r.maison;
      const l = base.tous('SELECT c.auteur, SUM(m.payees) AS s FROM minutes m JOIN cours c ON c.id = m.cours WHERE m.compte = ? AND m.jour LIKE ? GROUP BY c.auteur HAVING SUM(m.payees) > 0', a.compte, `${mois}-%`), tot = l.reduce((s, x) => s + x.s, 0);
      if (!tot) Z.reserve += r.formateurs; for (const x of l) de(x.auteur)[S] += r.formateurs * x.s / tot;
    }
  }
  for (const x of base.tous('SELECT c.auteur, SUM(m.payees) AS s FROM minutes m JOIN cours c ON c.id = m.cours WHERE m.jour LIKE ? GROUP BY c.auteur', `${mois}-%`)) de(x.auteur).secondes = x.s;
  // 20 % du net du premier abonnement de chaque personne amenée, pris sur la part de Batima
  for (const a of base.tous("SELECT * FROM achats WHERE statut = 'paye' AND premiere = 1 AND de IS NOT NULL AND paye_le >= ? AND paye_le < ?", d, f)) {
    const g = recu(a.montant).net * REGLES.parrain, x = de(a.de); x[a.monnaie === 'eur' ? 'parrainEur' : 'parrainDa'] += g; x.amenes++; T[a.monnaie].maison -= g;
  }
  for (const x of Object.values(F)) { x.da = x.tempsDa + x.parrainDa; x.eur = x.tempsEur + x.parrainEur; }
  return { mois, formateurs: F, total: T };
}
