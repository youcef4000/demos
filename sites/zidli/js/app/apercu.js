// La carte telle que le client la verra, en petit. Se met à jour pendant qu'on choisit.
import { t } from './commun.js';
import { dessinCarte } from '../dessin.js';
import { monnaieDe, mot, somme } from '../langues.js';
import { METIERS } from '../metiers.js';
import { html } from '../outils.js';
import { menu, prochain } from '../regles.js';
import { embleme, POLICES, styleDe } from '../theme.js';

const DIT = { passages: ['Encore {n} passages avant :', 'بقي لك {n} من الزيارات للحصول على:', '{n} more visits until:'], montant: ['Encore {n} points avant :', 'بقي لك {n} نقطة للحصول على:', '{n} more points until:'], cagnotte: ['Votre cagnotte :', 'رصيدك:', 'Your balance:'] };
export const demiPlein = (r) => (r.mode === 'cagnotte' ? Math.round(r.objectif * 0.6) : Math.max(r.avance, Math.round(menu(r)[0].cout * 0.6)));
export function apercu(b, points = null) {
  const r = b.regles, L = b.langue, p = points ?? r.avance, gras = b.theme.police === 'ronde' ? 900 : 400, x = r.mode === 'cagnotte' ? null : prochain(r, p);
  return `<div class="apercu" style="${styleDe(b.theme)}" lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}"><header>${embleme(b)}<b style="font-family:${POLICES[b.theme.police].replaceAll('"', "'")};font-weight:${gras}${b.theme.police === 'affiche' ? ';text-transform:uppercase' : ''}">${html(b.nom || mot(METIERS[b.metier].noms, L))}</b></header><div class="banne"></div><div class="fond"><p>${mot(DIT[r.mode], L).replace('{n}', x ? Math.max(0, x.cout - p) : '')}</p><strong>${x ? html(x.cadeau) : `<bdi>${somme(p, monnaieDe(b.pays), L)}</bdi>`}</strong>${dessinCarte(b, p, { serre: true, l: L })}</div></div>`;
}
export const legendeApercu = () => `<p class="doux petit">${t('apercu')}</p>`;
