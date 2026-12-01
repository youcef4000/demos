// Noyau du cabinet — états comptables (retours du client du 01/12/2026, workflow W11) :
// grand livre des comptes, grand livre auxiliaire (fournisseurs, clients), balance générale, balance auxiliaire,
// balance âgée, et contrôle permanent de l'équilibre débit = crédit (« l'équilibre est une règle d'or »).
// Calculés sur les écritures VALIDÉES (et exportées) ; les écritures proposées sont comptées à part.
import { libelleCompte } from './scf.js';
import { joursEntre, nif } from './format.js';

const VALIDES = (e) => e.statut === 'validee' || e.statut === 'exportee';
const dansPeriode = (e, du, au) => (!du || e.date >= du) && (!au || e.date <= au);
const TIERS = { fournisseurs: /^40/, clients: /^41/ };

/** Lignes à plat : { date, journal, numeroPiece, libelle, compte, debit, credit, tiers, cle de lettrage, ecritureId }. */
function aplatir(ecritures, { du, au } = {}) {
  const out = [];
  for (const e of ecritures) {
    if (!VALIDES(e) || !dansPeriode(e, du, au)) continue;
    for (const l of e.lignes) out.push({ date: e.date, journal: e.journal, numeroPiece: e.numeroPiece, libelle: l.libelle || e.libelle, detail: l.detail || '', compte: String(l.compte), debit: l.debit || 0, credit: l.credit || 0, tiers: l.tiers || e.tiers || null, lettrage: l.lettrage || e.lettrage || e.pieceId || `e:${e.id}`, ecritureId: e.id, periode: e.periode });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.journal.localeCompare(b.journal));
}

/** Équilibre général : total débit = total crédit, par journal, et écritures déséquilibrées. */
export function equilibreGeneral(ecritures) {
  let debit = 0;
  let credit = 0;
  const parJournal = {};
  const desequilibrees = [];
  let proposees = 0;
  for (const e of ecritures) {
    if (e.statut === 'proposee') proposees++;
    const d = e.lignes.reduce((s, l) => s + (l.debit || 0), 0);
    const c = e.lignes.reduce((s, l) => s + (l.credit || 0), 0);
    if (d !== c) desequilibrees.push({ id: e.id, journal: e.journal, numeroPiece: e.numeroPiece, ecart: d - c });
    if (!VALIDES(e)) continue;
    debit += d;
    credit += c;
    const j = (parJournal[e.journal] ||= { debit: 0, credit: 0 });
    j.debit += d;
    j.credit += c;
  }
  return { debit, credit, ecart: debit - credit, ok: debit === credit && !desequilibrees.length, parJournal, desequilibrees, proposees };
}

/** Grand livre : les comptes demandés (préfixe), lignes datées et solde progressif. */
export function grandLivre(ecritures, { compte = '', du, au, plan } = {}) {
  const comptes = new Map();
  for (const l of aplatir(ecritures, { du, au })) {
    if (compte && !l.compte.startsWith(compte)) continue;
    if (!comptes.has(l.compte)) comptes.set(l.compte, { compte: l.compte, libelle: libelleCompte(l.compte, plan), lignes: [], debit: 0, credit: 0 });
    const c = comptes.get(l.compte);
    c.debit += l.debit;
    c.credit += l.credit;
    c.lignes.push({ ...l, solde: c.debit - c.credit });
  }
  return [...comptes.values()].sort((a, b) => a.compte.localeCompare(b.compte)).map((c) => ({ ...c, solde: c.debit - c.credit }));
}

/** Balance générale (par compte), totaux par classe et contrôle d'équilibre. */
export function balanceGenerale(ecritures, { du, au, plan } = {}) {
  const comptes = new Map();
  for (const l of aplatir(ecritures, { du, au })) {
    const c = comptes.get(l.compte) || { compte: l.compte, libelle: libelleCompte(l.compte, plan), debit: 0, credit: 0 };
    c.debit += l.debit;
    c.credit += l.credit;
    comptes.set(l.compte, c);
  }
  const lignes = [...comptes.values()].sort((a, b) => a.compte.localeCompare(b.compte)).map((c) => ({ ...c, soldeDebiteur: Math.max(0, c.debit - c.credit), soldeCrediteur: Math.max(0, c.credit - c.debit) }));
  const classes = {};
  for (const l of lignes) {
    const k = l.compte[0];
    const t = (classes[k] ||= { classe: k, debit: 0, credit: 0, soldeDebiteur: 0, soldeCrediteur: 0 });
    for (const x of ['debit', 'credit', 'soldeDebiteur', 'soldeCrediteur']) t[x] += l[x];
  }
  const total = lignes.reduce((s, l) => ({ debit: s.debit + l.debit, credit: s.credit + l.credit, soldeDebiteur: s.soldeDebiteur + l.soldeDebiteur, soldeCrediteur: s.soldeCrediteur + l.soldeCrediteur }), { debit: 0, credit: 0, soldeDebiteur: 0, soldeCrediteur: 0 });
  return { lignes, classes: Object.values(classes), total, equilibre: total.debit === total.credit && total.soldeDebiteur === total.soldeCrediteur };
}

const cleTiers = (t) => (t ? nif(t.nif) || String(t.nom || '').trim().toLowerCase() : '(sans tiers)');

/** Grand livre auxiliaire et balance auxiliaire des fournisseurs ou des clients. */
export function auxiliaire(ecritures, { type = 'fournisseurs', du, au } = {}) {
  const re = TIERS[type];
  const parTiers = new Map();
  for (const l of aplatir(ecritures, { du, au })) {
    if (!re.test(l.compte)) continue;
    const k = cleTiers(l.tiers);
    if (!parTiers.has(k)) parTiers.set(k, { cle: k, nom: l.tiers?.nom || 'Écritures récapitulatives (historique)', nif: l.tiers?.nif || '', lignes: [], debit: 0, credit: 0 });
    const t = parTiers.get(k);
    t.debit += l.debit;
    t.credit += l.credit;
    t.lignes.push({ ...l, solde: t.debit - t.credit });
  }
  // Lettrage : une facture est soldée quand ses lignes de tiers (facture + règlement) s'annulent
  const tiers = [...parTiers.values()].map((t) => {
    const parCle = new Map();
    for (const l of t.lignes) parCle.set(l.lettrage, (parCle.get(l.lettrage) || 0) + l.debit - l.credit);
    for (const l of t.lignes) l.lettre = parCle.get(l.lettrage) === 0;
    return { ...t, solde: t.debit - t.credit };
  });
  return tiers.sort((a, b) => a.nom.localeCompare(b.nom));
}

/**
 * Balance âgée : montants restant dus par tiers, rangés par ancienneté à la date donnée.
 * Tranches : non échu (délai), 0–30, 31–60, 61–90, plus de 90 jours après l'échéance.
 */
export function balanceAgee(ecritures, { type = 'clients', date, delai = 0 } = {}) {
  const TRANCHES = ['nonEchu', 'j30', 'j60', 'j90', 'plus90'];
  const lignes = [];
  for (const t of auxiliaire(ecritures, { type, au: date })) {
    const ouverts = new Map();
    for (const l of t.lignes) {
      const o = ouverts.get(l.lettrage) || { montant: 0, date: l.date, numero: l.numeroPiece };
      o.montant += type === 'clients' ? l.debit - l.credit : l.credit - l.debit;
      if (l.date < o.date) o.date = l.date;
      ouverts.set(l.lettrage, o);
    }
    const r = { nom: t.nom, nif: t.nif, total: 0, nonEchu: 0, j30: 0, j60: 0, j90: 0, plus90: 0, factures: [] };
    for (const o of ouverts.values()) {
      if (!o.montant) continue;
      const age = joursEntre(o.date, date) - delai;
      const k = age < 0 ? 'nonEchu' : age <= 30 ? 'j30' : age <= 60 ? 'j60' : age <= 90 ? 'j90' : 'plus90';
      r[k] += o.montant;
      r.total += o.montant;
      r.factures.push({ ...o, age: Math.max(0, age + delai), tranche: k });
    }
    if (r.total) lignes.push(r);
  }
  lignes.sort((a, b) => b.total - a.total);
  const total = Object.fromEntries(['total', ...TRANCHES].map((k) => [k, lignes.reduce((s, l) => s + l[k], 0)]));
  return { lignes, total, tranches: TRANCHES };
}
