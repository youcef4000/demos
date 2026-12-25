import { readFileSync } from 'node:fs';
import { Prix } from '../../../sites/chhal/js/prix.js';
// Une copie figée des vrais relevés du 24 décembre 2026 : les tests ne dépendent ni du réseau ni du jour.
export const LE = Date.parse('2026-12-25T10:00:00Z'), DONNEES = JSON.parse(readFileSync(new URL('./fixtures/prix.json', import.meta.url), 'utf8'));
export const prix = (o = {}) => new Prix(structuredClone(DONNEES), { maintenant: () => LE, ...o });
