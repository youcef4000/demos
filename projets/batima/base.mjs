// La base de Batima (SQLite intégré à Node). Un seul fichier, aucune dépendance.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;
-- bat : la dernière fois que ce compte a dit « je regarde » (un compte ne peut pas regarder plus vite que l'horloge)
CREATE TABLE IF NOT EXISTS comptes (id TEXT PRIMARY KEY, courriel TEXT UNIQUE, prenom TEXT NOT NULL DEFAULT '', cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL, bat INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE TABLE IF NOT EXISTS codes (courriel TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS formateurs (compte TEXT PRIMARY KEY REFERENCES comptes(id), code TEXT NOT NULL UNIQUE, nom TEXT NOT NULL, metier TEXT NOT NULL, bio TEXT NOT NULL DEFAULT '', photo TEXT, rib TEXT NOT NULL DEFAULT '', depuis INTEGER NOT NULL) STRICT;
-- doc : la copie de travail du formateur. public : la copie acceptée par l'équipe, celle que les élèves voient.
CREATE TABLE IF NOT EXISTS cours (id TEXT PRIMARY KEY, auteur TEXT NOT NULL REFERENCES formateurs(compte), slug TEXT NOT NULL UNIQUE, cat TEXT NOT NULL, statut TEXT NOT NULL, retour TEXT,
  doc TEXT NOT NULL, public TEXT, maj INTEGER NOT NULL, envoye_le INTEGER, publie_le INTEGER, retire_le INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS cours_statut ON cours (statut);
-- statut : envoi (en train d'arriver), attente, travail (conversion), pret, echec
CREATE TABLE IF NOT EXISTS videos (id TEXT PRIMARY KEY, auteur TEXT NOT NULL, cours TEXT NOT NULL, nom TEXT NOT NULL, taille INTEGER NOT NULL, statut TEXT NOT NULL, duree REAL NOT NULL DEFAULT 0, l INTEGER NOT NULL DEFAULT 0, h INTEGER NOT NULL DEFAULT 0,
  son REAL, erreur TEXT, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL) STRICT;
CREATE INDEX IF NOT EXISTS videos_statut ON videos (statut, maj);
CREATE TABLE IF NOT EXISTS progres (compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cours TEXT NOT NULL, lecon TEXT NOT NULL, position INTEGER NOT NULL, vu INTEGER NOT NULL, fini INTEGER, maj INTEGER NOT NULL, PRIMARY KEY (compte, cours, lecon)) STRICT, WITHOUT ROWID;
-- secondes : regardées. payees : celles qui comptent pour la paie (abonné, et au plus deux fois la durée de la leçon par mois)
CREATE TABLE IF NOT EXISTS minutes (compte TEXT NOT NULL, cours TEXT NOT NULL, lecon TEXT NOT NULL, jour TEXT NOT NULL, secondes INTEGER NOT NULL, payees INTEGER NOT NULL, PRIMARY KEY (compte, cours, lecon, jour)) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS minutes_cours ON minutes (cours, jour);
CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cours TEXT NOT NULL, lecon TEXT NOT NULL, t INTEGER NOT NULL, texte TEXT NOT NULL, le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cours TEXT NOT NULL, lecon TEXT NOT NULL, t INTEGER NOT NULL, texte TEXT NOT NULL, le INTEGER NOT NULL, reponse TEXT, repondu_le INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS questions_cours ON questions (cours);
CREATE TABLE IF NOT EXISTS avis (compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cours TEXT NOT NULL, note INTEGER NOT NULL, texte TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (cours, compte)) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS favoris (compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, cours TEXT NOT NULL, PRIMARY KEY (compte, cours)) STRICT, WITHOUT ROWID;
-- statut : attente, paye, offert, rendu (remboursé), a_rendre (remboursement à faire à la main), echec. de : le formateur qui a amené la personne.
CREATE TABLE IF NOT EXISTS achats (id TEXT PRIMARY KEY, compte TEXT NOT NULL, abo TEXT NOT NULL, monnaie TEXT NOT NULL, montant INTEGER NOT NULL, moyen TEXT NOT NULL,
  ref TEXT, paiement TEXT, statut TEXT NOT NULL, premiere INTEGER NOT NULL DEFAULT 0, de TEXT, cree_le INTEGER NOT NULL, paye_le INTEGER, rendu_le INTEGER, debut INTEGER, fin INTEGER, prevenu INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE INDEX IF NOT EXISTS achats_compte ON achats (compte, statut);
CREATE UNIQUE INDEX IF NOT EXISTS achats_ref ON achats (ref) WHERE ref IS NOT NULL;
-- relevés figés : une fois le mois arrêté, plus rien ne change
CREATE TABLE IF NOT EXISTS releves (mois TEXT NOT NULL, formateur TEXT NOT NULL, da INTEGER NOT NULL, eur REAL NOT NULL, secondes INTEGER NOT NULL, amenes INTEGER NOT NULL, verse_le INTEGER, PRIMARY KEY (mois, formateur)) STRICT;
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
