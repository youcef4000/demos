// Prévenir : notifications du téléphone, agenda (.ics avec rappels), liens utiles.
// Sans serveur, deux canaux marchent vraiment : les notifications (à l'ouverture de l'appli, et en arrière-plan
// sur Android quand l'appli est installée) et l'agenda du téléphone, qui sonne même appli fermée.

import { etat, enregistrer, infos, suivis, delais, alertesDues, marquerNotifiee } from './etat.js';
import { argent, quand, iso, plusJours, aujourdhui, libelleCycle, dateLongue, dateCourte, dateJour, versDate, echeance } from './outils.js';
import { service } from './catalogue.js';

const CACHE = 'veille-donnees';
const URL_ECHEANCES = new URL('__veille/echeances.json', location.href).href;
const URL_VUES = new URL('__veille/vues.json', location.href).href;

export const notifPossible = () => 'Notification' in window && 'serviceWorker' in navigator;
export const notifAutorisee = () => notifPossible() && Notification.permission === 'granted';

export async function demanderNotif() {
  if (!notifPossible()) return 'impossible';
  let r = Notification.permission;
  if (r === 'default') r = await Notification.requestPermission();
  etat.profil.canaux.push = r === 'granted';
  enregistrer();
  if (r === 'granted') await synchroniser();
  return r;
}

/** Texte d'une alerte, le même partout (notification, bandeau, agenda). */
export function texteAlerte(a, i) {
  const essai = i.evenement === 'fin-essai';
  const q = quand(i.jours);
  const titre = essai ? `${a.nom} : l'essai gratuit se termine ${q}` : `${a.nom} se renouvelle ${q}`;
  const montant = a.montant != null ? argent(a.montant, a.devise) : 'montant inconnu';
  const corps = essai
    ? `Ensuite ${montant} ${libelleCycle(a.cycle)}. Tu le gardes ?`
    : `${montant} seront prélevés le ${dateLongue(i.prochaine)}. Tu le gardes ?`;
  return { titre, corps };
}

async function enregistrement() {
  if (!('serviceWorker' in navigator)) return null;
  try { return await navigator.serviceWorker.getRegistration(); } catch { return null; }
}

/** Notification du téléphone, avec les boutons « Je garde » et « Résilier » (Android, ordinateur). */
export async function notifier(a, i, { test = false } = {}) {
  if (!notifAutorisee()) return false;
  const { titre, corps } = texteAlerte(a, i);
  const reg = await enregistrement();
  const options = {
    body: corps,
    tag: `veille-${a.id}${test ? '-test' : ''}`,
    icon: 'img/icone-192.png',
    badge: 'img/badge-96.png',
    data: { id: a.id },
    renotify: true,
  };
  if (reg) {
    await reg.showNotification(titre, { ...options, actions: [{ action: 'garder', title: 'Je garde' }, { action: 'resilier', title: 'Résilier' }] });
  } else {
    new Notification(titre, options);
  }
  return true;
}

/** À l'ouverture : envoie les alertes du jour qui n'ont pas encore été vues. Retourne celles à montrer dans l'appli. */
export async function verifierAlertes() {
  await fusionnerVues();
  const dues = alertesDues();
  for (const d of dues) {
    marquerNotifiee(d.cle);
    if (etat.profil.canaux.push) await notifier(d.a, d.i).catch(() => {});
  }
  if (dues.length) {
    enregistrer({ silencieux: true });
    await ecrireVues();
  }
  return dues;
}

/* ---------- Synchro avec le service worker (pour les alertes en arrière-plan) ---------- */

async function lireCache(url) {
  try {
    const c = await caches.open(CACHE);
    const r = await c.match(url);
    return r ? await r.json() : null;
  } catch { return null; }
}
async function ecrireCache(url, data) {
  try {
    const c = await caches.open(CACHE);
    await c.put(url, new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } }));
  } catch { /* Cache API indisponible (navigation privée) */ }
}
async function fusionnerVues() {
  const vues = (await lireCache(URL_VUES)) || {};
  Object.assign(etat.notifiees, vues);
}
const ecrireVues = () => ecrireCache(URL_VUES, etat.notifiees);

/** Écrit le calendrier des alertes des 60 prochains jours, que le service worker lit quand l'appli est fermée. */
export async function synchroniser() {
  const t = aujourdhui();
  const liste = [];
  for (const a of suivis()) {
    const i = infos(a);
    if (!i.prochaine) continue;
    for (const d of [...delais(a), 0]) {
      const jour = plusJours(i.prochaine, -d);
      if (jour < t || jour > plusJours(t, 60)) continue;
      const { titre, corps } = texteAlerte(a, { ...i, jours: d });
      liste.push({ cle: `${a.id}|${iso(i.prochaine)}|${d}`, id: a.id, jour: iso(jour), heure: etat.profil.heure ?? 9, titre, corps });
    }
  }
  await ecrireCache(URL_ECHEANCES, { maj: new Date().toISOString(), actif: !!etat.profil.canaux.push, liste });
  await ecrireVues();
  // Android + appli installée : réveil périodique du service worker, même appli fermée
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg && 'periodicSync' in reg) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (st.state === 'granted') await reg.periodicSync.register('veille-alertes', { minInterval: 6 * 3600 * 1000 });
    }
  } catch { /* non pris en charge */ }
}

/* ---------- Agenda : un fichier .ics avec les rappels, compris par iPhone, Android, Outlook ---------- */

const icsTexte = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsDate = (d) => iso(d).replace(/-/g, '');
function plier(ligne) {
  const out = [];
  let reste = ligne;
  while (reste.length > 60) {
    out.push(reste.slice(0, 60));
    reste = " " + reste.slice(60);
  }
  out.push(reste);
  return out.join('\r\n');
}

/** Répétition d'un prélèvement. Le 29, 30 ou 31 : les mois trop courts prennent leur dernier jour, au lieu d'être sautés. */
function repetition(cycle, jour) {
  const freq = { j: 'DAILY', s: 'WEEKLY', m: 'MONTHLY', a: 'YEARLY' }[cycle.u];
  const fin = cycle.u === 'm' && jour > 28 ? `;BYMONTHDAY=${Array.from({ length: jour - 27 }, (_, k) => 28 + k).join(',')};BYSETPOS=-1` : '';
  return `RRULE:FREQ=${freq};INTERVAL=${cycle.n}${fin}`;
}

export function fichierAgenda(abos = suivis()) {
  const h = etat.profil.heure ?? 9;
  const maintenant = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Veille//Abonnements//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Veille · prélèvements'];
  for (const a of abos) {
    const i = infos(a);
    if (!i.prochaine) continue;
    const essai = i.evenement === 'fin-essai';
    const s = service(a.service);
    const montant = a.montant != null ? argent(a.montant, a.devise) : '';
    L.push('BEGIN:VEVENT', `UID:${a.id}-${essai ? 'essai' : 'prlv'}@veille`, `DTSTAMP:${maintenant}`,
      `DTSTART;VALUE=DATE:${icsDate(i.prochaine)}`, `DTEND;VALUE=DATE:${icsDate(plusJours(i.prochaine, 1))}`,
      `SUMMARY:${icsTexte(essai ? `Fin de l'essai ${a.nom}${montant ? ` · puis ${montant}` : ''}` : `${a.nom}${montant ? ` · ${montant}` : ''}`)}`,
      `DESCRIPTION:${icsTexte(`${essai ? "Fin de l'essai gratuit" : 'Prélèvement'} ${a.nom}${montant ? ` de ${montant}` : ''} (${libelleCycle(a.cycle)}).\nPour résilier : ${lienCompte(a)}\nRappel créé par Veille.`)}`,
      'TRANSP:TRANSPARENT', 'CATEGORIES:Abonnements');
    if (!essai) {
      L.push(repetition(a.cycle, a.ancre ? versDate(a.ancre).getDate() : i.prochaine.getDate()));
    }
    for (const d of delais(a)) {
      const heures = d * 24 - h;
      const declencheur = heures > 0 ? `-P${Math.floor(heures / 24) ? `${Math.floor(heures / 24)}D` : ''}T${heures % 24}H` : `PT${-heures}H`;
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTexte(`${a.nom} : ${essai ? "fin de l'essai" : 'prélèvement'} ${d === 1 ? 'demain' : `dans ${d} jours`}${montant ? ` (${montant})` : ''}`)}`, `TRIGGER:${declencheur.replace('-PT', '-PT').replace(/P(\d+)DT0H/, 'P$1D')}`, 'END:VALARM');
    }
    L.push('END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(plier).join('\r\n') + '\r\n';
}

/**
 * Google Agenda (Android) n'ouvre pas bien les fichiers d'agenda : un lien par abonnement, avec le rappel déjà écrit.
 * L'événement est posé le jour où il faut décider (3 jours avant si ce délai est choisi), pas le jour du prélèvement.
 */
export function lienGoogleAgenda(a) {
  const h = etat.profil.heure ?? 9;
  const essai = a.statut === 'essai';
  const d = delais(a);
  const avant = d.includes(3) ? 3 : Math.max(...d);
  const t = aujourdhui();
  let p = infos(a).prochaine;
  if (!essai) for (let k = 0; k < 60 && plusJours(p, -avant) <= t; k++) p = echeance(iso(p), a.cycle, plusJours(p, 1)).date;
  let jour = plusJours(p, -avant);
  if (jour < t) jour = t;
  if (!essai && a.cycle.u === 'm' && jour.getDate() > 28) jour = plusJours(jour, 28 - jour.getDate());
  const hh = (n) => `${icsDate(jour)}T${String(n).padStart(2, '0')}`;
  const montant = a.montant != null ? ` (${argent(a.montant, a.devise)})` : '';
  const quoi = essai ? `Fin de l'essai ${a.nom}${montant}` : `${a.nom}${montant} : prélèvement ${avant === 0 ? "aujourd'hui" : avant === 1 ? 'demain' : `dans ${avant} jours`}`;
  const u = new URL('https://calendar.google.com/calendar/render');
  u.searchParams.set('action', 'TEMPLATE');
  u.searchParams.set('text', `${quoi}. Tu le gardes ?`);
  u.searchParams.set('dates', `${hh(h)}0000/${hh(h)}1500`);
  u.searchParams.set('details', `Pour résilier : ${lienCompte(a)}\nRappel créé par Veille.`);
  if (!essai) u.searchParams.set('recur', repetition(a.cycle, 1));
  return u.href;
}

/* ---------- Liens qui marchent tout de suite ---------- */

export function lienCompte(a) {
  const s = service(a.service);
  return s?.url || `https://www.google.com/search?q=${encodeURIComponent(`résilier ${a.nom}`)}`;
}
export const aPageCompte = (a) => !!service(a.service)?.url;

/** Recherche Gmail prête : fait remonter les reçus et confirmations d'abonnement. */
export function lienGmail(nom) {
  const q = nom
    ? `"${nom}" (reçu OR facture OR abonnement OR receipt OR subscription OR renouvellement)`
    : '(abonnement OR subscription OR renouvellement OR "essai gratuit" OR "free trial" OR "votre reçu" OR receipt OR "prochain paiement") newer_than:1y';
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(q)}`;
}
export const LIEN_APPLE = 'https://apps.apple.com/account/subscriptions';
export const LIEN_PLAY = 'https://play.google.com/store/account/subscriptions';

export function lienWhatsApp(texte) {
  return `https://wa.me/?text=${encodeURIComponent(texte)}`;
}
export function messageParts(a) {
  const i = infos(a);
  const part = argent(a.montant / a.partage.personnes, a.devise);
  const date = i.prochaine ? ` le ${dateJour(i.prochaine)}` : '';
  return `Coucou ! L'abonnement ${a.nom}${a.plan ? ` ${a.plan}` : ''} (${argent(a.montant, a.devise)}) est prélevé${date}. On est ${a.partage.personnes} dessus : ta part est de ${part}. Merci !`;
}

/** Modèle d'e-mail de résiliation, à copier. */
export function lettre(a) {
  const i = infos(a);
  const prenom = etat.profil.prenom || '[Ton prénom et ton nom]';
  return `Objet : Résiliation de mon abonnement ${a.nom}

Bonjour,

Je vous demande de résilier mon abonnement ${a.nom}${a.plan ? ` (${a.plan})` : ''} et de ne plus effectuer aucun prélèvement${i.prochaine ? ` à partir de l'échéance du ${dateLongue(i.prochaine)}` : ''}.

Merci de m'envoyer une confirmation écrite de cette résiliation.

Adresse e-mail du compte : [ton e-mail]

Cordialement,
${prenom}`;
}

export { versDate };
