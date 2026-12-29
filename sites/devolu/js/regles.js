// Les règles du service, au même endroit pour le site, l'espace membre et le bureau.
// Tout ce qui se décide (critères, seuils, commission) se change ici et nulle part ailleurs. Testé : projets/devolu/test/.

/* ─── Tarif : propositions de départ, à valider par le fondateur ─── */
export const TARIF = {
  commission: 0.12, // part gardée sur le prix de vente
  minimum: 90, // commission minimale, en euros
  plafond: 2400, // commission maximale, en euros
  valeurMin: 500, // en dessous, la pièce n'est pas acceptée
  cotisation: 600, // par an, après l'année fondatrice offerte
  accord: 72, // heures données à l'acheteur après réception
  invitations: 3, // liens par membre et par an
  validite: 30, // jours pendant lesquels un code d'entrée fonctionne
  offreMin: 0.7, // une offre plus basse n'est pas transmise au vendeur
};

export function commission(prix) {
  const p = Math.max(0, Number(prix) || 0);
  if (!p) return { commission: 0, net: 0 };
  const c = Math.round(Math.min(TARIF.plafond, Math.max(TARIF.minimum, p * TARIF.commission)));
  return { commission: Math.min(c, p), net: Math.max(0, p - c) };
}

/** Montres, bijoux, orfèvrerie de plus de 10 000 € : contrôle d'identité renforcé
 *  (France, art. L. 561-2 11° du code monétaire et financier, depuis le 1er août 2026). */
export const vigilance = (piece) => ['montres', 'joaillerie', 'table'].includes(piece.categorie) && Number(piece.prix) > 10000;

/* ─── Les catégories : papiers attendus, photos demandées, mesures ─── */
// poids : ce que la pièce justificative apporte au dossier. `cle` : au moins un document clé est obligatoire pour vendre.
const D = {
  ticket: { nom: 'Ticket de caisse ou facture', aide: 'Boutique, date, montant. Votre nom et votre carte sont masqués.', poids: 30, cle: true },
  carte: { nom: 'Certificat ou carte d’authenticité', aide: 'La carte remise par la maison, recto et verso.', poids: 20, cle: true },
  serie: { nom: 'Numéro de série, poinçon ou date de fabrication', aide: 'Photo nette de la gravure ou de la frappe.', poids: 15 },
  boite: { nom: 'Boîte ou écrin d’origine', aide: 'Avec son étiquette si elle existe encore.', poids: 10 },
  housse: { nom: 'Housse, pochon et rubans', aide: 'Le dust bag, les rubans, le papier.', poids: 5 },
  entretien: { nom: 'Factures d’entretien ou de réparation', aide: 'Spa, cordonnerie, révision, retouche.', poids: 10 },
  cadenas: { nom: 'Cadenas, clés, clochette, bandoulière', aide: 'Tous les éléments livrés avec le sac.', poids: 10 },
  garantie: { nom: 'Carte de garantie datée et tamponnée', aide: 'Avec le numéro de la montre et le revendeur.', poids: 25, cle: true },
  livret: { nom: 'Livrets et mode d’emploi', aide: 'Les papiers fournis à l’achat.', poids: 5 },
  revision: { nom: 'Carnet de révision', aide: 'Date, horloger, pièces changées.', poids: 10 },
  maillons: { nom: 'Maillons retirés et boucle d’origine', aide: 'Ils comptent dans la valeur.', poids: 5 },
  gemmo: { nom: 'Rapport d’un laboratoire de gemmologie', aide: 'GIA, HRD, LFG, SSEF, Gübelin…', poids: 30, cle: true },
  estimation: { nom: 'Estimation ou attestation d’assurance', aide: 'D’un expert ou d’un commissaire-priseur.', poids: 10 },
  etiquettes: { nom: 'Étiquettes de composition et de taille', aide: 'Cousues dans la pièce, lisibles.', poids: 15 },
  etiquetteBoutique: { nom: 'Étiquette de boutique', aide: 'Encore attachée si la pièce n’a pas été portée.', poids: 10 },
  origine: { nom: 'Historique des propriétaires', aide: 'Catalogue de vente, courrier, photo ancienne.', poids: 20, cle: true },
  immat: { nom: 'Titre de propriété à votre nom', aide: 'Carte grise, acte de francisation ou équivalent.', poids: 30, cle: true },
  controle: { nom: 'Contrôle technique ou expertise', aide: 'De moins de six mois.', poids: 15 },
};

export const CATEGORIES = {
  sacs: { nom: 'Sacs', exemples: 'À main, pochettes, sacs du soir', docs: ['ticket', 'carte', 'serie', 'boite', 'housse', 'cadenas', 'entretien'], vues: ['Face', 'Dos', 'Dessous et angles', 'Intérieur', 'Fermoir', 'Numéro ou date'], mesures: 'Dimensions (cm)' },
  montres: { nom: 'Montres', exemples: 'Mécaniques, automatiques, à quartz', docs: ['ticket', 'garantie', 'serie', 'boite', 'livret', 'revision', 'maillons'], vues: ['Cadran', 'Fond', 'Profil et couronne', 'Boucle', 'Numéro de série', 'Au poignet'], mesures: 'Diamètre (mm)' },
  joaillerie: { nom: 'Bijoux', exemples: 'Bagues, colliers, bracelets, boucles', docs: ['ticket', 'gemmo', 'carte', 'serie', 'boite', 'estimation', 'entretien'], vues: ['Face', 'Profil', 'Poinçon', 'Serti de près', 'Portée', 'Écrin'], mesures: 'Tour de doigt, longueur ou poids' },
  vetements: { nom: 'Vêtements', exemples: 'Manteaux, vestes, robes, tailleurs', docs: ['ticket', 'etiquettes', 'etiquetteBoutique', 'housse', 'entretien', 'serie'], vues: ['Face', 'Dos', 'Étiquette', 'Doublure', 'Coutures', 'Détail'], mesures: 'Taille et mesures à plat' },
  chaussures: { nom: 'Chaussures', exemples: 'Escarpins, bottines, sandales, baskets', docs: ['ticket', 'boite', 'housse', 'serie', 'entretien', 'etiquetteBoutique'], vues: ['Paire de face', 'Profil', 'Semelles', 'Talons', 'Intérieur', 'Pointure'], mesures: 'Pointure' },
  accessoires: { nom: 'Accessoires', exemples: 'Foulards, ceintures, lunettes, cravates', docs: ['ticket', 'carte', 'boite', 'housse', 'serie', 'etiquettes'], vues: ['Vue générale', 'Détail', 'Marquage', 'Envers', 'Défauts', 'Boîte'], mesures: 'Taille ou dimensions' },
  bagages: { nom: 'Bagages', exemples: 'Valises, sacs de voyage, porte-documents', docs: ['ticket', 'serie', 'carte', 'cadenas', 'housse', 'entretien', 'origine'], vues: ['Fermé', 'Ouvert', 'Angles', 'Serrure', 'Marquage', 'Roues ou poignée'], mesures: 'Dimensions (cm)' },
  ecriture: { nom: 'Petits objets', exemples: 'Stylos, briquets, appareils photo', docs: ['ticket', 'garantie', 'serie', 'boite', 'livret', 'entretien'], vues: ['Vue générale', 'Plume ou mécanisme', 'Poinçon', 'Gravure', 'Défauts', 'Écrin'], mesures: 'Dimensions' },
  table: { nom: 'Arts de la table', exemples: 'Argenterie, porcelaine, cristal', docs: ['ticket', 'serie', 'carte', 'boite', 'origine', 'estimation'], vues: ['Ensemble', 'Poinçons', 'Dessous', 'Détail', 'Défauts', 'Coffret'], mesures: 'Nombre de pièces, dimensions, poids' },
  art: { nom: 'Mobilier et objets', exemples: 'Fauteuils, lampes, vases, tableaux', docs: ['ticket', 'carte', 'origine', 'estimation', 'serie', 'entretien'], vues: ['Vue générale', 'Signature', 'Dos ou dessous', 'Détail', 'Restaurations', 'En situation'], mesures: 'Dimensions (cm)' },
  automobiles: { nom: 'Automobiles', exemples: 'Voitures, motos, bateaux', docs: ['immat', 'controle', 'entretien', 'ticket', 'livret', 'serie'], vues: ['Trois quarts avant', 'Trois quarts arrière', 'Habitacle', 'Compteur', 'Moteur', 'Plaque constructeur'], mesures: 'Année et kilométrage ou heures' },
  autre: { nom: 'Autre', exemples: 'Instruments, jeux, objets de voyage', docs: ['ticket', 'carte', 'serie', 'boite', 'estimation', 'origine'], vues: ['Vue générale', 'Détail', 'Marquage', 'Envers', 'Défauts', 'Emballage'], mesures: 'Dimensions' },
};

export const documents = (categorie) => (CATEGORIES[categorie] || CATEGORIES.autre).docs.map((id) => ({ id, ...D[id] }));

export const ETATS = {
  neuf: { nom: 'Jamais porté', dit: 'Étiquettes ou protections encore en place.' },
  parfait: { nom: 'Comme neuf', dit: 'Porté une ou deux fois, sans trace visible.' },
  tresbon: { nom: 'Très bon état', dit: 'Traces légères, décrites et photographiées.' },
  patine: { nom: 'Bon état', dit: 'Usure visible, décrite et photographiée.' },
};

/** Indice de provenance, de 0 à 100 : la part du dossier qui est réunie. */
export function indiceProvenance(categorie, fournis = []) {
  const docs = documents(categorie);
  const total = docs.reduce((s, d) => s + d.poids, 0);
  const acquis = docs.filter((d) => fournis.includes(d.id)).reduce((s, d) => s + d.poids, 0);
  const indice = Math.round((acquis / total) * 100);
  const cle = docs.some((d) => d.cle && fournis.includes(d.id));
  return { indice, cle, manque: docs.filter((d) => !fournis.includes(d.id)), mention: indice >= 80 ? 'Dossier complet' : indice >= 50 ? 'Dossier solide' : cle ? 'Dossier incomplet' : 'Preuve d’achat manquante' };
}

/** Une pièce peut-elle être soumise à l'expertise ? Renvoie la liste de ce qui manque. */
export function manquePourSoumettre(p) {
  const m = [];
  if (!CATEGORIES[p.categorie]) m.push('La catégorie');
  if (!p.maison?.trim()) m.push('La maison');
  if (!p.titre?.trim()) m.push('Le nom de la pièce');
  if (!ETATS[p.etat]) m.push('L’état');
  if (!indiceProvenance(p.categorie, p.docs).cle) m.push('Une preuve d’achat ou un certificat');
  else if (p.fichiers && !documents(p.categorie).some((d) => d.cle && p.fichiers[d.id])) m.push('La photo de cette preuve');
  if ((p.photos?.length || 0) < 3) m.push('Trois photos au moins');
  if (!(Number(p.prix) >= TARIF.valeurMin)) m.push(`Un prix d’au moins ${TARIF.valeurMin} €`);
  return m;
}

/* ─── L'entrée : sur invitation seulement ─── */
// Il n'y a pas d'inscription libre. Deux portes : le code que le propriétaire crée pour une personne nommée, ou le lien d'un membre, que le propriétaire valide.

/** Les coordonnées d'une personne invitée sont-elles complètes ? Renvoie [champ, message], ou null si tout va bien. */
export function manqueCoordonnees({ prenom = '', nom = '', tel = '', courriel = '' } = {}) {
  if (!prenom.trim()) return ['prenom', 'Indiquez le prénom.'];
  if (!nom.trim()) return ['nom', 'Indiquez le nom.'];
  if (tel.replace(/\D/g, '').length < 8) return ['tel', 'Ce numéro de téléphone est incomplet.'];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(courriel.trim())) return ['courriel', 'Cette adresse électronique est incomplète.'];
  return null;
}
/** Où en est un code d'entrée : il sert une seule fois, à une seule personne, pendant un temps limité. */
export function etatCode(a, maintenant = Date.now()) {
  if (a.annule) return 'annule';
  if (a.servi) return 'servi';
  return maintenant - new Date(a.date) > TARIF.validite * 864e5 ? 'expire' : 'ouvert';
}
/** Ce qu'on montre d'une coordonnée à la personne qui tient le code : assez pour se reconnaître, pas assez pour l'apprendre. */
export const voile = (t) => (t.includes('@') ? t.replace(/^(.).*(@.*)$/, '$1•••$2') : `se termine par ${t.replace(/\D/g, '').slice(-2)}`);

/* ─── La sélection ─── */
// On ne demande jamais le revenu, le patrimoine, l'origine ni un relevé de compte : la décision repose sur le parrain, la pièce et un appel.
export const PORTES = [
  { id: 'majeur', nom: 'Majeur' },
  { id: 'identite', nom: 'Identité vérifiée' },
  { id: 'preuve', nom: 'Une preuve d’achat recevable' },
  { id: 'charte', nom: 'Charte signée' },
];

export const CRITERES = [
  { id: 'parrainage', nom: 'Parrainage', max: 30, dit: 'Qui répond de cette personne ?' },
  { id: 'piece', nom: 'Première pièce', max: 30, dit: 'Que propose-t-elle, avec quel dossier ?' },
  { id: 'entretien', nom: 'Entretien', max: 25, dit: 'Quinze minutes au téléphone ou en visio.' },
  { id: 'intention', nom: 'Intention', max: 15, dit: 'Que veut-elle acheter ou vendre ?' },
];

// La grille : mêmes questions pour tout le monde, notées de 0 à 5. La somme donne la note du critère.
export const GRILLES = {
  entretien: [
    { nom: 'Le récit', question: '« Comment cette pièce est-elle arrivée chez vous ? »', cinq: 'La date, le lieu et la maison collent au ticket, sans hésiter.' },
    { nom: 'Le soin', question: '« Comment l’avez-vous gardée ? »', cinq: 'Parle de l’entretien, et des défauts avant qu’on les demande.' },
    { nom: 'La négociation', question: '« On vous propose 80 % du prix. Que répondez-vous ? »', cinq: 'Répond vite et poliment, que ce soit oui ou non.' },
    { nom: 'Le désaccord', question: '« La pièce reçue n’est pas celle du dossier. Que faites-vous ? »', cinq: 'Passe par le bureau, garde son calme et ses preuves.' },
    { nom: 'La discrétion', question: '« Vous reconnaissez une pièce au poignet d’une amie. Et alors ? »', cinq: 'N’en parle à personne, sans avoir besoin qu’on explique pourquoi.' },
  ],
  intention: [
    { nom: 'L’apport', question: '« Que pensez-vous vendre ou acheter dans les trois mois ? »', cinq: 'Une pièce précise à vendre, ou une recherche précise.' },
    { nom: 'La durée', question: '« Et dans un an ? »', cinq: 'Vend et achète de temps en temps, sans stock à écouler.' },
    { nom: 'Le goût', question: '« Quelle pièce ne vendrez-vous jamais ? »', cinq: 'Sait dire ce qui lui plaît et pourquoi.' },
  ],
};
export const sommeGrille = (l) => (l || []).reduce((s, n) => s + (Number(n) || 0), 0);

/** Ce que le bureau vérifie avant de mettre une pièce en vente. */
export const CONTROLES = [
  'Le ticket ou le certificat correspond à la pièce : maison, modèle, date',
  'Le numéro de série ou le poinçon est lisible et cohérent avec l’année',
  'Les photos montrent les défauts déclarés, et aucun autre',
  'Aucun nom, téléphone ni numéro de carte n’apparaît',
  'La pièce n’est pas signalée volée',
  'Le prix se tient par rapport aux ventes récentes',
];

export const SEUILS = { admis: 70, entretien: 50 };

/** Ce que le dossier dit tout seul, avant toute note humaine. */
export function notesDepart(c) {
  const parrains = (c.parrains || []).filter((p) => p.confirme).length;
  return {
    parrainage: parrains >= 2 ? 30 : parrains === 1 ? 22 : 0,
    piece: Math.round((indiceProvenance(c.piece?.categorie, c.piece?.docs).indice / 100) * 30),
    entretien: 0,
    intention: 0,
  };
}

/** Avis du barème. Il conseille ; la décision reste celle d'une personne. */
export function avis(c) {
  const portes = PORTES.map((p) => ({ ...p, ok: Boolean(c.portes?.[p.id]) }));
  const base = notesDepart(c);
  const lignes = CRITERES.map((k) => {
    const brut = c.notes?.[k.id] ?? base[k.id];
    return { ...k, note: Math.max(0, Math.min(k.max, Math.round(Number(brut) || 0))) };
  });
  const total = lignes.reduce((s, l) => s + l.note, 0);
  const bloque = portes.filter((p) => !p.ok);
  let conseil = total >= SEUILS.admis ? 'admettre' : total >= SEUILS.entretien ? 'entretien' : 'attente';
  if (bloque.length && conseil === 'admettre') conseil = 'completer';
  return { total, lignes, portes, bloque, conseil };
}

export const CONSEILS = {
  admettre: { nom: 'À admettre', dit: 'Vérifications faites, barème atteint.' },
  completer: { nom: 'À compléter', dit: 'Il reste une vérification obligatoire.' },
  entretien: { nom: 'À appeler', dit: 'Un appel est nécessaire pour décider.' },
  attente: { nom: 'Liste d’attente', dit: 'Trop peu d’éléments pour l’instant.' },
};

/* ─── Le chemin d'une vente ─── */
export const ETAPES = [
  { id: 'reserve', nom: 'Réservée', dit: 'La pièce n’est plus visible dans le catalogue.' },
  { id: 'paiement', nom: 'Paiement reçu', dit: 'La somme est bloquée chez le prestataire de paiement jusqu’à l’accord de l’acheteur.' },
  { id: 'enlevement', nom: 'Enlevée', dit: 'Un coursier assuré est passé chez le vendeur.' },
  { id: 'expertise', nom: 'Contrôlée', dit: 'Un expert compare la pièce à sa fiche et signe son rapport.' },
  { id: 'livraison', nom: 'Livrée', dit: 'L’acheteur a 72 heures pour donner son accord ou signaler un écart.' },
  { id: 'versement', nom: 'Vendeur payé', dit: 'Le virement est parti.' },
];

export const euros = (n) => `${Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0€`;
