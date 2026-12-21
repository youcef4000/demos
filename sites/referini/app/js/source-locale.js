// Source « seule » : l'application sans serveur. Les personnes viennent des exemples et des cartes reçues par lien.
import { etat, sauver } from './etat.js';
import { langue } from './textes.js';
import { mondeExemple } from './exemples.js';
import { voisines } from './wilayas.js';
import * as moteur from './moteur.js';

const RIEN = { contacts: [], personnes: [], carnets: new Map([['moi', new Set()]]), avis: new Map(), demandesPour: () => [] };
const monde = () => (etat.exemples ? mondeExemple(etat.moi.wilaya, langue()) : RIEN);

function contexte() {
  const m = monde();
  const avis = new Map([...m.avis].map(([k, v]) => [k, new Map(v)]));
  // Réponses d'exemple obtenues en posant la question à un contact d'exemple.
  for (const [k, r] of Object.entries(etat.questions)) {
    if (r === 'attente') continue;
    const [pid, c] = k.split('|');
    if (!avis.has(pid)) avis.set(pid, new Map());
    avis.get(pid).set(c, { points: r.points, le: r.le, exemple: true });
  }
  return { moi: 'moi', personnes: m.personnes.filter((p) => !etat.masques.includes(p.id)), carnets: m.carnets, avis, opposes: new Set(), frequence: () => 0 };
}

// Une carte reçue : ses contacts en commun sont ceux qui l'ont recommandée en la faisant suivre.
export function depuisCarte(c) {
  const connu = etat.contacts.some((k) => k.tel && k.tel === c.tel);
  return {
    ...c, prenom: c.nom.split(' ')[0], cherche: true, carte: true, visibilite: 3, joindre: 'direct',
    lien: { degre: connu ? 1 : 2, pont: null, communs: c.refs.map((r) => ({ cle: null, nom: r.nom, avis: r.points.length ? { points: r.points } : null })) },
    note: 12 + c.refs.length,
  };
}

export const source = {
  distante: false,
  contacts: () => [...etat.contacts.map((c) => ({ ...c, cle: `tel:${c.tel}` })), ...monde().contacts],

  async compter() {
    const c = contexte(), n = {}, proches = voisines(etat.moi.wilaya);
    const tous = [...moteur.chercher({ ...c, wilaya: etat.moi.wilaya, proches, cercle: 2 }), ...etat.cartes.map(depuisCarte)];
    for (const p of tous) for (const m of p.metiers) n[m] = (n[m] || 0) + 1;
    return { parMetier: n, total: tous.length };
  },
  async chercher({ metier }) {
    const w = etat.moi.wilaya;
    return [...etat.cartes.filter((c) => c.metiers.includes(metier)).map(depuisCarte),
      ...moteur.chercher({ ...contexte(), metier, wilaya: w, proches: voisines(w) })];
  },
  async personne(id) {
    const carte = etat.cartes.find((c) => c.id === id);
    if (carte) return depuisCarte(carte);
    const c = contexte(), p = c.personnes.find((x) => x.id === id);
    return p ? { ...p, lien: moteur.lien({ ...c, cible: p.cle }) } : null;
  },
  async joindre(p) { return p.tel || null; },
  async poserQuestion(p, contact) { etat.questions[`${p.id}|${contact.cle}`] = 'attente'; sauver(); },
  async recommander() { return true; },
  async signaler(p) { etat.masques.push(p.id); etat.cartes = etat.cartes.filter((c) => c.id !== p.id); sauver(); },

  async demandesRecues() {
    return monde().demandesPour(etat.moi.metiers).map((d) => ({ ...d, via: d.via.court, repondu: etat.reponses[d.id] || null }));
  },
  async repondre(d, reponse) { etat.reponses[d.id] = reponse; sauver(); },
  async publier(d) { etat.demandes.unshift(d); sauver(); return d; },
  async mesDemandes() { return etat.demandes; },
  async cloturer(id) { const d = etat.demandes.find((x) => x.id === id); if (d) d.cloturee = true; sauver(); },
  // Réponses d'exemple : trois personnes du métier, chacune amenée par un contact.
  async reponses(d) {
    if (!etat.exemples || d.cloturee) return [];
    return moteur.chercher({ ...contexte(), metier: d.metier, wilaya: d.wilaya, proches: voisines(d.wilaya) }).filter((p) => p.lien.degre === 2 && p.dispo !== 'non').slice(0, 3);
  },

  async reseau() {
    const r = moteur.portee(contexte());
    return { ...r, total: r.total + etat.cartes.length };
  },
  // Deux contacts d'exemple demandent un avis sur quelqu'un que « vous » connaissez.
  async sollicitations() {
    const m = monde();
    if (!m.contacts.length) return [];
    const connus = m.personnes.filter((p) => m.carnets.get('moi').has(p.cle)).slice(0, 2);
    return connus.map((p, i) => ({ id: `ex:s${i}`, de: m.contacts[[8, 3][i]].court, personne: p, exemple: true })).filter((s) => !etat.reglees.includes(s.id));
  },
  async repondreAvis(s) { etat.reglees.push(s.id); sauver(); },
  async majProfil() { sauver(); },
  async majContacts() { sauver(); },
  async supprimerCompte() { /* rien hors du téléphone */ },
};
