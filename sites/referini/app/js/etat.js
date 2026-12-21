// L'état de l'application, gardé dans le téléphone (localStorage). Aucune donnée ne part d'ici.
const CLE = 'referini:v1';

const DEPART = () => ({
  v: 1, pret: false, langue: null, role: 'recrute', exemples: true, jeton: null,
  moi: { nom: '', tel: '', wilaya: 16, commune: '', metiers: [], experience: 0, deplacement: false, joindre: 'direct', visibilite: 2, relais: true, dispo: null, dispoLe: 0 },
  contacts: [],        // { id, nom, tel, jeton? }
  cartes: [],          // cartes reçues par lien
  equipe: [],          // { id, nom, metiers, commune, wilaya, tel?, exemple?, depuis }
  travaux: [],         // { id, pid, titre, date, rythme, fait }
  demandes: [],        // demandes publiées
  questions: {},       // avis demandés : { "pid|contact": 'attente' | { points } }
  avisDonnes: {},      // { pid: { points, le } }
  reponses: {},        // demandes reçues auxquelles j'ai répondu
  reglees: [],         // sollicitations d'avis déjà traitées
  masques: [],         // personnes signalées
  journal: [],         // { k: 'appel' | 'avis' | 'travail', le }
});

function lire() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE));
    if (s && s.v === 1) { const d = DEPART(); return { ...d, ...s, moi: { ...d.moi, ...s.moi } }; }
  } catch { /* stockage indisponible ou abîmé : on repart à neuf */ }
  return DEPART();
}
export const etat = lire();

export function sauver() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* navigation privée : l'état vit le temps de la page */ }
}
export function effacerTout() {
  try { localStorage.removeItem(CLE); } catch { /* rien à effacer */ }
  const l = etat.langue;
  for (const k of Object.keys(etat)) delete etat[k];
  Object.assign(etat, DEPART(), { langue: l });
}
export function noter(k) {
  const limite = Date.now() - 120 * 864e5;
  etat.journal = etat.journal.filter((x) => x.le > limite);
  etat.journal.push({ k, le: Date.now() });
  sauver();
}
export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Dates locales, sans heure : « 2027-01-04 »
export const jourIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const depuisIso = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
export function avancer(iso, rythme) {
  const d = depuisIso(iso), jour = d.getDate();
  if (rythme === 'semaine') { d.setDate(jour + 7); return jourIso(d); }
  const mois = { mois: 1, saison: 6, an: 12 }[rythme];
  if (!mois) return null;
  d.setDate(1); d.setMonth(d.getMonth() + mois);
  d.setDate(Math.min(jour, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return jourIso(d);
}
// Après un travail terminé, la prochaine date dans le futur.
export function prochaine(iso, rythme, aujourdhui = jourIso()) {
  let d = avancer(iso, rythme);
  while (d && d < aujourdhui) d = avancer(d, rythme);
  return d;
}
