// Un magasin d'exemple : des clients inventés, trois mois de passages, trois voisins inventés.
// Rien n'est écrit à la main : le vrai moteur rejoue les trois mois, jour après jour.
import { Depot } from './depot.js';
import { METIERS } from './metiers.js';
import { JOUR, H, MIN, Moteur } from './moteur.js';
import { PAYS } from './pays.js';
import { possibles } from './regles.js';

const PRENOMS = {
  dz: 'Amina Yacine Lina Sofiane Meriem Bilal Nour Karim Imane Walid Sara Mehdi Rania Amine Hanane Nabil Yasmine Farid Asma Riad Salima Hichem Kenza Omar Ines Adel Wafa Samir Lamia Nassim Dounia Tarek Houda Zaki Manel Fares Selma Anis Nesrine Djamel Ikram Lotfi Chahra Mounir Racha Younes Sabrina Redouane Feriel Khaled Malika Idir Tina Massinissa Dalia Ryad Loubna Hamza Siham Fouad Maya Rachid'.split(' '),
  eu: 'Camille Lucas Inès Thomas Sarah Hugo Léa Karim Julie Antoine Nadia Paul Emma Mathieu Chloé Yanis Manon Pierre Clara Mehdi Alice Romain Sofia Nicolas Laura Bruno Marion Samir Élodie Victor Aurélie Simon Fatou Julien Margot Olivier Zoé Rachid Pauline Maxime Agathe Théo Lucie Adrien Anaïs Louis Jeanne Vincent Amélie Gabriel Salomé Denis Céline Florian Eva Marc Lola Étienne Rose Bastien Nina Claire'.split(' '),
  us: 'Maria James Aisha Carlos Emily Marcus Sofia Daniel Tiana Kevin Grace Luis Hannah Andre Olivia Miguel Rachel Jordan Priya Tyler Naomi Victor Chloe Malik Jenna Diego Ashley Omar Leah Brandon Mei Anthony Kayla Samuel Rosa Ethan Imani Peter Julia Darnell Megan Rafael Zoe Isaac Bianca Logan Tara Hector Paige Elijah Nora Felix Dana Trevor Alma Cole Ruby Nathan Vera Wesley Joy Adam'.split(' '),
};
const VOISINS = {
  dz: [['patisserie', 'Pâtisserie Zohra', 'Rue des Frères, à côté de la pharmacie'], ['coiffure', 'Salon Rif', 'En face, au numéro 14'], ['jouets', 'Le Petit Monde', 'Au coin de la place'], ['cafe', 'Café du Port', 'Deux portes plus haut']],
  eu: [['patisserie', 'Le Fournil d’Ici', '12 rue du Marché'], ['coiffure', 'Atelier Nour', '27 rue du Marché'], ['jouets', 'Bille et Bois', '4 place de l’Église'], ['cafe', 'Café Lune', '19 rue du Marché']],
  us: [['patisserie', 'Corner Crumb Bakery', '214 Maple St'], ['coiffure', 'Fade & Co.', '220 Maple St'], ['jouets', 'Tin Robot Toys', '231 Maple St'], ['cafe', 'Second Cup Corner', '209 Maple St']],
};
// Des numéros qui n'appartiennent à personne : on n'écrit jamais à un inconnu depuis la démonstration.
const numero = (pays, n) => { const p = PAYS[pays]; if (p.indicatif === '1') return `12125550${String(100 + (n % 100)).padStart(3, '0')}`.slice(0, 11); if (pays === 'FR') return `3363998${String(1000 + n * 37).padStart(4, '0')}`; const l = p.longueurs[0]; return `${p.indicatif}5${String(1000 + n * 37).padStart(l - 1, '0')}`; };
export const estFictif = (tel) => /^(12125550|3363998|\d{2,3}50000|\d{2,3}5000)/.test(String(tel || ''));
// du hasard qui donne toujours la même chose
export const des = (graine) => () => { graine = (graine + 0x6d2b79f5) | 0; let x = Math.imul(graine ^ (graine >>> 15), 1 | graine); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const PANIER = { dz: [60000, 420000], eu: [900, 6200], us: [1200, 7800] };
const LIEU = { dz: { lat: 36.7694, lng: 3.0553 }, eu: { lat: 45.7676, lng: 4.8344 }, us: { lat: 41.8919, lng: -87.6278 } }; // un quartier, pas une adresse
const RYTHME = { cafe: 5, resto: 9, patisserie: 6, epicerie: 5, sport: 5, jeux: 8 };

export function semer({ nom, metier = 'cafe', pays = 'DZ', langue = 'fr', fuseau, theme, infos, maintenant = Date.now(), graine = 7 } = {}) {
  const r = des(graine), depot = new Depot(); let t = maintenant - 88 * JOUR;
  const m = new Moteur(depot, { maintenant: () => t, octets: (n) => Uint8Array.from({ length: n }, () => Math.floor(r() * 256)) }), zone = PAYS[pays]?.zone || 'dz', entre = (a, b) => a + r() * (b - a);
  const neuf = m.creer({ compte: 'demo', nom, metier, pays, langue, fuseau, theme }); depot.changer('boutiques', neuf.id, { plus_fin: maintenant + 24 * JOUR, infos: { ...neuf.infos, annuaire: true, lieu: LIEU[pays] || LIEU[zone], ...infos }, etapes: { affiche: t, puce: t, passer: t } });
  const equipe = { dz: ['Salim', 'Nawel'], eu: ['Jules', 'Maya'], us: ['Jake', 'Nia'] }[zone]; equipe.forEach((prenom, i) => depot.poser('equipe', { id: m.id(), boutique: neuf.id, prenom, jeton: m.jeton(), cree_le: t, role: i ? 'vendeur' : 'responsable' }));
  // un petit cadeau à portée de quelques visites, le beau tout au bout
  const g = neuf.regles, petit = g.mode === 'montant' ? Math.round(g.objectif * 0.4) : Math.max(3, Math.round(g.objectif / 2)); if (g.mode !== 'cagnotte' && petit < g.objectif && g.ami.merci) m.modifier(depot.un('boutiques', { id: neuf.id }), { regles: { servi: true, cadeaux: [{ cout: petit, cadeau: g.ami.merci }, { cout: g.objectif, cadeau: g.cadeau }] } });
  const b = depot.un('boutiques', { id: neuf.id });
  const amis = VOISINS[zone].filter(([x]) => x !== metier).slice(0, 3).map(([x, n, adresse], j) => { const w = m.creer({ compte: 'voisin', nom: n, metier: x, pays, langue, fuseau }); depot.changer('boutiques', w.id, { plus_fin: maintenant + 60 * JOUR, infos: { ...w.infos, adresse, annuaire: true, lieu: { lat: LIEU[zone].lat + 0.0006 * (j + 1), lng: LIEU[zone].lng - 0.0004 * (j + 1) } } }); return w; });
  t = maintenant - 70 * JOUR; m.demander(b, amis[0].slug); m.repondre(amis[0], m.voisins(amis[0])[0].id, true); t = maintenant - 52 * JOUR; m.demander(b, amis[1].slug); m.repondre(amis[1], m.voisins(amis[1])[0].id, true);

  // qui arrive quand, et à quel rythme il revient
  const noms = PRENOMS[zone], base = RYTHME[metier] || 14, evenements = [], [bas, haut] = PANIER[zone], creux = b.regles.calme, qui = [];
  const heureDe = (jour) => { const h = r() < 0.36 ? entre(9.2, 12.8) : entre(16.6, 20.6), x = new Date(jour); x.setHours(0, 0, 0, 0); const s = x.getTime() + h * H; const loc = m.heure(b, s); return creux.jours.includes(loc.jour) && r() < 0.62 ? s + (h < 13 ? 7.5 : -5) * H * (creux.de < 13 ? (h < 13 ? 1 : 0) : 0) : s; };
  for (let i = 0; i < noms.length; i++) {
    const jour = maintenant - (86 - 84 * (i / noms.length) ** 0.86) * JOUR, origine = i > 9 && i % 4 === 1 ? 'ami' : i > 14 && i % 5 === 3 ? 'voisin' : 'comptoir', fidele = r();
    const fois = fidele < 0.38 ? 1 : fidele < 0.56 ? 2 + Math.floor(r() * 2) : 99, pas = base * entre(0.6, 1.7); qui.push({ i, origine, prenom: noms[i], accord: r() < 0.84, id: null });
    let quand = heureDe(jour); for (let k = 0; k < fois && quand < maintenant - 5 * H; k++) { evenements.push({ t: quand, i, k }); quand = heureDe(quand + pas * entre(0.7, 1.4) * JOUR); }
  }
  // la matinée du jour : quelques passages tout frais
  for (const [minutes, i] of [[9, 57], [31, 12], [74, 40], [150, 22]]) evenements.push({ t: maintenant - minutes * MIN, i, k: 50 });
  evenements.sort((x, y) => x.t - y.t);
  for (const e of evenements) {
    const p = qui[e.i]; t = e.t;
    if (!p.id) {
      t -= 2 * MIN; const x = { prenom: p.prenom, tel: `+${numero(pays, p.i)}`, accord: p.accord, source: ['table', 'table', 'comptoir', 'puce', 'table', 'vitrine', 'comptoir', 'story'][Math.floor(r() * 8)], servi: r() < 0.7 ? equipe[r() < 0.6 ? 0 : 1] : null };
      if (r() < 0.55) { const d = new Date(maintenant + Math.floor(entre(-170, 180)) * JOUR); x.anniv = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
      if (p.i === 6) { const d = new Date(maintenant + 3 * JOUR); x.anniv = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; x.accord = true; }
      if (p.origine === 'ami') { const l = depot.tous('clients', { boutique: b.id }).filter((c) => c.passages > 1); if (l.length) x.a = l[Math.floor(r() * Math.min(l.length, 9))].invite; }
      if (p.origine === 'voisin') { const w = amis[Math.floor(p.i / 5) % 2], jeton = m.jeton(); depot.poser('envois', { id: m.id(), de: w.id, vers: b.id, client: `ex-${p.i}`, jeton, cree_le: t - 2 * JOUR, expire: t + 20 * JOUR, arrive: null, venu_le: null }); x.v = jeton; }
      p.id = m.inscrire(b, x).id; t = e.t;
    }
    const x = m.passer(b, p.id, { montant: Math.round(entre(bas, haut) / (zone === 'dz' ? 1000 : 50)) * (zone === 'dz' ? 1000 : 50), confirme: true, qui: r() < 0.6 ? equipe[0] : equipe[1] });
    // au menu, la plupart prennent le petit cadeau, d'autres attendent le grand
    const l = possibles(b.regles, x.client.points); if (l.length && r() < (l.length > 1 ? 0.8 : 0.3)) m.echanger(b, p.id, l.at(-1).cout);
    for (const g of m.cadeaux(x.client, t)) if (g.des_le <= t && g.sorte !== 'palier' ? r() < 0.8 : r() < 0.35) if (g.des_le <= t) m.remettre(b, g.id);
    // certains prennent le cadeau d'à côté
    const env = depot.tous('envois', { client: p.id, arrive: null }).find((y) => y.expire > t + H); if (env && r() < 0.05) { t += 2 * H; if (t < maintenant) { const w = depot.un('boutiques', { id: env.vers }), c = m.inscrire(w, { prenom: p.prenom, tel: `+${numero(pays, p.i)}`, v: env.jeton }); m.passer(w, c.id, { montant: bas }); } }
  }
  // quelques messages déjà partis, et ceux qui sont revenus
  t = maintenant - 16 * JOUR; let n = 0; for (const c of m.clients(b)) if (n < 7 && c.accord && c.passages && c.dernier_le < t - 8 * JOUR) { m.ecrire(b, c.id, 'reveil'); n++; if (n % 3 === 1) { t = maintenant - (12 - n) * JOUR; const x = m.passer(b, c.id, { montant: Math.round(haut / 2), confirme: true }); const g = m.cadeaux(x.client, t).find((y) => y.sorte === 'reveil'); if (g) m.remettre(b, g.id); t = maintenant - 16 * JOUR; } }
  // un troisième voisin attend une réponse
  t = maintenant - 5 * H; m.demander(amis[2], b.slug); t = maintenant - JOUR; m.annoncer(depot.un('boutiques', { id: b.id }), { texte: { fr: 'Dimanche, on ouvre jusqu’à minuit.', ar: 'يوم الأحد نبقى مفتوحين إلى منتصف الليل.', en: 'This Sunday we stay open until midnight.' }[langue] }); t = maintenant;
  return { depot, slug: b.slug, id: b.id };
}
