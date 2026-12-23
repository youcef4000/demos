// La base de Batima (SQLite intégré à Node). Un seul fichier, aucune dépendance.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;
CREATE TABLE IF NOT EXISTS comptes (
  id TEXT PRIMARY KEY, mail TEXT UNIQUE, nom TEXT NOT NULL DEFAULT '', envie TEXT NOT NULL DEFAULT '', soirs INTEGER NOT NULL DEFAULT 3, temps INTEGER NOT NULL DEFAULT 5,
  lang TEXT NOT NULL DEFAULT 'fr', mem TEXT NOT NULL DEFAULT '{}', cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS codes (mail TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS vus (compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, lecon TEXT NOT NULL, PRIMARY KEY (compte, lecon)) STRICT, WITHOUT ROWID;
-- un geste : une leçon terminée (g = 1) ou une question de rappel (g = 0), au plus une fois par leçon et par jour
CREATE TABLE IF NOT EXISTS gestes (compte TEXT NOT NULL, porte TEXT NOT NULL, i INTEGER NOT NULL, jour INTEGER NOT NULL, g INTEGER NOT NULL,
  t INTEGER NOT NULL, min INTEGER NOT NULL, ok INTEGER NOT NULL, paye INTEGER NOT NULL, PRIMARY KEY (compte, porte, i, jour, g)) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS gestes_porte ON gestes (porte, t);
CREATE INDEX IF NOT EXISTS gestes_compte ON gestes (compte, t);
-- jusqu'où chacun est allé dans chaque leçon : 0 ouverte, 1 et 2 écrans suivants, 3 exercice, 4 réussie
CREATE TABLE IF NOT EXISTS pas (compte TEXT NOT NULL, porte TEXT NOT NULL, i INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (compte, porte, i)) STRICT, WITHOUT ROWID;
-- statut : attente, paye, offert, rendu (remboursé), a_rendre (remboursement à faire à la main), echec
CREATE TABLE IF NOT EXISTS achats (id TEXT PRIMARY KEY, compte TEXT NOT NULL, cle TEXT NOT NULL, monnaie TEXT NOT NULL, montant INTEGER NOT NULL, moyen TEXT NOT NULL,
  ref TEXT, paiement TEXT, statut TEXT NOT NULL, premiere INTEGER NOT NULL DEFAULT 0, de TEXT, cree_le INTEGER NOT NULL, paye_le INTEGER, rendu_le INTEGER, debut INTEGER, fin INTEGER, prevenu INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE INDEX IF NOT EXISTS achats_compte ON achats (compte, statut);
CREATE UNIQUE INDEX IF NOT EXISTS achats_ref ON achats (ref) WHERE ref IS NOT NULL;
CREATE TABLE IF NOT EXISTS questions (id INTEGER PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, porte TEXT NOT NULL, i INTEGER NOT NULL, texte TEXT NOT NULL, reponse TEXT, cree_le INTEGER NOT NULL, repondu_le INTEGER) STRICT;
CREATE TABLE IF NOT EXISTS portes (porte TEXT PRIMARY KEY, mail TEXT NOT NULL, nom TEXT NOT NULL, depuis INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS relu (porte TEXT NOT NULL, i INTEGER NOT NULL, quoi TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (porte, i)) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS candidatures (id INTEGER PRIMARY KEY, nom TEXT NOT NULL, metier TEXT NOT NULL, ville TEXT NOT NULL, lien TEXT NOT NULL, contact TEXT NOT NULL, geste TEXT NOT NULL, cree_le INTEGER NOT NULL, vue INTEGER NOT NULL DEFAULT 0) STRICT;
-- relevés figés : une fois le mois clôturé, plus rien ne change
CREATE TABLE IF NOT EXISTS releves (mois TEXT NOT NULL, porte TEXT NOT NULL, mail TEXT NOT NULL, nom TEXT NOT NULL, da REAL NOT NULL, eur REAL NOT NULL, minutes INTEGER NOT NULL, gestes INTEGER NOT NULL, amenes INTEGER NOT NULL, verse_le INTEGER, PRIMARY KEY (mois, porte)) STRICT;
CREATE TABLE IF NOT EXISTS clotures (mois TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT;
`;

export class Base {
  #req = new Map();
  constructor(chemin = ':memory:') { this.chemin = chemin; this.db = new DatabaseSync(chemin); this.db.exec(SCHEMA); }
  #pre(sql) { let r = this.#req.get(sql); if (!r) this.#req.set(sql, (r = this.db.prepare(sql))); return r; }
  un(sql, ...p) { return this.#pre(sql).get(...p); }
  tous(sql, ...p) { return this.#pre(sql).all(...p); }
  faire(sql, ...p) { return this.#pre(sql).run(...p); }
  ensemble(f) { this.db.exec('BEGIN IMMEDIATE'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  // Une copie par jour de la semaine, à côté de la base : sept jours pour revenir en arrière.
  sauver(jour) { if (this.chemin === ':memory:') return null; const f = `${this.chemin}.copie-${jour}`; if (existsSync(f)) rmSync(f); this.db.prepare('VACUUM INTO ?').run(f); return f; }
  fermer() { this.db.close(); }
}
