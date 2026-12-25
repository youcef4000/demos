/* Le vrai site : les mêmes fonctions que js/local.js, mais c'est le serveur (projets/batima) qui répond. */
import { API } from './config.js';

const RACINE = new URL('../', import.meta.url).href, dodo = (ms) => new Promise((ok) => setTimeout(ok, ms));
const erreur = (m, code) => Object.assign(new Error(m), { code });
async function appel(chemin, corps, { methode = corps ? 'POST' : 'GET' } = {}) {
  let r; try { r = await fetch(API + chemin, { method: methode, headers: corps ? { 'Content-Type': 'application/json' } : {}, body: corps ? JSON.stringify(corps) : undefined }); } catch { throw erreur('Pas de connexion. Réessaie dans un instant.', 'reseau'); }
  const d = await r.json().catch(() => null); if (!r.ok) throw erreur(d?.message || 'Le serveur a un problème. Réessaie dans un instant.', d?.code || `http${r.status}`); return d;
}
const q = (o) => `?${new URLSearchParams(o)}`, ici = (u) => u && new URL(u, RACINE + 'app/').href;
/* sans compte, on garde sa place dans ce navigateur : la leçon gratuite se regarde sans s'inscrire */
const LIBRE = 'batima-libre', libre = () => { try { return JSON.parse(localStorage.getItem(LIBRE) || '{}'); } catch { return {}; } };
let qui = null; const adresses = (c) => ({ ...c, image: ici(c.image), boucle: ici(c.boucle) });

export const api = {
  mode: 'vrai',
  async moi() { return (qui = await appel('/moi')); },
  async demanderCode(courriel) { return appel('/code', { courriel }); },
  async entrer(o) { return (qui = await appel('/entrer', o)); },
  async sortir() { qui = null; return appel('/sortir', {}); },
  async profil(o) { return appel('/profil', o); },
  async toutEffacer() { qui = null; try { localStorage.removeItem(LIBRE); } catch {} return appel('/compte', null, { methode: 'DELETE' }); },
  async exporter() { return appel('/donnees'); },
  async remplir() {},

  /* apprendre */
  async catalogue() { return (await appel('/catalogue')).map(adresses); },
  async cours(x) { return adresses(await appel(`/cours${q({ x })}`)); },
  async source(cours, lecon) { const r = await appel(`/source${q({ cours, lecon })}`); return { url: ici(r.url), poster: ici(r.poster), soustitres: r.texte ? URL.createObjectURL(new Blob([r.texte], { type: 'text/vtt' })) : ici(r.soustitres) }; },
  async progres() { return qui || await this.moi() ? appel('/progres') : libre(); },
  async avancer(cours, lecon, o) {
    if (qui) return appel('/avancer', { cours, lecon, ...o });
    const p = libre(), l = ((p[cours] ||= {})[lecon] ||= { position: 0, vu: 0 }); Object.assign(l, { position: o.position || 0, vu: l.vu + (o.plus || 0), maj: Date.now() }); if (o.fini) l.fini ||= Date.now(); try { localStorage.setItem(LIBRE, JSON.stringify(p)); } catch {}
  },
  async semaine() { return appel('/semaine'); },
  async notes(cours) { return appel(`/notes${cours ? q({ cours }) : ''}`); },
  async noter(o) { return appel('/noter', o); },
  async effacerNote(id) { return appel('/notes/effacer', { id }); },
  async questions(cours) { return appel(`/questions${cours ? q({ cours }) : ''}`); },
  async demander(o) { return appel('/demander', o); },
  async donnerAvis(cours, note, texte) { return appel('/avis', { cours, note, texte }); },
  async favoris() { return appel('/favoris'); },
  async favori(cours) { return (await appel('/favori', { cours })).garde; },
  async abonner(abo, monnaie, moyen) { let de; try { de = localStorage.getItem('batima-de') || undefined; } catch {} return appel('/payer', { abo, monnaie, moyen, de }); },
  async rendre() { return appel('/rembourser', {}); },

  /* enseigner */
  async enseigner(o) { return appel('/enseigner', o); },
  async mesCours() { return (await appel('/studio/cours')).map(adresses); },
  async monCours(id) { return appel(`/studio/un${q({ id })}`); },
  async creer(o) { return appel('/studio/creer', o); },
  async enregistrer(c) { const n = structuredClone(c); for (const s of n.sections) for (const l of s.lecons) { delete l.vignettes; delete l.poster; } Object.assign(c, await appel('/studio/enregistrer', n)); return c; },
  async envoyer(id) { return appel('/studio/envoyer', { id }); },
  async retirer(id) { return appel('/studio/retirer', { id }); },
  async supprimer(id) { return appel('/studio/supprimer', { id }); },
  async oterVideo() { /* le serveur efface tout seul les vidéos qui ne sont plus dans aucun cours */ },
  /* la vidéo part par morceaux : une coupure ne fait perdre que le morceau en cours */
  async televerser(cours, lecon, f, suivi) {
    const { video, morceau, recu } = await appel('/studio/video', { cours, nom: f.name || `lecon-${lecon}`, taille: f.size }); let a = recu, rate = 0;
    while (a < f.size) {
      suivi?.(a / f.size);
      try {
        const r = await fetch(`${API}/studio/video${q({ id: video, a })}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: f.slice(a, a + morceau) }), d = await r.json().catch(() => null);
        if (r.ok) { if (d.recu > a) rate = 0; else await dodo(1500); a = d.recu; continue; } if ([401, 403, 404, 413, 415].includes(r.status)) throw erreur(d?.message || 'Envoi refusé.', 'refus');
      } catch (e) { if (e.code === 'refus') throw e; }
      if (++rate > 40) throw erreur('La connexion ne revient pas. Choisis encore le même fichier plus tard : l’envoi reprendra où il en était.', 'reseau');
      await dodo(Math.min(20000, 1000 * 2 ** Math.min(rate, 5))); const s = await appel(`/studio/video${q({ id: video })}`).catch(() => null); if (s) { if (s.statut === 'echec') throw erreur(s.erreur, 'refus'); a = s.statut === 'envoi' ? s.recu : f.size; }
    }
    suivi?.(1); return { video, taille: f.size, conversion: true };
  },
  async chiffres() { return appel('/studio/chiffres'); },
  async mesQuestions() { return appel('/studio/questions'); },
  async repondre(id, reponse) { return appel('/studio/repondre', { id, reponse }); },

  /* équipe */
  async aRelire() { return (await appel('/equipe/relire')).map(adresses); },
  async enLigne() { return this.catalogue(); },
  async decider(id, ok, mot) { return appel('/equipe/decider', { id, ok, mot }); },
  async formateurs() { return appel('/equipe/formateurs'); },
  async argent() { return appel('/equipe/argent'); },
  async verser(id) { return appel('/equipe/verser', { id }); },
  async rembourse(id) { return appel('/equipe/rembourse', { id }); },
  async offrir(courriel, abo) { return appel('/equipe/offrir', { courriel, abo }); },
};
