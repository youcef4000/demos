// Stockage de Référini (SQLite intégré à Node). Aucun numéro de contact n'y est écrit en clair :
//   empreinte   SHA-256 calculé dans le téléphone, jamais enregistré tel quel
//   clé         HMAC de l'empreinte avec un secret du serveur (le « poivre ») : c'est elle qui est stockée
//   jeton       HMAC de (moi + clé), renvoyé au téléphone : deux personnes ne peuvent pas recouper leurs jetons
// Le numéro d'un membre est chiffré (AES-256-GCM), car il faut pouvoir le donner à quelqu'un qui a le droit d'appeler.
import { DatabaseSync } from 'node:sqlite';
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { SEUIL_PUBLIC } from '../../sites/referini/app/js/moteur.js';

export const empreinte = (tel) => createHash('sha256').update(`referini:${tel}`).digest('hex');

export class Coffre {
  constructor(secret) {
    if (!secret || secret.length < 32) throw new Error('REFERINI_SECRET doit faire au moins 32 caractères.');
    const sel = (usage) => Buffer.from(hkdfSync('sha256', secret, 'referini', usage, 32));
    this.poivre = sel('poivre'); this.chiffre = sel('telephone'); this.jetons = sel('jetons');
  }
  cle(empreinteHex) { return createHmac('sha256', this.poivre).update(empreinteHex).digest('base64url'); }
  cleTel(tel) { return this.cle(empreinte(tel)); }
  jeton(moi, cle) { return createHmac('sha256', this.jetons).update(`${moi}|${cle}`).digest('base64url').slice(0, 24); }
  condense(x) { return createHmac('sha256', this.jetons).update(`#${x}`).digest('base64url'); }
  fermer(tel) {
    const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', this.chiffre, iv), t = Buffer.concat([c.update(tel, 'utf8'), c.final()]);
    return Buffer.concat([iv, c.getAuthTag(), t]).toString('base64');
  }
  ouvrir(b64) {
    const b = Buffer.from(b64, 'base64'), d = createDecipheriv('aes-256-gcm', this.chiffre, b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
  }
}

const SCHEMA = `
PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON; PRAGMA busy_timeout = 4000;
CREATE TABLE IF NOT EXISTS membres (
  id TEXT PRIMARY KEY, cle TEXT NOT NULL UNIQUE, tel TEXT NOT NULL, nom TEXT NOT NULL DEFAULT '', wilaya INTEGER, commune TEXT NOT NULL DEFAULT '',
  metiers TEXT NOT NULL DEFAULT '[]', experience INTEGER NOT NULL DEFAULT 0, deplacement INTEGER NOT NULL DEFAULT 0, joindre TEXT NOT NULL DEFAULT 'direct',
  visibilite INTEGER NOT NULL DEFAULT 2, relais INTEGER NOT NULL DEFAULT 1, cherche INTEGER NOT NULL DEFAULT 0, dispo TEXT, dispo_le INTEGER NOT NULL DEFAULT 0,
  suspendu INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS membre_metiers (metier TEXT NOT NULL, membre TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, PRIMARY KEY (metier, membre)) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS carnets (membre TEXT NOT NULL, contact TEXT NOT NULL, PRIMARY KEY (membre, contact)) STRICT, WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS carnets_inverse ON carnets (contact, membre);
CREATE TABLE IF NOT EXISTS opposes (cle TEXT PRIMARY KEY, le INTEGER NOT NULL) STRICT, WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS codes (cle TEXT PRIMARY KEY, code TEXT NOT NULL, essais INTEGER NOT NULL DEFAULT 0, expire INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS sessions (jeton TEXT PRIMARY KEY, membre TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, cree_le INTEGER NOT NULL, vu_le INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS avis (cible TEXT NOT NULL, auteur TEXT NOT NULL, points TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (cible, auteur)) STRICT;
CREATE TABLE IF NOT EXISTS questions (id TEXT PRIMARY KEY, de TEXT NOT NULL, a TEXT NOT NULL, cible TEXT NOT NULL, le INTEGER NOT NULL, reglee INTEGER NOT NULL DEFAULT 0, UNIQUE (de, a, cible)) STRICT;
CREATE INDEX IF NOT EXISTS questions_a ON questions (a, reglee);
CREATE TABLE IF NOT EXISTS demandes (id TEXT PRIMARY KEY, auteur TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, metier TEXT NOT NULL, nombre INTEGER NOT NULL, quand TEXT NOT NULL,
  forme TEXT NOT NULL, wilaya INTEGER NOT NULL, commune TEXT NOT NULL, paie TEXT NOT NULL, note TEXT NOT NULL, le INTEGER NOT NULL, cloturee INTEGER NOT NULL DEFAULT 0) STRICT;
CREATE INDEX IF NOT EXISTS demandes_vives ON demandes (cloturee, le);
CREATE TABLE IF NOT EXISTS reponses (demande TEXT NOT NULL REFERENCES demandes(id) ON DELETE CASCADE, personne TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, par TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (demande, personne)) STRICT;
CREATE TABLE IF NOT EXISTS signalements (cible TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, par TEXT NOT NULL REFERENCES membres(id) ON DELETE CASCADE, motif INTEGER NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (cible, par)) STRICT;
CREATE TABLE IF NOT EXISTS journal (le INTEGER NOT NULL, type TEXT NOT NULL, membre TEXT, metier TEXT, wilaya INTEGER, n INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS journal_type ON journal (type, le);
CREATE TABLE IF NOT EXISTS compteurs (quoi TEXT NOT NULL, fin INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (quoi)) STRICT;
`;

export class Base {
  #req = new Map();
  constructor(chemin = ':memory:') { this.db = new DatabaseSync(chemin); this.db.exec(SCHEMA); }
  sql(texte) { let r = this.#req.get(texte); if (!r) this.#req.set(texte, r = this.db.prepare(texte)); return r; }
  un(texte, ...v) { return this.sql(texte).get(...v); }
  tous(texte, ...v) { return this.sql(texte).all(...v); }
  faire(texte, ...v) { return this.sql(texte).run(...v); }
  ensemble(f) { this.db.exec('BEGIN IMMEDIATE'); try { const r = f(); this.db.exec('COMMIT'); return r; } catch (x) { this.db.exec('ROLLBACK'); throw x; } }
  fermer() { this.db.close(); }

  // Au plus `max` fois par fenêtre. Vrai si l'action est permise.
  permis(quoi, max, dureeMs, maintenant) {
    const c = this.un('SELECT fin, n FROM compteurs WHERE quoi = ?', quoi);
    if (!c || c.fin <= maintenant) { this.faire('INSERT INTO compteurs (quoi, fin, n) VALUES (?, ?, 1) ON CONFLICT (quoi) DO UPDATE SET fin = excluded.fin, n = 1', quoi, maintenant + dureeMs); return true; }
    if (c.n >= max) return false;
    this.faire('UPDATE compteurs SET n = n + 1 WHERE quoi = ?', quoi);
    return true;
  }

  // Ce que le moteur lit : carnets, avis, numéros écartés. Les carnets sont lus à la demande et gardés le temps d'une requête.
  contexte(moi) {
    const base = this, directs = new Map(), inverses = new Map(), lesAvis = new Map();
    const direct = (k) => { let s = directs.get(k); if (!s) directs.set(k, s = new Set(base.tous('SELECT contact FROM carnets WHERE membre = ?', k).map((r) => r.contact))); return s; };
    const inverse = (k) => { let s = inverses.get(k); if (!s) inverses.set(k, s = new Set(base.tous(`SELECT membre FROM carnets WHERE contact = ? LIMIT ${SEUIL_PUBLIC + 1}`, k).map((r) => r.membre))); return s; };
    direct(moi);
    const vue = (k) => ({ has: (x) => (directs.has(k) ? directs.get(k).has(x) : inverse(x).has(k)), [Symbol.iterator]: () => direct(k)[Symbol.iterator]() });
    const membresMuets = new Set(base.tous('SELECT cle FROM membres WHERE relais = 0 OR suspendu = 1').map((r) => r.cle));
    return {
      moi,
      carnets: { get: vue },
      avis: { get(cible) {
        if (!lesAvis.has(cible)) lesAvis.set(cible, new Map(base.tous('SELECT auteur, points, le FROM avis WHERE cible = ?', cible).map((r) => [r.auteur, { points: JSON.parse(r.points), le: r.le }])));
        return lesAvis.get(cible);
      } },
      opposes: new Set(base.tous('SELECT cle FROM opposes').map((r) => r.cle)),
      muets: membresMuets,
      frequence: (k) => (this.publics().has(k) ? SEUIL_PUBLIC + 1 : inverses.get(k)?.size ?? 0),
    };
  }
  // Numéros présents dans énormément de carnets, recalculés au plus toutes les dix minutes.
  publics() {
    if (!this.vuPublics || Date.now() - this.vuPublics > 6e5) { this.listePublics = new Set(this.tous('SELECT contact FROM carnets GROUP BY contact HAVING COUNT(*) > ?', SEUIL_PUBLIC).map((r) => r.contact)); this.vuPublics = Date.now(); }
    return this.listePublics;
  }
}
