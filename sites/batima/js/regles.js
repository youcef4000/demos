/* Les règles de Batima : rubriques, prix, partage, contrôle d'un cours.
   Le site ET le serveur (projets/batima) lisent ce fichier : un seul endroit où les changer. */

export const RUBRIQUES = {
  artisanat: { nom: 'Artisanat', c: '#b9a7f5', e: '#0d0d12', ex: 'Couture, cuir, poterie, bois' },
  cuisine: { nom: 'Cuisine et pâtisserie', c: '#f58fac', e: '#0d0d12', ex: 'Pain, gâteaux, traiteur' },
  mecanique: { nom: 'Mécanique et réparation', c: '#6dbff6', e: '#0d0d12', ex: 'Auto, moto, téléphone' },
  energie: { nom: 'Électricité et solaire', c: '#ffc914', e: '#0d0d12', ex: 'Tableau, panneaux, climatisation' },
  image: { nom: 'Photo, vidéo et son', c: '#2450ff', e: '#ffffff', ex: 'Tournage, montage, podcast' },
  design: { nom: 'Dessin et 3D', c: '#d81b62', e: '#ffffff', ex: 'Illustration, logo, animation' },
  code: { nom: 'Informatique et données', c: '#0a8641', e: '#ffffff', ex: 'Sites, applications, tableurs' },
  ia: { nom: 'Intelligence artificielle', c: '#c4e538', e: '#0d0d12', ex: 'Assistants, agents, automatisation' },
  business: { nom: 'Business et marketing', c: '#ff8412', e: '#0d0d12', ex: 'Vendre, communiquer, gérer' },
  beaute: { nom: 'Coiffure et beauté', c: '#a4e0c3', e: '#0d0d12', ex: 'Barbier, maquillage, soins' },
  langues: { nom: 'Langues', c: '#de300f', e: '#ffffff', ex: 'Anglais, français, arabe' },
  soi: { nom: 'Développement personnel', c: '#1ab8b0', e: '#0d0d12', ex: 'Prise de parole, organisation' },
};
export const ORDRE = Object.keys(RUBRIQUES);
export const NIVEAUX = { debutant: 'Débutant', intermediaire: 'Intermédiaire', avance: 'Avancé' };
export const LANGUES = { fr: 'Français', dz: 'Darija', ar: 'Arabe', kab: 'Kabyle', en: 'Anglais', x: 'Sans paroles' };

/* Un seul abonnement, trois durées. Payé une fois, jamais renouvelé tout seul. */
export const ABOS = [
  { id: 'mois', nom: 'Un mois', court: 'mois', duree: 1, da: 1200, eur: 12 },
  { id: 'semestre', nom: 'Six mois', court: 'six mois', duree: 6, da: 5400, eur: 54 },
  { id: 'an', nom: 'Un an', court: 'an', duree: 12, da: 8400, eur: 84 },
];
export const abo = (id) => ABOS.find((a) => a.id === id);

/* Partage : TVA et frais de paiement d'abord, puis la moitié du reste aux formateurs. */
export const REGLES = { tva: 0.19, frais: 0.015, part: 0.5, parrain: 0.2, plafond: 2, seuilDa: 2000, seuilEur: 15 };
export function recu(prix) {
  const ht = prix / (1 + REGLES.tva), tva = prix - ht, frais = prix * REGLES.frais, net = ht - frais;
  return { prix, tva, frais, net, formateurs: net * REGLES.part, maison: net * (1 - REGLES.part) };
}
/* Une leçon compte au plus deux fois sa durée par personne et par mois : laisser tourner une vidéo ne rapporte rien. */
export const comptees = (secondes, duree) => Math.min(secondes, duree * REGLES.plafond);

export const lecons = (c) => (c.sections || []).flatMap((s) => s.lecons);
export const duree = (c) => lecons(c).reduce((s, l) => s + (l.duree || 0), 0);
export const slug = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'cours';

/* Ce qu'une vidéo doit être. Udemy demande la même chose : horizontal, 720 lignes, un son propre. */
export function verifierVideo(v) {
  const p = Math.min(v.l || 0, v.h || 0), r = [];
  r.push(p >= 720 ? { ok: true, texte: `Image nette (${v.l} × ${v.h})` } : p >= 480 ? { ok: false, texte: `Image un peu petite (${v.l} × ${v.h}). Filme en 1280 × 720 ou plus.` } : { ok: false, bloque: true, texte: `Image trop petite (${v.l} × ${v.h}) : elle serait floue. Il faut au moins 480 lignes.` });
  if (v.h > v.l) r.push({ ok: false, texte: 'Vidéo verticale. Tourne le téléphone à l’horizontale, on voit mieux les mains.' });
  if (v.son === 0) r.push({ ok: false, texte: 'Aucun son dans cette vidéo.' });
  else if (v.son != null) r.push(v.son < -34 ? { ok: false, texte: 'Son très faible. Rapproche le micro, à une main de ta bouche.' } : v.son > -9 ? { ok: false, texte: 'Son trop fort, il sature. Éloigne un peu le micro.' } : { ok: true, texte: 'Son bien réglé' });
  if (v.duree > 1200) r.push({ ok: false, texte: 'Plus de vingt minutes. Coupe en deux leçons, on te suivra mieux.' });
  return r;
}

/* Ce qu'il faut pour envoyer un cours en relecture. `bloque` empêche l'envoi, le reste est un conseil. */
export function verifierCours(c) {
  const l = lecons(c), v = l.filter((x) => x.video), t = duree(c), plein = (x, n) => String(x || '').trim().length >= n, acquis = (c.acquis || []).filter((x) => x.trim());
  const pt = (ok, bloque, texte, ou) => ({ ok, bloque: !ok && bloque, texte, ou });
  return [
    pt(plein(c.titre, 8), true, 'Un titre clair, huit caractères au moins', 'infos'),
    pt(plein(c.accroche, 20), true, 'Une phrase qui dit ce qu’on saura faire', 'infos'),
    pt(plein(c.description, 120), true, 'Une présentation de quelques lignes', 'infos'),
    pt(acquis.length >= 3, true, 'Au moins trois choses qu’on saura faire à la fin', 'infos'),
    pt(!!c.image, true, 'Une image de couverture', 'infos'),
    pt(v.length > 0, true, 'Au moins une leçon avec sa vidéo', 'programme'),
    pt(l.length > 0 && v.length === l.length, true, 'Une vidéo dans chaque leçon', 'programme'),
    pt(l.every((x) => plein(x.titre, 3)), true, 'Un titre pour chaque leçon', 'programme'),
    pt(l.some((x) => x.gratuit), true, 'Une leçon gratuite, pour donner envie', 'programme'),
    pt(v.length >= 5, false, 'Cinq leçons ou plus : on s’attache à un cours qui avance', 'programme'),
    pt(t >= 1800, false, 'Trente minutes de vidéo en tout, c’est la bonne taille', 'programme'),
    pt(v.length > 0 && v.every((x) => Math.min(x.l || 720, x.h || 720) >= 720), false, 'Toutes les vidéos en 720 lignes ou plus', 'programme'),
  ];
}
export const pretAEnvoyer = (c) => !verifierCours(c).some((x) => x.bloque);

/* La leçon où reprendre : la dernière commencée, sinon la première pas encore vue. */
export const prochaine = (c, p = {}) => { const l = lecons(c), r = l.filter((x) => p[x.id] && !p[x.id].fini).sort((a, b) => p[b.id].maj - p[a.id].maj)[0]; return r || l.find((x) => !p[x.id]?.fini) || l[0]; };

/* Durées et nombres, écrits comme on les dit. */
export const chrono = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
export const environ = (s) => { const m = Math.round((s || 0) / 60); return s < 60 ? `${Math.round(s || 0)} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`; };
export const nb = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u202f');
export const da = (n) => `${nb(n)}\u00a0DA`;
export const eur = (n) => `${(Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/\s/g, '\u202f')}\u00a0€`;
export const s = (n, mot, plur = `${mot}s`) => `${nb(n)} ${n >= 2 ? plur : mot}`;
