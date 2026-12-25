// L'API pour les boutiques en ligne : une commande payée sur le site du magasin remplit la même carte qu'au comptoir. Documentation : sites/zidli/developpeurs/.
// Une clé par site, gardée seulement en empreinte. Chaque commande porte sa référence : l'envoyer dix fois ne compte qu'une fois.
import { randomBytes } from 'node:crypto';
import { Refus, refuser, texte } from '../../sites/zidli/js/moteur.js';
import { monnaieDe } from '../../sites/zidli/js/langues.js';
import { telephone } from '../../sites/zidli/js/pays.js';
import { menu, prochain } from '../../sites/zidli/js/regles.js';

export const TABLES_API = `
CREATE TABLE IF NOT EXISTS cles (id TEXT PRIMARY KEY, boutique TEXT NOT NULL, nom TEXT NOT NULL, empreinte TEXT NOT NULL UNIQUE, fin TEXT NOT NULL, cree_le INTEGER NOT NULL, vu_le INTEGER) STRICT;
CREATE INDEX IF NOT EXISTS i_cles_boutique ON cles (boutique);
CREATE TABLE IF NOT EXISTS commandes (boutique TEXT NOT NULL, reference TEXT NOT NULL, passage TEXT NOT NULL, client TEXT NOT NULL, montant INTEGER NOT NULL, points INTEGER NOT NULL, le INTEGER NOT NULL, annule_le INTEGER, PRIMARY KEY (boutique, reference)) STRICT;
`;
// ce que l'API répond quand elle refuse : le code ne change pas, la phrase est pour la personne qui lit son journal
const DIT = { cle: 'Clé inconnue ou retirée.', client: 'Aucune carte ne correspond.', deja: 'Ce numéro a déjà une carte dans ce magasin.', tel: 'Numéro de téléphone illisible, ou manquant alors que la carte le demande.', prenom: 'Il manque le prénom.', montant: 'Le montant doit être un nombre plus grand que zéro, dans la monnaie du magasin.', reference: 'La référence de la commande doit faire entre 1 et 60 caractères.', annule: 'Cette commande a déjà été annulée.', commande: 'Aucune commande avec cette référence.', trop: 'Trop de demandes : 120 par minute au plus.', action: 'Adresse ou méthode inconnue.', json: 'Le corps de la demande doit être du JSON.' };
export const CODES_API = Object.keys(DIT);

export function creerApi({ base, moteur, sceller, limiter, adresse, id }) {
  const un = (sql, ...p) => base.pre(sql).get(...p), faire = (sql, ...p) => base.pre(sql).run(...p), devise = (b, n) => (b.regles.mode === 'cagnotte' ? n / 100 : n);
  const liste = (b) => base.pre('SELECT id, nom, fin, cree_le, vu_le FROM cles WHERE boutique = ? ORDER BY cree_le').all(b.id).map((x) => ({ ...x }));
  // ── Dans l'application du commerçant
  const GERER = {
    cles: (b) => ({ cles: liste(b) }),
    'cle-creer': (b, d) => { if (liste(b).length >= 5) refuser('trop'); const cle = `zid_${randomBytes(24).toString('base64url')}`; faire('INSERT INTO cles VALUES (?, ?, ?, ?, ?, ?, NULL)', id(), b.id, texte(d.nom, 40) || 'Site', sceller('cle', cle), cle.slice(-4), moteur.maintenant()); return { cles: liste(b), cle }; },
    'cle-oter': (b, d) => { faire('DELETE FROM cles WHERE id = ? AND boutique = ?', texte(d.id, 40), b.id); return { cles: liste(b) }; },
  };
  // ── Pour le site de vente
  function trouver(b, d) {
    const code = texte(d.carte, 20).toUpperCase().replace(/^ZIDLI:/, ''), tel = d.tel ? telephone(d.tel, b.pays) || refuser('tel') : null; if (!code && !tel) refuser('client', {}, 404);
    const c = base.un('clients', { boutique: b.id, ...(code ? { code } : { tel }) }); return c && !c.efface_le && (!code || !tel || c.tel === tel) ? c : refuser('client', {}, 404);
  }
  const lienDe = (c) => `${adresse}/c/?j=${encodeURIComponent(c.jeton)}`;
  function carte(b, c) { const r = b.regles, but = prochain(r, c.points); return { carte: c.code, prenom: c.prenom, mode: r.mode, solde: devise(b, c.points), monnaie: monnaieDe(b.pays), passages: c.passages, prochain: r.mode === 'cagnotte' ? { a_partir_de: devise(b, r.objectif) } : { cadeau: but.cadeau, reste: Math.max(0, but.cout - c.points) }, a_choisir: menu(r).filter((g) => r.paliers.length && g.cout <= c.points).map((g) => ({ cadeau: g.cadeau, prix: g.cout })), cadeaux: moteur.cadeaux(c).map((g) => ({ cadeau: g.texte, des: new Date(g.des_le).toISOString(), jusque: new Date(g.expire).toISOString() })) }; }
  const commande = (b, k) => ({ reference: k.reference, statut: k.annule_le ? 'annulee' : 'comptee', montant: k.montant / 100, gagne: devise(b, k.points), ...carte(b, moteur.client(b, k.client)) });
  const V1 = {
    'GET carte': (b, d) => [200, carte(b, trouver(b, d))],
    'POST cartes': (b, d) => { const c = moteur.inscrire(b, { prenom: d.prenom, tel: d.tel, accord: d.accord === true, source: 'site' }, { main: true }); return [201, { ...carte(b, c), lien: lienDe(c) }]; },
    'POST achats': (b, d) => {
      const reference = texte(String(d.reference ?? ''), 61); if (!reference || reference.length > 60) refuser('reference'); const deja = un('SELECT * FROM commandes WHERE boutique = ? AND reference = ?', b.id, reference); if (deja) return deja.annule_le ? refuser('annule', {}, 409) : [200, commande(b, deja)];
      const montant = Math.round(Number(d.montant) * 100); if (!(montant > 0 && montant <= 1e10)) refuser('montant'); const c = trouver(b, d);
      return base.ensemble(() => { const p = moteur.passer(b, c.id, { montant, cle: `api:${sceller('commande', reference).slice(0, 40)}`, confirme: true, qui: 'site' }).passage; faire('INSERT INTO commandes VALUES (?, ?, ?, ?, ?, ?, ?, NULL)', b.id, reference, p.id, c.id, montant, p.points, p.le); return [201, commande(b, un('SELECT * FROM commandes WHERE boutique = ? AND reference = ?', b.id, reference))]; });
    },
    'DELETE achats': (b, d, reste) => { const k = un('SELECT * FROM commandes WHERE boutique = ? AND reference = ?', b.id, reste) || refuser('commande', {}, 404); if (!k.annule_le) base.ensemble(() => { moteur.rembourser(b, k.passage, `remboursement ${k.reference}`); faire('UPDATE commandes SET annule_le = ? WHERE boutique = ? AND reference = ?', moteur.maintenant(), b.id, k.reference); }); return [200, commande(b, { ...k, annule_le: 1 })]; },
  };
  function repondre({ methode, chemin, entete, ip, recherche, corps }) {
    const cle = /^Bearer (zid_[\w-]{32})$/.exec(entete || '')?.[1], k = cle && un('SELECT * FROM cles WHERE empreinte = ?', sceller('cle', cle)); if (!k) { limiter(`api-inconnue ${ip}`, 60); refuser('cle', {}, 401); }
    limiter(`api ${k.id}`, 120, 6e4); const t = moteur.maintenant(); if (!k.vu_le || t - k.vu_le > 6e4) faire('UPDATE cles SET vu_le = ? WHERE id = ?', t, k.id);
    const [quoi, ...r] = chemin.split('/'), f = V1[`${methode} ${quoi}`], reste = r.length ? decodeURIComponent(r.join('/')) : ''; if (!f || !!reste !== (methode === 'DELETE')) refuser('action', {}, 404); const b = base.un('boutiques', { id: k.boutique }) || refuser('cle', {}, 401);
    let d = Object.fromEntries(recherche); if (methode === 'POST') { try { d = JSON.parse(corps || '{}'); } catch { refuser('json'); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser('json'); } return f(b, d, reste);
  }
  const erreur = (e) => ({ erreur: { code: e.code, message: DIT[e.code] || 'La demande n’a pas pu être traitée.' } });
  return { GERER, repondre, erreur, Refus };
}
