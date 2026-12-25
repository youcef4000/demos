// Le même rangement que js/depot.js, dans un fichier SQLite (intégré à Node). Les tables communes viennent de js/tables.js ; celles du serveur sont ici.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';
import { TABLES, completer } from '../../sites/zidli/js/tables.js';
import { TABLES_API } from './api.mjs';

const TABLE = (n, t) =>   `CREATE TABLE IF NOT EXISTS ${n} (${Object.entries(t.champs).map(([k, s]) => `${k} ${s === 'n' ? 'INTEGER' : 'TEXT'}${k === 'id' ? ' PRIMARY KEY' : ''}`).join(', ')}) STRICT;`;
const INDEX = (n, t) => [...(t.uniques || []).map((c) => `CREATE UNIQUE INDEX IF NOT EXISTS u_${n}_${c.join('_')} ON ${n} (${c.join(', ')});`), ...(t.index || []).map((c) => `CREATE INDEX IF NOT EXISTS i_${n}_${c.join('_')} ON ${n} (${c.join(', ')});`),
].join('\n');
const SERVEUR = `
CREATE TABLE IF NOT EXISTS comptes (id TEXT PRIMARY KEY, mail TEXT UNIQUE, stripe_client TEXT, cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS codes (mail TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER NOT NULL) STRICT;
-- achats : un paiement en ligne ; cartes : un code vendu de la main à la main, qui ouvre Zidli Plus
CREATE TABLE IF NOT EXISTS achats (id TEXT PRIMARY KEY, compte TEXT NOT NULL, boutique TEXT NOT NULL, duree TEXT NOT NULL, montant INTEGER NOT NULL, monnaie TEXT NOT NULL, ref TEXT UNIQUE, statut TEXT NOT NULL, cree_le INTEGER NOT NULL, paye_le INTEGER) STRICT;
CREATE TABLE IF NOT EXISTS cartes (empreinte TEXT PRIMARY KEY, jours INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', boutique TEXT, cree_le INTEGER NOT NULL, utilise_le INTEGER) STRICT;
CREATE TABLE IF NOT EXISTS abonnements (boutique TEXT PRIMARY KEY, stripe TEXT NOT NULL UNIQUE, cree_le INTEGER NOT NULL) STRICT;
-- gardes : ce que le serveur fabrique une fois et garde (la clé des notifications)
CREATE TABLE IF NOT EXISTS gardes (nom TEXT PRIMARY KEY, valeur TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS factures (id TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT;
`;
export class Base {
  #req = new Map();
  constructor(chemin = ':memory:') { this.chemin = chemin; this.profondeur = 0; this.db = new DatabaseSync(chemin); this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;\n${SERVEUR}${TABLES_API}`); this.#tables(); }
  // Une base d'avant une mise à jour reçoit ses nouvelles colonnes, vides : rien n'est perdu.
  #tables() { for (const [n, t] of Object.entries(TABLES)) { this.db.exec(TABLE(n, t)); const a = new Set(this.db.prepare(`PRAGMA table_info(${n})`).all().map((c) => c.name)); for (const [k, s] of Object.entries(t.champs)) if (!a.has(k)) this.db.exec(`ALTER TABLE ${n} ADD COLUMN ${k} ${s === 'n' ? 'INTEGER' : 'TEXT'}`); this.db.exec(INDEX(n, t)); } }
  pre(sql) { let r = this.#req.get(sql); if (!r) this.#req.set(sql, (r = this.db.prepare(sql))); return r; }
  #lire(table, o) { if (!o) return null; const c = { ...o }; for (const [k, s] of Object.entries(TABLES[table].champs)) if (s === 'j' && c[k]) c[k] = JSON.parse(c[k]); return completer(table, c); }
  #val(table, k, v) { const s = TABLES[table]?.champs[k]; if (!s) throw new Error(`champ inconnu : ${table}.${k}`); return v === undefined || v === null ? null : s === 'j' ? JSON.stringify(v) : s === 'n' ? Math.round(Number(v)) : String(v); }
  #ou(table, ou, depuis) {
    const c = [], p = []; for (const [k, v] of Object.entries(ou)) { if (v === null || v === undefined) { this.#val(table, k, null); c.push(`${k} IS NULL`); } else if (Array.isArray(v)) { c.push(`${k} IN (${v.map(() => '?').join(', ')})`); p.push(...v.map((x) => this.#val(table, k, x))); } else { c.push(`${k} = ?`); p.push(this.#val(table, k, v)); } }
    if (depuis) { c.push(`${depuis[0]} >= ?`); p.push(this.#val(table, depuis[0], depuis[1])); } return [c.length ? ` WHERE ${c.join(' AND ')}` : '', p];
  }
  un(table, ou) { const [w, p] = this.#ou(table, ou); return this.#lire(table, this.pre(`SELECT * FROM ${table}${w} LIMIT 1`).get(...p)); }
  tous(table, ou = {}, { tri = '', baisse = false, limite = Infinity, depuis = null } = {}) { const [w, p] = this.#ou(table, ou, depuis); if (tri) this.#val(table, tri, null); return this.pre(`SELECT * FROM ${table}${w}${tri ? ` ORDER BY ${tri}${baisse ? ' DESC' : ''}, rowid${baisse ? ' DESC' : ''}` : ''}${limite === Infinity ? '' : ` LIMIT ${Number(limite)}`}`).all(...p).map((o) => this.#lire(table, o)); }
  compter(table, ou = {}, { depuis = null } = {}) { const [w, p] = this.#ou(table, ou, depuis); return this.pre(`SELECT count(*) n FROM ${table}${w}`).get(...p).n; }
  poser(table, o) { const k = Object.keys(TABLES[table].champs); this.pre(`INSERT INTO ${table} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`).run(...k.map((x) => this.#val(table, x, o[x]))); return o; }
  changer(table, id, d) { const k = Object.keys(d); if (k.length) this.pre(`UPDATE ${table} SET ${k.map((x) => `${x} = ?`).join(', ')} WHERE id = ?`).run(...k.map((x) => this.#val(table, x, d[x])), id); }
  oter(table, ou) { const [w, p] = this.#ou(table, ou); return Number(this.pre(`DELETE FROM ${table}${w}`).run(...p).changes); }
  ensemble(f) { if (this.profondeur) return f(); this.db.exec('BEGIN IMMEDIATE'); this.profondeur = 1; try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } finally { this.profondeur = 0; } }
  // Une copie par jour de la semaine, à côté de la base.
  sauver(jour) { if (this.chemin === ':memory:') return null; const f = `${this.chemin}.copie-${jour}`; if (existsSync(f)) rmSync(f); this.db.prepare('VACUUM INTO ?').run(f); return f; }
  fermer() { this.db.close(); }
}
