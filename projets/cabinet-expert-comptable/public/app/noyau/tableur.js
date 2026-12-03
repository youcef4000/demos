// Noyau du cabinet — lecture des fichiers Excel (.xlsx) et CSV sans librairie (navigateur et serveur).
// Sert aux relevés bancaires reçus en Excel (01/12/2026) : lus par des règles, sans agent IA, donc sans coût.
// Lecteur .xlsx repris du moteur Maxi Gastro (projets/maxi-gastro/src/noyau/xlsx.js), décompression par
// DecompressionStream (présent dans les navigateurs et dans Node 22).
import { lireMontant, lireDate } from './format.js';

const dec = new TextDecoder('utf-8');

function annuaireZip(o) {
  const v = new DataView(o.buffer, o.byteOffset, o.byteLength);
  let fin = -1;
  for (let i = o.length - 22; i >= Math.max(0, o.length - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error("Ce fichier n'est pas un classeur .xlsx valide");
  const nb = v.getUint16(fin + 10, true);
  let p = v.getUint32(fin + 16, true);
  const fichiers = new Map();
  for (let k = 0; k < nb; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Classeur .xlsx abîmé');
    const methode = v.getUint16(p + 10, true);
    const taille = v.getUint32(p + 20, true);
    const lgNom = v.getUint16(p + 28, true);
    const lgExtra = v.getUint16(p + 30, true);
    const lgComm = v.getUint16(p + 32, true);
    const offset = v.getUint32(p + 42, true);
    fichiers.set(dec.decode(o.subarray(p + 46, p + 46 + lgNom)), { methode, taille, offset });
    p += 46 + lgNom + lgExtra + lgComm;
  }
  return { fichiers, vue: v };
}

async function inflateRaw(brut) {
  const flux = new Blob([brut]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(flux).arrayBuffer());
}

async function extraire(o, zip, nom) {
  const f = zip.fichiers.get(nom);
  if (!f) return null;
  const v = zip.vue;
  const debut = f.offset + 30 + v.getUint16(f.offset + 26, true) + v.getUint16(f.offset + 28, true);
  const brut = o.subarray(debut, debut + f.taille);
  if (f.methode === 0) return dec.decode(brut);
  if (f.methode === 8) return dec.decode(await inflateRaw(brut));
  throw new Error(`Compression ${f.methode} non gérée`);
}

const entites = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, '&');
const textes = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => entites(m[1])).join('');
function colonne(ref) {
  let n = 0;
  for (const ch of ref.replace(/\d+$/, '')) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function lireFeuille(xml, partages) {
  const lignes = [];
  for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const numeroAttr = /\sr="(\d+)"/.exec(r[1])?.[1];
    const numero = numeroAttr ? Number(numeroAttr) - 1 : lignes.length;
    const cellules = [];
    for (const c of (r[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = c[1];
      const corps = c[2] || '';
      const refCell = /\sr="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const type = /\st="([^"]+)"/.exec(attrs)?.[1];
      let val = null;
      if (type === 'inlineStr') val = textes(corps);
      else {
        const vv = /<v>([\s\S]*?)<\/v>/.exec(corps)?.[1];
        if (vv === undefined) continue;
        if (type === 's') val = partages[Number(vv)] ?? '';
        else val = entites(vv);
      }
      if (val === null || val === '') continue;
      const i = refCell ? colonne(refCell) : cellules.length;
      if (i > 200) continue;
      cellules[i] = String(val);
    }
    if (cellules.length) lignes[numero] = Array.from(cellules, (x) => x ?? '');
  }
  return Array.from(lignes, (l) => l ?? []);
}

/** Toutes les feuilles d'un classeur .xlsx → [{ nom, lignes: [[cellule…]] }]. */
export async function lireXlsx(octets) {
  const o = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  const zip = annuaireZip(o);
  const lire = (n) => extraire(o, zip, n);
  const partagesXml = await lire('xl/sharedStrings.xml');
  const partages = partagesXml ? [...partagesXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textes(m[1])) : [];
  const classeur = (await lire('xl/workbook.xml')) || '';
  const liens = (await lire('xl/_rels/workbook.xml.rels')) || '';
  const attr = (balise, nom) => new RegExp(`\\s${nom}="([^"]*)"`).exec(balise)?.[1];
  const cibles = new Map([...liens.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [attr(m[0], 'Id'), attr(m[0], 'Target')]));
  const feuilles = [];
  for (const m of classeur.matchAll(/<sheet\b[^>]*>/g)) {
    let cible = cibles.get(attr(m[0], 'r:id')) || '';
    cible = cible.startsWith('/') ? cible.slice(1) : `xl/${cible.replace(/^\.\//, '')}`;
    const xml = await lire(cible);
    if (xml) feuilles.push({ nom: entites(attr(m[0], 'name') || `Feuille ${feuilles.length + 1}`), lignes: lireFeuille(xml, partages) });
  }
  return feuilles;
}

export const estXlsx = (o) => o.length > 4 && o[0] === 0x50 && o[1] === 0x4b && o[2] === 0x03 && o[3] === 0x04;

/** CSV (séparateur deviné, guillemets) → lignes. Texte en UTF-8, sinon Windows-1252 (exports Excel). */
export function lireCsv(octets) {
  const o = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  let texte;
  try {
    texte = new TextDecoder('utf-8', { fatal: true }).decode(o);
  } catch {
    texte = new TextDecoder('windows-1252').decode(o);
  }
  texte = texte.replace(/^﻿/, '');
  const brutes = texte.split(/\r?\n/).filter((l) => l.trim());
  let sep = ';';
  let meilleur = -1;
  for (const s of [';', '\t', ',', '|']) {
    const comptes = brutes.slice(0, 8).map((l) => decouper(l, s).length);
    if (!comptes.length || comptes[0] < 2) continue;
    const score = comptes.filter((n) => n === comptes[0]).length * 100 + comptes[0];
    if (score > meilleur) {
      meilleur = score;
      sep = s;
    }
  }
  return brutes.map((l) => decouper(l, sep));
}
function decouper(ligne, sep) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < ligne.length; i++) {
    const ch = ligne[i];
    if (q) {
      if (ch === '"' && ligne[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Lit un fichier Excel ou CSV → lignes de la première feuille utile. */
export async function lireTableau(octets) {
  const o = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  if (estXlsx(o)) {
    const feuilles = await lireXlsx(o);
    return feuilles.sort((a, b) => b.lignes.length - a.lignes.length)[0]?.lignes || [];
  }
  return lireCsv(o);
}

// ——— Relevé bancaire ———
const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const COLONNES = {
  date: /^(date|date operation|date d'operation|date op|date valeur|jour)$/,
  libelle: /^(libelle|libelle operation|operation|designation|description|motif|details?|nature)$/,
  debit: /^(debit|debits|retrait|retraits|sortie|sorties|montant debit)$/,
  credit: /^(credit|credits|versement|versements|entree|entrees|montant credit)$/,
  montant: /^(montant|somme|valeur)$/,
  solde: /^(solde|nouveau solde|solde apres operation)$/,
  reference: /^(reference|ref|n° cheque|numero cheque|cheque)$/,
};

/** Date d'une cellule : texte JJ/MM/AAAA ou numéro de série Excel. */
function dateCellule(v) {
  const s = String(v ?? '').trim();
  if (/^\d{5}(\.\d+)?$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(s)) * 86400000).toISOString().slice(0, 10);
  return lireDate(s.slice(0, 10));
}

/**
 * Reconnaît un relevé bancaire dans des lignes de tableur (règles fixes, aucun agent).
 * Renvoie { mouvements: [{ date, libelle, debit, credit, reference }], soldeInitial, soldeFinal, colonnes, alertes }.
 */
export function lireReleve(lignes) {
  let entete = -1;
  let map = {};
  for (let i = 0; i < Math.min(lignes.length, 30); i++) {
    const m = {};
    (lignes[i] || []).forEach((c, k) => {
      const n = sansAccent(c).replace(/[.:]/g, '').replace(/\s+/g, ' ');
      for (const [champ, re] of Object.entries(COLONNES)) if (re.test(n) && m[champ] === undefined) m[champ] = k;
    });
    if (m.date !== undefined && m.libelle !== undefined && (m.debit !== undefined || m.credit !== undefined || m.montant !== undefined)) {
      entete = i;
      map = m;
      break;
    }
  }
  if (entete < 0) throw new Error('Colonnes du relevé non reconnues : il faut au moins Date, Libellé et Débit / Crédit (ou Montant).');
  const mouvements = [];
  const alertes = [];
  let soldeInitial = null;
  let soldeFinal = null;
  for (const l of lignes.slice(entete + 1)) {
    const lib = String(l[map.libelle] ?? '').trim();
    const date = dateCellule(l[map.date]);
    const montantDe = (k) => (k === undefined || l[k] === undefined || l[k] === '' ? 0 : Math.abs(lireMontant(String(l[k]))) || 0);
    if (!date) {
      if (/solde/i.test(lib) || /solde/i.test(String(l[map.date] ?? ''))) {
        const v = lireMontant(String(l[map.solde ?? map.credit ?? map.montant] ?? '')) || 0;
        if (/initial|ancien|report|precedent|début|debut/i.test(`${lib} ${l[map.date]}`)) soldeInitial = v;
        else soldeFinal = v;
      }
      continue;
    }
    let debit = montantDe(map.debit);
    let credit = montantDe(map.credit);
    if (map.montant !== undefined && !debit && !credit) {
      const v = lireMontant(String(l[map.montant] ?? '')) || 0;
      if (v < 0) debit = -v;
      else credit = v;
    }
    if (!debit && !credit) continue;
    if (/^solde/i.test(lib)) continue;
    mouvements.push({ date, libelle: lib.slice(0, 160), debit, credit, reference: map.reference !== undefined ? String(l[map.reference] ?? '').trim() : '' });
  }
  if (!mouvements.length) alertes.push('Aucun mouvement lu dans le fichier.');
  return { mouvements, soldeInitial, soldeFinal, colonnes: map, alertes };
}
