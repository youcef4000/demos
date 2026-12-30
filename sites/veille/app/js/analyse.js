// Comprendre ce que l'utilisateur écrit ou importe : phrase libre, SMS / e-mail collé, relevé bancaire CSV.
// Tout se passe dans le navigateur : rien n'est envoyé.

import { SERVICES } from './catalogue.js';
import { aujourdhui, plusJours, plusMois, iso, versDate, ecart, normaliser, lireMontant, avancer } from './outils.js';

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const MOIS_COURTS = ['janv', 'fevr', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'];
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const DEVISES_MOTS = [
  [/€|\beur(?:os?)?\b/, 'EUR'],
  [/\$|\busd\b|\bdollars?\b/, 'USD'],
  [/£|\bgbp\b|\blivres?\b/, 'GBP'],
  [/\bchf\b|francs? suisses?/, 'CHF'],
  [/\bcad\b/, 'CAD'],
  [/\bdzd\b|\bda\b|\bdinars?\b/, 'DZD'],
  [/\bmad\b|\bdh\b|\bdirhams?\b/, 'MAD'],
  [/\btnd\b|\bdt\b/, 'TND'],
  [/\baed\b/, 'AED'],
  [/\bxof\b|\bfcfa\b|f cfa/, 'XOF'],
];

/* ---------- Reconnaître un service ---------- */

const INDEX = SERVICES.flatMap((s) => [s.nom, s.id, ...(s.alias || [])].map((m) => [normaliser(m).replace(/[^a-z0-9+]/g, ''), s]));

/** Cherche un service à partir d'un nom tapé (souple : « netflx », « disney plus », « prime »). */
export function trouverService(texte) {
  const t = normaliser(texte).replace(/\bplus\b/g, '+').replace(/[^a-z0-9+]/g, '');
  if (t.length < 2) return null;
  let meilleur = null;
  let score = 0;
  for (const [cle, s] of INDEX) {
    if (s.generique) continue;
    let sc = 0;
    if (cle === t) sc = 100;
    else if (cle.startsWith(t) && t.length >= 3) sc = 80 - (cle.length - t.length);
    else if (t.startsWith(cle) && cle.length >= 4) sc = 70;
    else if (t.length >= 5 && distance(cle.slice(0, t.length + 1), t) <= 1) sc = 55;
    if (sc > score) [score, meilleur] = [sc, s];
  }
  return meilleur;
}
function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Cherche un service dans un libellé de banque (« PRLV SEPA BASIC FIT FRANCE »). */
export function serviceDuLibelle(libelle) {
  const L = ` ${String(libelle).toUpperCase().replace(/[^A-Z0-9+.*/&-]+/g, ' ')} `;
  for (const s of SERVICES) for (const m of s.mots || []) if (L.includes(` ${m} `) || L.includes(m.length > 5 ? m : ` ${m} `)) return s;
  return null;
}

/* ---------- Morceaux de phrase ---------- */

function lireCycle(t) {
  let m;
  if ((m = t.match(/(?:toutes|tous) les (\d+) (jours?|semaines?|mois|ans?|annees?)/))) return { cycle: { n: +m[1], u: uniteDe(m[2]) }, span: m[0] };
  if ((m = t.match(/\b(?:par|chaque|\/|un|une|1)\s?(jour|semaine|sem|mois|an|annee|trimestre)\b/))) {
    const u = m[1];
    if (u === 'trimestre') return { cycle: { n: 3, u: 'm' }, span: m[0] };
    return { cycle: { n: 1, u: uniteDe(u) }, span: m[0] };
  }
  if ((m = t.match(/\b(hebdo(?:madaire)?|mensuel(?:le)?|annuel(?:le)?|trimestriel(?:le)?|semestriel(?:le)?)\b/))) {
    const c = { h: { n: 1, u: 's' }, m: { n: 1, u: 'm' }, a: { n: 1, u: 'a' }, t: { n: 3, u: 'm' }, s: { n: 6, u: 'm' } }[m[1][0]];
    return { cycle: c, span: m[0] };
  }
  return null;
}
const uniteDe = (mot) => (mot.startsWith('jour') ? 'j' : mot.startsWith('sem') ? 's' : mot.startsWith('mois') || mot === 'trimestre' ? 'm' : 'a');

function lireDate(t, ref = aujourdhui()) {
  let m;
  if ((m = t.match(/\baujourd'?hui\b/))) return { date: ref, span: m[0] };
  if ((m = t.match(/\bapres[- ]demain\b/))) return { date: plusJours(ref, 2), span: m[0] };
  if ((m = t.match(/\bdemain\b/))) return { date: plusJours(ref, 1), span: m[0] };
  if ((m = t.match(/\bdans (\d+) (jours?|semaines?|mois)\b/))) {
    const n = +m[1];
    const u = uniteDe(m[2]);
    return { date: u === 'm' ? plusMois(ref, n) : plusJours(ref, u === 's' ? 7 * n : n), span: m[0] };
  }
  // 14/03, 14/03/2027, 14-03-27
  if ((m = t.match(/\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\b/))) {
    const j = +m[1], mo = +m[2] - 1;
    if (mo >= 0 && mo < 12 && j >= 1 && j <= 31) {
      let y = m[3] ? +m[3] : ref.getFullYear();
      if (y < 100) y += 2000;
      let d = new Date(y, mo, j);
      return { date: d, span: m[0], annee: !!m[3] };
    }
  }
  // le 14 mars (2027), 14 mars, le 1er
  const mois = [...MOIS, ...MOIS_COURTS].join('|');
  if ((m = t.match(new RegExp(`\\b(?:le )?(\\d{1,2})(?:er)? (${mois})\\.?(?: (\\d{4}))?`)))) {
    const mo = Math.max(MOIS.indexOf(m[2]), MOIS_COURTS.indexOf(m[2]));
    let d = new Date(m[3] ? +m[3] : ref.getFullYear(), mo, +m[1]);
    return { date: d, span: m[0], annee: !!m[3] };
  }
  if ((m = t.match(/\ble (\d{1,2})(?:er)?\b(?! (?:jours?|semaines?|mois|ans?|personnes?))/))) {
    const j = +m[1];
    if (j >= 1 && j <= 31) {
      let d = new Date(ref.getFullYear(), ref.getMonth(), j);
      if (d < ref) d = plusMois(new Date(ref.getFullYear(), ref.getMonth(), 1), 1, j);
      return { date: d, span: m[0], jourDuMois: true };
    }
  }
  if ((m = t.match(new RegExp(`\\b(${JOURS.join('|')})\\b`)))) {
    const cible = JOURS.indexOf(m[1]);
    let n = (cible - ref.getDay() + 7) % 7 || 7;
    return { date: plusJours(ref, n), span: m[0] };
  }
  return null;
}

function lireEssai(t, ref = aujourdhui()) {
  if (!/\b(?:essai|trial|gratuit|gratuite|offert|offerts)\b/.test(t)) return null;
  const spans = [];
  let fin = null;
  const m = t.match(/(?<!(?:les|dans|chaque) )\b(\d+) ?(jours?|j|semaines?|mois)\b(?: (?:d'?)?(?:essai|gratuits?|offerts?))?/);
  if (m) {
    const n = +m[1];
    const u = m[2] === 'j' ? 'j' : uniteDe(m[2]);
    fin = iso(u === 'm' ? plusMois(ref, n) : plusJours(ref, u === 's' ? 7 * n : n));
    spans.push(m[0]);
  }
  const mot = t.match(/\b(?:periode d'?essai|essai gratuit|essai|trial|gratuite?|offerts?)\b/);
  if (mot) spans.push(mot[0]);
  return { essai: { debut: iso(ref), fin }, spans };
}

function lirePartage(t) {
  const m = t.match(/\b(?:partage|a partager|on est|entre)(?: (?:a|avec|entre))? (\d{1,2})(?: personnes?)?\b|\ba (\d{1,2}) personnes?\b/);
  if (!m) return null;
  const n = +(m[1] || m[2]);
  return n >= 2 && n <= 12 ? { partage: { personnes: n }, span: m[0] } : null;
}

function lireMontantDevise(t) {
  // Un nombre avec décimales ou suivi / précédé d'une devise
  const re = /(?:([€$£])\s?)?(\d{1,3}(?:[ .\u00a0]\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s?(€|eur(?:os?)?|\$|usd|dollars?|£|gbp|chf|cad|dzd|da|dinars?|mad|dh|dirhams?|tnd|dt|aed|xof|fcfa)?(?![\d/])/g;
  let m, choix = null;
  while ((m = re.exec(t))) {
    const brut = m[2];
    const avecDevise = !!(m[1] || m[3]);
    const decimal = /[.,]\d{1,2}$/.test(brut);
    const v = lireMontant(brut);
    if (v == null) continue;
    const score = (avecDevise ? 2 : 0) + (decimal ? 1 : 0);
    if (!choix || score > choix.score) choix = { v, score, span: m[0], devise: deviseDe(m[1] || m[3] || '') };
  }
  return choix;
}
function deviseDe(s) {
  const t = normaliser(s);
  for (const [re, code] of DEVISES_MOTS) if (re.test(t)) return code;
  return null;
}

const MOTS_VIDES = /\b(abonnement|abo|abonne|souscription|mon|ma|mes|le|la|les|de|du|des|a|au|pour|avec|et|un|une|j'?ai|je|paye|payer|prelevement|preleve|debite|renouvellement|renouvele|commence|commencer|qui|se|chaque|par|puis|apres|ensuite|euros?|offert|offerts)\b/g;

/**
 * Phrase libre → abonnement.
 * « netflix 13,49 le 5 », « essai canva 30 jours », « salle de sport 29,99 toutes les 4 semaines »,
 * « prime 69,90 par an le 14 mars », « spotify famille 17,99 partagé à 4 »
 */
export function lirePhrase(texte, ref = aujourdhui()) {
  const brut = String(texte || '').trim();
  if (!brut) return null;
  let t = ` ${normaliser(brut).replace(/\s+/g, ' ')} `;
  const res = { devise: null, montant: null, cycle: null, ancre: null, essai: null, partage: null, nom: '', service: null, plan: '' };
  const retirer = (span) => { if (span) t = t.replace(span, ' '); };

  const e = lireEssai(t, ref); if (e) { res.essai = e.essai; e.spans.forEach(retirer); }
  const c = lireCycle(t); if (c) { res.cycle = c.cycle; retirer(c.span); }
  const p = lirePartage(t); if (p) { res.partage = p.partage; retirer(p.span); }
  const d = lireDate(t, ref); if (d) { retirer(d.span); }
  const a = lireMontantDevise(t); if (a) { res.montant = a.v; res.devise = a.devise; retirer(a.span); }

  if (d) {
    let date = d.date;
    // Date sans année déjà passée : l'utilisateur parle de la prochaine fois
    if (date < ref && !d.annee) date = new Date(date.getFullYear() + 1, date.getMonth(), date.getDate());
    if (res.essai && !res.essai.fin) res.essai.fin = iso(date);
    else res.ancre = iso(date);
  }
  if (res.essai && !res.essai.fin) res.essai.fin = iso(plusJours(ref, 30));

  // Ce qui reste = le nom (+ éventuellement le plan)
  const reste = t.replace(MOTS_VIDES, ' ').replace(/[^a-z0-9+ '-]/g, ' ').replace(/\s+/g, ' ').trim();
  const s = trouverService(reste) || trouverService(reste.split(' ')[0] || '') || trouverMotService(reste);
  if (s) {
    res.service = s.id;
    res.nom = s.nom;
    const nomS = normaliser(s.nom).replace(/\+/g, ' plus');
    const plan = reste.split(' ').filter((m) => m.length > 2 && !nomS.includes(m) && !s.id.includes(m) && distance(m, nomS.split(' ')[0]) > 2).join(' ');
    if (plan && plan.length < 20) res.plan = plan.replace(/^./, (x) => x.toUpperCase());
  } else if (reste) {
    // Reprend les mots d'origine (casse, accents), avec les petits mots pris entre deux mots du nom
    const gardes = new Set(reste.split(' '));
    const mots = brut.split(/\s+/);
    const cle = (m) => normaliser(m).replace(/[^a-z0-9+'-]/g, '');
    const garde = mots.map((m) => gardes.has(cle(m)) && /\p{L}/u.test(m));
    const petits = /^(de|du|des|la|le|les|l'|d'|et|&)$/i;
    mots.forEach((m, i) => {
      if (!garde[i] && petits.test(m) && garde[i + 1] && (garde[i - 1] || /^[A-Z]/.test(m))) garde[i] = true;
    });
    const nom = mots.filter((_, i) => garde[i]).join(' ');
    res.nom = (nom || reste).replace(/^./, (x) => x.toUpperCase()).slice(0, 40);
  }
  if (!res.cycle && s) res.cycle = s.cycle;
  if (res.montant == null && s?.prix != null && !res.essai) res.montantSuggere = s.prix;
  if (res.essai && s?.prix != null && res.montant == null) res.montantSuggere = s.prix;
  return res;
}
function trouverMotService(reste) {
  for (const mot of reste.split(' ')) {
    const s = trouverService(mot);
    if (s) return s;
  }
  const motsCles = { 'salle de sport': 'basicfit', sport: 'basicfit', forfait: 'mobile', telephone: 'mobile', box: 'box', internet: 'box', antivirus: 'antivirus' };
  for (const [k, id] of Object.entries(motsCles)) if (reste.includes(k)) return id === 'basicfit' ? null : SERVICES.find((x) => x.id === id);
  return null;
}

/**
 * SMS de banque, e-mail de confirmation ou de renouvellement collé tel quel.
 * Retourne une liste (un e-mail peut citer plusieurs abonnements, on garde le premier par service).
 */
export function lireTexte(texte, ref = aujourdhui()) {
  const brut = String(texte || '');
  if (!brut.trim()) return [];
  const propre = brut
    .replace(/\*{2,}\d{2,4}|x{2,}\d{2,4}|\b(?:carte|card)\s*(?:n°|no)?\s*[x*•.\d ]{4,}/gi, ' ')
    .replace(/solde\s*:?\s*[\d .,]+\s*(?:eur|€)?/gi, ' ');
  const n = normaliser(propre);
  const s = serviceDuLibelle(propre) || trouverServiceDansTexte(n);
  const montant = lireMontantDevise(n);
  const cyc = lireCycle(n);
  const renouvelle = /renouvel|prochain|sera (?:debite|preleve)|will renew|renews on|next (?:payment|billing)/.test(n);
  const dt = lireDate(n.replace(/\b\d{1,3}(?:[ .]\d{3})*,\d{2}\b/g, ' '), ref);
  let nom = s?.nom;
  if (!nom) {
    const m = propre.match(/\b(?:chez|aupres de|de la part de|from|at)\s+([A-Za-z0-9][A-Za-z0-9 .&'*+-]{2,28}?)(?=\s+(?:le|du|on|pour|avec|,|\.|$))/i);
    if (m) nom = m[1].replace(/\*/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());
  }
  if (!nom && !montant) return [];
  let ancre = null;
  if (dt) {
    let d = dt.date;
    if (!dt.annee && !renouvelle && d > ref) d = new Date(d.getFullYear() - 1, d.getMonth(), d.getDate());
    ancre = iso(d);
  }
  const cycle = cyc?.cycle || s?.cycle || { n: 1, u: 'm' };
  return [{
    nom: nom || 'Abonnement',
    service: s?.id || null,
    montant: montant?.v ?? null,
    devise: montant?.devise || 'EUR',
    cycle,
    ancre,
    confiance: s ? 'forte' : 'moyenne',
    origine: renouvelle ? 'Annonce de renouvellement' : 'Paiement repéré',
  }];
}
function trouverServiceDansTexte(n) {
  for (const s of SERVICES) {
    if (s.generique) continue;
    const nom = normaliser(s.nom);
    if (n.includes(nom) || (s.id.length > 4 && n.includes(s.id))) return s;
  }
  return null;
}

/* ---------- Relevé bancaire (CSV, ou texte copié depuis l'appli de la banque) ---------- */

/** Lit un CSV de banque : séparateur, colonnes date / libellé / montant (ou débit / crédit) devinés. */
export function lireReleve(contenu) {
  const lignes = String(contenu).replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!lignes.length) return [];
  const sep = [';', '\t', ','].map((c) => [c, (lignes[0].match(new RegExp(c === '\t' ? '\t' : `\\${c}`, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0][0];
  const lignesCellules = lignes.map((l) => decouper(l, sep));
  const entete = lignesCellules[0].map((c) => normaliser(c));
  const aEntete = entete.some((c) => /date|libell|montant|debit|credit|amount|description|label|operation/.test(c));
  let iDate = entete.findIndex((c) => /^date/.test(c) || c.includes('date op'));
  let iLib = entete.findIndex((c) => /libell|description|label|intitul|detail|operation|tiers/.test(c) && !/date/.test(c));
  let iMontant = entete.findIndex((c) => /montant|amount|valeur/.test(c));
  const iDebit = entete.findIndex((c) => /debit/.test(c));
  const iCredit = entete.findIndex((c) => /credit/.test(c));
  const corps = aEntete ? lignesCellules.slice(1) : lignesCellules;
  if (!aEntete || iDate < 0 || iLib < 0) {
    // Devine à partir de la première ligne de données
    const ex = corps[0] || [];
    iDate = ex.findIndex((c) => lireDateReleve(c));
    iMontant = ex.findIndex((c, i) => i !== iDate && /^-?[\d\s.,]+$/.test(c.trim()) && /\d/.test(c));
    iLib = ex.reduce((best, c, i) => (i !== iDate && i !== iMontant && c.length > (ex[best]?.length || 0) ? i : best), -1);
  }
  const ops = [];
  for (const c of corps) {
    const d = lireDateReleve(c[iDate]);
    if (!d) continue;
    let v = null;
    if (iMontant >= 0 && c[iMontant]?.trim()) v = signe(c[iMontant]);
    else if (iDebit >= 0 && c[iDebit]?.trim()) v = -Math.abs(signe(c[iDebit]));
    else if (iCredit >= 0 && c[iCredit]?.trim()) v = Math.abs(signe(c[iCredit]));
    if (v == null || Number.isNaN(v)) continue;
    ops.push({ date: d, libelle: (c[iLib] || '').trim(), montant: v });
  }
  return ops;
}
function decouper(ligne, sep) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < ligne.length; i++) {
    const ch = ligne[i];
    if (ch === '"') { if (q && ligne[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (ch === sep && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim());
}
function signe(s) {
  const t = String(s).trim();
  const neg = /^-|^\(|-$/.test(t.replace(/\s/g, ''));
  const v = lireMontant(t);
  return v == null ? null : neg ? -v : v;
}
function lireDateReleve(s) {
  if (!s) return null;
  let m = String(s).trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) {
    let y = +m[3];
    if (y < 100) y += 2000;
    return new Date(y, +m[2] - 1, +m[1]);
  }
  m = String(s).trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  return null;
}

/** Clé d'un libellé : on enlève ce qui change d'un mois à l'autre (références, dates, numéros de carte). */
export function cleLibelle(libelle) {
  return String(libelle)
    .toUpperCase()
    .replace(/\b(PRLV|PRELEVEMENT|SEPA|CB|CARTE|PAIEMENT|PAR|ACHAT|FACT(?:URE)?|ECH(?:EANCE)?|DU|LE|X\d{3,4}|REF|MANDAT|ICS|EUR)\b/g, ' ')
    .replace(/\d{2}[/.]\d{2}(?:[/.]\d{2,4})?/g, ' ')
    .replace(/[A-Z]*\d[A-Z\d]{3,}/g, ' ')
    .replace(/\d+/g, ' ')
    .replace(/[^A-Z+&]+/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(' ');
}

/**
 * Trouve les prélèvements qui reviennent : même libellé, montant proche, intervalle régulier.
 * Un service connu vu une seule fois est aussi proposé (abonnement annuel probable).
 */
const COMMERCES = /\b(CARREFOUR|LECLERC|AUCHAN|LIDL|ALDI|INTERMARCHE|MONOPRIX|FRANPRIX|CASINO|SUPER U|BOULANGERIE|PHARMACIE|RESTAURANT|SNCF|RATP|TOTAL|ESSO|SHELL|STATION|RETRAIT|DAB|VIR|VIREMENT|LOYER|MCDO|MC DONALD|BURGER|STARBUCKS|ZARA|IKEA|FNAC|DECATHLON|UBER \*TRIP|AMAZON MKTPLACE|AMZN MKTP)\b/;

export function detecterRecurrents(ops, ref = aujourdhui()) {
  const groupes = new Map();
  for (const op of ops) {
    if (op.montant >= 0) continue;
    if (COMMERCES.test(String(op.libelle).toUpperCase()) && !serviceDuLibelle(op.libelle)) continue;
    const s = serviceDuLibelle(op.libelle);
    const cle = s ? `@${s.id}` : cleLibelle(op.libelle);
    if (!cle || cle.length < 3) continue;
    if (!groupes.has(cle)) groupes.set(cle, { service: s, ops: [] });
    groupes.get(cle).ops.push(op);
  }
  const trouves = [];
  for (const [cle, g] of groupes) {
    const liste = g.ops.sort((a, b) => a.date - b.date);
    const derniers = liste.slice(-6);
    const montants = derniers.map((o) => -o.montant);
    const med = mediane(montants);
    const tol = g.service ? 0.15 : 0.04; // un abonnement inconnu doit avoir un montant quasi fixe
    const proches = montants.filter((v) => Math.abs(v - med) / med <= tol).length;
    const recentProche = Math.abs(montants[montants.length - 1] - med) / med <= Math.max(tol, 0.15);
    if (liste.length >= 2 && recentProche && proches >= Math.max(2, Math.ceil(montants.length * 0.7))) {
      const ecarts = [];
      for (let i = 1; i < derniers.length; i++) ecarts.push(ecart(derniers[i - 1].date, derniers[i].date));
      const cycle = cycleDe(ecarts);
      if (!cycle) continue;
      const dernier = derniers[derniers.length - 1];
      const montantRecent = -dernier.montant;
      const hausse = derniers.length >= 2 && montantRecent - -derniers[derniers.length - 2].montant > 0.009 ? -derniers[derniers.length - 2].montant : null;
      trouves.push({
        cle,
        nom: g.service?.nom || joli(cle),
        service: g.service?.id || null,
        montant: Math.round(montantRecent * 100) / 100,
        devise: 'EUR',
        cycle,
        ancre: iso(dernier.date),
        occurrences: liste.length,
        libelle: dernier.libelle,
        confiance: g.service || liste.length >= 3 ? 'forte' : 'moyenne',
        ancienMontant: hausse,
        historique: derniers.map((o) => ({ date: iso(o.date), montant: -o.montant })),
      });
    } else if (g.service && !g.service.generique && liste.length === 1) {
      const o = liste[0];
      const cycle = g.service.cycle || { n: 1, u: 'm' };
      // Un prélèvement unique d'un service mensuel vieux de plus de 40 jours : sans doute résilié
      if (cycle.u === 'm' && cycle.n === 1 && ecart(o.date, ref) > 40) continue;
      trouves.push({
        cle, nom: g.service.nom, service: g.service.id, montant: -o.montant, devise: 'EUR',
        cycle, ancre: iso(o.date), occurrences: 1, libelle: o.libelle, confiance: 'moyenne', historique: [{ date: iso(o.date), montant: -o.montant }],
      });
    }
  }
  return trouves.sort((a, b) => (b.confiance === 'forte') - (a.confiance === 'forte') || b.montant - a.montant);
}
function mediane(v) {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function cycleDe(ecarts) {
  if (!ecarts.length) return null;
  const m = mediane(ecarts);
  const regulier = ecarts.every((e) => Math.abs(e - m) <= Math.max(3, m * 0.12));
  if (!regulier) return null;
  if (m >= 6 && m <= 8) return { n: 1, u: 's' };
  if (m >= 13 && m <= 15) return { n: 2, u: 's' };
  if (m >= 27 && m <= 29 && ecarts.every((e) => e >= 27 && e <= 29) && ecarts.length >= 2) return { n: 4, u: 's' };
  if (m >= 27 && m <= 33) return { n: 1, u: 'm' };
  if (m >= 58 && m <= 63) return { n: 2, u: 'm' };
  if (m >= 85 && m <= 95) return { n: 3, u: 'm' };
  if (m >= 175 && m <= 190) return { n: 6, u: 'm' };
  if (m >= 355 && m <= 375) return { n: 1, u: 'a' };
  return null;
}
const joli = (cle) => cle.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());

/** Prochaine échéance à partir du dernier prélèvement vu. */
export function prochaineDepuis(ancre, cycle, ref = aujourdhui()) {
  let d = versDate(ancre);
  let k = 0;
  while (d < ref && k < 500) d = avancer(versDate(ancre), cycle, ++k, versDate(ancre).getDate());
  return iso(d);
}
