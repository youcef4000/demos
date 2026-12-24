// La base de Filmini (SQLite intégré à Node). Un seul fichier, aucune dépendance.
import { DatabaseSync } from 'node:sqlite';
import { existsSync, rmSync } from 'node:fs';

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;
CREATE TABLE IF NOT EXISTS comptes (id TEXT PRIMARY KEY, mail TEXT UNIQUE, unique_a TEXT NOT NULL, credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0), bloque INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS codes (mail TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, expire INTEGER NOT NULL) STRICT;
-- les adresses qui ont déjà reçu les crédits de bienvenue (empreintes, pas les adresses)
CREATE TABLE IF NOT EXISTS bienvenus (empreinte TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT, WITHOUT ROWID;
-- chaque crédit qui entre ou sort : achat, bon, bienvenue, cadeau, creation, rendu
CREATE TABLE IF NOT EXISTS mouvements (id INTEGER PRIMARY KEY, compte TEXT NOT NULL, n INTEGER NOT NULL, quoi TEXT NOT NULL, ref TEXT, le INTEGER NOT NULL) STRICT;
CREATE INDEX IF NOT EXISTS mouvements_compte ON mouvements (compte, id);
-- on ne rend jamais deux fois la même création, on ne crédite jamais deux fois le même achat
CREATE UNIQUE INDEX IF NOT EXISTS mouvements_uniques ON mouvements (quoi, ref) WHERE ref IS NOT NULL;
CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, type TEXT NOT NULL, poids INTEGER NOT NULL, cree_le INTEGER NOT NULL) STRICT;
-- statut : attente (à envoyer), envoye (chez le fournisseur), controle, fini, echec
CREATE TABLE IF NOT EXISTS creations (id TEXT PRIMARY KEY, compte TEXT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE, type TEXT NOT NULL, recette TEXT NOT NULL, niveau TEXT NOT NULL, format TEXT NOT NULL, duree INTEGER NOT NULL DEFAULT 0,
  credits INTEGER NOT NULL, statut TEXT NOT NULL, reglages TEXT NOT NULL, prompt TEXT NOT NULL, modele TEXT NOT NULL, suivi TEXT, reponse TEXT, essai INTEGER NOT NULL DEFAULT 0, pannes INTEGER NOT NULL DEFAULT 0,
  cout REAL NOT NULL DEFAULT 0, avis TEXT, fichier TEXT, apercu TEXT, message TEXT, rendu INTEGER NOT NULL DEFAULT 0, apres INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, envoye_le INTEGER, fini_le INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS creations_compte ON creations (compte, cree_le);
CREATE INDEX IF NOT EXISTS creations_statut ON creations (statut, apres);
-- statut : attente, paye, echec
CREATE TABLE IF NOT EXISTS achats (id TEXT PRIMARY KEY, compte TEXT NOT NULL, pack TEXT NOT NULL, credits INTEGER NOT NULL, monnaie TEXT NOT NULL, montant INTEGER NOT NULL, moyen TEXT NOT NULL, ref TEXT, paiement TEXT, statut TEXT NOT NULL, cree_le INTEGER NOT NULL, paye_le INTEGER) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS achats_ref ON achats (ref) WHERE ref IS NOT NULL;
-- codes de recharge : on ne garde que leur empreinte et leurs quatre derniers signes
CREATE TABLE IF NOT EXISTS bons (empreinte TEXT PRIMARY KEY, fin TEXT NOT NULL, credits INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', cree_le INTEGER NOT NULL, compte TEXT, pris_le INTEGER) STRICT;
-- petites dépenses hors création : lecture des photos, textes, contrôles
CREATE TABLE IF NOT EXISTS frais (jour TEXT PRIMARY KEY, usd REAL NOT NULL) STRICT;
-- la veille : tout ce que le fournisseur propose ; etat : connu, nouveau, ecarte, parti
CREATE TABLE IF NOT EXISTS modeles (id TEXT PRIMARY KEY, type TEXT NOT NULL, nom TEXT NOT NULL, fiche TEXT NOT NULL, tarif TEXT NOT NULL DEFAULT '', etat TEXT NOT NULL, vu_le INTEGER NOT NULL) STRICT;
-- le modèle choisi depuis la gestion pour un niveau ; l'effacer remet celui de modeles.mjs
CREATE TABLE IF NOT EXISTS choix (type TEXT NOT NULL, niveau TEXT NOT NULL, id TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (type, niveau)) STRICT;
CREATE TABLE IF NOT EXISTS reperes (cle TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT;
`;
// Colonnes ajoutées après coup : une base déjà en service les reçoit au démarrage.
const PLUS = { creations: { chez: "TEXT NOT NULL DEFAULT 'openrouter'", prevu: 'REAL NOT NULL DEFAULT 0' } };

export class Base {
  #req = new Map();
  constructor(chemin = ':memory:') { this.chemin = chemin; this.db = new DatabaseSync(chemin); this.db.exec(SCHEMA); for (const [t, l] of Object.entries(PLUS)) { const la = new Set(this.db.prepare(`PRAGMA table_info(${t})`).all().map((x) => x.name)); for (const [c, d] of Object.entries(l)) if (!la.has(c)) this.db.exec(`ALTER TABLE ${t} ADD COLUMN ${c} ${d}`); } }
  #pre(sql) { let r = this.#req.get(sql); if (!r) this.#req.set(sql, (r = this.db.prepare(sql))); return r; }
  un(sql, ...p) { return this.#pre(sql).get(...p); }
  tous(sql, ...p) { return this.#pre(sql).all(...p); }
  faire(sql, ...p) { return this.#pre(sql).run(...p); }
  ensemble(f) { this.db.exec('BEGIN IMMEDIATE'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  // Une copie par jour de la semaine, à côté de la base.
  sauver(jour) { if (this.chemin === ':memory:') return null; const f = `${this.chemin}.copie-${jour}`; if (existsSync(f)) rmSync(f); this.db.prepare('VACUUM INTO ?').run(f); return f; }
  fermer() { this.db.close(); }
}
