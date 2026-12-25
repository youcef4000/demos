// Répond à « chhal yeswa ? » à partir des relevés officiels et de ce que l'utilisateur a vu lui-même. Tout est par unité de base (kg, L, pièce).
import { FIXES, PAR_ID, PLAFONDS } from './catalogue.js';
export const JOUR = 864e5, FRAIS = 45;
const mediane = (l) => { const t = [...l].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
const ageJours = (iso, t) => Math.max(0, Math.floor((t - Date.parse(`${iso}T00:00:00Z`)) / JOUR));

export class Prix {
  // miens : ce que l'utilisateur a noté ; publics : ce que la communauté a confirmé (seulement avec le serveur)
  constructor(donnees, { miens = [], publics = [], maintenant = Date.now } = {}) { this.d = donnees; this.miens = miens; this.publics = publics; this.t = maintenant; }
  relevesFrais() { return this.d.releves.filter((r) => ageJours(r.date, this.t()) <= FRAIS); }
  // { prix, min, max, date, age, sources, origine, w } ou null si personne ne connaît le prix
  de(id, w = null) {
    if (FIXES[id]) return { prix: FIXES[id].prix, min: FIXES[id].prix, max: FIXES[id].prix, date: null, age: 0, sources: [], origine: 'fixe', w: null };
    // Un relevé officiel de la semaine dans la même wilaya passe avant la communauté ; sinon, c'est elle qui sait le mieux.
    const p = this.publics.find((x) => x.p === id && x.w === w && x.n >= 3), recent = this.d.releves.some((r) => r.w === w && r.prix[id] && ageJours(r.date, this.t()) <= 7); if (p && !recent) return { prix: p.prix, min: p.min, max: p.max, date: p.date, age: ageJours(p.date, this.t()), sources: [], origine: 'communaute', w, n: p.n };
    const tous = this.relevesFrais().filter((r) => r.prix[id]); let l = tous, origine = 'releve'; const ici = tous.filter((r) => r.w === w); if (ici.length) l = ici; if (!l.length) { l = this.d.releves.filter((r) => r.prix[id]); origine = 'ancien'; }
    if (!l.length) return null; const date = l.map((r) => r.date).sort().at(-1);
    return { prix: arrondi(mediane(l.map((r) => r.prix[id][1]))), min: Math.min(...l.map((r) => r.prix[id][2])), max: Math.max(...l.map((r) => r.prix[id][3])), date, age: ageJours(date, this.t()), sources: l, origine, w: ici.length ? w : null };
  }
  // Le prix qui sert aux calculs : ce que l'utilisateur a payé il y a moins d'un mois passe avant tout.
  pour(id, w = null) { const m = this.monPrix(id); return m ? m.prix : this.de(id, w)?.prix ?? null; }
  monPrix(id) { const l = this.miens.filter((x) => x.p === id && this.t() - x.t < 30 * JOUR).sort((a, b) => b.t - a.t); return l[0] || null; }
  // Le prix d'une quantité : l'huile et le lait ont un prix par bouteille, le reste est proportionnel.
  cout(id, q, w = null) { const u = this.pour(id, w); return u === null ? null : u * q; }

  // L'évolution : un point par mois (relevés mensuels de Tizi-Ouzou), puis le dernier relevé de la même wilaya.
  mois(id) { const l = Object.entries(this.d.mois).filter(([, p]) => p[id]).map(([m, p]) => ({ d: m, v: p[id] })), r = this.d.releves.find((x) => x.w === 15); if (l.length && r?.prix[id] && !l.some((x) => x.d === r.date.slice(0, 7))) l.push({ d: r.date.slice(0, 7), v: r.prix[id][1], jour: r.date }); return l.sort((a, b) => a.d.localeCompare(b.d)); }
  // Ce qui a bougé depuis environ trois semaines, dans la même wilaya, en comparant deux vrais relevés.
  mouvement(id, { recul = 21 } = {}) {
    let mieux = null; for (const r of this.relevesFrais()) { const j = this.d.jours[r.w] || {}, fin = r.prix[id]?.[1]; if (!fin) continue; const l = Object.keys(j).filter((d) => j[d][id] && d < r.date && (Date.parse(r.date) - Date.parse(d)) / JOUR >= 7).sort((a, b) => Math.abs((Date.parse(r.date) - Date.parse(a)) / JOUR - recul) - Math.abs((Date.parse(r.date) - Date.parse(b)) / JOUR - recul)); if (l.length) { const debut = j[l[0]][id], x = { id, w: r.w, nom: r.nom, avant: debut, apres: fin, du: l[0], au: r.date, pct: Math.round((fin / debut - 1) * 100) }; if (!mieux || Math.abs(x.pct) > Math.abs(mieux.pct)) mieux = x; } }
    return mieux;
  }
  mouvements() { return Object.keys(PAR_ID).map((id) => this.mouvement(id)).filter((m) => m && Math.abs(m.pct) >= 5).sort((a, b) => a.pct - b.pct); }
  // Le moins cher de l'année d'après les relevés mensuels : c'est le moment d'en acheter.
  saison(id) { const l = this.mois(id); if (l.length < 6) return null; const v = l.at(-1).v, t = l.map((x) => x.v), min = Math.min(...t), max = Math.max(...t); if (max / min < 1.25) return null; return { niveau: v <= min + (max - min) * 0.25 ? 'bas' : v >= max - (max - min) * 0.2 ? 'haut' : 'moyen', min, max, v }; }

  // « Ghali wella rkhis ? » : que vaut le prix qu'on te demande (par unité de base) ?
  juger(id, vu, w = null) {
    const r = this.de(id, w), c = PLAFONDS[id]; if (c && vu > c.max * 1.005) return { avis: 'plafond', ref: r, plafond: c, ecart: vu - c.max }; if (!r) return { avis: 'inconnu', ref: null };
    const x = vu / r.prix; return { avis: x <= 0.9 ? 'rkhis' : x <= 1.07 ? 'normal' : x <= 1.25 ? 'cher' : 'ghali', ref: r, plafond: c || null, ecart: vu - r.prix };
  }
  // Combien coûtent 20 g de protéines, et combien de calories pour 100 DA : le classement change avec les prix.
  proteines(w = null) { return ['lentilles', 'haricots', 'pois-chiches', 'oeuf', 'poulet', 'dinde', 'thon', 'boeuf', 'boeuf-sous-vide', 'mouton', 'poisson', 'lait', 'lait-poudre', 'yaourt', 'fromage-portions'].map((id) => { const p = PAR_ID[id], u = this.pour(id, w); if (!u || !p.prot) return null; const parBase = p.base === 'u' ? p.prot : p.prot * 10; return { id, cout: (u / parBase) * 20, q: 20 / parBase }; }).filter(Boolean).sort((a, b) => a.cout - b.cout); }
}
export const arrondi = (x) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10);
