// Gérer les comptes depuis le terminal du serveur.
//   node outils/gerer.mjs                        les comptes, les contrôles et les ventes
//   node outils/gerer.mjs offrir lea@exemple.fr 2    ajoute 2 contrôles complets (vente par virement, geste commercial)
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Base } from '../base.mjs';
import { nouvelId } from '../controles.mjs';

export function resume(base) {
  const v = base.un("SELECT count(*) n, coalesce(sum(montant), 0) t FROM achats WHERE statut = 'paye'"), f = base.un('SELECT coalesce(sum(usd), 0) t FROM frais'), k = base.un("SELECT count(*) n FROM controles WHERE statut = 'fini'");
  const l = base.tous('SELECT c.mail, c.controles, c.formule, (SELECT count(*) FROM agents a WHERE a.compte = c.id) agents, (SELECT count(*) FROM controles x WHERE x.compte = c.id) faits FROM comptes c WHERE c.mail IS NOT NULL ORDER BY c.cree_le DESC LIMIT 200');
  return [`${l.length} comptes · ${k.n} contrôles terminés · ${v.n} ventes, ${v.t} € · ${f.t.toFixed(2)} $ d’IA`, ...l.map((c) => `${c.mail}  ·  ${c.controles} en réserve  ·  ${c.formule || 'sans formule'}  ·  ${c.agents} agents, ${c.faits} contrôles`)].join('\n');
}
export function offrir(base, mail, n, le = Date.now()) {
  if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error('Donnez un nombre de contrôles entre 1 et 500.');
  const c = base.un('SELECT id FROM comptes WHERE mail = ?', String(mail || '').trim().toLowerCase()); if (!c) throw new Error('Aucun compte à cette adresse : la personne doit d’abord se connecter une fois.');
  base.ensemble(() => base.crediter(c.id, n, 'cadeau', nouvelId(), le)); return base.un('SELECT controles FROM comptes WHERE id = ?', c.id).controles;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const f = join(resolve(process.env.CD_DONNEES || 'donnees'), 'client-difficile.db'), [quoi, mail, n] = process.argv.slice(2);
  if (!existsSync(f)) { console.error(`Pas de base ici : ${f}`); process.exit(1); }
  const base = new Base(f);
  try { console.log(!quoi ? resume(base) : quoi === 'offrir' ? `C’est fait : ${offrir(base, mail, Number(n))} contrôles en réserve pour ${mail}.` : 'Usage : node outils/gerer.mjs [offrir adresse nombre]'); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { base.fermer(); }
}
