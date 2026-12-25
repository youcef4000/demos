// Gérer Chhal depuis le terminal du serveur.
//   node outils/gerer.mjs                            ce qui a été partagé, et les commerçants
//   node outils/gerer.mjs magasin "Supérette X" 43   crée un commerçant vérifié et affiche son code, une seule fois
//   node outils/gerer.mjs fermer <id>                retire un commerçant et ses promos
//   node outils/gerer.mjs promos 43                  les promos visibles dans une wilaya
//   node outils/gerer.mjs retirer <promo>            enlève une promo
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Base } from '../base.mjs';
import { Commun, JOUR } from '../commun.mjs';
import { WILAYA } from '../../../sites/chhal/js/wilayas.js';
const f = join(resolve(process.env.CHHAL_DONNEES || 'donnees'), 'chhal.db'), [quoi, a, b] = process.argv.slice(2); if (!existsSync(f)) { console.error(`Pas de base ici : ${f}`); process.exit(1); }
const secret = process.env.CHHAL_SECRET; if (!secret) { console.error('Il manque CHHAL_SECRET : le même que celui du serveur.'); process.exit(1); }
const base = new Base(f), c = new Commun(base, { secret }), n = (sql, ...p) => base.un(sql, ...p).n;
try {
  if (!quoi) { const s = Date.now() - 7 * JOUR; console.log([`Sept derniers jours : ${n('SELECT count(*) n FROM prix WHERE le > ?', s)} prix de ${n('SELECT count(DISTINCT appareil) n FROM prix WHERE le > ?', s)} téléphones, ${n('SELECT count(*) n FROM promos WHERE le > ? AND retire = 0', s)} promos`, `Photos lues aujourd’hui : ${base.un('SELECT n FROM lectures WHERE jour = ?', new Date().toISOString().slice(0, 10))?.n || 0}`, '', 'Prix par wilaya :', ...base.tous('SELECT w, count(*) n, count(DISTINCT appareil) k FROM prix WHERE le > ? GROUP BY w ORDER BY n DESC', s).map((x) => `  ${WILAYA[x.w].fr} : ${x.n} prix, ${x.k} téléphones`), '', 'Commerçants vérifiés :', ...base.tous('SELECT * FROM magasins ORDER BY nom').map((m) => `  ${m.id}  ${m.nom}, ${WILAYA[m.w].fr}`)].join('\n')); }
  else if (quoi === 'magasin') { const x = c.magasin(a, Number(b)); console.log(x.code); console.error(`Code de ${a}, à lui donner maintenant : le serveur n’en garde que l’empreinte. Il le met dans Outils, Réglages.`); }
  else if (quoi === 'fermer') { base.faire('UPDATE promos SET retire = 1 WHERE magasin = ?', String(a)); console.log(base.faire('DELETE FROM magasins WHERE id = ?', String(a)) ? 'Commerçant retiré.' : 'Aucun commerçant avec cet identifiant.'); }
  else if (quoi === 'promos') console.log(c.promos(Number(a)).map((p) => `${p.i}  ${p.magasin || 'sans nom'}${p.verifie ? ' (vérifié)' : ''}  ${p.lignes.map((l) => `${l.id} ${l.q} : ${l.prix}`).join(', ')}  vrai ${p.vrai}`).join('\n') || 'Aucune promo.');
  else if (quoi === 'retirer') console.log(base.faire('UPDATE promos SET retire = 1 WHERE i = ?', String(a)) ? 'Promo enlevée.' : 'Aucune promo avec cet identifiant.');
  else throw new Error('Commandes : magasin, fermer, promos, retirer.');
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { base.fermer(); }
