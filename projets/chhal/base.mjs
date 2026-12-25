// Ce que les gens partagent, dans un fichier SQLite (intégré à Node). Aucun nom, aucune adresse IP : seulement des empreintes.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';
const TABLES = `
-- prix : ce qu'un téléphone a vu, par unité de base (kg, L, pièce)
CREATE TABLE IF NOT EXISTS prix (n INTEGER PRIMARY KEY, appareil TEXT NOT NULL, reseau TEXT NOT NULL, p TEXT NOT NULL, w INTEGER NOT NULL, prix REAL NOT NULL, le INTEGER NOT NULL) STRICT;
CREATE INDEX IF NOT EXISTS i_prix ON prix (w, le);
CREATE TABLE IF NOT EXISTS promos (i TEXT PRIMARY KEY, appareil TEXT NOT NULL, magasin TEXT, w INTEGER, corps TEXT NOT NULL, empreinte TEXT NOT NULL, fin TEXT, le INTEGER NOT NULL, retire INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE INDEX IF NOT EXISTS i_promos ON promos (w, le);
CREATE TABLE IF NOT EXISTS votes (promo TEXT NOT NULL REFERENCES promos(i) ON DELETE CASCADE, appareil TEXT NOT NULL, reseau TEXT NOT NULL, v TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (promo, appareil)) STRICT;
-- magasins : les commerçants vérifiés par le propriétaire ; le code n'est jamais gardé, seulement son empreinte
CREATE TABLE IF NOT EXISTS magasins (id TEXT PRIMARY KEY, nom TEXT NOT NULL, w INTEGER NOT NULL, code TEXT NOT NULL UNIQUE, le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS lectures (jour TEXT PRIMARY KEY, n INTEGER NOT NULL) STRICT;
`;
export class Base {
  #cache = new Map();
  constructor(chemin = ':memory:') { this.chemin = chemin; this.db = new DatabaseSync(chemin); this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;'); this.db.exec(TABLES); }
  #pre(sql) { let s = this.#cache.get(sql); if (!s) this.#cache.set(sql, (s = this.db.prepare(sql))); return s; }
  un(sql, ...p) { return this.#pre(sql).get(...p); } tous(sql, ...p) { return this.#pre(sql).all(...p); } faire(sql, ...p) { return Number(this.#pre(sql).run(...p).changes); }
  // Une copie par jour de la semaine, à côté de la base.
  sauver(jour) { if (this.chemin === ':memory:') return null; const f = `${this.chemin}.copie-${jour}`; if (existsSync(f)) rmSync(f); this.db.prepare('VACUUM INTO ?').run(f); return f; }
  fermer() { this.db.close(); }
}
