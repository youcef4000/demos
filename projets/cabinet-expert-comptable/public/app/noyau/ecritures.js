// Noyau du cabinet — génération des écritures proposées à partir d'une fiche validée (workflow W4).
// « On propose un schéma de comptabilisation pour chaque journal » (mémo 1, 01:45). Chaque écriture reste « proposée »
// tant qu'un membre du cabinet ne l'a pas validée ; seules les écritures validées partent dans l'export PC Compta.
// Retours du client du 01/12/2026 :
//  - comptes à 6 chiffres, comptes propres au dossier ;
//  - vente : 411 au débit d'abord, puis 70x, puis 4457 ;
//  - libellé des achats : nom du fournisseur et mode de paiement s'il figure sur la facture ;
//  - TVA récupérée selon les règles fiscales (sinon ajoutée au coût) ;
//  - règlements par banque saisis depuis le relevé, en rapprochement avec les factures (banque.js).
import { SCHEMAS_DEFAUT, LIBELLES_DEFAUT, DEDUCTIBILITE_DEFAUT, journalDeReglement, libelleCompte, schemasDuDossier } from './scf.js';
import { tiersDe, totaux, deductibiliteTVA } from './pieces.js';
import { nif, remplir } from './format.js';

/**
 * Imputation d'une ligne de facture (règles fixes, dans l'ordre) :
 *   1. compte saisi à la main sur la ligne ;
 *   2. historique : même fournisseur (NIF) et même nature déjà validés → même compte ;
 *   3. investissement : mots-clés des immobilisations (véhicule → 218200, machine → 215000…) ;
 *   4. mots-clés des frais généraux (loyer, téléphone, assurance…) ;
 *   5. schéma par nature d'opération ;
 *   6. sinon : à proposer par l'agent « imputation_scf » (jugement), puis validation humaine.
 */
export function imputerLigne(ligne, fiche, { schemas = SCHEMAS_DEFAUT, historique = [] } = {}) {
  if (ligne.compte) return { compte: String(ligne.compte), source: ligne.sourceCompte || 'manuel', justification: ligne.justification || 'Compte choisi par le cabinet.' };
  const vente = fiche.sens === 'vente';
  const nature = ligne.nature || fiche.nature;
  if (!vente) {
    const n = nif(tiersDe(fiche).nif);
    const deja = n && historique.find((h) => h.nif === n && h.nature === nature && h.compte);
    if (deja) return { compte: deja.compte, source: 'historique', justification: `Même fournisseur déjà imputé en ${deja.compte}.` };
    const texte = `${ligne.libelle || ''} ${tiersDe(fiche).nom || ''}`.toLowerCase();
    if (nature === 'immobilisation') {
      for (const r of schemas.immobilisations || []) {
        if (new RegExp(r.motif, 'i').test(ligne.libelle || '')) return { compte: r.compte, source: 'regle', justification: `Investissement : « ${r.motif.split('|')[0]} ».` };
      }
    }
    if (nature === 'frais' || nature === 'prestation' || !nature) {
      for (const r of schemas.motsCles || []) {
        if (new RegExp(r.motif, 'i').test(texte)) return { compte: r.compte, source: 'regle', justification: `Mot-clé « ${r.motif.split('|')[0]} ».` };
      }
    }
  }
  const table = vente ? schemas.ventes : schemas.achats;
  if (nature && table?.[nature]) return { compte: table[nature], source: 'schema', justification: `Schéma « ${nature} ».` };
  return { compte: null, source: 'a_proposer', justification: 'Aucune règle : proposition de l’agent à demander.' };
}

const L = (compte, libelle, montant, extra = {}) => (montant >= 0 ? { compte, libelle, debit: montant, credit: 0, ...extra } : { compte, libelle, debit: 0, credit: -montant, ...extra });
const C = (compte, libelle, montant, extra) => L(compte, libelle, -montant, extra);

function regrouper(lignes) {
  const m = new Map();
  for (const l of lignes) {
    if (!l.debit && !l.credit) continue;
    const k = `${l.compte}|${l.debit ? 'D' : 'C'}|${l.libelle}|${l.detail || ''}`;
    const e = m.get(k);
    if (e) {
      e.debit += l.debit;
      e.credit += l.credit;
    } else m.set(k, { ...l });
  }
  return [...m.values()];
}

export function equilibre(lignes) {
  const d = lignes.reduce((s, l) => s + (l.debit || 0), 0);
  const c = lignes.reduce((s, l) => s + (l.credit || 0), 0);
  return { debit: d, credit: c, ecart: d - c, ok: d === c };
}

/** Mode de paiement tel qu'il figure sur la facture, pour le libellé (vide si la facture ne l'indique pas). */
export function modeLibelle(f) {
  switch (f.modePaiement) {
    case 'especes': return 'espèces';
    case 'cheque': return f.refPaiement ? `chèque n° ${f.refPaiement}` : 'chèque';
    case 'virement': return 'virement';
    case 'carte': return 'carte CIB';
    default: return '';
  }
}

/** Libellé de l'opération selon le format du cabinet (Paramètres → Libellés). */
export function libelleOperation(f, libelles = LIBELLES_DEFAUT) {
  const vente = f.sens === 'vente';
  const valeurs = { fournisseur: f.emetteur?.nom || 'Fournisseur', client: f.destinataire?.nom || 'Client', mode: modeLibelle(f), numero: f.numero || '', date: f.date || '' };
  const modele = (vente ? libelles.vente : libelles.achat) || '';
  const brut = remplir(modele, valeurs).replace(/\{(\w+)\}/g, (tout, cle) => valeurs[cle] ?? '');
  return brut.replace(/\{\{?\w+\}?\}/g, '').replace(/\s+[—–-]\s*$/, '').replace(/^\s*[—–-]\s+/, '').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/**
 * Écritures proposées pour une pièce. imputations = { indexLigne: { compte, source, justification } } déjà résolues.
 * options.reglementBanque : générer aussi le règlement bancaire (faux par défaut : il vient du relevé, voir banque.js).
 * Renvoie { ecritures: [...], manquantes: [index des lignes sans compte], tva: { deductible, motifs } }.
 */
export function genererEcritures(piece, dossier, { schemas = SCHEMAS_DEFAUT, historique = [], imputations = {}, libelles = LIBELLES_DEFAUT, deductibilite = DEDUCTIBILITE_DEFAUT, reglementBanque } = {}) {
  const f = piece.fiche;
  const s = schemasDuDossier(schemas, dossier);
  const base = { dossierId: piece.dossierId, pieceId: piece.id, periode: piece.periode, numeroPiece: f.numero || piece.id };
  const out = [];
  const manquantes = [];

  if (f.typeDoc === 'etat_paie') {
    const p = f.paie || {};
    const net = p.net ?? (p.brut || 0) - (p.cotisationsSalariales || 0) - (p.irg || 0);
    const autres = (p.brut || 0) - (p.cotisationsSalariales || 0) - (p.irg || 0) - net;
    const lib = `Paie ${f.libellePeriode || piece.periode}`;
    const lignes = [
      L(s.paie.brut, lib, p.brut || 0, { detail: 'Salaires bruts du mois' }),
      L(s.paie.patronal, lib, p.cotisationsPatronales || 0, { detail: 'Charges patronales CNAS' }),
      C(s.paie.cnas, lib, (p.cotisationsSalariales || 0) + (p.cotisationsPatronales || 0), { detail: 'CNAS (part salariale et patronale)' }),
      C(s.paie.irg, lib, p.irg || 0, { detail: 'IRG retenu sur salaires' }),
      ...(autres ? [C(s.paie.autres || '427000', lib, autres, { detail: 'Autres retenues sur salaires' })] : []),
      C(s.paie.net, lib, net, { detail: 'Salaires nets à payer' }),
    ];
    out.push({ ...base, journal: 'PA', date: f.date || `${piece.periode}-28`, libelle: lib, lignes: regrouper(lignes), source: 'regle' });
    return { ecritures: out, manquantes };
  }
  if (f.typeDoc === 'piece_caisse') {
    // Bon de caisse : dépense payée en espèces, sans TVA récupérable → charge au débit, caisse au crédit
    const lib = `${f.emetteur?.nom ? `${f.emetteur.nom} — ` : ''}bon de caisse ${f.numero || ''}`.trim();
    const lignes = [];
    let total = 0;
    (f.lignes || []).forEach((l, i) => {
      const imp = imputations[i] || imputerLigne(l, { ...f, sens: 'achat', nature: f.nature || 'frais' }, { schemas: s, historique });
      if (!imp.compte) return manquantes.push(i);
      lignes.push(L(imp.compte, lib, l.montantHT, { detail: l.libelle || libelleCompte(imp.compte) }));
      total += l.montantHT;
    });
    if (manquantes.length || !total) return { ecritures: [], manquantes };
    lignes.push(C(s.tresorerie.caisse, lib, total, { detail: 'Caisse' }));
    out.push({ ...base, journal: 'CA', date: f.date || `${piece.periode}-28`, libelle: lib, lignes: regrouper(lignes), source: 'regle' });
    return { ecritures: out, manquantes };
  }
  if (!['facture_achat', 'facture_vente', 'avoir'].includes(f.typeDoc)) return { ecritures: out, manquantes };

  const vente = f.sens === 'vente';
  const signe = f.typeDoc === 'avoir' ? -1 : 1;
  const t = totaux(f);
  const tiers = tiersDe(f);
  const nomTiers = tiers.nom || (vente ? 'Client' : 'Fournisseur');
  const libelle = libelleOperation(f, libelles);
  const meme = libelles.memeLibelleSurToutesLesLignes !== false;
  const lib = (detail) => (meme ? libelle : detail);
  const immo = !vente && f.nature === 'immobilisation';
  const compteTiers = vente ? s.tiers.client : immo ? s.tiers.fournisseurImmo : s.tiers.fournisseur;
  const tiersLigne = { tiers: { nom: nomTiers, nif: tiers.nif || '' } };
  const ded = vente ? { deductible: true, motifs: [] } : deductibiliteTVA(f, { dossier, regles: deductibilite });

  const lignesCharge = [];
  let sourceAgent = false;
  (f.lignes || []).forEach((l, i) => {
    const imp = imputations[i] || imputerLigne(l, f, { schemas: s, historique });
    if (!imp.compte) {
      manquantes.push(i);
      return;
    }
    if (imp.source === 'agent') sourceAgent = true;
    // TVA non récupérable : elle s'ajoute au coût de la ligne
    const tvaLigne = !vente && !ded.deductible ? Math.round((l.montantHT * Number(l.tauxTVA || 0)) / 100) : 0;
    const m = signe * (l.montantHT + tvaLigne);
    lignesCharge.push(vente ? C(imp.compte, lib(l.libelle), m, { detail: l.libelle || libelleCompte(imp.compte) }) : L(imp.compte, lib(l.libelle), m, { detail: l.libelle || libelleCompte(imp.compte) }));
  });
  if (manquantes.length) return { ecritures: [], manquantes, tva: ded };

  const lignesTVA = [];
  if (vente || ded.deductible) {
    for (const [taux, montant] of Object.entries(t.tvaParTaux)) {
      if (!montant) continue;
      const m = signe * montant;
      if (vente) lignesTVA.push(C(s.tva.collectee, lib(`TVA collectée ${taux} %`), m, { detail: `TVA collectée ${taux} %` }));
      else lignesTVA.push(L(immo ? s.tva.deductibleImmo : s.tva.deductible, lib(`TVA déductible ${taux} %`), m, { detail: `TVA déductible ${taux} %` }));
    }
  }
  const lignesTimbre = t.timbre ? [vente ? C(s.timbre.vente, lib('Droit de timbre'), signe * t.timbre, { detail: 'Droit de timbre' }) : L(s.timbre.achat, lib('Droit de timbre'), signe * t.timbre, { detail: 'Droit de timbre' })] : [];
  const ligneTiers = vente ? L(compteTiers, lib(nomTiers), signe * t.ttc, { detail: nomTiers, ...tiersLigne }) : C(compteTiers, lib(nomTiers), signe * t.ttc, { detail: nomTiers, ...tiersLigne });
  // Vente : 411 au débit d'abord, puis 70x, puis 4457 (01/12/2026) ; achat : charges, TVA, puis 401
  const lignes = vente ? [ligneTiers, ...lignesCharge, ...lignesTVA, ...lignesTimbre] : [...lignesCharge, ...lignesTVA, ...lignesTimbre, ligneTiers];

  out.push({ ...base, journal: vente ? 'VT' : 'AC', date: f.date, libelle, lignes: regrouper(lignes), source: sourceAgent ? 'agent' : 'regle', tiers: { nom: nomTiers, nif: tiers.nif || '' }, ...(ded.deductible ? {} : { tvaNonDeductible: ded.motifs }) });

  // Règlement : la caisse tout de suite (pas de relevé) ; la banque depuis le relevé, sauf réglage contraire du dossier
  const jr = journalDeReglement(f.modePaiement);
  const avecBanque = reglementBanque ?? dossier?.rapprochementBancaire === false;
  if (jr === 'CA' || (jr === 'BQ' && avecBanque)) {
    const tresor = jr === 'CA' ? s.tresorerie.caisse : s.tresorerie.banque;
    const m = signe * t.ttc;
    const libR = `${nomTiers} — ${vente ? 'encaissement' : 'règlement'} ${modeLibelle(f)}`.trim();
    const reg = vente ? [L(tresor, libR, m, { detail: jr === 'CA' ? 'Caisse' : 'Banque' }), C(compteTiers, libR, m, { detail: nomTiers, ...tiersLigne })] : [L(compteTiers, libR, m, { detail: nomTiers, ...tiersLigne }), C(tresor, libR, m, { detail: jr === 'CA' ? 'Caisse' : 'Banque' })];
    out.push({ ...base, journal: jr, date: f.datePaiement || f.date, libelle: libR, lignes: reg, source: 'regle', tiers: { nom: nomTiers, nif: tiers.nif || '' }, lettrage: piece.id });
  }
  return { ecritures: out, manquantes, tva: ded };
}

/** Historique d'imputation (fournisseur → compte) tiré des écritures validées d'un dossier. */
export function historiqueImputations(pieces, ecritures) {
  const parPiece = new Map(pieces.map((p) => [p.id, p]));
  const h = [];
  for (const e of ecritures) {
    if (e.statut !== 'validee' && e.statut !== 'exportee') continue;
    if (e.journal !== 'AC') continue;
    const p = parPiece.get(e.pieceId);
    if (!p?.fiche) continue;
    const charge = e.lignes.find((l) => /^[26]/.test(l.compte) && l.debit);
    if (charge) h.push({ nif: nif(p.fiche.emetteur?.nif), nature: p.fiche.nature, compte: charge.compte });
  }
  return h;
}
