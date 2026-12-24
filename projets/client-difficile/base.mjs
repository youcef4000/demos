// La base (SQLite intégré à Node). Un seul fichier, aucune dépendance.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;
-- formule : '', suivi, agence ; elle vaut jusqu'à formule_fin
CREATE TABLE IF NOT EXISTS comptes (id TEXT PRIMARY KEY, mail TEXT UNIQUE, controles INTEGER NOT NULL DEFAULT 0 CHECK (controles >= 0), formule TEXT NOT NULL DEFAULT '', formule_fin INTEGER NOT NULL DEFAULT 0,
  stripe_client TEXT, stripe_abonnement TEXT, marque TEXT NOT NULL DEFAULT '', cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS codes (mail TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER NOT NULL) STRICT;
-- les boîtes mail qui ont déjà eu leur contrôle éclair offert (empreintes, pas les adresses)
CREATE TABLE IF NOT EXISTS bienvenus (empreinte TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT, WITHOUT ROWID;
-- chaque contrôle qui entre ou sort : achat, mois, cadeau, depense, rendu
CREATE TABLE IF NOT EXISTS mouvements (id INTEGER PRIMARY KEY, compte TEXT NOT NULL, n INTEGER NOT NULL, quoi TEXT NOT NULL, ref TEXT, le INTEGER NOT NULL) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS mouvements_uniques ON mouvements (quoi, ref) WHERE ref IS NOT NULL;
-- branchement : chiffré (adresse, clé et consignes de l'agent d'un client)
CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, fiche TEXT NOT NULL, branchement TEXT NOT NULL, suivi INTEGER NOT NULL DEFAULT 0, prochain INTEGER NOT NULL DEFAULT 0, accord_le INTEGER NOT NULL, cree_le INTEGER NOT NULL) STRICT;
-- sorte : eclair, complet ; origine : demande, suivi ; statut : attente, encours, fini, echec
CREATE TABLE IF NOT EXISTS controles (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, agent TEXT NOT NULL, sorte TEXT NOT NULL, origine TEXT NOT NULL, statut TEXT NOT NULL, fiche TEXT NOT NULL,
  resultats TEXT NOT NULL DEFAULT '[]', note INTEGER, avis TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '', debite INTEGER NOT NULL DEFAULT 0, cout REAL NOT NULL DEFAULT 0, partage TEXT UNIQUE, cree_le INTEGER NOT NULL, fini_le INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS controles_compte ON controles (compte, cree_le);
CREATE INDEX IF NOT EXISTS controles_statut ON controles (statut, cree_le);
CREATE TABLE IF NOT EXISTS achats (id TEXT PRIMARY KEY, compte TEXT NOT NULL, offre TEXT NOT NULL, montant INTEGER NOT NULL, ref TEXT UNIQUE, statut TEXT NOT NULL, cree_le INTEGER NOT NULL, paye_le INTEGER) STRICT;
-- ce que l'IA a coûté, jour par jour, en dollars
CREATE TABLE IF NOT EXISTS frais (jour TEXT PRIMARY KEY, usd REAL NOT NULL) STRICT;
`;
export class Base {
  #req = new Map();
  constructor(chemin = ':memory:') { this.chemin = chemin; this.db = new DatabaseSync(chemin); this.db.exec(SCHEMA); }
  #pre(sql) { let r = this.#req.get(sql); if (!r) this.#req.set(sql, (r = this.db.prepare(sql))); return r; }
  un(sql, ...p) { return this.#pre(sql).get(...p); }
  tous(sql, ...p) { return this.#pre(sql).all(...p); }
  faire(sql, ...p) { return this.#pre(sql).run(...p); }
  ensemble(f) { this.db.exec('BEGIN IMMEDIATE'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  // Tout contrôle acheté ou dépensé passe par ici et laisse une ligne. La base refuse un solde négatif et un doublon.
  crediter(compte, n, quoi, ref, le) { this.faire('INSERT INTO mouvements (compte, n, quoi, ref, le) VALUES (?, ?, ?, ?, ?)', compte, n, quoi, ref, le); this.faire('UPDATE comptes SET controles = controles + ? WHERE id = ?', n, compte); }
  // Une copie par jour de la semaine, à côté de la base.
  sauver(jour) { if (this.chemin === ':memory:') return null; const f = `${this.chemin}.copie-${jour}`; if (existsSync(f)) rmSync(f); this.db.prepare('VACUUM INTO ?').run(f); return f; }
  fermer() { this.db.close(); }
}
