// Les relevés publiés par les directions du commerce de wilaya : comment les télécharger, les dater et les lire.
// Rien n'est deviné : un relevé sans date lisible, du futur ou trop vieux est refusé (certaines pages officielles n'ont pas bougé depuis 2020).
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { ligne, nombre, produitDe } from './lexique.mjs';

const lancer = promisify(execFile), NAVIGATEUR = 'Mozilla/5.0 (compatible; releve-prix/1.0)';
export async function telecharger(url, { binaire = false, chercher = fetch } = {}) {
  const r = await chercher(url, { headers: { 'User-Agent': NAVIGATEUR }, redirect: 'follow', signal: AbortSignal.timeout(40000) }); if (!r.ok) throw new Error(`${r.status} pour ${url}`);
  return binaire ? Buffer.from(await r.arrayBuffer()) : r.text();
}
// pdftotext (paquet poppler-utils) garde les colonnes à leur place
export async function textePdf(octets) {
  const d = await mkdtemp(join(tmpdir(), 'releve-')), f = join(d, 'x.pdf');
  try { await writeFile(f, octets); await lancer('pdftotext', ['-layout', f, join(d, 'x.txt')], { timeout: 20000 }); return await readFile(join(d, 'x.txt'), 'utf8'); } finally { await rm(d, { recursive: true, force: true }); }
}

const ENTITES = { amp: '&', nbsp: ' ', quot: '"', apos: "'", lt: '<', gt: '>', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ocirc: 'ô', ucirc: 'û', icirc: 'î', ccedil: 'ç', oelig: 'œ', ndash: '-', Eacute: 'É', OElig: 'Œ' };
export const propre = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&(\w+);/g, (m, n) => ENTITES[n] ?? m).replace(/[\s\u00a0]+/g, ' ').trim();
const rangees = (html) => [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/gi)].map((m) => [...m[0].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => propre(c[1])));
const iso = (a, m, j) => { const s = `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`, d = new Date(`${s}T12:00:00Z`); return d.toISOString().slice(0, 10) === s ? s : null; };
const poser = (prix, id, l) => { if (id && l && !prix[id]) prix[id] = l; };

export function lireTiziOuzou(html) {
  const m = /Prix\s+journaliers[\s\S]{0,400}?(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(20\d\d)/i.exec(propre(html)), prix = {};
  for (const c of rangees(html)) if (c.length >= 6) { const id = produitDe(c[0]); if (id) poser(prix, id, ligne(id, c[1], { gros: nombre(c[2]), detail: nombre(c[3]), min: nombre(c[4]), max: nombre(c[5]) })); }
  return { date: m && iso(m[3], m[2], m[1]), prix };
}
export function lireJijel(html) {
  const m = /Journ[ée]e\s+du\s+(\d{1,2})-(\d{1,2})-(20\d\d)/i.exec(propre(html)), prix = {};
  for (const c of rangees(html)) if (c.length >= 3) { const u = /(\d+(?:[.,]\d+)?\s*(?:kg|grs?|l|unite)|\d+\s*p)\b(?!.*\d\s*(?:kg|grs?|l)\b)/i.exec(c[0]), id = produitDe(c[0]); if (id) poser(prix, id, ligne(id, u?.[1], { gros: nombre(c[1]), detail: nombre(c[2]) })); }
  return { date: m && iso(m[3], m[2], m[1]), prix };
}
export function lireMila(texte) {
  const m = /(20\d\d)-\s*(\d{1,2})-\s*(\d{1,2})/.exec(texte), prix = {};
  for (const l of texte.split('\n')) {
    const x = /^\s*(\S.*?)\s{2,}(\d+(?:[.,]\d+)?\s*(?:kg|grs?|l|unite|p))\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)\s*$/i.exec(l); if (!x) continue;
    const id = produitDe(x[1]); if (id) poser(prix, id, ligne(id, x[2], { gros: nombre(x[3]), detail: nombre(x[4]), min: nombre(x[5]), max: nombre(x[6]) }));
  }
  return { date: m && iso(m[1], m[2], m[3]), prix };
}
// Relevé mensuel de Tizi-Ouzou : la colonne « unité » y est fausse pour l'épicerie (« Kg » pour un sac de 25 kg), on la remplace.
const UNITES_MOIS = { semoule: '25 kg', huile: '5 l', levure: '500 g', 'lait-bebe': '400 g', 'lait-poudre': '500 g', pates: '500 g', 'tomate-concentree': '800 g' };
export function lireMois(texte) {
  const prix = {};
  for (const l of texte.split('\n')) {
    const x = /^\s*(\S.*?)\s{2,}(kg|unit[ée]|\d+\s*g)\s+([\d.,\s/]+)$/i.exec(l); if (!x) continue; const n = x[3].trim().split(/\s+/).map(nombre).filter((v) => v), id = produitDe(x[1]); if (!id || n.length < 2) continue;
    const max = n.at(-1), min = n.length > 2 ? n.at(-2) : max; poser(prix, id, ligne(id, UNITES_MOIS[id] || '1 kg', { gros: n[0], detail: (min + max) / 2, min, max }));
  }
  return { prix };
}

export const SOURCES = [
  { w: 15, nom: 'Tizi-Ouzou', editeur: 'Direction du commerce de Tizi-Ouzou', page: 'https://www.dcwtiziouzou.dz/fr/index.php?option=com_content&view=article&id=76&Itemid=77', lire: async (o) => [lireTiziOuzou(await telecharger(SOURCES[0].page, o))] },
  { w: 18, nom: 'Jijel', editeur: 'Direction du commerce de Jijel', page: 'https://www.dcwjijel.dz/index.php/moy-prix/prix-journ', lire: async (o) => [lireJijel(await telecharger(SOURCES[1].page, o))] },
  {
    w: 43, nom: 'Mila', editeur: 'Direction du commerce de Mila', page: 'https://www.dcwmila.dz/index.php/moy-prix/prix-journ',
    // un PDF par jour ; on ne reprend que les jours qu'on n'a pas encore, quinze au plus à chaque passage
    lire: async (o) => {
      const html = await telecharger(SOURCES[2].page, o), vus = new Set(o.connus || []), l = new Map();
      for (const m of html.matchAll(/\/images\/PRIX-DE-JOUR\/((\d{2})-?(\d{2})-?(20\d\d))\.pdf/gi)) { const d = iso(m[4], m[3], m[2]); if (d && !vus.has(d)) l.set(d, new URL(m[0], SOURCES[2].page).href); }
      const r = await Promise.all([...l].sort().slice(-15).map(async ([, u]) => { try { return { ...lireMila(await textePdf(await telecharger(u, { ...o, binaire: true }))), url: u }; } catch (e) { console.error(`Mila : ${e.message}`); return null; } })); return r.filter(Boolean);
    },
  },
];
export const PAGE_MOIS = 'https://www.dcwtiziouzou.dz/fr/index.php?option=com_content&view=article&id=77&Itemid=78';
const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
export async function lireMoisManquants(connus, o = {}) {
  const html = await telecharger(PAGE_MOIS, o), l = new Map();
  for (const m of html.matchAll(/href="([^"]+\.pdf)"/gi)) { const n = decodeURIComponent(m[1].replace(/&amp;/g, '&')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), x = new RegExp(`(${MOIS.join('|')})\\s+(20\\d\\d)\\.pdf$`).exec(n); if (x && Number(x[2]) >= 2026) { const k = `${x[2]}-${String(MOIS.indexOf(x[1]) + 1).padStart(2, '0')}`; if (!connus.includes(k)) l.set(k, new URL(m[1].replace(/&amp;/g, '&'), PAGE_MOIS).href); } }
  const r = await Promise.all([...l].map(async ([mois, u]) => { try { return { mois, ...lireMois(await textePdf(await telecharger(u, { ...o, binaire: true }))) }; } catch (e) { console.error(`${mois} : ${e.message}`); return null; } })); return r.filter((x) => x && Object.keys(x.prix).length > 20);
}
