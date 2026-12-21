import { API } from './config.js';
import { source as seule } from './source-locale.js';
import { source as reliee } from './source-distante.js';
export const source = API ? reliee : seule;
