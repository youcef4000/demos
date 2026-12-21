// Source « reliée » : la même application, branchée sur l'API de projets/referini.
// Les numéros des contacts sont hachés ici avant de partir ; leurs noms ne quittent jamais le téléphone.
import { API } from './config.js';
import { etat, sauver } from './etat.js';
import { depuisCarte } from './source-locale.js';

export class Erreur extends Error { constructor(code, statut) { super(code); this.code = code; this.statut = statut; } }

async function api(methode, chemin, corps) {
  let r;
  try {
    r = await fetch(API + chemin, {
      method: methode, cache: 'no-store',
      headers: { ...(corps ? { 'content-type': 'application/json' } : {}), ...(etat.jeton ? { authorization: `Bearer ${etat.jeton}` } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
  } catch { throw new Erreur('hors_ligne', 0); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { etat.jeton = null; sauver(); }
  if (!r.ok) throw new Erreur(j.erreur || 'erreur', r.status);
  return j;
}
const q = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')).toString();

export async function empreinte(tel) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`referini:${tel}`));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Le serveur désigne mes contacts par un jeton ; leur nom vient de mon téléphone.
const nomDe = (jeton) => etat.contacts.find((c) => c.jeton === jeton)?.nom || '';

const PROFIL = ['nom', 'wilaya', 'commune', 'metiers', 'experience', 'deplacement', 'joindre', 'visibilite', 'relais', 'dispo', 'dispoLe'];
// Les cartes reçues par lien restent dans le téléphone, à côté de ce que trouve le serveur.
const estCarte = (p) => String(p.id).startsWith('carte:');

export const source = {
  distante: true,
  contacts: () => etat.contacts.map((c) => ({ ...c, cle: c.jeton || `tel:${c.tel}` })),

  recevoirCode: (tel) => api('POST', '/code', { tel }),
  async entrer(tel, code) {
    const r = await api('POST', '/connexion', { tel, code });
    etat.jeton = r.jeton;
    if (r.moi) { Object.assign(etat.moi, r.moi); etat.role = r.moi.cherche ? 'cherche' : 'recrute'; }
    etat.moi.tel = r.tel; sauver();
    return r;
  },
  async sortir() { await api('POST', '/deconnexion').catch(() => {}); etat.jeton = null; sauver(); },

  async compter() {
    const r = await api('GET', `/compte?${q({ wilaya: etat.moi.wilaya })}`);
    for (const c of etat.cartes) for (const m of c.metiers) r.parMetier[m] = (r.parMetier[m] || 0) + 1;
    return { ...r, total: r.total + etat.cartes.length };
  },
  async chercher({ metier }) { return [...etat.cartes.filter((c) => c.metiers.includes(metier)).map(depuisCarte), ...(await api('GET', `/recherche?${q({ metier, wilaya: etat.moi.wilaya })}`)).liste]; },
  async personne(id) {
    if (estCarte({ id })) { const c = etat.cartes.find((x) => x.id === id); return c ? depuisCarte(c) : null; }
    try { return await api('GET', `/personnes/${encodeURIComponent(id)}`); } catch (x) { if (x.statut === 404) return null; throw x; }
  },
  async joindre(p) { return p.tel || (await api('POST', `/personnes/${encodeURIComponent(p.id)}/joindre`)).tel; },
  async poserQuestion(p, contact) { await api('POST', '/avis/questions', { cible: p.id, contact: contact.cle }); etat.questions[`${p.id}|${contact.cle}`] = 'attente'; sauver(); },
  async recommander(p, points) { if (!estCarte(p)) await api('POST', '/avis', { cible: p.id, points }); },
  async signaler(p, motif) { etat.cartes = etat.cartes.filter((c) => c.id !== p.id); sauver(); if (!estCarte(p)) await api('POST', '/signalements', { cible: p.id, motif }); },

  async demandesRecues() { return (await api('GET', '/demandes/recues')).liste.map((d) => ({ ...d, via: nomDe(d.via) })); },
  repondre: (d, reponse) => api('POST', `/demandes/${encodeURIComponent(d.id)}/reponses`, reponse === 'moi' ? { moi: true } : { refere: reponse }),
  publier: (d) => api('POST', '/demandes', d),
  async mesDemandes() { return (await api('GET', '/demandes')).liste; },
  cloturer: (id) => api('POST', `/demandes/${encodeURIComponent(id)}/cloturer`),
  async reponses(d) { return (await api('GET', `/demandes/${encodeURIComponent(d.id)}/reponses`)).liste; },

  async reseau() { const r = await api('GET', '/reseau'); return { ...r, total: r.total + etat.cartes.length }; },
  async sollicitations() { return (await api('GET', '/avis/questions')).liste.map((s) => ({ ...s, de: nomDe(s.via) || s.de })); },
  repondreAvis: (s, points) => api('POST', `/avis/questions/${encodeURIComponent(s.id)}`, { points }),

  majProfil: () => api('PUT', '/moi', { ...Object.fromEntries(PROFIL.map((k) => [k, etat.moi[k]])), cherche: etat.role === 'cherche' }),
  // Envoie seulement les empreintes ; le serveur renvoie pour chacune un jeton opaque qui servira à reconnaître le contact.
  async majContacts() {
    const parEmpreinte = new Map();
    for (const c of etat.contacts) parEmpreinte.set(await empreinte(c.tel), c);
    const { jetons } = await api('PUT', '/contacts', { empreintes: [...parEmpreinte.keys()] });
    for (const [h, j] of Object.entries(jetons)) parEmpreinte.get(h).jeton = j;
    sauver();
  },
  async travail(p, metier) { if (!estCarte(p)) await api('POST', '/travaux', { cible: p.id, metier }); },
  supprimerCompte: () => api('DELETE', '/moi'),
};
