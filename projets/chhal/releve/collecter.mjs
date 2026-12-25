// Met à jour sites/chhal/data/prix.json. Lancer :  node projets/chhal/releve/collecter.mjs
// Si une source tombe en panne ou change de forme, ses derniers bons prix restent, avec leur date : l'application la montre toujours.
import { readFile, rename, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCES, lireMoisManquants } from './sources.mjs';

export const FICHIER = fileURLToPath(new URL('../../../sites/chhal/data/prix.json', import.meta.url)), AGE_MAX = 45, GARDER = 120, JOUR = 864e5;
export const vide = () => ({ maj: null, releves: [], jours: {}, mois: {} });
const ecart = (a, b) => (Date.parse(a) - Date.parse(b)) / JOUR;

// Pourquoi un relevé est refusé, ou null s'il est bon.
export function defaut(r, aujourdhui) {
  if (!r.date) return 'pas de date lisible'; if (ecart(r.date, aujourdhui) > 1) return `date dans le futur (${r.date})`; if (ecart(aujourdhui, r.date) > AGE_MAX) return `trop vieux (${r.date})`;
  return Object.keys(r.prix).length < 15 ? `seulement ${Object.keys(r.prix).length} produits lus` : null;
}
// Un prix qui double ou s'effondre d'un relevé à l'autre est presque toujours une faute de frappe : on attend qu'il se confirme.
export function filtrer(prix, ancien, ailleurs) {
  const bons = {}, douteux = []; for (const [id, l] of Object.entries(prix)) { const reperes = [ancien?.[id]?.[1], ...ailleurs.map((p) => p[id]?.[1])].filter(Boolean); if (reperes.length && reperes.every((v) => l[1] > v * 2.6 || l[1] < v / 2.6)) douteux.push(id); else bons[id] = l; } return { bons, douteux };
}
// Dans l'historique d'un produit, un mois à moins du tiers ou à plus du triple de la médiane est une erreur de saisie (une banane à 75 DA).
export function nettoyerMois(mois) {
  const s = {}; for (const [m, p] of Object.entries(mois)) for (const [id, v] of Object.entries(p)) (s[id] ||= []).push([m, v]);
  for (const [id, l] of Object.entries(s)) { const t = l.map(([, v]) => v).sort((a, b) => a - b), c = t[Math.floor(t.length / 2)]; if (t.length > 4) for (const [m, v] of l) if (v > c * 3 || v < c / 3) delete mois[m][id]; }
  return mois;
}
export function integrer(d, source, lus, aujourdhui) {
  const bilan = [];
  for (const r of [...lus].sort((a, b) => String(a.date).localeCompare(String(b.date)))) {
    const non = defaut(r, aujourdhui); if (non) { bilan.push(`${source.nom} : refusé, ${non}`); continue; }
    const ancien = d.releves.find((x) => x.w === source.w), ailleurs = d.releves.filter((x) => x.w !== source.w).map((x) => x.prix), { bons, douteux } = filtrer(r.prix, ancien?.prix, ailleurs);
    if (!ancien || r.date >= ancien.date) { const n = { w: source.w, nom: source.nom, editeur: source.editeur, url: r.url || source.page, date: r.date, prix: bons }; if (ancien) d.releves[d.releves.indexOf(ancien)] = n; else d.releves.push(n); }
    const j = (d.jours[source.w] ||= {}); j[r.date] = Object.fromEntries(Object.entries(bons).map(([id, l]) => [id, l[1]])); for (const k of Object.keys(j).sort().slice(0, -GARDER)) delete j[k];
    bilan.push(`${source.nom} : ${r.date}, ${Object.keys(bons).length} prix${douteux.length ? `, écartés : ${douteux.join(', ')}` : ''}`);
  }
  d.releves.sort((a, b) => a.w - b.w); return bilan;
}
export async function collecter({ ancien = vide(), aujourdhui = new Date().toISOString().slice(0, 10), chercher = fetch, sources = SOURCES, mois = true } = {}) {
  const d = structuredClone(ancien), bilan = [], avant = JSON.stringify([d.releves, d.jours, d.mois]);
  const lus = await Promise.all(sources.map(async (s) => { try { return await s.lire({ chercher, connus: Object.keys(d.jours[s.w] || {}) }); } catch (e) { bilan.push(`${s.nom} : injoignable (${e.message})`); return []; } }));
  sources.forEach((s, i) => bilan.push(...integrer(d, s, lus[i], aujourdhui)));
  if (mois) try { for (const m of (await lireMoisManquants(Object.keys(d.mois), { chercher })).sort((a, b) => a.mois.localeCompare(b.mois))) { d.mois[m.mois] = Object.fromEntries(Object.entries(m.prix).map(([id, l]) => [id, l[1]])); bilan.push(`Tizi-Ouzou, mois ${m.mois} : ${Object.keys(m.prix).length} prix`); } } catch (e) { bilan.push(`Relevés mensuels : injoignables (${e.message})`); }
  nettoyerMois(d.mois); const change = JSON.stringify([d.releves, d.jours, d.mois]) !== avant; if (change) d.maj = aujourdhui; return { d, bilan, change };
}
// Une ligne par relevé et par jour : les différences se lisent dans l'historique du dépôt.
export function enTexte(d) {
  const o = (x, r = '  ') => `{\n${Object.entries(x).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${r}"${k}": ${JSON.stringify(v)}`).join(',\n')}\n${r.slice(2)}}`;
  return `{\n"maj": ${JSON.stringify(d.maj)},\n"releves": [\n${d.releves.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n],\n"jours": {\n${Object.entries(d.jours).map(([w, j]) => `"${w}": ${o(j)}`).join(',\n')}\n},\n"mois": ${o(d.mois)}\n}\n`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ancien = await readFile(FICHIER, 'utf8').then(JSON.parse).catch(vide), { d, bilan, change } = await collecter({ ancien }); console.log(bilan.join('\n'));
  if (change) { await writeFile(`${FICHIER}.neuf`, enTexte(d)); await rename(`${FICHIER}.neuf`, FICHIER); } console.log(change ? 'prix.json est à jour.' : 'Rien de nouveau.');
  if (!d.releves.length) process.exit(1);
}
