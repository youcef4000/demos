// Qui touche quoi. Les règles (prix, TVA, frais, moitié du net, 5 minutes par geste) viennent du site : un seul endroit où les changer.
import { CLES, ORDRE, REGLES, recu } from '../../sites/batima/js/immeuble.js';

const H = 36e5, ALGER = H; // UTC+1 toute l'année
export const jourDe = (t) => Math.floor((t + ALGER) / 864e5);
export const moisDe = (t) => new Date(t + ALGER).toISOString().slice(0, 7);
export const bornes = (mois) => { const [a, m] = mois.split('-').map(Number); return [Date.UTC(a, m - 1, 1) - ALGER, Date.UTC(a, m, 1) - ALGER]; };
// 31 janvier + 1 mois = 28 février, jamais 3 mars
export const plusMois = (t, n) => { const d = new Date(t), j = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(j, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return +d; };
export const laCle = (id) => CLES.find((c) => c.id === id);

/* Chaque clé est découpée en mois. La tranche d'un mois est partagée entre les portes que CET abonné a regardées ce mois-là.
   Rien regardé, ou porte sans formateur : l'argent est mis de côté pour tourner des leçons. */
export function calcule(base, mois) {
  const [d, f] = bornes(mois), tenues = new Set(base.tous('SELECT porte FROM portes').map((p) => p.porte));
  const vide = () => ({ tempsDa: 0, gestesDa: 0, tempsEur: 0, gestesEur: 0, parrainDa: 0, parrainEur: 0, minutes: 0, gestes: 0, amenes: 0 });
  const P = Object.fromEntries(ORDRE.map((k) => [k, vide()])), T = { da: { produit: 0, tva: 0, frais: 0, formateurs: 0, maison: 0, reserve: 0 }, eur: { produit: 0, tva: 0, frais: 0, formateurs: 0, maison: 0, reserve: 0 } };
  for (const a of base.tous("SELECT * FROM achats WHERE statut = 'paye' AND debut < ? AND fin > ?", f, d)) {
    const n = laCle(a.cle).duree, m = a.monnaie, S = m === 'eur' ? 'Eur' : 'Da';
    for (let j = 0; j < n; j++) {
      const t = plusMois(a.debut, j); if (t < d || t >= f) continue;
      const r = recu(a.montant / n), Z = T[m]; Z.produit += r.prix; Z.tva += r.tva; Z.frais += r.frais; Z.formateurs += r.formateurs; Z.maison += r.maison;
      const l = base.tous('SELECT porte, SUM(min) AS min, SUM(CASE WHEN g = 1 OR ok = 1 THEN 1 ELSE 0 END) AS ok FROM gestes WHERE compte = ? AND paye = 1 AND t >= ? AND t < ? GROUP BY porte', a.compte, d, f);
      const tot = l.reduce((s, x) => s + x.min + x.ok * REGLES.gesteMin, 0);
      if (!tot) { Z.reserve += r.formateurs; continue; }
      for (const x of l) { const u = r.formateurs / tot; P[x.porte]['temps' + S] += u * x.min; P[x.porte]['gestes' + S] += u * x.ok * REGLES.gesteMin; if (!tenues.has(x.porte)) Z.reserve += u * (x.min + x.ok * REGLES.gesteMin); }
    }
  }
  for (const x of base.tous('SELECT porte, SUM(min) AS min, SUM(CASE WHEN g = 1 OR ok = 1 THEN 1 ELSE 0 END) AS ok FROM gestes WHERE paye = 1 AND t >= ? AND t < ? GROUP BY porte', d, f)) { P[x.porte].minutes = x.min; P[x.porte].gestes = x.ok; }
  // 20 % du net de la première clé de chaque personne amenée, pris sur la part de la maison
  for (const a of base.tous("SELECT * FROM achats WHERE statut = 'paye' AND premiere = 1 AND de IS NOT NULL AND paye_le >= ? AND paye_le < ?", d, f)) {
    if (!tenues.has(a.de)) continue; const g = recu(a.montant).net * REGLES.parrain; P[a.de][a.monnaie === 'eur' ? 'parrainEur' : 'parrainDa'] += g; P[a.de].amenes++; T[a.monnaie].maison -= g;
  }
  for (const k of ORDRE) { const p = P[k]; p.da = p.tempsDa + p.gestesDa + p.parrainDa; p.eur = p.tempsEur + p.gestesEur + p.parrainEur; }
  return { mois, portes: P, total: T };
}
