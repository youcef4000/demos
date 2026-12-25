// « Chhal yekfini ? » : j'ai une somme, un nombre de jours et des bouches à nourrir. Quoi acheter, quoi cuisiner, et est-ce que ça tient vraiment ?
// Le calcul compte ce qu'on achète pour de vrai (une bouteille d'huile entière, pas trois cuillères) et dit franchement quand la somme ne suffit pas.
import { PAR_ID } from './catalogue.js';
import { RECETTES, RECETTE } from './recettes.js';

export const ENFANT = 0.65, KCAL = 2000, PROT = 50, REPAS = ['matin', 'midi', 'soir'];
// Un tirage qu'on peut refaire à l'identique : même demande, même menu.
export const hasard = (graine) => { let a = graine >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const portions = ({ adultes = 1, enfants = 0 }) => adultes + enfants * ENFANT;
const kcalDe = (id, q) => (PAR_ID[id].base === 'u' ? PAR_ID[id].kcal * q : PAR_ID[id].kcal * q * 10), protDe = (id, q) => (PAR_ID[id].base === 'u' ? PAR_ID[id].prot * q : PAR_ID[id].prot * q * 10);
export const valeurs = (ing) => Object.entries(ing).reduce((s, [id, q]) => ({ kcal: s.kcal + kcalDe(id, q), prot: s.prot + protDe(id, q) }), { kcal: 0, prot: 0 });
// Ce qu'on demande vraiment au marchand : des quantités rondes.
export const aAcheter = (id, q) => { const p = PAR_ID[id].pas; return Math.round(Math.max(1, Math.ceil(q / p - 0.02)) * p * 1000) / 1000; };

export class Plan {
  constructor(prix, demande) {
    const d = (this.d = { budget: 2000, jours: 5, adultes: 1, enfants: 0, w: null, chezMoi: [], sans: [], repas: REPAS, graine: 1, verrous: {}, ...demande }); this.prix = prix; this.n = portions(d); this.ids = []; this.rang = {}; this.u = [];
    const chezMoi = new Set(d.chezMoi), sans = new Set(d.sans);
    // Une recette n'est proposée que si on connaît le prix de tout ce qu'elle demande.
    const ok = (r) => !(sans.has('viande') && r.viande) && !(sans.has('poisson') && r.poisson) && !(sans.has('four') && r.four) && !(sans.has('oeuf') && r.ing.oeuf) && Object.keys(r.ing).every((id) => this.#index(id, chezMoi));
    this.choix = Object.fromEntries(REPAS.map((q) => [q, RECETTES.filter((r) => r.quand.includes(q) && ok(r)).map((r) => this.#fiche(r))]));
    this.cases = []; for (let j = 0; j < d.jours; j++) for (const q of REPAS) if (d.repas.includes(q)) this.cases.push({ j, q });
    this.partRepas = d.repas.reduce((s, q) => s + { matin: 0.24, midi: 0.42, soir: 0.34 }[q], 0);
  }
  #index(id, chezMoi) { if (this.rang[id] !== undefined) return this.rang[id] >= 0; const u = this.prix.pour(id, this.d.w); if (u === null) { this.rang[id] = -1; return false; } this.rang[id] = this.ids.length; this.ids.push(id); this.u.push(chezMoi.has(id) ? 0 : u); return true; }
  #fiche(r) { const v = valeurs(r.ing); return { r, id: r.id, famille: r.famille, plaisir: r.plaisir, l: Object.entries(r.ing).map(([id, q]) => [this.rang[id], q * this.n]), kcal: v.kcal, prot: v.prot }; }
  #cout(q) { let s = 0; for (let i = 0; i < q.length; i++) if (q[i] > 1e-9 && this.u[i]) s += aAcheter(this.ids[i], q[i]) * this.u[i]; return s; }

  // Note d'un menu : tenir dans le budget d'abord, nourrir assez ensuite, varier et se faire plaisir enfin.
  #note(menu, q, budget, econome) {
    const cout = this.#cout(q), jours = this.d.jours; let kcal = 0, prot = 0, plaisir = 0, redites = 0; const vus = new Map(); let avant = null;
    for (let i = 0; i < menu.length; i++) { const f = menu[i], c = this.cases[i]; kcal += f.kcal; prot += f.prot; plaisir += f.plaisir; const k = vus.get(f.id) || []; if (c.q !== 'matin') { for (const j of k) redites += c.j - j < 2 ? 4.5 : c.j - j < 4 ? 2.2 : 0.7; if (avant === f.famille) redites += 1.1; avant = f.famille; } else redites += k.length * 0.35 + (k.at(-1) === c.j - 1 ? 0.6 : 0); k.push(c.j); vus.set(f.id, k); }
    kcal /= jours; prot /= jours; const but = KCAL * this.partRepas, butP = PROT * this.partRepas, manque = Math.max(0, 1 - kcal / but), manqueP = Math.max(0, 1 - prot / butP), trop = Math.max(0, cout / budget - 1);
    const note = -trop * 400 - manque * 130 - manqueP * 45 - Math.max(0, kcal / but - 1.35) * 30 - (redites / menu.length) * 16 + (plaisir / menu.length) * 5 - (econome ? cout / (this.n * jours) / 4 : (cout / budget) * 1.5);
    return { note, cout, kcal, prot, manque, trop };
  }
  chercher({ budget = this.d.budget, econome = false, tours = 0 } = {}) {
    const al = hasard(this.d.graine * 7919 + this.d.jours * 31 + Math.round(budget)), N = this.cases.length; if (!N || this.cases.some((c) => !this.choix[c.q].length)) return null;
    const tirer = (c) => this.choix[c.q][Math.floor(al() * this.choix[c.q].length)], fixe = this.cases.map((c, i) => { const id = this.d.verrous[`${c.j}-${c.q}`]; return id ? this.choix[c.q].find((f) => f.id === id) || null : null; });
    let menu = this.cases.map((c, i) => fixe[i] || tirer(c)), q = new Float64Array(this.ids.length); const poser = (f, s) => { for (const [i, x] of f.l) q[i] += s * x; }; menu.forEach((f) => poser(f, 1));
    let n = this.#note(menu, q, budget, econome), mieux = { menu: [...menu], ...n }; const T = tours || Math.min(9000, 1500 + N * 130), libres = this.cases.map((_, i) => i).filter((i) => !fixe[i]); if (!libres.length) return mieux;
    for (let t = 0; t < T; t++) {
      const i = libres[Math.floor(al() * libres.length)], vieux = menu[i], neuf = tirer(this.cases[i]); if (neuf === vieux) continue; poser(vieux, -1); poser(neuf, 1); menu[i] = neuf; const m = this.#note(menu, q, budget, econome), chaleur = 9 * (1 - t / T) ** 2 + 0.02;
      if (m.note >= n.note || al() < Math.exp((m.note - n.note) / chaleur)) { n = m; if (n.note > mieux.note) mieux = { menu: [...menu], ...n }; } else { poser(neuf, -1); poser(vieux, 1); menu[i] = vieux; }
    }
    return mieux;
  }
  #tient(m, budget) { return m && m.cout <= budget && m.manque <= 0.1; }

  resoudre() {
    const { budget, jours } = this.d; let m = this.chercher(); if (!m) return { verdict: 'vide', jours: [], liste: [] };
    if (!this.#tient(m, budget)) { const e = this.chercher({ econome: true }); if (e && (this.#tient(e, budget) || e.note > m.note)) m = e; }
    const tient = this.#tient(m, budget), q = new Float64Array(this.ids.length); for (const f of m.menu) for (const [i, x] of f.l) q[i] += x;
    const liste = this.ids.map((id, i) => ({ id, besoin: q[i], q: aAcheter(id, q[i]), u: this.u[i], total: aAcheter(id, q[i]) * this.u[i], chezMoi: this.d.chezMoi.includes(id) })).filter((x) => x.besoin > 1e-6);
    let cout = liste.reduce((s, x) => s + x.total, 0), reste = budget - cout; const extras = [];
    // Avec ce qui reste : le fruit le moins cher du moment, sans toucher à une petite réserve.
    if (tient) { const fruit = ['orange', 'mandarine', 'pomme', 'banane', 'melon', 'pasteque', 'peche', 'raisin', 'abricot', 'fraise', 'prune', 'poire'].map((id) => ({ id, u: this.prix.de(id, this.d.w)?.age <= 45 ? this.prix.pour(id, this.d.w) : null })).filter((x) => x.u).sort((a, b) => a.u - b.u)[0]; if (fruit) { const p = PAR_ID[fruit.id].pas, veut = Math.ceil((0.15 * this.n * jours) / p) * p, peut = Math.floor((reste - budget * 0.05) / fruit.u / p) * p, k = Math.min(veut, peut); if (k > 0) { extras.push({ id: fruit.id, besoin: k, q: k, u: fruit.u, total: k * fruit.u, extra: true }); cout += k * fruit.u; reste -= k * fruit.u; } } }
    const r = { verdict: tient ? (reste / budget > 0.2 ? 'large' : 'tient') : 'non', cout: Math.round(cout), reste: Math.round(budget - Math.round(cout)), kcal: Math.round(m.kcal), prot: Math.round(m.prot), portions: this.n, liste: [...liste, ...extras].sort((a, b) => b.total - a.total), demande: this.d, parPersonneJour: Math.round(cout / ((this.d.adultes + this.d.enfants) * jours)) };
    r.jours = Array.from({ length: jours }, (_, j) => Object.fromEntries(this.cases.map((c, i) => [c, m.menu[i]]).filter(([c]) => c.j === j).map(([c, f]) => [c.q, f.id])));
    if (tient) return r;
    // On ne montre jamais un menu qu'on ne peut pas payer : on donne celui des jours que la somme couvre vraiment.
    const tientJours = this.#joursQuiTiennent(), ilFaut = this.#ilFaut(); if (!tientJours) return { ...r, tientJours, ilFaut, jours: [], liste: [], cout: 0, reste: budget };
    const court = new Plan(this.prix, { ...this.d, jours: tientJours, verrous: {} }).resoudre(); return { ...court, verdict: 'non', tientJours, ilFaut, joursVoulus: jours };
  }
  // La somme ne suffit pas : combien de jours tient-elle, et combien faudrait-il ?
  #joursQuiTiennent() { let bas = 0, haut = this.d.jours - 1; while (bas < haut) { const j = Math.ceil((bas + haut) / 2), p = new Plan(this.prix, { ...this.d, jours: j, verrous: {} }), m = p.chercher({ econome: true, tours: 2500 }); if (p.#tient(m, this.d.budget)) bas = j; else haut = j - 1; } return bas; }
  #ilFaut() { let mini = Infinity; for (let g = 1; g <= 3; g++) { const p = new Plan(this.prix, { ...this.d, graine: g, verrous: {} }), m = p.chercher({ budget: 1e7, econome: true, tours: 3500 }); if (m && m.manque <= 0.1) mini = Math.min(mini, m.cout); } return Number.isFinite(mini) ? Math.ceil(mini / 50) * 50 : null; }
}
export const calculer = (prix, demande) => new Plan(prix, demande).resoudre();
// Changer un seul repas : ceux qui coûtent le moins de plus d'abord, en gardant tout le reste.
export function autres(prix, demande, plan, j, quand) {
  const menu = {}; plan.jours.forEach((x, k) => Object.entries(x).forEach(([q, id]) => { menu[`${k}-${q}`] = id; })); const p = new Plan(prix, demande), ici = `${j}-${quand}`;
  return p.choix[quand].filter((f) => f.id !== menu[ici]).map((f) => { const m = new Plan(prix, { ...demande, verrous: { ...menu, [ici]: f.id } }).chercher(); return { id: f.id, ecart: Math.round(m.cout - plan.cout), depasse: m.cout > demande.budget }; }).sort((a, b) => a.depasse - b.depasse || a.ecart - b.ecart);
}
// Ce que coûte une recette, au plus juste (sans arrondir les achats) : pour « Chhal nerbah ? » et les fiches.
export function coutRecette(prix, id, n = 1, w = null) { let s = 0; for (const [i, q] of Object.entries(RECETTE[id].ing)) { const u = prix.pour(i, w); if (u === null) return null; s += u * q * n; } return s; }
