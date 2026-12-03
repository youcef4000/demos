// Noyau du cabinet — relevés bancaires et rapprochement (retours du client du 01/12/2026, workflow W10).
// « Saisie des opérations bancaires en rapprochement avec les factures d'achat, service, investissement déjà
// comptabilisées » ; « vérifier constamment les soldes débit et crédit ».
// Règles fixes, aucun agent : chaque ligne du relevé est rapprochée d'une facture restée ouverte (même montant,
// n° de chèque, nom du tiers, dates) ; sinon une règle propose le compte (frais bancaires, salaires, CNAS…) ;
// sinon compte d'attente. Toute écriture bancaire reste « proposée » jusqu'à la validation d'un collaborateur.
import { SCHEMAS_DEFAUT, schemasDuDossier, libelleCompte } from './scf.js';
import { totaux, tiersDe } from './pieces.js';
import { da, dateFr, joursEntre, nif } from './format.js';

export const REGLES_BANQUE_DEFAUT = [
  { motif: 'frais|commission|tenue de compte|cotisation carte|agios|ttc frais', compte: '627000', libelle: 'Frais bancaires', sens: 'debit' },
  { motif: 'salaire|paie|virement personnel', compte: '421000', libelle: 'Salaires nets', sens: 'debit' },
  { motif: 'cnas|securite sociale|sécurité sociale', compte: '431000', libelle: 'Cotisations CNAS', sens: 'debit' },
  { motif: 'casnos', compte: '431000', libelle: 'Cotisations CASNOS', sens: 'debit' },
  { motif: 'g50|recette des impots|recette des impôts|dgi|jibaya', compte: '445700', libelle: 'Paiement G50 (à ventiler : TVA, IRG, timbre)', sens: 'debit' },
  { motif: 'versement especes|versement espèces|depot especes|dépôt espèces', compte: '530000', libelle: 'Versement d’espèces de la caisse', sens: 'credit' },
  { motif: 'retrait', compte: '530000', libelle: 'Retrait d’espèces pour la caisse', sens: 'debit' },
];

const mots = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\b(sarl|eurl|spa|snc|ets|ste|societe)\b/g, ' ').split(/[^a-z0-9]+/).filter((m) => m.length > 2);

/**
 * Factures validées encore ouvertes (pas de règlement lettré) : celles qu'un relevé peut solder.
 * Renvoie [{ pieceId, numero, date, sens, tiers, nif, montant, refPaiement, compteTiers }].
 */
export function facturesOuvertes(pieces, ecritures) {
  const lettrees = new Set();
  for (const e of ecritures) if (e.lettrage && e.statut !== 'rejetee') lettrees.add(e.lettrage);
  const out = [];
  for (const p of pieces) {
    const f = p.fiche;
    if (!f || !['facture_achat', 'facture_vente'].includes(f.typeDoc)) continue;
    if (!['validee', 'comptabilisee'].includes(p.statut)) continue;
    if (lettrees.has(p.id)) continue;
    if (f.modePaiement === 'especes') continue;
    const t = totaux(f);
    out.push({ pieceId: p.id, numero: f.numero, date: f.date, sens: f.sens, tiers: tiersDe(f).nom || '', nif: tiersDe(f).nif || '', montant: t.ttc, refPaiement: f.refPaiement || '', immo: f.nature === 'immobilisation' });
  }
  return out;
}

/** Score d'un rapprochement mouvement ↔ facture (0 si impossible). */
function score(m, fac) {
  const sortie = m.debit > 0;
  if ((sortie && fac.sens !== 'achat') || (!sortie && fac.sens !== 'vente')) return 0;
  const montant = sortie ? m.debit : m.credit;
  if (montant !== fac.montant) return 0;
  let s = 50;
  const lib = `${m.libelle} ${m.reference || ''}`;
  if (fac.refPaiement && lib.replace(/\D/g, ' ').split(' ').includes(fac.refPaiement)) s += 40;
  const communs = mots(fac.tiers).filter((x) => mots(lib).includes(x));
  s += Math.min(30, communs.length * 15);
  if (fac.date && m.date) {
    const j = joursEntre(fac.date, m.date);
    if (j >= -5 && j <= 60) s += 10;
    else if (j < -5) s -= 30;
  }
  return s;
}

/**
 * Propositions de rapprochement pour chaque mouvement d'un relevé.
 * Renvoie [{ index, mouvement, type: 'facture'|'regle'|'attente', facture?, compte, libelle, confiance, raison, autres: [factures possibles] }].
 */
export function rapprocher({ mouvements, ouvertes, regles = REGLES_BANQUE_DEFAUT, schemas = SCHEMAS_DEFAUT, dossier }) {
  const s = schemasDuDossier(schemas, dossier);
  const prises = new Set();
  const out = [];
  mouvements.forEach((m, index) => {
    const candidats = ouvertes.filter((f) => !prises.has(f.pieceId)).map((f) => ({ f, sc: score(m, f) })).filter((x) => x.sc > 0).sort((a, b) => b.sc - a.sc);
    const sortie = m.debit > 0;
    if (candidats.length && (candidats.length === 1 || candidats[0].sc > candidats[1].sc)) {
      const f = candidats[0].f;
      prises.add(f.pieceId);
      const compte = f.sens === 'vente' ? s.tiers.client : f.immo ? s.tiers.fournisseurImmo : s.tiers.fournisseur;
      out.push({ index, mouvement: m, type: 'facture', facture: f, compte, libelle: `${f.tiers} — ${sortie ? 'règlement' : 'encaissement'} fact. ${f.numero}`, confiance: Math.min(1, candidats[0].sc / 100), raison: `Montant identique${f.refPaiement && candidats[0].sc >= 90 ? `, chèque n° ${f.refPaiement}` : ''}${candidats[0].sc >= 75 ? ', nom du tiers dans le libellé' : ''}.`, autres: candidats.slice(1).map((x) => x.f) });
      return;
    }
    const texte = `${m.libelle} ${m.reference || ''}`;
    const regle = regles.find((r) => (!r.sens || r.sens === (sortie ? 'debit' : 'credit')) && new RegExp(r.motif, 'i').test(texte));
    if (regle) {
      out.push({ index, mouvement: m, type: 'regle', compte: regle.compte, libelle: `${regle.libelle} — ${m.libelle}`.slice(0, 120), confiance: 0.8, raison: `Règle « ${regle.motif.split('|')[0]} ».`, autres: candidats.map((x) => x.f) });
      return;
    }
    out.push({ index, mouvement: m, type: 'attente', compte: s.tresorerie.attente || '471000', libelle: m.libelle.slice(0, 120), confiance: 0, raison: candidats.length ? `${candidats.length} factures du même montant : choisir laquelle.` : 'Aucune facture ni règle : compte d’attente, à classer.', autres: candidats.map((x) => x.f) });
  });
  return out;
}

/** Écriture du journal de banque pour une ligne rapprochée (proposée, à valider). */
export function ecritureBancaire(prop, { dossier, schemas = SCHEMAS_DEFAUT, releveId, periode }) {
  const s = schemasDuDossier(schemas, dossier);
  const m = prop.mouvement;
  const sortie = m.debit > 0;
  const montant = sortie ? m.debit : m.credit;
  const lib = (prop.libelle || m.libelle).slice(0, 120);
  const tiers = prop.facture ? { nom: prop.facture.tiers, nif: prop.facture.nif } : undefined;
  const contre = { compte: prop.compte, libelle: lib, detail: libelleCompte(prop.compte), ...(tiers ? { tiers } : {}) };
  const banque = { compte: s.tresorerie.banque, libelle: lib, detail: 'Banque' };
  const lignes = sortie ? [{ ...contre, debit: montant, credit: 0 }, { ...banque, debit: 0, credit: montant }] : [{ ...banque, debit: montant, credit: 0 }, { ...contre, debit: 0, credit: montant }];
  return {
    dossierId: dossier.id,
    periode: periode || m.date.slice(0, 7),
    journal: 'BQ',
    date: m.date,
    numeroPiece: m.reference || `RB-${m.date.replace(/-/g, '')}-${prop.index + 1}`,
    libelle: lib,
    lignes,
    source: prop.type === 'facture' ? 'rapprochement' : prop.type === 'regle' ? 'regle' : 'attente',
    releveId,
    ligneReleve: prop.index,
    ...(prop.facture ? { lettrage: prop.facture.pieceId, pieceId: prop.facture.pieceId, tiers } : {}),
  };
}

/** Contrôle des soldes du relevé : solde initial + crédits − débits = solde final. */
export function controleSoldes({ soldeInitial, soldeFinal, mouvements }) {
  const debits = mouvements.reduce((s, m) => s + (m.debit || 0), 0);
  const credits = mouvements.reduce((s, m) => s + (m.credit || 0), 0);
  const calcule = soldeInitial == null ? null : soldeInitial + credits - debits;
  return { debits, credits, soldeInitial, soldeFinal, calcule, ok: soldeFinal == null || calcule == null ? null : calcule === soldeFinal, ecart: soldeFinal == null || calcule == null ? null : calcule - soldeFinal };
}

/** Résumé lisible d'une proposition (écran et journal). */
export function resumeProposition(p) {
  const m = p.mouvement;
  return `${dateFr(m.date)} ${m.libelle} ${da(m.debit || m.credit)} → ${p.compte}${p.facture ? ` (fact. ${p.facture.numero})` : ''}`;
}

export { nif };
