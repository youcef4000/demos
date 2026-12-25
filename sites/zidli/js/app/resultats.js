// Ce que ça rapporte. Trois couleurs, toujours les mêmes : gris pour ceux qui sont venus seuls, orange pour les amis, violet pour les voisins.
import { jourMois, nombre } from '../langues.js';
import { $, $$, html } from '../outils.js';
import { S, appel, argent, t } from './commun.js';

let jours = 30; const SERIES = ['comptoir', 'ami', 'voisin'];
export async function resultats(zone) {
  const r = await appel('resultats', { jours }), n = r.ami + r.voisin, pct = r.secondes.sur ? Math.round((r.secondes.n / r.secondes.sur) * 100) : 0;
  const tuile = (valeur, quoi, detail, plus = '') => `<div class="chiffre"><b>${valeur}</b><h3>${quoi}</h3><p>${detail}</p>${plus}</div>`;
  zone.innerHTML = `<header class="tete"><h1>${t('r.titre')}</h1><div class="filtres" role="group">${[7, 30, 90].map((j) => `<button type="button" data-jours="${j}" aria-pressed="${j === jours}">${t('r.jours', { n: j })}</button>`).join('')}</div></header>
    <section class="hero"><p class="enorme"><b>${nombre(n)}</b> ${t('r.amenes', { n })}</p><p>${n ? t('r.amenes.d', { ami: r.ami, voisin: r.voisin }) : t('r.amenes.zero')}</p>${r.amenes_montant ? `<p class="argent">${t('r.argent', { x: argent(r.amenes_montant) })}</p>` : ''}</section>
    <section class="graphe"><h2>${t('r.nouveaux')}</h2><ul class="legende">${SERIES.map((s) => `<li><i class="s-${s}"></i>${t(`r.${s}`)}</li>`).join('')}</ul>${barres(r.semaines)}<details><summary>${t('r.tableau')}</summary><table><thead><tr><th></th>${SERIES.map((s) => `<th scope="col">${t(`r.${s}`)}</th>`).join('')}</tr></thead><tbody>${r.semaines.map((s) => `<tr><th scope="row">${jourMois(s.de)}</th>${SERIES.map((k) => `<td>${s[k]}</td>`).join('')}</tr>`).join('')}</tbody></table></details></section>
    <section class="suivre"><h2>${t('r.trois')}</h2><p class="doux">${t('r.trois.t')}</p><div class="chiffres">${tuile(nombre(r.actives), t('r.actives'), t('r.actives.d', { n: r.clients }))}${tuile(r.secondes.sur >= 5 ? `<span dir="ltr">${pct} %</span>` : '…', t('r.seconde'), r.secondes.sur >= 5 ? t('r.seconde.d', r.secondes) : t('r.seconde.zero'), r.secondes.sur >= 5 ? `<span class="mesure"><i style="width:${pct}%"></i></span>` : '')}${tuile(nombre(r.cadeaux), t('r.remis'), t(r.cadeaux || r.passages < 30 ? 'r.remis.d' : 'r.remis.zero'))}</div></section>
    <section class="suivre"><h2>${t('r.autres')}</h2><div class="chiffres">${tuile(nombre(r.passages), t('r.passages'), t('r.passages.d', { x: argent(r.montant) }))}${tuile(nombre(r.revenus), t('r.revenus'), `${t('r.revenus.d', { n: r.ecrits, x: argent(r.revenus_montant) })}${r.autos ? ` ${t('r.autos', { n: r.autos, revenus: r.autos_revenus })}` : ''}`)}${tuile(nombre(r.envoyes), t('r.envoyes'), t('r.envoyes.d', { n: r.voisin }))}</div></section>
    ${r.sources.length ? `<section class="rangs"><h2>${t('r.sources')}</h2><p class="doux">${t('r.sources.t')}</p>${rangs(r.sources.map((x) => [t(`s.${x.lieu}`), x.n]))}</section>` : ''}
    ${r.equipe.length ? `<section class="rangs"><h2>${t('r.equipe')}</h2><table><thead><tr><th></th><th scope="col">${t('r.equipe.cartes')}</th><th scope="col">${t('r.passages')}</th></tr></thead><tbody>${r.equipe.map((x) => `<tr><th scope="row">${html(x.nom)}</th><td>${x.cartes}</td><td>${x.passages}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <p class="honnete">${t('r.honnete')}</p>`;
  for (const b of $$('[data-jours]', zone)) b.onclick = () => { jours = Number(b.dataset.jours); S.redessiner(); }; survol($('.graphe', zone), r.semaines);
}
const rangs = (l) => { const max = Math.max(...l.map((x) => x[1])); return `<ul class="barres">${l.map(([nom, n]) => `<li><span>${html(nom)}</span><i style="width:${Math.max(3, (n / max) * 100)}%"></i><b>${nombre(n)}</b></li>`).join('')}</ul>`; };
// des colonnes empilées : deux points d'écart entre les morceaux, le bout arrondi, une seule échelle
function barres(l) {
  const L = innerWidth < 700 ? 354 : 640, H = 220, bas = 28, haut = 14, g = 30, total = (s) => SERIES.reduce((a, k) => a + s[k], 0), max = Math.max(4, ...l.map(total)), pas = max > 40 ? 20 : max > 20 ? 10 : max > 8 ? 5 : 2, sommet = Math.ceil(max / pas) * pas, y = (v) => haut + (H - haut - bas) * (1 - v / sommet), larg = (L - g) / l.length, w = Math.min(24, larg * 0.55);
  const traits = Array.from({ length: sommet / pas + 1 }, (_, i) => i * pas).map((v) => `<line x1="${g}" x2="${L}" y1="${y(v)}" y2="${y(v)}" class="${v ? 'grille' : 'base'}"/><text x="${g - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const cols = l.map((s, i) => { const x = g + larg * i + (larg - w) / 2; let cumul = 0; const presents = SERIES.filter((k) => s[k]); return `<g class="col" data-i="${i}">${presents.map((k, j) => { const y1 = y(cumul), y0 = y((cumul += s[k])), h = y1 - y0 - (j ? 2 : 0), r = j === presents.length - 1 ? Math.min(4, h) : 0; return `<path class="s-${k}" d="M${x} ${y0 + h}V${y0 + r}Q${x} ${y0} ${x + r} ${y0}H${x + w - r}Q${x + w} ${y0} ${x + w} ${y0 + r}V${y0 + h}Z"/>`; }).join('')}<rect x="${g + larg * i}" y="0" width="${larg}" height="${H - bas}" fill="transparent"/>${i % (L < 400 ? 4 : 3) === 0 ? `<text x="${i === l.length - 1 ? L : x + w / 2}" y="${H - 8}" text-anchor="${i === l.length - 1 ? 'end' : 'middle'}">${html(jourMois(s.de))}</text>` : ''}</g>`; }).join('');
  return `<div class="dessin" dir="ltr"><svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${t('r.nouveaux')}">${traits}${cols}</svg><div class="infobulle" hidden></div></div>`;
}
function survol(zone, l) {
  const b = $('.infobulle', zone), d = $('.dessin', zone);
  const montrer = (g) => { const s = l[g.dataset.i], r = g.querySelector('rect').getBoundingClientRect(), z = d.getBoundingClientRect(); b.hidden = false; b.dir = document.documentElement.dir; b.innerHTML = `<b>${t('r.semaine', { date: jourMois(s.de) })}</b>${SERIES.map((k) => `<span><i class="s-${k}"></i>${t(`r.${k}`)}<em>${s[k]}</em></span>`).join('')}`; b.style.left = `${Math.min(z.width - b.offsetWidth, Math.max(0, r.left - z.left + r.width / 2 - b.offsetWidth / 2))}px`; for (const x of $$('.col', zone)) x.classList.toggle('pale', x !== g); };
  for (const g of $$('.col', zone)) { g.onpointerenter = () => montrer(g); g.onclick = () => montrer(g); } d.onpointerleave = () => { b.hidden = true; for (const x of $$('.col', zone)) x.classList.remove('pale'); };
}
