// Noyau du cabinet — règles fixes sur les pièces (factures, avoirs, états de paie…).
// Ces règles ne demandent aucun jugement : elles tournent sans agent IA (03_architecture.md, workflows W1 à W3).
//   W1  achat ou vente : la facture émise par le client du cabinet est une vente, sinon c'est un achat ;
//   W2  contrôles : totaux, NIF, taux, dates, informations du dossier sur la facture du fournisseur, doublon ;
//   W3  journal de règlement selon le mode de paiement (espèces → caisse ; chèque, virement → banque, par le relevé) ;
//   catégorie d'achat (achat, charge, investissement) et récupération de la TVA (retours du client du 01/12/2026).
import { nif, dateFr, periodeFr, periodeDe, da, joursEntre } from './format.js';
import { journalDeReglement, categorieDeNature, compteValide, SCHEMAS_DEFAUT, DEDUCTIBILITE_DEFAUT, IMMOBILISATION_DEFAUT } from './scf.js';

export const TYPES_PIECE = {
  facture_achat: "Facture d'achat",
  facture_vente: 'Facture de vente',
  avoir: 'Avoir',
  etat_paie: 'État de paie (récapitulatif du mois)',
  releve_bancaire: 'Relevé bancaire',
  piece_caisse: 'Pièce de caisse',
  autre: 'Autre document',
};

export const STATUTS_PIECE = {
  recue: 'Reçue',
  en_lecture: 'Lecture en cours',
  a_valider: 'À valider',
  validee: 'Validée',
  comptabilisee: 'Comptabilisée',
  rejetee: 'Rejetée',
};

export const TAUX_TVA = [19, 9, 0];
const TOLERANCE = 100; // 1 DA : écart d'arrondi accepté entre les totaux imprimés et recalculés
const FACTURES = ['facture_achat', 'facture_vente', 'avoir'];

/** W1 — sens de la facture d'après le NIF de l'émetteur. */
export function sensFacture(fiche, dossier) {
  const nifDossier = nif(dossier?.nif);
  if (nifDossier && nif(fiche?.emetteur?.nif) === nifDossier) return 'vente';
  if (nifDossier && nif(fiche?.destinataire?.nif) === nifDossier) return 'achat';
  if (fiche?.typeDoc === 'facture_vente') return 'vente';
  if (fiche?.typeDoc === 'facture_achat') return 'achat';
  return fiche?.sens || 'achat';
}

/** Tiers (le fournisseur pour un achat, le client pour une vente). */
export function tiersDe(fiche) {
  return fiche.sens === 'vente' ? fiche.destinataire || {} : fiche.emetteur || {};
}

/** Totaux recalculés depuis les lignes (centimes). */
export function totaux(fiche) {
  const parTaux = {};
  let ht = 0;
  for (const l of fiche.lignes || []) {
    const m = Math.round(Number(l.montantHT) || 0);
    ht += m;
    const t = Number(l.tauxTVA ?? 19);
    parTaux[t] = (parTaux[t] || 0) + m;
  }
  const tvaParTaux = {};
  let tva = 0;
  for (const [t, base] of Object.entries(parTaux)) {
    const v = Math.round((base * Number(t)) / 100);
    tvaParTaux[t] = v;
    tva += v;
  }
  const timbre = Math.round(Number(fiche.timbre) || 0);
  return { ht, tva, timbre, ttc: ht + tva + timbre, baseParTaux: parTaux, tvaParTaux };
}

const simple = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(sarl|eurl|spa|snc|ei|ets|etablissements?)\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ——— Catégorie de l'achat : achat, charge ou investissement ———

/**
 * Propose la catégorie d'une facture d'achat (règle fixe d'abord) : un bien durable (machine, véhicule, matériel,
 * gros travaux) dont la valeur unitaire dépasse le seuil est un investissement ; sinon la nature décide.
 * Renvoie { categorie, raison }.
 */
export function proposerCategorie(fiche, { schemas = SCHEMAS_DEFAUT, immobilisation = IMMOBILISATION_DEFAUT } = {}) {
  if (fiche.sens === 'vente' || !FACTURES.includes(fiche.typeDoc)) return { categorie: '', raison: '' };
  const seuil = Number(immobilisation?.seuil ?? IMMOBILISATION_DEFAUT.seuil);
  for (const l of fiche.lignes || []) {
    const texte = `${l.libelle || ''}`.toLowerCase();
    const regle = (schemas.immobilisations || []).find((r) => new RegExp(r.motif, 'i').test(texte));
    if (!regle) continue;
    const unitaire = l.quantite > 1 ? Math.round(l.montantHT / l.quantite) : l.montantHT;
    if (unitaire > seuil) return { categorie: 'investissement', raison: `« ${l.libelle} » : bien durable de ${da(unitaire)} l'unité (au-delà de ${da(seuil)}).` };
  }
  const c = categorieDeNature(fiche.nature);
  const raisons = { achat: 'Biens achetés pour être revendus ou transformés.', charge: 'Service ou frais consommé dans le mois.', investissement: 'Bien durable utilisé plusieurs exercices.' };
  return { categorie: c, raison: c ? raisons[c] : '' };
}

/** Applique la catégorie choisie par le collaborateur à la nature de la facture (qui décide du compte). */
export function appliquerCategorie(fiche, categorie, dossier) {
  const f = { ...fiche, categorie };
  if (categorie === 'investissement') f.nature = 'immobilisation';
  else if (categorie === 'achat' && !['marchandises', 'production', 'travaux'].includes(f.nature)) f.nature = ['marchandises', 'production', 'travaux'].includes(dossier?.nature) ? dossier.nature : 'marchandises';
  else if (categorie === 'charge' && !['prestation', 'frais'].includes(f.nature)) f.nature = 'frais';
  return f;
}

// ——— Récupération de la TVA ———

/** TVA récupérable d'un achat selon les règles du cabinet. Renvoie { deductible, motifs: [libellé de chaque règle] }. */
export function deductibiliteTVA(fiche, { dossier, regles = DEDUCTIBILITE_DEFAUT } = {}) {
  if (fiche.sens === 'vente' || !FACTURES.includes(fiche.typeDoc)) return { deductible: true, motifs: [] };
  const motifs = [];
  const t = totaux(fiche);
  if (!t.tva) return { deductible: true, motifs: [] };
  const texte = `${(fiche.lignes || []).map((l) => l.libelle).join(' ')} ${fiche.emetteur?.nom || ''}`;
  for (const r of regles || []) {
    if (!r.actif) continue;
    if (r.type === 'nif_fournisseur' && !nif(fiche.emetteur?.nif)) motifs.push(r.libelle);
    if (r.type === 'destinataire' && dossier && nif(fiche.destinataire?.nif) && nif(fiche.destinataire.nif) !== nif(dossier.nif)) motifs.push(r.libelle);
    if (r.type === 'especes' && fiche.modePaiement === 'especes' && t.ttc > Number(r.seuil || 0)) motifs.push(`${r.libelle} (${da(r.seuil)})`);
    if (r.type === 'mots_cles' && r.motif && new RegExp(r.motif, 'i').test(texte)) motifs.push(r.libelle);
  }
  const auto = motifs.length === 0;
  // Choix explicite du cabinet sur la fiche (case « TVA récupérable »)
  if (fiche.tvaDeductible === true || fiche.tvaDeductible === false) return { deductible: fiche.tvaDeductible, motifs, force: fiche.tvaDeductible !== auto };
  return { deductible: auto, motifs };
}

/**
 * W2 — contrôles. Renvoie une liste [{ niveau: 'erreur'|'alerte', code, message }].
 * Une erreur bloque la validation ; une alerte se lit et se confirme.
 */
export function controler(fiche, { dossier, periode, autresPieces = [], aujourdhui = null, regles = DEDUCTIBILITE_DEFAUT } = {}) {
  const r = [];
  const ajout = (niveau, code, message) => r.push({ niveau, code, message });
  const type = fiche.typeDoc;

  if (type === 'etat_paie') {
    const p = fiche.paie || {};
    if (!p.brut) ajout('erreur', 'paie_brut', 'Masse salariale brute manquante.');
    const net = (p.brut || 0) - (p.cotisationsSalariales || 0) - (p.irg || 0);
    if (p.net != null && Math.abs(net - p.net) > TOLERANCE) ajout('alerte', 'paie_net', `Net à payer recalculé ${da(net)} ≠ net lu ${da(p.net)} (retenues autres que CNAS et IRG ?).`);
    if (p.brut && p.cotisationsSalariales != null && Math.abs(p.cotisationsSalariales - Math.round(p.brut * 0.09)) > Math.max(TOLERANCE, p.brut * 0.02)) {
      ajout('alerte', 'paie_cnas', 'Cotisation salariale CNAS éloignée de 9 % du brut : vérifier l’assiette (primes non cotisables ?).');
    }
    return r;
  }
  if (fiche.date && aujourdhui && fiche.date > aujourdhui) ajout('erreur', 'date_future', `Date du ${dateFr(fiche.date)} postérieure à aujourd'hui : vérifier la date.`);
  if (!FACTURES.includes(type)) return r;

  const t = totaux(fiche);
  if (!fiche.numero) ajout('erreur', 'numero', 'Numéro de facture manquant.');
  if (!fiche.date) ajout('erreur', 'date', 'Date de facture manquante.');
  if (!(fiche.lignes || []).length) ajout('erreur', 'lignes', 'Aucune ligne de facture.');
  for (const l of fiche.lignes || []) {
    if (!TAUX_TVA.includes(Number(l.tauxTVA))) ajout('erreur', 'taux', `Taux de TVA ${l.tauxTVA} % inconnu (taux en vigueur : 19 %, 9 %, exonéré).`);
    if (l.compte && !compteValide(l.compte)) ajout('erreur', 'compte', `Compte « ${l.compte} » : 6 chiffres au moins.`);
  }
  if (fiche.totalHT != null && Math.abs(fiche.totalHT - t.ht) > TOLERANCE) ajout('erreur', 'ht', `Total HT imprimé ${da(fiche.totalHT)} ≠ somme des lignes ${da(t.ht)}.`);
  if (fiche.totalTVA != null && Math.abs(fiche.totalTVA - t.tva) > TOLERANCE * 2) ajout('erreur', 'tva', `TVA imprimée ${da(fiche.totalTVA)} ≠ TVA recalculée ${da(t.tva)}.`);
  if (fiche.totalTTC != null && Math.abs(fiche.totalTTC - t.ttc) > TOLERANCE * 2) ajout('erreur', 'ttc', `TTC imprimé ${da(fiche.totalTTC)} ≠ HT + TVA + timbre ${da(t.ttc)}.`);

  const tiers = tiersDe(fiche);
  if (!tiers.nom) ajout('erreur', 'tiers', fiche.sens === 'vente' ? 'Client non identifié.' : 'Fournisseur non identifié.');
  const n = nif(tiers.nif);
  if (!n) ajout('alerte', 'nif', `NIF du ${fiche.sens === 'vente' ? 'client' : 'fournisseur'} absent : mention obligatoire sur une facture entre professionnels.`);
  else if (n.length !== 15 && n.length !== 20) ajout('alerte', 'nif_format', `NIF « ${tiers.nif} » : ${n.length} chiffres (15 ou 20 attendus).`);

  // Dates (01/12/2026 : « vérifier la date »)
  if (periode && fiche.date && periodeDe(fiche.date) !== periode) ajout('alerte', 'periode', `Facture du ${dateFr(fiche.date)} rangée en ${periodeFr(periode)}.`);
  if (fiche.date && aujourdhui && fiche.date <= aujourdhui && joursEntre(fiche.date, aujourdhui) > 365) ajout('alerte', 'date_ancienne', `Facture de plus d'un an (${dateFr(fiche.date)}) : vérifier la date et le droit à déduction.`);
  if (fiche.datePaiement && fiche.date && fiche.datePaiement < fiche.date) ajout('alerte', 'date_paiement', `Règlement du ${dateFr(fiche.datePaiement)} antérieur à la facture.`);

  // Informations du dossier sur la facture du fournisseur (01/12/2026 : « vérifier nos informations »)
  if (dossier && fiche.sens === 'achat') {
    const d = fiche.destinataire || {};
    const nd = nif(d.nif);
    if (!nd) ajout('alerte', 'dest_nif', `Notre NIF n'apparaît pas sur la facture du fournisseur.`);
    else if (nd !== nif(dossier.nif)) ajout('alerte', 'dest_nif_faux', `NIF du client sur la facture (${d.nif}) ≠ NIF du dossier (${dossier.nif}) : facture à faire corriger par le fournisseur.`);
    if (d.nom && simple(d.nom) && simple(dossier.raisonSociale) && !simple(dossier.raisonSociale).includes(simple(d.nom)) && !simple(d.nom).includes(simple(dossier.raisonSociale))) ajout('alerte', 'dest_nom', `Raison sociale sur la facture « ${d.nom} » ≠ « ${dossier.raisonSociale} ».`);
    for (const [k, lib] of [['rc', 'RC'], ['ai', "article d'imposition"], ['nis', 'NIS']]) {
      if (d[k] && dossier[k] && d[k].replace(/\W/g, '') !== String(dossier[k]).replace(/\W/g, '')) ajout('alerte', `dest_${k}`, `${lib} sur la facture (${d[k]}) ≠ ${lib} du dossier (${dossier[k]}).`);
    }
  }

  if (fiche.modePaiement === 'especes' && !t.timbre && fiche.sens === 'vente') ajout('alerte', 'timbre', 'Vente réglée en espèces sans droit de timbre : vérifier le barème applicable.');
  if (fiche.modePaiement !== 'especes' && t.timbre) ajout('alerte', 'timbre_mode', 'Droit de timbre présent alors que le règlement n’est pas en espèces.');
  if (!fiche.modePaiement) ajout('alerte', 'mode', 'Mode de paiement non indiqué : la facture sera traitée « à terme ».');
  if (!fiche.nature) ajout('erreur', 'nature', "Nature de l'opération à préciser (marchandises, production, prestation, travaux…).");
  if (fiche.sens === 'achat' && type !== 'avoir' && !fiche.categorie) ajout('erreur', 'categorie', 'Choisir : achat, charge ou investissement.');

  const ded = deductibiliteTVA(fiche, { dossier, regles });
  if (fiche.sens === 'achat' && !ded.deductible && t.tva) ajout('alerte', 'tva_non_deductible', `TVA de ${da(t.tva)} non récupérable${ded.motifs.length ? ` : ${ded.motifs.join(' ; ')}` : ' (choix du cabinet)'}. Elle s'ajoute au coût.`);

  const doublon = autresPieces.find((p) => p.id !== fiche.pieceId && p.statut !== 'rejetee' && p.fiche && p.fiche.numero && p.fiche.numero === fiche.numero && nif(tiersDe(p.fiche).nif) === n && n);
  if (doublon) ajout('erreur', 'doublon', `Même numéro et même ${fiche.sens === 'vente' ? 'client' : 'fournisseur'} qu'une pièce déjà reçue : doublon probable.`);
  if (dossier && fiche.sens === 'vente' && nif(fiche.emetteur?.nif) && nif(fiche.emetteur.nif) !== nif(dossier.nif)) ajout('alerte', 'emetteur', "Facture de vente dont l'émetteur n'est pas le client du cabinet.");
  return r;
}

export function bloquante(controles) {
  return controles.some((c) => c.niveau === 'erreur');
}

/** W3 — journal de règlement de la facture. */
export function journalReglement(fiche) {
  return journalDeReglement(fiche.modePaiement);
}

/**
 * Prépare une fiche à partir de la lecture de l'agent : sens (W1), montants en entiers, catégorie proposée.
 * Ne modifie pas l'entrée.
 */
export function normaliserFiche(lecture, dossier, options = {}) {
  const f = structuredClone(lecture || {});
  f.lignes = (f.lignes || []).map((l) => ({ ...l, montantHT: Math.round(Number(l.montantHT) || 0), tauxTVA: Number(l.tauxTVA ?? 19) }));
  if (FACTURES.includes(f.typeDoc)) {
    f.sens = sensFacture(f, dossier);
    if (f.typeDoc !== 'avoir') f.typeDoc = f.sens === 'vente' ? 'facture_vente' : 'facture_achat';
    if (f.sens === 'achat') {
      const p = proposerCategorie(f, options);
      f.categorieProposee = p.categorie;
      f.raisonCategorie = p.raison;
    }
  }
  return f;
}
