/* Une seule façon de parler à Batima. Sans serveur (démonstration) : js/local.js. Avec le serveur : js/distant.js. */
import { API } from './config.js';
const m = await import(API ? './distant.js' : './local.js');
export const api = m.api;
export const DEMO = !API;
/* lien d'un formateur (?de=code), gardé jusqu'au premier abonnement */
try { const de = new URLSearchParams(location.search).get('de'); if (de && /^[a-z0-9-]{2,40}$/.test(de)) localStorage.setItem('batima-de', de); } catch {}
