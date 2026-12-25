// Gérer Zidli depuis le terminal du serveur.
//   node outils/gerer.mjs                          les magasins, leurs clients et les ventes
//   node outils/gerer.mjs codes 10 mois "Karim"    dix codes d'un mois, à vendre en espèces (mois, an, ou un nombre de jours)
//   node outils/gerer.mjs offrir cafe-du-port 30   ouvre Zidli Plus trente jours
//   node outils/gerer.mjs effacer nom@exemple.fr   efface un compte, ses magasins et leurs clients
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DUREES } from '../../../sites/zidli/js/offres.js';
import { Base } from '../base.mjs';
import { fabriquer } from '../codes.mjs';

const JOUR = 864e5, jour = (t) => new Date(t).toLocaleDateString('fr-FR');
export function resume(base, t = Date.now()) {
  const l = base.pre('SELECT b.*, c.mail, (SELECT count(*) FROM clients x WHERE x.boutique = b.id AND x.efface_le IS NULL) clients, (SELECT count(*) FROM passages p WHERE p.boutique = b.id AND p.annule_le IS NULL AND p.le > ?) passages FROM boutiques b JOIN comptes c ON c.id = b.compte ORDER BY passages DESC, b.cree_le DESC LIMIT 300').all(t - 30 * JOUR), v = base.pre("SELECT monnaie, count(*) n, sum(montant) t FROM achats WHERE statut = 'paye' GROUP BY monnaie").all(), k = base.pre('SELECT count(*) n, count(utilise_le) u FROM cartes').get();
  return [`${l.length} magasins, ${l.filter((b) => b.plus_fin > t).length} avec Zidli Plus`, ...v.map((x) => `${x.n} paiements en ligne : ${x.t} ${x.monnaie}`), `${k.n} codes fabriqués, ${k.u} utilisés`, '', ...l.map((b) => `${b.nom}  ·  ${b.slug}  ·  ${b.mail}  ·  ${b.clients} clients, ${b.passages} passages en 30 jours  ·  ${b.plus_fin > t ? `Plus jusqu’au ${jour(b.plus_fin)}` : 'gratuit'}`)].join('\n');
}
export function offrir(base, slug, jours, t = Date.now()) { const b = base.un('boutiques', { slug: String(slug || '') }); if (!b) throw new Error('Aucun magasin avec ce code.'); if (!Number.isInteger(jours) || jours < 1 || jours > 800) throw new Error('Donnez un nombre de jours.'); const fin = Math.max(b.plus_fin || 0, t) + jours * JOUR; base.changer('boutiques', b.id, { plus_fin: fin }); return fin; }
export function effacer(base, mail) {
  const c = base.pre('SELECT id FROM comptes WHERE mail = ?').get(String(mail || '').trim().toLowerCase()); if (!c) throw new Error('Aucun compte à cette adresse.'); const l = base.tous('boutiques', { compte: c.id });
  if (l.some((b) => base.pre('SELECT 1 FROM abonnements WHERE boutique = ?').get(b.id))) throw new Error('Un abonnement Stripe est encore actif : arrêtez-le d’abord dans Stripe.');
  base.ensemble(() => { for (const { id } of l) { for (const x of ['clients', 'passages', 'cadeaux', 'messages', 'equipe', 'ajustements', 'abonnes']) base.oter(x, { boutique: id }); for (const x of ['cles', 'commandes']) base.pre(`DELETE FROM ${x} WHERE boutique = ?`).run(id); for (const k of ['a', 'b']) base.oter('voisinages', { [k]: id }); for (const k of ['de', 'vers']) base.oter('envois', { [k]: id }); base.oter('boutiques', { id }); } for (const x of ['sessions', 'achats']) base.pre(`DELETE FROM ${x} WHERE compte = ?`).run(c.id); base.pre('DELETE FROM comptes WHERE id = ?').run(c.id); }); return l.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = join(resolve(process.env.ZIDLI_DONNEES || 'donnees'), 'zidli.db'), [quoi, a, b, ...reste] = process.argv.slice(2); if (!existsSync(f)) { console.error(`Pas de base ici : ${f}`); process.exit(1); }
  const base = new Base(f);
  try {
    if (!quoi) console.log(resume(base));
    else if (quoi === 'codes') { if (!process.env.ZIDLI_SECRET) throw new Error('Il manque ZIDLI_SECRET : le même que celui du serveur.'); console.log(fabriquer(base, process.env.ZIDLI_SECRET, { nombre: Number(a), jours: DUREES[b] || Number(b), note: reste.join(' ') }).join('\n')); console.error('\nNotez-les maintenant : le serveur n’en garde que l’empreinte et ne peut pas les réafficher.'); }
    else if (quoi === 'offrir') console.log(`C’est fait : Zidli Plus jusqu’au ${jour(offrir(base, a, Number(b)))}.`);
    else if (quoi === 'effacer') console.log(`Effacé, avec ${effacer(base, a)} magasin(s). Les copies de la base gardent encore ces données sept jours au plus.`);
    else console.log('Usage : gerer.mjs [codes nombre mois|an|jours note] [offrir code-du-magasin jours] [effacer adresse]');
  } catch (e) { console.error(e.message); process.exitCode = 1; } finally { base.fermer(); }
}
