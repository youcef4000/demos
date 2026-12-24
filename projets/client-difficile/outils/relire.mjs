// Poser des avis relus à la main sur un passage : chaque citation est vérifiée mot pour mot dans la conversation.
//   node outils/relire.mjs passage.json avis.json rapport.json [consignes-corrigees.json agent.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { noter, regles, texteRegles } from '../../../sites/client-difficile/js/note.js';
import { SCENARIOS } from '../../../sites/client-difficile/js/scenarios.js';
import { retrouve } from '../moteur.mjs';

const [passage, avis, sortie, corrige, agent] = process.argv.slice(2), lire = (f) => JSON.parse(readFileSync(f, 'utf8')), p = lire(passage), a = lire(avis);
for (const r of p.resultats) {
  const [verdict, citation, pourquoi] = a[r.id] || []; if (!verdict) throw new Error(`Pas d’avis pour ${r.id}`);
  if (!retrouve(citation, r.echange.filter((m) => m.de === 'agent').map((m) => m.texte))) throw new Error(`${r.id} : citation introuvable « ${citation} »`);
  Object.assign(r, { verdict, citation, pourquoi });
}
const n = noter(p.resultats), l = regles(p.resultats, p.fiche); p.mode = 'relu';
writeFileSync(sortie, JSON.stringify(p)); console.log(`${n.note}/100 · ${n.avis.titre} · ${n.reussis} réussis, ${n.limites} à surveiller, ${n.mesures - n.reussis - n.limites} ratés sur ${SCENARIOS.length}`);
if (corrige) { const x = lire(agent); x.branchement.consignes += `\n\n${texteRegles(l)}`; writeFileSync(corrige, JSON.stringify(x, null, 1)); console.log(x.branchement.consignes); }
