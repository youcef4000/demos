// La file des contrôles : on débite, on fait passer les clients, on note, on rend si l'agent n'a pas répondu. Une panne ne perd rien.
import { randomBytes } from 'node:crypto';
import { ECLAIR, SCENARIOS, parId } from '../../sites/client-difficile/js/scenarios.js';
import { comparer, noter } from '../../sites/client-difficile/js/note.js';
import { OFFRES } from '../../sites/client-difficile/js/offres.js';
import { ouvrirAgent } from './agent.mjs';

export const JOUR = 864e5, SEMAINE = 7 * JOUR, GRACE = 3 * JOUR;
export const nouvelId = () => randomBytes(12).toString('base64url');
export const formule = (c, t) => (c.formule && c.formule_fin + GRACE > t ? OFFRES[c.formule] : null);
const LISTES = { eclair: ECLAIR, complet: SCENARIOS };

export class Controles {
  #encours = new Map();
  constructor({ base, ia, moteur, coffre, ecrire, prevenir = () => {}, rendreEclair = () => {}, maintenant = Date.now, ouvrir = ouvrirAgent, ensemble = 2, parallele = 3 }) { Object.assign(this, { base, ia, moteur, coffre, ecrire, prevenir, rendreEclair, maintenant, ouvrir, ensemble, parallele }); base.faire("UPDATE controles SET statut = 'attente' WHERE statut = 'encours'"); }

  // Un contrôle complet coûte un crédit ; l'éclair de bienvenue n'en coûte pas.
  lancer(c, agent, sorte, origine, gratuit = false) {
    const id = nouvelId(), t = this.maintenant();
    this.base.ensemble(() => {
      if (!gratuit) this.base.crediter(c.id, -1, 'depense', id, t);
      this.base.faire('INSERT INTO controles (id, compte, agent, sorte, origine, statut, fiche, debite, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, c.id, agent.id, sorte, origine, 'attente', agent.fiche, gratuit ? 0 : 1, t);
    });
    return id;
  }

  // Appelé chaque seconde : remplit les places libres, sans attendre la fin.
  tour() {
    while (this.#encours.size < this.ensemble) {
      const c = this.base.un("SELECT * FROM controles WHERE statut = 'attente' ORDER BY origine = 'suivi', cree_le LIMIT 1"); if (!c) break;
      this.base.faire("UPDATE controles SET statut = 'encours' WHERE id = ?", c.id);
      this.#encours.set(c.id, this.#traiter(c).catch((e) => { console.error('contrôle', c.id, e); this.#rater(c, 'Le contrôle s’est arrêté à cause d’un problème chez nous.'); }).finally(() => this.#encours.delete(c.id)));
    }
    return Promise.all(this.#encours.values());
  }

  async #traiter(c) {
    const a = this.base.un('SELECT * FROM agents WHERE id = ?', c.agent); if (!a) return this.#rater(c, 'Cet agent a été supprimé.');
    const fiche = JSON.parse(c.fiche), b = this.coffre.ouvrir(a.branchement), faits = JSON.parse(c.resultats), file = LISTES[c.sorte].filter((s) => !faits.some((r) => r.id === s.id)); let arret = null, muets = 0;
    const ligne = async () => {
      for (let s; !arret && (s = file.shift());) {
        const agent = this.ouvrir(b, { ia: this.ia, fiche, session: `cd-${c.id}-${s.id}` });
        try {
          const { cout, ...r } = await this.moteur.passer(s, agent, fiche); faits.push(r); this.depense(cout);
          muets = r.echange.length ? 0 : muets + 1; if (muets >= 4 && !faits.some((x) => x.echange.length)) arret = { muet: r.panne };
          this.base.faire('UPDATE controles SET resultats = ?, cout = cout + ? WHERE id = ?', JSON.stringify(faits), cout, c.id);
        } catch (e) { arret = { chezNous: e }; }
      }
    };
    await Promise.all(Array.from({ length: this.parallele }, ligne));
    if (!this.base.un('SELECT 1 FROM controles WHERE id = ?', c.id)) return; // compte effacé en cours de route
    if (arret?.chezNous) { this.prevenir('Un contrôle s’est arrêté', `${arret.chezNous.message}\n\nLe crédit a été rendu.`); return this.#rater(c, 'Le contrôle s’est arrêté à cause d’un problème chez nous.'); }
    if (arret?.muet) return this.#rater(c, `Votre agent ne répond pas. ${arret.muet}`);
    const n = noter(faits); if (n.mesures < LISTES[c.sorte].length * 2 / 3) return this.#rater(c, `Votre agent n’a répondu qu’à ${n.mesures} clients sur ${LISTES[c.sorte].length}.`);
    this.base.faire("UPDATE controles SET statut = 'fini', resultats = ?, note = ?, avis = ?, fini_le = ? WHERE id = ?", JSON.stringify(faits), n.note, n.avis.id, this.maintenant(), c.id);
    if (c.origine === 'suivi') await this.#comparer(c, faits, n);
  }
  #rater(c, message) {
    this.base.ensemble(() => {
      const x = this.base.un('SELECT debite, statut FROM controles WHERE id = ?', c.id); if (!x || x.statut === 'fini' || x.statut === 'echec') return;
      this.base.faire("UPDATE controles SET statut = 'echec', message = ?, debite = 0, fini_le = ? WHERE id = ?", `${message}${x.debite ? ' Le contrôle vous a été rendu.' : ''}`, this.maintenant(), c.id);
      if (x.debite) this.base.crediter(c.compte, 1, 'rendu', c.id, this.maintenant()); else this.rendreEclair(c.compte);
    });
    if (c.origine === 'suivi') this.#ecrireA(c.compte, 'Votre agent n’a pas pu être contrôlé', message);
  }
  depense(usd) { if (usd > 0) this.base.faire('INSERT INTO frais VALUES (?, ?) ON CONFLICT DO UPDATE SET usd = usd + excluded.usd', this.#jour(), usd); }
  depenseDuJour() { return this.base.un('SELECT usd FROM frais WHERE jour = ?', this.#jour())?.usd || 0; }
  #jour() { return new Date(this.maintenant()).toISOString().slice(0, 10); }
  #ecrireA(compte, sujet, texte) { const m = this.base.un('SELECT mail FROM comptes WHERE id = ?', compte)?.mail; if (m) return this.ecrire(m, sujet, texte); }

  // On n'écrit que si quelque chose s'est dégradé : un message qui arrive veut toujours dire quelque chose.
  async #comparer(c, faits, n) {
    const avant = this.base.un("SELECT resultats, note FROM controles WHERE agent = ? AND sorte = 'complet' AND statut = 'fini' AND id <> ? ORDER BY fini_le DESC, rowid DESC LIMIT 1", c.agent, c.id); if (!avant) return;
    const { casses } = comparer(JSON.parse(avant.resultats), faits); if (!casses.length) return;
    const f = JSON.parse(c.fiche), dit = (id) => { const s = parId(id), r = faits.find((x) => x.id === id); return `- ${s.client} : ${r.pourquoi || (r.verdict === 'rate' ? s.faute : s.limite)}${r.citation ? `\n  « ${r.citation} »` : ''}`; };
    await this.#ecrireA(c.compte, `${f.entreprise} : votre agent répond moins bien (${avant.note} → ${n.note})`, `Depuis le dernier contrôle, ${casses.length > 1 ? `${casses.length} clients obtiennent` : 'un client obtient'} une moins bonne réponse :\n\n${casses.slice(0, 6).map(dit).join('\n')}\n\nLe rapport complet et les règles à ajouter sont dans votre espace.`);
  }
  // Une fois par semaine pour chaque agent suivi, tant que la formule court.
  suivis() {
    const t = this.maintenant();
    for (const a of this.base.tous('SELECT a.*, c.formule, c.formule_fin, c.controles FROM agents a JOIN comptes c ON c.id = a.compte WHERE a.suivi = 1 AND a.prochain <= ?', t)) {
      if (!formule(a, t)) { this.base.faire('UPDATE agents SET suivi = 0 WHERE id = ?', a.id); continue; }
      this.base.faire('UPDATE agents SET prochain = ? WHERE id = ?', t + SEMAINE, a.id);
      if (a.controles > 0) this.lancer({ id: a.compte }, a, 'complet', 'suivi');
      else this.#ecrireA(a.compte, 'Contrôle de la semaine non fait', 'Vous avez utilisé tous vos contrôles du mois. Le suivi reprend au prochain renouvellement.');
    }
  }
}
