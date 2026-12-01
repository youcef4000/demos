// Noyau du cabinet — Système comptable financier (SCF, loi 07-11 du 25/11/2007).
// Plan de comptes à 6 chiffres (retour du client du 01/12/2026 : « toujours les comptes à 6 chiffres »).
// Tout est modifiable : Paramètres → Schémas comptables (cabinet) et fiche du dossier (comptes propres au dossier).

export const LONGUEUR_COMPTE = 6;

export const PLAN_COMPTES = {
  '205000': 'Logiciels informatiques et assimilés',
  '213000': 'Constructions',
  '215000': 'Installations techniques, matériel et outillage industriels',
  '218200': 'Matériel de transport',
  '218300': 'Matériel de bureau et matériel informatique',
  '218400': 'Mobilier',
  '401000': 'Fournisseurs de stocks et services',
  '404000': "Fournisseurs d'immobilisations",
  '411000': 'Clients',
  '421000': 'Personnel, rémunérations dues',
  '427000': 'Personnel, oppositions et autres retenues',
  '431000': 'Sécurité sociale (CNAS)',
  '442000': "État, impôts et taxes recouvrables sur des tiers (IRG salaires)",
  '445620': 'TVA déductible sur immobilisations',
  '445660': 'TVA déductible sur biens et services',
  '445700': 'TVA collectée',
  '447000': 'Autres impôts, taxes et versements assimilés (droit de timbre)',
  '471000': 'Opérations en attente de classement',
  '512000': 'Banque',
  '530000': 'Caisse',
  '600000': 'Achats de marchandises vendues',
  '601000': 'Matières premières',
  '602000': 'Autres approvisionnements',
  '604000': "Achats d'études et de prestations de services",
  '605000': 'Achats de matériels, équipements et travaux',
  '607000': 'Achats non stockés de matières et fournitures',
  '611000': 'Sous-traitance générale',
  '613000': 'Locations',
  '615000': 'Entretien, réparations et maintenance',
  '616000': "Primes d'assurances",
  '617000': 'Études et recherches',
  '618000': 'Documentation et divers',
  '621000': "Personnel extérieur à l'entreprise",
  '622000': "Rémunérations d'intermédiaires et honoraires",
  '623000': 'Publicité, publications, relations publiques',
  '624000': 'Transports de biens et transport collectif du personnel',
  '625000': 'Déplacements, missions et réceptions',
  '626000': 'Frais postaux et de télécommunications',
  '627000': 'Services bancaires et assimilés',
  '628000': 'Cotisations et divers',
  '631000': 'Rémunérations du personnel',
  '635000': 'Cotisations aux organismes sociaux',
  '645000': 'Autres impôts et taxes',
  '700000': 'Ventes de marchandises',
  '701000': 'Ventes de produits finis',
  '704000': 'Vente de travaux',
  '706000': 'Autres prestations de services',
};

/** Un compte valide : des chiffres uniquement, au moins 6 (01/12/2026). */
export function compteValide(c, longueur = LONGUEUR_COMPTE) {
  return new RegExp(`^\\d{${longueur},}$`).test(String(c ?? '').trim());
}

/** Natures d'opération citées dans le mémo 1 (prestation, revente en l'état, production, travaux) + immobilisation, frais. */
export const NATURES = {
  marchandises: 'Vente / achat de marchandises (négoce)',
  production: 'Production (produits finis, matières premières)',
  prestation: 'Prestation de services',
  travaux: 'Travaux',
  immobilisation: "Achat d'immobilisation",
  frais: 'Frais généraux (loyer, téléphone, banque, assurance…)',
};

/**
 * Catégorie d'un achat, demandée au collaborateur à la lecture de chaque facture (01/12/2026) :
 * achat (stocké : marchandises, matières), charge (service, frais) ou investissement (immobilisation).
 */
export const CATEGORIES = {
  achat: 'Achat (marchandises, matières premières)',
  charge: 'Charge (service, frais)',
  investissement: 'Investissement (immobilisation)',
};
export function categorieDeNature(nature) {
  if (nature === 'immobilisation') return 'investissement';
  if (nature === 'marchandises' || nature === 'production' || nature === 'travaux') return 'achat';
  if (nature === 'prestation' || nature === 'frais') return 'charge';
  return '';
}

/** Journaux cités dans le mémo 1 (01:48) : achats, ventes, caisse, « paie ou paiement » → banque et paie (hypothèse H4). */
export const JOURNAUX = {
  AC: 'Journal des achats',
  VT: 'Journal des ventes',
  BQ: 'Journal de banque',
  CA: 'Journal de caisse',
  PA: 'Journal de paie',
};

export const MODES_PAIEMENT = {
  especes: 'Espèces',
  cheque: 'Chèque',
  virement: 'Virement',
  carte: 'Carte CIB / Edahabia',
  a_terme: 'À terme (non réglée)',
};

/**
 * Schémas de comptabilisation par défaut (règles fixes, éditables dans l'admin ; un dossier peut avoir ses comptes).
 * achats[nature] = compte de charge au débit ; ventes[nature] = compte de produit au crédit.
 * immobilisations : mots-clés → compte de classe 2 ; motsCles : frais généraux → compte de charge.
 */
export const SCHEMAS_DEFAUT = {
  achats: {
    marchandises: '600000',
    production: '601000',
    prestation: '604000',
    travaux: '605000',
    // « frais » sans mot-clé reconnu et immobilisation sans mot-clé : l'agent imputation_scf propose, le collaborateur valide
  },
  ventes: {
    marchandises: '700000',
    production: '701000',
    prestation: '706000',
    travaux: '704000',
  },
  tiers: { fournisseur: '401000', fournisseurImmo: '404000', client: '411000' },
  tva: { deductible: '445660', deductibleImmo: '445620', collectee: '445700' },
  timbre: { achat: '645000', vente: '447000' },
  tresorerie: { banque: '512000', caisse: '530000', attente: '471000' },
  paie: { brut: '631000', patronal: '635000', cnas: '431000', irg: '442000', net: '421000', autres: '427000' },
  motsCles: [
    { motif: 'loyer|location', compte: '613000' },
    { motif: 'entretien|réparation|reparation|maintenance', compte: '615000' },
    { motif: 'assurance', compte: '616000' },
    { motif: 'honoraire|commission|avocat|notaire', compte: '622000' },
    { motif: 'transport|fret|livraison', compte: '624000' },
    { motif: 'téléphone|telephone|internet|fibre|adsl|forfait|poste', compte: '626000' },
    { motif: 'frais bancaires|agios|tenue de compte|commission bancaire', compte: '627000' },
    { motif: 'carburant|gasoil|gazole|essence|fourniture|papeterie|consommable', compte: '607000' },
  ],
  immobilisations: [
    { motif: 'véhicule|vehicule|camion|fourgon|voiture|semi-remorque|tracteur', compte: '218200' },
    { motif: 'ordinateur|portable|serveur|imprimante|photocopieur|informatique', compte: '218300' },
    { motif: 'mobilier|bureau en bois|armoire|chaise|table de réunion', compte: '218400' },
    { motif: 'logiciel|licence perpétuelle', compte: '205000' },
    { motif: 'machine|presse|ligne d.extraction|ligne de production|extrudeuse|broyeur|compresseur|groupe électrogène|équipement|installation et mise en service', compte: '215000' },
    { motif: 'construction|aménagement|gros œuvre|gros oeuvre|bâtiment|hangar|extension', compte: '213000' },
  ],
};

/** Comptes propres à un dossier (fiche du dossier) appliqués par-dessus les schémas du cabinet. */
export function schemasDuDossier(schemas, dossier) {
  const s = structuredClone(schemas || SCHEMAS_DEFAUT);
  const c = dossier?.comptes || {};
  if (c.client) s.tiers.client = c.client;
  if (c.fournisseur) s.tiers.fournisseur = c.fournisseur;
  if (c.tvaCollectee) s.tva.collectee = c.tvaCollectee;
  if (c.tvaDeductible) s.tva.deductible = c.tvaDeductible;
  if (c.banque) s.tresorerie.banque = c.banque;
  if (c.caisse) s.tresorerie.caisse = c.caisse;
  for (const [nature, compte] of Object.entries(c.ventes || {})) if (compte) s.ventes[nature] = compte;
  for (const [nature, compte] of Object.entries(c.achats || {})) if (compte) s.achats[nature] = compte;
  return s;
}

/** Tous les comptes d'un schéma (pour contrôler qu'ils ont 6 chiffres). */
export function comptesDuSchema(s) {
  const out = [];
  const parcourir = (o) => {
    for (const v of Object.values(o || {})) {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) v.forEach((x) => x?.compte && out.push(x.compte));
      else if (v && typeof v === 'object') parcourir(v);
    }
  };
  parcourir(s);
  return out;
}

export function libelleCompte(compte, plan = PLAN_COMPTES) {
  const c = String(compte || '');
  if (plan[c]) return plan[c];
  for (let n = c.length - 1; n >= 2; n--) {
    const parent = Object.keys(plan).find((k) => k.startsWith(c.slice(0, n)) && /^0*$/.test(k.slice(n)));
    if (parent) return plan[parent];
  }
  return 'Compte à préciser';
}

/** Journal de règlement selon le mode de paiement (règle fixe). null = facture à terme, pas de règlement. */
export function journalDeReglement(mode) {
  if (mode === 'especes') return 'CA';
  if (mode === 'cheque' || mode === 'virement' || mode === 'carte') return 'BQ';
  return null;
}

// ——— Règles de récupération de la TVA sur les achats (01/12/2026 : « en tenant compte des règles fiscales ») ———
// Chaque règle est un paramètre éditable ; « à confirmer » : vérifier le texte en vigueur (CTCA, loi de finances).
export const DEDUCTIBILITE_DEFAUT = [
  { id: 'nif-fournisseur', libelle: 'Facture sans NIF du fournisseur', type: 'nif_fournisseur', actif: true, verifie: false, note: 'Mention obligatoire pour ouvrir droit à déduction (à confirmer).' },
  { id: 'destinataire', libelle: "Facture qui n'est pas adressée au dossier (NIF du client différent)", type: 'destinataire', actif: true, verifie: true, note: 'Seule une facture établie au nom du dossier ouvre droit à déduction.' },
  { id: 'especes', libelle: 'Achat payé en espèces au-delà du seuil', type: 'especes', seuil: 100_000_00, actif: true, verifie: false, note: 'Seuil retenu : 100 000 DA TTC (à confirmer, voir loi de finances).' },
  { id: 'tourisme', libelle: "Véhicule de tourisme qui n'est pas un outil de production", type: 'mots_cles', motif: 'véhicule de tourisme|voiture particulière|véhicule particulier|berline|SUV', actif: true, verifie: false, note: "Exclusion du droit à déduction (à confirmer : véhicule outil principal d'activité)." },
  { id: 'reception', libelle: 'Frais de réception, restauration, hébergement', type: 'mots_cles', motif: 'réception|repas|restaurant|restauration|hôtel|hébergement|cadeau', actif: false, verifie: false, note: 'À activer si le cabinet applique cette exclusion.' },
];

/** Seuil de valeur unitaire au-delà duquel un bien durable est un investissement (paramètre, à confirmer). */
export const IMMOBILISATION_DEFAUT = { seuil: 30_000_00, note: 'Biens durables dont la valeur unitaire dépasse le seuil : à immobiliser (seuil à confirmer).' };

/** Format du libellé des écritures d'achat (01/12/2026 : nom du fournisseur et mode de paiement). */
export const LIBELLES_DEFAUT = { achat: '{fournisseur} — {mode}', vente: '{client} — fact. {numero}', memeLibelleSurToutesLesLignes: true };
