// Ranger les données dans le navigateur. Le serveur a la même chose avec SQLite (projets/zidli/base.mjs) : mêmes noms, mêmes réponses.
import { TABLES, completer } from './tables.js';

const va = (o, ou) => Object.entries(ou).every(([k, v]) => (Array.isArray(v) ? v.includes(o[k]) : (o[k] ?? null) === (v ?? null)));

export class Depot {
  // garder(texte) est appelé après chaque changement ; contenu est le texte gardé la fois d'avant
  constructor({ contenu = '', garder = () => {} } = {}) { this.garder = garder; this.lire(contenu); this.profondeur = 0; }
  lire(contenu) { const d = contenu ? JSON.parse(contenu) : {}; this.t = Object.fromEntries(Object.keys(TABLES).map((n) => [n, new Map((d[n] || []).map((o) => [o.id, o]))])); }
  ecrit() { return JSON.stringify(Object.fromEntries(Object.entries(this.t).map(([n, m]) => [n, [...m.values()]]))); }
  #copie(table, o) { const c = { ...o }; for (const [k, s] of Object.entries(TABLES[table].champs)) { c[k] = o[k] ?? null; if (s === 'j' && c[k]) c[k] = structuredClone(c[k]); } return completer(table, c); }
  #change() { if (!this.profondeur) this.garder(this.ecrit()); }
  un(table, ou) { for (const o of this.t[table].values()) if (va(o, ou)) return this.#copie(table, o); return null; }
  tous(table, ou = {}, { tri = '', baisse = false, limite = Infinity, depuis = null } = {}) {
    let l = [...this.t[table].values()].filter((o) => va(o, ou) && (!depuis || (o[depuis[0]] ?? -1) >= depuis[1]));
    if (baisse) l.reverse(); // à égalité, le plus récent d'abord, comme SQLite
    if (tri) l.sort((x, y) => { const a = x[tri] ?? '', b = y[tri] ?? ''; return (a < b ? -1 : a > b ? 1 : 0) * (baisse ? -1 : 1); });
    return l.slice(0, limite).map((o) => this.#copie(table, o));
  }
  compter(table, ou = {}, { depuis = null } = {}) { let n = 0; for (const o of this.t[table].values()) if (va(o, ou) && (!depuis || (o[depuis[0]] ?? -1) >= depuis[1])) n++; return n; }
  #unique(table, o) { for (const cles of TABLES[table].uniques || []) { if (cles.some((k) => o[k] === null || o[k] === undefined)) continue; for (const x of this.t[table].values()) if (x.id !== o.id && cles.every((k) => x[k] === o[k])) throw new Error(`doublon ${table} ${cles}`); } }
  poser(table, o) { if (this.t[table].has(o.id)) throw new Error(`doublon ${table} id`); this.#unique(table, o); this.t[table].set(o.id, this.#copie(table, o)); this.#change(); return o; }
  changer(table, id, d) { const o = this.t[table].get(id); if (!o) return; const n = this.#copie(table, { ...o, ...d }); this.#unique(table, n); this.t[table].set(id, n); this.#change(); }
  oter(table, ou) { let n = 0; for (const [id, o] of this.t[table]) if (va(o, ou)) { this.t[table].delete(id); n++; } if (n) this.#change(); return n; }
  // tout ou rien
  ensemble(f) {
    if (this.profondeur) return f();
    const avant = Object.fromEntries(Object.entries(this.t).map(([n, m]) => [n, new Map(m)]));
    this.profondeur = 1; try { const r = f(); this.profondeur = 0; this.#change(); return r; } catch (e) { this.t = avant; this.profondeur = 0; throw e; }
  }
}
