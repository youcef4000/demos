// Le moteur de Référini : à partir des carnets d'adresses, trouver le contact en commun.
// Fonctions pures, sans navigateur ni serveur : le site et le serveur (projets/referini) utilisent ce même fichier.
//
// Vocabulaire
//   clé     identifiant d'un numéro (jamais le numéro lui-même côté serveur)
//   carnet  l'ensemble des clés enregistrées dans le téléphone d'une personne
//   opposes numéros écartés de tout ; muets : personnes qui refusent seulement de servir d'intermédiaire
//   avis    ce qu'un contact dit d'une personne : avis.get(cible) → Map(clé du contact → { points, le })

// Un numéro présent dans des centaines de carnets (taxi, pizzeria, service client) ne dit rien d'une relation.
export const SEUIL_PUBLIC = 150;

const CHIFFRES = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };

// « 0550 12 34 56 », « 00213 550… », « +213 (0) 550… » → « +213550123456 ». null si ce n'est pas un numéro.
export function normaliserTel(brut) {
  let s = String(brut ?? '').replace(/[٠-٩]/g, (c) => CHIFFRES[c]).replace(/\(0\)/g, '').replace(/[^\d+]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (s.startsWith('+')) {
    s = '+' + s.slice(1).replace(/\+/g, '');
    if (s.startsWith('+2130')) s = '+213' + s.slice(5);
  } else if (/^0[5-7]\d{8}$/.test(s) || /^0[2-4]\d{7}$/.test(s)) s = '+213' + s.slice(1);
  else if (/^213[2-7]\d{7,8}$/.test(s)) s = '+' + s;
  else if (/^[5-7]\d{8}$/.test(s)) s = '+213' + s;
  else return null;
  if (s.startsWith('+213')) return /^\+213([5-7]\d{8}|[2-4]\d{7})$/.test(s) ? s : null;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
export const estMobileDz = (e164) => /^\+213[5-7]\d{8}$/.test(e164 || '');
export function afficherTel(e164) {
  if (estMobileDz(e164)) return '0' + e164.slice(4).replace(/^(\d{3})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
  if (/^\+213[2-4]/.test(e164 || '')) return '0' + e164.slice(4).replace(/^(\d{2})(\d{2})(\d{2})(\d{2})$/, '$1 $2 $3 $4');
  return e164 || '';
}

const a = (carnets, qui, cle) => !!carnets.get(qui)?.has(cle);

// Le lien entre moi et une cible.
//   degre 1 : elle est dans mon téléphone
//   degre 2 : nous avons au moins un contact en commun
//   degre 3 : un de mes contacts connaît quelqu'un qui la connaît
//   degre 0 : aucun lien
// Le contact en commun est toujours quelqu'un de MON carnet : son nom vient de mon téléphone, pas du serveur.
export function lien({ moi, cible, carnets, avis = new Map(), opposes = new Set(), muets = new Set(), frequence = () => 0, cercle = 3 }) {
  const vide = { degre: 0, communs: [], pont: null };
  if (!moi || !cible || moi === cible || opposes.has(cible)) return vide;
  const mien = carnets.get(moi) || new Set();
  const siens = carnets.get(cible) || new Set();
  const avisCible = avis.get(cible) || new Map();
  const communs = [];
  for (const k of mien) {
    if (k === cible || k === moi || opposes.has(k) || muets.has(k) || frequence(k) > SEUIL_PUBLIC) continue;
    const cibleLeConnait = siens.has(k), ilConnaitCible = a(carnets, k, cible), dit = avisCible.get(k) || null;
    if (!cibleLeConnait && !ilConnaitCible && !dit) continue;
    communs.push({ cle: k, reciproque: cibleLeConnait && ilConnaitCible, avis: dit });
  }
  communs.sort((x, y) => force(y, frequence) - force(x, frequence));
  if (mien.has(cible)) return { degre: 1, communs, pont: null };
  if (communs.length) return { degre: 2, communs, pont: null };
  if (cercle < 3) return vide; // chercher plus loin coûte cher : seulement quand on l'affiche
  for (const k of mien) {
    if (opposes.has(k) || muets.has(k) || frequence(k) > SEUIL_PUBLIC) continue;
    for (const p of carnets.get(k) || []) {
      if (p === moi || p === cible || opposes.has(p) || muets.has(p) || frequence(p) > SEUIL_PUBLIC) continue;
      if (siens.has(p) || a(carnets, p, cible)) return { degre: 3, communs: [], pont: k };
    }
  }
  return vide;
}

// Un contact très répandu pèse moins ; un lien dans les deux sens et une recommandation pèsent plus.
function force(c, frequence = () => 0) {
  const rarete = 1 / Math.log2(2 + Math.max(0, frequence(c.cle)));
  return rarete * (1 + (c.reciproque ? 0.6 : 0) + (c.avis ? 1.6 + 0.2 * Math.min(4, c.avis.points?.length || 0) : 0));
}

const JOUR = 864e5;
// Une disponibilité vieillit : après sept jours sans confirmation, elle ne compte plus.
export function dispoActuelle(p, maintenant = Date.now()) {
  if (!p.dispo || p.dispo === 'non') return 'non';
  return maintenant - (p.dispoLe || 0) > 7 * JOUR ? 'inconnue' : p.dispo;
}

export function note(p, l, { wilaya, proches = [], frequence, maintenant = Date.now() } = {}) {
  if (!l.degre) return 0;
  let n = l.degre === 1 ? 6 : l.degre === 2 ? 3 : 0.5;
  n += Math.min(6, l.communs.reduce((s, c) => s + force(c, frequence), 0));
  const d = dispoActuelle(p, maintenant);
  n += d === 'oui' ? 2.5 : d === 'semaine' ? 1.5 : d === 'inconnue' ? 0.3 : -2;
  if (wilaya) n += Number(p.wilaya) === Number(wilaya) ? 2 : proches.includes(Number(p.wilaya)) ? 0.8 : p.deplacement ? 0.2 : -3;
  return n;
}

// Ce que chacun accepte de montrer : 1 = mes contacts, 2 = les contacts de mes contacts, 3 = un cercle de plus.
export const visiblePour = (p, l) => l.degre > 0 && l.degre <= (p.visibilite || 2);

export function chercher({ moi, personnes, carnets, avis, opposes, muets, frequence, cercle, metier, wilaya, proches = [], ailleurs = false, maintenant }) {
  const liste = [];
  for (const p of personnes) {
    if (!p.cherche || p.cle === moi) continue;
    if (metier && !p.metiers.includes(metier)) continue;
    if (wilaya && !ailleurs && Number(p.wilaya) !== Number(wilaya) && !proches.includes(Number(p.wilaya)) && !p.deplacement) continue;
    const l = lien({ moi, cible: p.cle, carnets, avis, opposes, muets, frequence, cercle });
    if (!visiblePour(p, l)) continue;
    liste.push({ ...p, lien: l, note: note(p, l, { wilaya, proches, frequence, maintenant }) });
  }
  return liste.sort((x, y) => y.note - x.note);
}

// Quels contacts m'ouvrent le plus de portes, et vers quels métiers mon réseau me mène.
export function portee({ moi, personnes, carnets, avis, opposes, muets, frequence }) {
  const parContact = new Map(), parMetier = new Map();
  let total = 0;
  for (const p of personnes) {
    if (!p.cherche || p.cle === moi) continue;
    const l = lien({ moi, cible: p.cle, carnets, avis, opposes, muets, frequence, cercle: 2 });
    if (!visiblePour(p, l) || l.degre > 2) continue;
    total++;
    for (const m of p.metiers) parMetier.set(m, (parMetier.get(m) || 0) + 1);
    for (const c of l.communs) parContact.set(c.cle, (parContact.get(c.cle) || 0) + 1);
  }
  const tri = (m) => [...m].sort((x, y) => y[1] - x[1]);
  return { total, parContact: tri(parContact), parMetier: tri(parMetier) };
}
