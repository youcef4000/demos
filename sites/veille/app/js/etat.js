// L'état de Veille : tout est dans ce téléphone (localStorage), rien sur un serveur.
// Ce module calcule aussi tout ce qui en découle : échéances, totaux, alertes dues, conseils.

import {
  aujourdhui, iso, versDate, plusJours, ecart, echeance, echeancesEntre, parAn, uid, argent, dateCourte, dateJour, libelleCycle, pluriel,
} from './outils.js';
import { service, profilExemple } from './catalogue.js';
import { aVie, GRATUITS } from './acces.js';

const CLE = 'veille:v1';

const vide = () => ({
  profil: { prenom: '', devise: 'EUR', paie: null, alertes: [3, 1], heure: 9, canaux: { push: false, agenda: false, email: false, whatsapp: false } },
  abos: [],
  journal: [],
  decisions: {}, // id → échéance gardée (AAAA-MM-JJ)
  reports: {}, // id → date jusqu'à laquelle on ne redemande pas
  notifiees: {}, // clé d'alerte → date d'envoi
  exemple: false,
  accueilVu: false,
  radarFait: null,
  suivis: [], // version gratuite : les abonnements qui ont des rappels
  revue: null, // { mois: 'AAAA-MM', faite: true }
  theme: 'auto',
});

function charger() {
  try {
    const brut = JSON.parse(localStorage.getItem(CLE));
    if (brut && typeof brut === 'object') return { ...vide(), ...brut, profil: { ...vide().profil, ...brut.profil } };
  } catch { /* données illisibles : on repart de zéro */ }
  return vide();
}

export let etat = charger();
const abonnes = new Set();
export const surChangement = (fn) => abonnes.add(fn);

export function enregistrer({ silencieux = false } = {}) {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage plein ou privé */ }
  if (!silencieux) abonnes.forEach((f) => f());
}
export function remplacer(nouvel) {
  etat = { ...vide(), ...nouvel, profil: { ...vide().profil, ...(nouvel.profil || {}) } };
  normaliser();
  enregistrer();
}
export const chargerExemple = () => remplacer(profilExemple());
export function reinitialiser() {
  const theme = etat.theme;
  remplacer({ ...vide(), theme });
}

/** Un essai terminé devient un abonnement payant ; les réglages manquants sont complétés. */
export function normaliser() {
  const t = aujourdhui();
  for (const a of etat.abos) {
    a.cycle ||= { n: 1, u: 'm' };
    a.devise ||= etat.profil.devise || 'EUR';
    a.historique ||= [];
    if (a.statut === 'essai' && a.essai?.fin && versDate(a.essai.fin) < t) {
      a.statut = 'actif';
      a.ancre = a.essai.fin;
      etat.journal.unshift({ id: uid(), date: a.essai.fin, titre: `Fin de l'essai ${a.nom}`, texte: 'Il est devenu un abonnement payant.', type: 'info' });
    }
  }
}
normaliser();

/* ---------- Lecture ---------- */

export const abo = (id) => etat.abos.find((a) => a.id === id);
export const estActif = (a) => a.statut === 'actif' || a.statut === 'essai';
export const actifs = () => etat.abos.filter(estActif);
export const deviseP = () => etat.profil.devise || 'EUR';
export const infoService = (a) => service(a.service);

/** Ce qu'il faut savoir d'un abonnement aujourd'hui : prochaine échéance, phase de lune, montants. */
export function infos(a, ref = aujourdhui()) {
  const r = { prochaine: null, avant: null, jours: null, phase: 0, mensuel: 0, annuel: 0, evenement: 'prelevement', part: null };
  if (a.montant != null) {
    r.annuel = a.montant * parAn(a.cycle);
    r.mensuel = r.annuel / 12;
    if (a.partage?.personnes > 1) r.part = a.montant / a.partage.personnes;
  }
  if (a.statut === 'essai' && a.essai?.fin) {
    r.prochaine = versDate(a.essai.fin);
    r.avant = versDate(a.essai.debut || iso(plusJours(r.prochaine, -30)));
    r.evenement = 'fin-essai';
  } else if ((a.statut === 'actif' || a.statut === 'a-verifier') && a.ancre) {
    const e = echeance(a.ancre, a.cycle, ref);
    r.prochaine = e.date;
    r.avant = e.avant;
  }
  if (r.prochaine) {
    r.jours = ecart(ref, r.prochaine);
    const total = Math.max(1, ecart(r.avant, r.prochaine));
    r.phase = Math.min(1, Math.max(0.02, 1 - r.jours / total));
  }
  return r;
}

/** Totaux par devise (abonnements payants seulement ; les essais sont à part). */
export function totaux() {
  const parDevise = {};
  let apresEssais = 0;
  for (const a of etat.abos) {
    if (a.montant == null) continue;
    const i = infos(a);
    if (a.statut === 'actif') {
      const d = (parDevise[a.devise] ||= { mensuel: 0, annuel: 0, nb: 0 });
      d.mensuel += i.mensuel;
      d.annuel += i.annuel;
      d.nb++;
    } else if (a.statut === 'essai' && a.devise === deviseP()) apresEssais += i.mensuel;
  }
  const p = parDevise[deviseP()] || { mensuel: 0, annuel: 0, nb: 0 };
  const autres = Object.entries(parDevise).filter(([d]) => d !== deviseP());
  return { ...p, devise: deviseP(), autres, apresEssais };
}

/** Prélèvements (et fins d'essai) entre aujourd'hui et dans n jours. */
export function prochaines(n = 30, debut = aujourdhui()) {
  const fin = plusJours(debut, n);
  const out = [];
  for (const a of etat.abos) {
    if (a.statut === 'essai' && a.essai?.fin) {
      const d = versDate(a.essai.fin);
      if (d >= debut && d <= fin) out.push({ abo: a, date: d, jours: ecart(aujourdhui(), d), montant: a.montant, type: 'fin-essai' });
    } else if (a.statut === 'actif' && a.ancre) {
      for (const d of echeancesEntre(a.ancre, a.cycle, debut, fin)) out.push({ abo: a, date: d, jours: ecart(aujourdhui(), d), montant: a.montant, type: 'prelevement' });
    }
  }
  return out.sort((x, y) => x.date - y.date || (y.montant || 0) - (x.montant || 0));
}

/** Délais d'alerte d'un abonnement (J-n) : les siens, sinon ceux du profil ; plus tôt pour un annuel. */
export function delais(a) {
  const base = a.alertes?.length ? a.alertes : etat.profil.alertes?.length ? etat.profil.alertes : [3, 1];
  const set = new Set(base);
  if (a.cycle?.u === 'a' && !a.alertes?.length) set.add(14);
  if (a.statut === 'essai') { set.add(3); set.add(1); }
  return [...set].sort((x, y) => y - x);
}

/** Ce qui attend une décision : échéance dans la fenêtre d'alerte, pas encore gardée ni reportée. */
export function aDecider() {
  const t = iso(aujourdhui());
  return actifs()
    .map((a) => ({ a, i: infos(a) }))
    .filter(({ a, i }) => (a.aCouper || (i.prochaine && i.jours <= Math.max(...delais(a), 7) && etat.decisions[a.id] !== iso(i.prochaine))) && !(etat.reports[a.id] > t))
    .sort((x, y) => (y.a.aCouper ? 1 : 0) - (x.a.aCouper ? 1 : 0) || (x.i.jours ?? 999) - (y.i.jours ?? 999));
}

/**
 * Les abonnements qui ont des rappels. Veille à vie (ou profil d'exemple) : tous.
 * Version gratuite : 3, choisis par l'utilisateur ; les places libres vont aux plus chers dont la date est connue.
 */
export function suivis() {
  const liste = actifs();
  if (aVie() || etat.exemple) return liste;
  const dates = liste.filter((a) => infos(a).prochaine);
  const choix = (etat.suivis || []).map((id) => dates.find((a) => a.id === id)).filter(Boolean).slice(0, GRATUITS);
  for (const a of [...dates].sort((x, y) => infos(y).annuel - infos(x).annuel)) {
    if (choix.length >= GRATUITS) break;
    if (!choix.includes(a)) choix.push(a);
  }
  const ids = choix.map((a) => a.id);
  if (ids.join() !== (etat.suivis || []).join()) { etat.suivis = ids; enregistrer({ silencieux: true }); }
  return choix;
}
export const estSuivi = (a) => suivis().some((x) => x.id === a.id);
/** Version gratuite : surveiller celui-ci à la place du dernier choisi. */
export function suivre(id) {
  const ids = suivis().map((a) => a.id).filter((x) => x !== id);
  etat.suivis = [id, ...ids].slice(0, GRATUITS);
}

/** Alertes à envoyer maintenant (une seule fois chacune). */
export function alertesDues() {
  const out = [];
  for (const a of suivis()) {
    const i = infos(a);
    if (!i.prochaine) continue;
    if (etat.decisions[a.id] === iso(i.prochaine)) continue;
    const d = delais(a);
    if (!d.includes(i.jours) && i.jours !== 0) continue;
    const cle = `${a.id}|${iso(i.prochaine)}|${i.jours}`;
    if (etat.notifiees[cle]) continue;
    out.push({ cle, a, i });
  }
  return out;
}
export function marquerNotifiee(cle) {
  etat.notifiees[cle] = iso(aujourdhui());
  // ménage : on oublie les clés de plus de 60 jours
  const limite = iso(plusJours(aujourdhui(), -60));
  for (const [k, v] of Object.entries(etat.notifiees)) if (v < limite) delete etat.notifiees[k];
}

/** Ce que les résiliations ont déjà rapporté, et rapporteront sur un an. */
export function economies() {
  let cumul = 0, annee = 0;
  const t = aujourdhui();
  for (const a of etat.abos) {
    if (a.statut !== 'resilie' || a.montant == null) continue;
    annee += a.montant * parAn(a.cycle);
    if (a.ancre && a.resilieLe) cumul += echeancesEntre(a.ancre, a.cycle, plusJours(versDate(a.resilieLe), 1), t).length * a.montant;
  }
  return { cumul, annee };
}

/** Prochain jour de paie (date) si le profil en a un. */
export function prochainePaie(ref = aujourdhui()) {
  const j = etat.profil.paie;
  if (!j) return null;
  const fin = (y, m) => new Date(y, m + 1, 0).getDate();
  let d = new Date(ref.getFullYear(), ref.getMonth(), Math.min(j, fin(ref.getFullYear(), ref.getMonth())));
  if (d < ref) d = new Date(ref.getFullYear(), ref.getMonth() + 1, Math.min(j, fin(ref.getFullYear(), ref.getMonth() + 1)));
  return d;
}

/** Les conseils de Veille, calculés sur les abonnements (jamais inventés). */
export function conseils() {
  const out = [];
  const dev = deviseP();
  const t = aujourdhui();
  const tot = totaux();

  // Hausse de prix vue dans l'historique
  for (const a of actifs()) {
    const h = a.historique || [];
    if (h.length < 2) continue;
    const [avant, apres] = h.slice(-2);
    if (apres.montant > avant.montant + 0.009 && ecart(versDate(apres.date), t) <= 75) {
      const pct = Math.round(((apres.montant - avant.montant) / avant.montant) * 100);
      out.push({
        id: `hausse-${a.id}`, ton: 'corail', icone: 'i-hausse', titre: `${a.nom} a augmenté de ${pct} %`,
        texte: `${argent(avant.montant, a.devise)} → ${argent(apres.montant, a.devise)}. Sur un an, ça fait ${argent((apres.montant - avant.montant) * parAn(a.cycle), a.devise)} de plus.`,
        action: { label: 'Revoir', act: 'fiche', id: a.id },
      });
    }
  }

  // Fin de mois serrée : beaucoup de prélèvements juste avant la paie
  const paie = prochainePaie();
  if (paie && tot.mensuel > 0) {
    const debut = plusJours(paie, -7);
    const dans = prochaines(45).filter((p) => p.date >= debut && p.date < paie && p.abo.devise === dev && p.montant);
    const somme = dans.reduce((s, p) => s + p.montant, 0);
    if (dans.length >= 2 && somme >= tot.mensuel * 0.2) {
      out.push({
        id: 'paie', ton: 'peche', icone: 'i-portefeuille', titre: 'Fin de mois serrée',
        texte: `${pluriel(dans.length, 'prélèvement')} (${argent(somme, dev)}) tombent dans les 7 jours avant ta paie du ${dateJour(paie)}. Forfait, salle de sport : on peut souvent changer la date.`,
        action: { label: 'Voir les jours', act: 'onglet', id: 'calendrier' },
      });
    }
  }

  // Plusieurs plateformes vidéo en même temps : la rotation
  const videos = actifs().filter((a) => a.statut === 'actif' && service(a.service)?.cat === 'video' && a.cycle.u === 'm' && a.cycle.n === 1 && !a.partage && a.montant && a.devise === dev);
  if (videos.length >= 2) {
    const somme = videos.reduce((s, a) => s + a.montant, 0);
    const gain = (somme - somme / videos.length) * 12;
    out.push({
      id: 'rotation', ton: 'lavande', icone: 'i-rotation', titre: 'Le mode rotation',
      texte: `${videos.map((a) => a.nom).join(' et ')} en même temps ? Un seul par mois, à tour de rôle : tu vois tout et tu gardes ≈ ${argent(gain, dev, true)} par an.`,
      action: { label: 'Voir le plan', act: 'rotation' },
    });
  }

  // Coût par usage
  for (const a of actifs()) {
    if (a.statut !== 'actif' || a.usage == null || a.montant == null) continue;
    const i = infos(a);
    if (a.usage === 0) {
      out.push({
        id: `usage-${a.id}`, ton: 'peche', icone: 'i-sablier', titre: `${a.nom} : pas utilisé ce mois-ci`,
        texte: `${argent(i.mensuel, a.devise)} par mois pour rien ? Une pause ou une résiliation avant le ${i.prochaine ? dateJour(i.prochaine) : 'prochain prélèvement'}.`,
        action: { label: 'Décider', act: 'fiche', id: a.id },
      });
    } else if (i.mensuel / a.usage >= 12) {
      out.push({
        id: `usage-${a.id}`, ton: 'peche', icone: 'i-sablier', titre: `${a.nom} : ${argent(i.mensuel / a.usage, a.devise)} par utilisation`,
        texte: `Tu y vas ${a.usage === 1 ? 'une fois' : `${a.usage} fois`} par mois. À ce prix-là, une formule à la séance coûte peut-être moins.`,
        action: { label: 'Revoir', act: 'fiche', id: a.id },
      });
    }
  }

  // Abonnement annuel bientôt : la grosse somme d'un coup
  for (const a of actifs()) {
    if (a.cycle.u !== 'a' || a.statut !== 'actif') continue;
    const i = infos(a);
    if (i.jours != null && i.jours <= 30 && i.jours > 3) {
      out.push({
        id: `annuel-${a.id}`, ton: 'lavande', icone: 'i-calendrier', titre: `${a.nom} : ${argent(a.montant, a.devise)} d'un coup`,
        texte: `Renouvellement annuel le ${dateJour(i.prochaine)}. C'est le moment de décider, pas la veille.`,
        action: { label: 'Décider', act: 'fiche', id: a.id },
      });
    }
  }

  // Frais partagés : demander les parts
  for (const a of actifs()) {
    if (!(a.partage?.personnes > 1) || a.montant == null) continue;
    const part = a.montant / a.partage.personnes;
    out.push({
      id: `partage-${a.id}`, ton: 'menthe', icone: 'i-groupe', titre: `${a.nom} partagé à ${a.partage.personnes}`,
      texte: `Chacun doit ${argent(part, a.devise)} ${libelleCycle(a.cycle)}. Un message tout prêt pour le rappeler aux autres.`,
      action: { label: 'Demander les parts', act: 'parts', id: a.id },
    });
  }

  // Date inconnue
  const sansDate = etat.abos.filter((a) => a.statut === 'actif' && !a.ancre);
  if (sansDate.length) {
    out.push({
      id: 'sans-date', ton: 'lavande', icone: 'i-calendrier', titre: sansDate.length === 1 ? `${sansDate[0].nom} : date inconnue` : `${sansDate.length} dates de prélèvement inconnues`,
      texte: `${sansDate.map((a) => a.nom).join(', ')} : sans date, pas d'alerte. Ton prochain relevé, ou un reçu, la donne.`,
      action: { label: 'Compléter', act: 'modifier', id: sansDate[0].id },
    });
  }

  // À vérifier
  const av = etat.abos.filter((a) => a.statut === 'a-verifier');
  if (av.length) {
    out.push({
      id: 'verifier', ton: 'lavande', icone: 'i-loupe', titre: `${pluriel(av.length, 'abonnement')} à vérifier`,
      texte: `${av.map((a) => a.nom).join(', ')} : tu ne savais plus. Un coup d'œil à ta boîte mail ou à ton relevé suffit.`,
      action: { label: 'Vérifier', act: 'verifier' },
    });
  }
  return out;
}

/* ---------- Écriture ---------- */

export function ajouter(donnees) {
  const s = service(donnees.service);
  const a = {
    id: uid(),
    service: donnees.service || null,
    nom: (donnees.nom || s?.nom || 'Abonnement').trim(),
    plan: donnees.plan || '',
    montant: donnees.montant ?? null,
    devise: donnees.devise || deviseP(),
    cycle: donnees.cycle || s?.cycle || { n: 1, u: 'm' },
    ancre: donnees.ancre || null,
    statut: donnees.statut || (donnees.essai ? 'essai' : donnees.montant != null ? 'actif' : 'a-verifier'),
    essai: donnees.essai || null,
    partage: donnees.partage || null,
    moyen: donnees.moyen || '',
    usage: donnees.usage ?? null,
    alertes: donnees.alertes || null,
    historique: donnees.historique || [],
    source: donnees.source || 'manuel',
    ajoute: iso(aujourdhui()),
  };
  etat.abos.push(a);
  return a;
}
export function modifier(id, patch) {
  const a = abo(id);
  if (!a) return null;
  Object.assign(a, patch);
  if (a.statut === 'a-verifier' && a.montant != null) a.statut = 'actif';
  normaliser();
  return a;
}
export function supprimer(id) {
  etat.abos = etat.abos.filter((a) => a.id !== id);
  delete etat.decisions[id];
  delete etat.reports[id];
}
export function resilier(id) {
  const a = abo(id);
  if (!a) return null;
  const etaitEssai = a.statut === 'essai';
  a.statut = 'resilie';
  a.resilieLe = iso(aujourdhui());
  delete a.aCouper;
  if (etaitEssai && !a.ancre) a.ancre = a.essai?.fin || a.resilieLe;
  const gainAn = a.montant != null ? a.montant * parAn(a.cycle) : 0;
  journaliser(`${a.nom} résilié`, gainAn ? `${argent(gainAn, a.devise)} gardés sur un an.` : 'Plus de prélèvement.', 'economie');
  return { a, gainAn };
}
export function garder(id) {
  const a = abo(id);
  const i = infos(a);
  delete a.aCouper;
  if (i.prochaine) etat.decisions[id] = iso(i.prochaine);
  return i;
}
export function reporter(id, jours = 1) {
  etat.reports[id] = iso(plusJours(aujourdhui(), jours));
}
export function mettreEnPause(id) {
  const a = abo(id);
  a.statut = 'pause';
  a.pauseLe = iso(aujourdhui());
  journaliser(`${a.nom} en pause`, 'Aucune alerte tant que tu ne le réactives pas.', 'info');
}
export function reactiver(id) {
  const a = abo(id);
  a.statut = a.montant != null ? 'actif' : 'a-verifier';
  delete a.resilieLe;
  delete a.pauseLe;
}
export function journaliser(titre, texte, type = 'info') {
  etat.journal.unshift({ id: uid(), date: iso(aujourdhui()), titre, texte, type });
  etat.journal = etat.journal.slice(0, 60);
}

/** Planning du mode rotation : un service vidéo par mois, le moins cher d'abord. */
export function planRotation(mois = 6) {
  const dev = deviseP();
  const videos = actifs().filter((a) => a.statut === 'actif' && service(a.service)?.cat === 'video' && a.cycle.u === 'm' && a.cycle.n === 1 && !a.partage && a.montant && a.devise === dev);
  const t = aujourdhui();
  const plan = [];
  for (let k = 0; k < mois; k++) {
    const d = new Date(t.getFullYear(), t.getMonth() + k + 1, 1);
    plan.push({ mois: d, abo: videos[k % videos.length] });
  }
  const somme = videos.reduce((s, a) => s + a.montant, 0);
  return { videos, plan, avant: somme * 12, apres: (somme / Math.max(1, videos.length)) * 12 };
}
