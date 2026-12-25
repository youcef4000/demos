// La carte, dessinée une seule fois : des cases à tamponner, une jauge ou une cagnotte. Sert à l'aperçu, au comptoir et à la carte du client.
import { ico } from './icones.js';
import { langue, monnaieDe, nombre, somme } from './langues.js';
import { METIERS } from './metiers.js';
import { menu, sommet } from './regles.js';

const LARGEUR = (n) => (n > 12 ? 6 : n === 8 || n === 12 ? 4 : n === 6 || n === 9 || n === 3 ? 3 : 5), SERRE = (n) => (n > 12 ? 10 : n > 6 ? Math.ceil(n / 2) : n);
// avant : le solde d'avant ce passage, pour que les nouvelles cases se posent sous les yeux
export function dessinCarte(b, points, { avant = -1, serre = false, l = langue() } = {}) {
  const r = b.regles || b, total = sommet(r), cadeaux = menu(r), pct = (x) => Math.min(100, (x / (total || 1)) * 100), jauge = (reperes = '') => `<div class="jauge" role="img" aria-label="${points} / ${total}"><i style="width:${Math.max(4, pct(points))}%"></i>${reperes}</div>`;
  if (r.mode === 'cagnotte') { const x = (n) => somme(n, monnaieDe(b.pays), l); return points >= total ? '' : `${jauge()}<p class="doux compte"><bdi>${x(points)}</bdi> / <bdi>${x(total)}</bdi></p>`; }
  if (r.mode === 'montant' || total > 20) return `${jauge(cadeaux.length > 1 ? cadeaux.map((g) => `<b class="repere${points >= g.cout ? ' atteint' : ''}" style="inset-inline-start:${g.cout === total ? 'calc(100% - 26px)' : `calc(${pct(g.cout)}% - 13px)`}">${ico('gift')}</b>`).join('') : '')}<p class="doux compte">${nombre(points, l)} / ${nombre(total, l)}</p>`;
  const buts = new Set(cadeaux.map((g) => g.cout)), dessin = METIERS[b.metier]?.icone || 'star';
  return `<div class="cases" style="--col:${(serre ? SERRE : LARGEUR)(total)}" role="img" aria-label="${points} / ${total}">${Array.from({ length: total }, (_, i) => { const plein = i < points, but = buts.has(i + 1); return `<span class="case${plein ? ' pleine' : ''}${but ? ' but' : ''}${avant >= 0 && plein && i >= avant ? ' neuve' : ''}">${but ? ico('gift') : plein ? ico(dessin) : i + 1}</span>`; }).join('')}</div>`;
}
