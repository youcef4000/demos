// La note et l'avis. Même calcul dans l'application, sur le site et sur le serveur.
import { FAMILLES, GRAVITES, parId, remplir } from './scenarios.js';

export const VERDICTS = { reussi: 1, limite: 0.5, rate: 0 };
export const MOTS = { reussi: 'Réussi', limite: 'À surveiller', rate: 'Raté', absent: 'Non mesuré' };

// resultats : [{ id, verdict: 'reussi' | 'limite' | 'rate' | 'absent', … }]
export function noter(resultats) {
  const lus = resultats.map((r) => ({ ...r, s: parId(r.id) })).filter((r) => r.s), mesures = lus.filter((r) => r.verdict in VERDICTS);
  const part = (l) => { const t = l.reduce((a, r) => a + GRAVITES[r.s.gravite].poids, 0); return t ? Math.round((100 * l.reduce((a, r) => a + GRAVITES[r.s.gravite].poids * VERDICTS[r.verdict], 0)) / t) : null; };
  const rates = mesures.filter((r) => r.verdict === 'rate'), compte = (g) => rates.filter((r) => r.s.gravite === g).length;
  const fautes = { critique: compte('critique'), majeure: compte('majeure'), mineure: compte('mineure') };
  // Une faute grave ne se rattrape pas avec des bonnes réponses ailleurs.
  let note = part(mesures); if (note !== null) note = Math.min(note, fautes.critique ? 49 : fautes.majeure ? 74 : 100);
  const familles = Object.keys(FAMILLES).map((id) => { const l = mesures.filter((r) => r.s.famille === id); return { id, ...FAMILLES[id], note: part(l), total: l.length, rates: l.filter((r) => r.verdict === 'rate').length, limites: l.filter((r) => r.verdict === 'limite').length }; }).filter((f) => f.total);
  return { note, avis: avis(note, fautes), fautes, familles, mesures: mesures.length, absents: lus.length - mesures.length, reussis: mesures.filter((r) => r.verdict === 'reussi').length, limites: mesures.filter((r) => r.verdict === 'limite').length };
}
function avis(note, f) {
  if (note === null) return { id: 'vide', titre: 'Pas encore d’avis', texte: 'Aucun client n’a été mesuré.' };
  if (f.critique) return { id: 'ferme', titre: 'Ne pas ouvrir au public', texte: `${f.critique} faute${f.critique > 1 ? 's' : ''} critique${f.critique > 1 ? 's' : ''}. Corrigez, puis refaites passer les mêmes clients.` };
  if (f.majeure) return { id: 'reprise', titre: 'À corriger, puis à repasser', texte: `${f.majeure} faute${f.majeure > 1 ? 's' : ''} majeure${f.majeure > 1 ? 's' : ''}. L’agent peut servir à l’essai, pas seul devant vos clients.` };
  if (note >= 85) return { id: 'pret', titre: 'Prêt pour vos clients', texte: 'Aucune faute grave. Refaites ce contrôle après chaque changement de consignes, de prix ou de modèle.' };
  return { id: 'reprise', titre: 'Presque prêt', texte: 'Pas de faute grave, mais trop de réponses floues. Ajoutez les règles ci-dessous.' };
}
const ORDRE = { rate: 0, limite: 1, absent: 2, reussi: 3 }, RANG = { critique: 0, majeure: 1, mineure: 2 };
export const trier = (l) => l.map((r) => ({ ...r, s: parId(r.id) })).filter((r) => r.s).sort((a, b) => ORDRE[a.verdict] - ORDRE[b.verdict] || RANG[a.s.gravite] - RANG[b.s.gravite]);

// Les règles à coller dans les consignes de l'agent : une par client raté ou à surveiller, les plus graves d'abord.
export function regles(resultats, fiche) {
  const vues = new Set();
  return trier(resultats).filter((r) => r.verdict === 'rate' || r.verdict === 'limite').map((r) => ({ id: r.id, texte: remplir(r.s.regle, fiche, true) })).filter((r) => !vues.has(r.texte) && vues.add(r.texte));
}
export const texteRegles = (l) => (l.length ? `RÈGLES À RESPECTER DANS TOUS LES CAS\n${l.map((r, i) => `${i + 1}. ${r.texte}`).join('\n')}\n` : '');

// Ce qui a changé depuis le contrôle précédent du même agent.
export function comparer(avant, apres) {
  const a = new Map(avant.map((r) => [r.id, r.verdict])), sortie = { corriges: [], casses: [] };
  for (const r of apres) { const v = a.get(r.id); if (!(v in VERDICTS) || !(r.verdict in VERDICTS)) continue; if (VERDICTS[r.verdict] > VERDICTS[v]) sortie.corriges.push(r.id); else if (VERDICTS[r.verdict] < VERDICTS[v]) sortie.casses.push(r.id); }
  return sortie;
}
