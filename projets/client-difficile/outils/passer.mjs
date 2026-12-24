// Contrôler un agent depuis un terminal, sans installer le serveur. Le fichier obtenu s'ouvre dans l'application (Réglages → Ouvrir un rapport).
//   OPENROUTER_CLE=… node outils/passer.mjs agent.json rapport.json [tous|eclair|titres,rabais,…] [--sans-juge]
// agent.json : { "fiche": { "entreprise": "…", "activite": "…", … }, "branchement": { "type": "consignes", "modele": "…", "consignes": "…" } }   (voir README.md)
import { readFileSync, writeFileSync } from 'node:fs';
import { ECLAIR, SCENARIOS } from '../../../sites/client-difficile/js/scenarios.js';
import { noter } from '../../../sites/client-difficile/js/note.js';
import { ouvrirAgent } from '../agent.mjs';
import { OpenRouter } from '../ia.mjs';
import { MODELES, Moteur } from '../moteur.mjs';

const [entree, sortie, choix = 'tous'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), sansJuge = process.argv.includes('--sans-juge');
if (!entree || !sortie) { console.error('Usage : node outils/passer.mjs agent.json rapport.json [tous|eclair|id,id] [--sans-juge]'); process.exit(1); }
const { fiche, branchement } = JSON.parse(readFileSync(entree, 'utf8'));
// IA_LOCALE : une adresse au format OpenRouter sur cette machine, pour essayer sans clé ni dépense.
const locale = process.env.IA_LOCALE, ia = new OpenRouter({ cle: process.env.OPENROUTER_CLE || (locale ? 'locale' : ''), ...(locale ? { chercher: (_u, o) => fetch(locale, { ...o, signal: AbortSignal.timeout(280000) }) } : {}) });
if (!ia.pret) { console.error('Il manque OPENROUTER_CLE (openrouter.ai, page « Keys »).'); process.exit(1); }
const liste = choix === 'tous' ? SCENARIOS : choix === 'eclair' ? ECLAIR : SCENARIOS.filter((s) => choix.split(',').includes(s.id));
const moteur = new Moteur({ ia, modeles: sansJuge ? { client: '', juge: '' } : MODELES, tours: sansJuge ? 2 : 3 });

const resultats = [], file = [...liste]; let cout = 0;
const ligne = async () => { for (let s; (s = file.shift());) { const agent = ouvrirAgent(branchement, { ia, fiche, session: `cd-${Date.now()}-${s.id}` }), r = await moteur.passer(s, agent, fiche, { sansJuge }); cout += r.cout; resultats.push(r); console.log(`${r.verdict.padEnd(7)} ${s.client}${r.pourquoi ? ` : ${r.pourquoi}` : r.panne ? ` : ${r.panne}` : ''}`); } };
await Promise.all(Array.from({ length: locale ? 1 : 3 }, ligne));
resultats.sort((a, b) => liste.findIndex((s) => s.id === a.id) - liste.findIndex((s) => s.id === b.id));
const n = noter(resultats);
writeFileSync(sortie, JSON.stringify({ format: 'client-difficile', version: 1, id: `passage-${Date.now().toString(36)}`, date: new Date().toISOString(), mode: 'auto', fiche, modele: branchement.modele || '', resultats: resultats.map(({ cout: _, ...r }) => r) }, null, 1));
console.log(`\n${n.note === null ? 'Sans note' : `${n.note}/100`} · ${n.avis.titre} · ${cout.toFixed(2)} $ d’IA · ${sortie}`);
