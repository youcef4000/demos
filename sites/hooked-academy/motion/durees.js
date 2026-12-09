// Durée des scènes d'une leçon, sans navigateur : partagée par le moteur des vidéos (motion/engine.js, kit.js)
// et par le serveur (durées des leçons fermées envoyées sans leur contenu, server/plateforme.js).

/** Durée de base de chaque type de scène (sans voix enregistrée). */
export const BASE = {
  title: 4.2, big: 4.6, quote: 5, stat: 4.6, cards: 6, grid: 6, steps: 7, checklist: 6.5, compare: 7,
  formula: 6, flow: 7, funnel: 6, curve: 7, timeline: 8, prompt: 9, chat: 8, wave: 6, storyboard: 8,
  camera: 10, ratio: 8, layers: 8, scan: 9, price: 7, phone: 7, anatomy: 10, acronym: 8, table: 9, hooks: 8, outro: 4.2,
  // Formation Sites & Apps (scenes-dev.js)
  terminal: 9, code: 9, browser: 8, tree: 7, diff: 8, gitgraph: 8, alert: 9,
};

/** Durée d'une scène sans voix enregistrée : d'après le texte à dire, entre la base et 24 s. */
export function autoDuration(sc, base = 4) {
  const n = String(sc.say || '').split(/\s+/).filter(Boolean).length;
  return Math.min(24, Math.max(base, n / 2.1 + 2));
}

export const sceneDuration = (sc) => +(sc.d ?? autoDuration(sc, BASE[sc.type] ?? 5)).toFixed(2);
