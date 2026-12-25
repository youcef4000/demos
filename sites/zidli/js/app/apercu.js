// La carte telle que le client la verra, en petit. Se met à jour pendant qu'on choisit.
import { t } from './commun.js';
import { mot } from '../langues.js';
import { METIERS } from '../metiers.js';
import { html } from '../outils.js';
import { embleme, POLICES, styleDe } from '../theme.js';
import { progression } from './commun.js';

const DIT = { passages: ['Encore {n} passages avant :', 'بقي لك {n} من الزيارات للحصول على:', '{n} more visits until:'], montant: ['Encore {n} points avant :', 'بقي لك {n} نقطة للحصول على:', '{n} more points until:'] };
export function apercu(b, points = null) {
  const r = b.regles, L = b.langue, p = points ?? r.avance, gras = b.theme.police === 'ronde' ? 900 : 400;
  return `<div class="apercu" style="${styleDe(b.theme)}" lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}"><header>${embleme(b)}<b style="font-family:${POLICES[b.theme.police].replaceAll('"', "'")};font-weight:${gras}${b.theme.police === 'affiche' ? ';text-transform:uppercase' : ''}">${html(b.nom || mot(METIERS[b.metier].noms, L))}</b></header><div class="banne"></div><div class="fond"><p>${mot(DIT[r.mode], L).replace('{n}', r.objectif - p)}</p><strong>${html(r.cadeau)}</strong>${progression(b, p)}</div></div>`;
}
export const legendeApercu = () => `<p class="doux petit">${t('apercu')}</p>`;
