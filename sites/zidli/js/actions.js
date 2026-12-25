// Tout ce que les écrans peuvent demander. En démonstration, la page appelle « traiter » elle-même ; sur le site installé, elle passe par le serveur, qui appelle la même fonction.
import { Refus, estSlug, refuser, texte } from './moteur.js';

const boutiqueParSlug = (m, s) => (estSlug(s) && m.d.un('boutiques', { slug: s })) || refuser('boutique', {}, 404);
// qui : { compte } pour le patron, { equipier } pour quelqu'un de l'équipe, rien pour un client
function maBoutique(m, qui, id) {
  if (qui.equipier) return m.d.un('boutiques', { id: qui.equipier.boutique }) || refuser('entrer', {}, 401);
  if (qui.compte === undefined) refuser('entrer', {}, 401);
  return m.d.un('boutiques', { id: texte(id, 40), compte: qui.compte }) || refuser('boutique', {}, 404);
}
const etat = (m, b) => ({ ...b, compte: undefined, plus: m.plus(b), ouvert: m.ouvert(b), amenes: m.amenes(b), equipe: undefined });
const equipeDe = (m, b) => m.d.tous('equipe', { boutique: b.id }, { tri: 'cree_le' }).map(({ id, prenom, jeton, role }) => ({ id, prenom, jeton, role: role || 'vendeur' }));
const cPourCaisse = (m, b, c) => m.clients(b).find((x) => x.id === c.id);
const pourVendeur = (q, x) => (q.equipier && q.equipier.role !== 'responsable' ? { ...x, tel: x.tel ? `…${x.tel.slice(-4)}` : null, total: undefined } : x);
// le client devant nous : par son identifiant, ou par le code scanné sans réseau
const devant = (m, b, d) => texte(d.client, 40) || m.d.un('clients', { boutique: b.id, code: texte(d.carte, 12).toUpperCase() })?.id || refuser('client', {}, 404);

// ── Ouvert à tous : la carte du client
export const PUBLIQUES = {
  vitrine: (m, q, d) => {
    const b = boutiqueParSlug(m, d.b), v = m.vitrine(b); let par = null;
    if (d.a && v.ami) { const c = m.d.un('clients', { invite: String(d.a), boutique: b.id }); if (c && !c.efface_le) par = { sorte: 'ami', nom: c.prenom, cadeau: v.ami.cadeau }; }
    else if (d.v) { const e = m.d.un('envois', { jeton: String(d.v), vers: b.id }); if (e && !e.arrive && e.expire > m.maintenant()) par = { sorte: 'voisin', nom: m.d.un('boutiques', { id: e.de })?.nom || '', cadeau: b.regles.voisin.cadeau }; }
    return { ...v, par, equipe: b.regles.servi ? equipeDe(m, b).map((e) => e.prenom) : [] };
  },
  inscrire: (m, q, d) => ({ jeton: m.inscrire(boutiqueParSlug(m, d.b), d).jeton }),
  carte: (m, q, d) => m.carte(m.parJeton(d.j)),
  'regler-carte': (m, q, d) => m.carte(m.regler(m.parJeton(d.j), d.accord === true)),
  'effacer-carte': (m, q, d) => { m.effacer(m.parJeton(d.j)); return { ok: true }; },
  annuaire: (m) => ({ magasins: m.annuaire() }),
};
// ── Au comptoir : le patron et son équipe
export const CAISSE = {
  caisse: (m, q, d) => { const b = maBoutique(m, q, d.boutique), t = m.maintenant(), l = m.d.tous('passages', { boutique: b.id, annule_le: null }, { tri: 'le', baisse: true, limite: 12, depuis: ['le', t - 864e5] }); return { boutique: q.equipier ? { ...m.vitrine(b), id: b.id, ouvert: m.ouvert(b), regles: q.equipier.role === 'responsable' ? b.regles : Object.fromEntries(['mode', 'objectif', 'cadeau', 'paliers', 'taux', 'pas', 'avance', 'demande', 'ami', 'calme'].map((k) => [k, b.regles[k]])) } : etat(m, b), calme: m.estCalme(b), demarrage: q.equipier ? null : m.demarrage(b), role: q.equipier ? q.equipier.role || 'vendeur' : 'patron', derniers: l.map((p) => ({ id: p.id, client: p.client, ...(({ prenom = '', code = '' }) => ({ prenom, code }))(m.d.un('clients', { id: p.client }) || {}), le: p.le, points: p.points, montant: p.montant, qui: p.qui, nouveau: !!p.nouveau })), equipier: q.equipier?.prenom || '' }; },
  chercher: (m, q, d) => { const b = maBoutique(m, q, d.boutique), l = m.chercher(b, d.q); return { clients: l.map((c) => pourVendeur(q, cPourCaisse(m, b, c))) }; },
  passer: (m, q, d) => { const b = maBoutique(m, q, d.boutique), r = m.passer(b, devant(m, b, d), { montant: d.montant, cle: texte(d.cle, 40) || null, qui: q.equipier?.prenom || '', confirme: d.confirme === true, quand: Number(d.quand) || 0, utiliser: d.utiliser }); return { passage: r.passage.id, gagne: r.gagne, calme: !!r.calme, nouveau: !!r.nouveau, cadeaux: r.nouveaux.map((g) => ({ id: g.id, sorte: g.sorte, texte: g.texte, des_le: g.des_le })), utilise: r.utilise || 0, client: pourVendeur(q, cPourCaisse(m, b, r.client)) }; },
  remettre: (m, q, d) => { const b = maBoutique(m, q, d.boutique), g = m.remettre(b, texte(d.cadeau, 40)); return { client: pourVendeur(q, cPourCaisse(m, b, m.client(b, g.client))) }; },
  echanger: (m, q, d) => { const b = maBoutique(m, q, d.boutique), g = m.echanger(b, texte(d.client, 40), d.cout); return { cadeau: g.id, client: pourVendeur(q, cPourCaisse(m, b, m.client(b, g.client))) }; },
  rendre: (m, q, d) => { const b = maBoutique(m, q, d.boutique), g = m.rendre(b, texte(d.cadeau, 40)); return { client: pourVendeur(q, cPourCaisse(m, b, m.client(b, g.client))) }; },
  annuler: (m, q, d) => { const b = maBoutique(m, q, d.boutique); m.annuler(b, texte(d.passage, 40)); return { ok: true }; },
  ajouter: (m, q, d) => { const b = maBoutique(m, q, d.boutique), c = m.inscrire(b, { prenom: d.prenom, tel: d.tel, accord: d.accord, points: d.points }, { main: true, qui: q.equipier?.prenom || '' }); return { client: pourVendeur(q, cPourCaisse(m, b, c)), jeton: c.jeton }; },
};
// ── Le patron seulement
export const PATRON = {
  boutiques: (m, q) => { if (q.compte === undefined || q.equipier) refuser('entrer', {}, 401); return { boutiques: m.d.tous('boutiques', { compte: q.compte }, { tri: 'cree_le' }).map((b) => etat(m, b)) }; },
  creer: (m, q, d) => { if (q.compte === undefined || q.equipier) refuser('entrer', {}, 401); if (m.d.compter('boutiques', { compte: q.compte }) >= 10) refuser('trop'); const b = m.creer({ ...d, compte: q.compte }); if (d.voisin && estSlug(d.voisin)) try { m.demander(b, d.voisin); } catch (e) { if (!(e instanceof Refus)) throw e; } return etat(m, b); },
  modifier: (m, q, d) => etat(m, m.modifier(maBoutique(m, q, d.boutique), d)),
  clients: (m, q, d) => ({ clients: m.clients(maBoutique(m, q, d.boutique)) }),
  fiche: (m, q, d) => m.fiche(maBoutique(m, q, d.boutique), texte(d.client, 40)),
  geste: (m, q, d) => { const b = maBoutique(m, q, d.boutique); m.geste(b, texte(d.client, 40), d.texte); return m.fiche(b, texte(d.client, 40)); },
  ecrire: (m, q, d) => m.ecrire(maBoutique(m, q, d.boutique), texte(d.client, 40), d.sorte),
  corriger: (m, q, d) => { const b = maBoutique(m, q, d.boutique); m.corriger(b, texte(d.client, 40), { points: d.points, motif: d.motif, qui: q.equipier?.prenom || '' }); return m.fiche(b, texte(d.client, 40)); },
  importer: (m, q, d) => m.importer(maBoutique(m, q, d.boutique), d.lignes, { accord: d.accord === true }),
  etape: (m, q, d) => etat(m, m.etape(maBoutique(m, q, d.boutique), String(d.quoi))),
  annoncer: (m, q, d) => { const r = m.annoncer(maBoutique(m, q, d.boutique), { texte: d.texte, jours: d.jours }); return { boutique: etat(m, r.boutique), envoi: r.envoi }; },
  // ce qui partirait maintenant si tous ceux qui ont dit oui étaient prévenus, et combien le sont vraiment
  rappels: (m, q, d) => { const b = maBoutique(m, q, d.boutique), noms = new Map(m.clients(b).map((c) => [c.id, c.prenom || c.code])); return { prevenus: m.joints(b).length, rappels: m.rappels(b, { tous: true }).slice(0, 30).map((r) => ({ ...r, nom: noms.get(r.client) })) }; },
  'effacer-client': (m, q, d) => { const b = maBoutique(m, q, d.boutique); m.effacer(m.client(b, texte(d.client, 40))); return { ok: true }; },
  conseils: (m, q, d) => ({ conseils: m.conseils(maBoutique(m, q, d.boutique)) }),
  resultats: (m, q, d) => m.resultats(maBoutique(m, q, d.boutique), [7, 30, 90].includes(d.jours) ? d.jours : 30),
  voisins: (m, q, d) => ({ voisins: m.voisins(maBoutique(m, q, d.boutique)) }),
  'voisin-demander': (m, q, d) => ({ voisins: m.demander(maBoutique(m, q, d.boutique), String(d.slug || '').trim().toLowerCase()) }),
  // l'équipe : chacun a son lien, qui n'ouvre que le comptoir ; l'enlever coupe l'accès tout de suite
  equipe: (m, q, d) => ({ equipe: equipeDe(m, maBoutique(m, q, d.boutique)) }),
  'equipe-ajouter': (m, q, d) => { const b = maBoutique(m, q, d.boutique); if (m.d.compter('equipe', { boutique: b.id }) >= 20) refuser('trop'); m.d.poser('equipe', { id: m.id(), boutique: b.id, prenom: texte(d.prenom, 30) || refuser('prenom'), jeton: m.jeton(), cree_le: m.maintenant(), role: d.role === 'responsable' ? 'responsable' : 'vendeur' }); return { equipe: equipeDe(m, b) }; },
  'equipe-oter': (m, q, d) => { const b = maBoutique(m, q, d.boutique); m.d.oter('equipe', { id: texte(d.id, 40), boutique: b.id }); return { equipe: equipeDe(m, b) }; },
  'voisin-repondre': (m, q, d) => ({ voisins: m.repondre(maBoutique(m, q, d.boutique), texte(d.id, 40), d.oui === true) }),
};
// Un responsable tient le magasin à la place du patron : les clients et les chiffres, mais ni les réglages, ni l'équipe, ni l'abonnement.
const RESPONSABLE = ['clients', 'fiche', 'geste', 'ecrire', 'conseils', 'resultats', 'corriger'];
export const ACTIONS = { ...PUBLIQUES, ...CAISSE, ...PATRON };
// Un vendeur entre au comptoir, et nulle part ailleurs : la liste des clients et leurs numéros restent au patron.
export function traiter(moteur, qui, action, d = {}) { const f = Object.hasOwn(ACTIONS, action) ? ACTIONS[action] : refuser('action', {}, 404); if (qui?.equipier && Object.hasOwn(PATRON, action) && !(qui.equipier.role === 'responsable' && RESPONSABLE.includes(action))) refuser('entrer', {}, 403); return f(moteur, qui || {}, d && typeof d === 'object' && !Array.isArray(d) ? d : {}); }
