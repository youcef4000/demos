// Les codes d'activation, vendus de la main à la main : ZID-7K2M-9QXA. La base n'en garde que l'empreinte.
import { createHmac, randomInt } from 'node:crypto';

const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I, O, 0 ni 1, qu'on confond en les recopiant
export const lireCarte = (v) => { const x = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^ZID(?=.{8}$)/, ''); return /^[A-Z2-9]{8}$/.test(x) ? x : ''; };
export const empreinte = (secret, x) => createHmac('sha256', secret).update(`carte|${lireCarte(x)}`).digest('hex');
export function fabriquer(base, secret, { nombre = 1, jours, note = '', le = Date.now() }) {
  if (!Number.isInteger(nombre) || nombre < 1 || nombre > 500) throw new Error('Entre 1 et 500 codes à la fois.'); if (!Number.isInteger(jours) || jours < 1 || jours > 800) throw new Error('Durée inconnue : mois, an, ou un nombre de jours.');
  const l = []; base.ensemble(() => { while (l.length < nombre) { const x = Array.from({ length: 8 }, () => LETTRES[randomInt(LETTRES.length)]).join(''); if (base.pre('INSERT INTO cartes (empreinte, jours, note, cree_le) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING').run(empreinte(secret, x), jours, String(note).slice(0, 80), le).changes) l.push(`ZID-${x.slice(0, 4)}-${x.slice(4)}`); } }); return l;
}
