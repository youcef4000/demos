/* Combien un cours peut rapporter : la vraie formule du partage, avec deux curseurs. */
import { ABOS, recu, da, nb } from './regles.js';
/* prix moyen d'un mois si quatre abonnés sur dix prennent l'année et les autres se partagent les deux autres durées */
export const moisMoyen = ABOS.reduce((t, a) => t + (a.id === 'an' ? 0.4 : 0.3) * a.da / a.duree, 0);
export function simulateur(d = document) {
  const g = (i) => d.getElementById(i), a = g('r1'), b = g('r2'); if (!a) return; const r = recu(moisMoyen);
  const f = () => { const n = +a.value, p = +b.value; g('o1').textContent = nb(n); g('o2').textContent = `${p}\u202f%`; g('gain').textContent = da(Math.round(n * r.formateurs * p / 100 / 10) * 10); g('calcul').textContent = `${nb(n)} abonnés × ${da(r.formateurs)} pour les formateurs, par abonné et par mois × ${p}\u202f%. Prix moyen compté : ${da(moisMoyen)} par mois, TVA et frais de paiement enlevés.`; };
  a.addEventListener('input', f); b.addEventListener('input', f); f();
}
