// Choisir ses couleurs : le logo d'abord, les palettes du métier ensuite, le détail pour ceux qui veulent. Sert à la création et aux réglages.
import { ico } from '../icones.js';
import { METIERS } from '../metiers.js';
import { $, $$, bulle } from '../outils.js';
import { lireLogo, POLICES, tuile } from '../theme.js';
import { t } from './commun.js';

export function allure(zone, theme, metier, change, { detail = true } = {}) {
  let th = { ...theme }; const poser = (d) => { th = { ...th, ...d }; dessiner(); change(th); };
  function dessiner() {
    const p = METIERS[metier].couleurs;
    zone.innerHTML = `<div class="logo-choix">${th.logo ? `<span class="embleme"><img src="${th.logo}" alt=""></span>` : ''}<label class="bouton nuit">${ico('image')}${t(th.logo ? 'b.logo.changer' : 'b.logo')}<input type="file" accept="image/*" class="cache"></label>${th.logo ? `<button class="lien" type="button" data-oter>${t('b.logo.oter')}</button>` : ''}</div>
      <p class="etiquette">${t('b.palettes')}</p><div class="palettes">${p.map(([c1, c2], i) => `<button type="button" data-pal="${i}" aria-pressed="${th.c1 === c1 && th.c2 === c2}" aria-label="${c1} ${c2}">${tuile({ ...th, c1, c2 })}</button>`).join('')}</div>
      <div class="paire"><label class="champ couleur"><input type="color" data-c="c1" value="${th.c1}"><span>${t('b.c1')}</span></label><label class="champ couleur"><input type="color" data-c="c2" value="${th.c2}"><span>${t('b.c2')}</span></label></div>
      ${detail ? `<p class="etiquette">${t('b.motif')}</p><div class="palettes">${['rond', 'uni', 'pointe', 'fin'].map((m) => `<button type="button" data-motif="${m}" aria-pressed="${th.motif === m}" aria-label="${t(`b.motif.${m}`)}">${tuile({ ...th, motif: m })}</button>`).join('')}</div><p class="etiquette">${t('b.police')}</p><div class="polices">${Object.keys(POLICES).map((k) => `<button type="button" data-police-choix="${k}" aria-pressed="${th.police === k}" style="font-family:${POLICES[k].replaceAll('"', "'")};font-weight:${k === 'ronde' ? 900 : 400}">${{ ronde: 'Zidli', elegante: 'Zidli', affiche: 'ZIDLI', main: 'Zidli' }[k]}</button>`).join('')}</div>` : ''}`;
    $('input[type=file]', zone).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { poser(await lireLogo(f)); } catch { bulle(t('b.logo.non'), 'non'); } };
    const o = $('[data-oter]', zone); if (o) o.onclick = () => poser({ logo: '' }); for (const b of $$('[data-pal]', zone)) b.onclick = () => poser({ c1: p[b.dataset.pal][0], c2: p[b.dataset.pal][1] });
    for (const b of $$('[data-c]', zone)) { b.oninput = () => change({ ...th, [b.dataset.c]: b.value }); b.onchange = () => poser({ [b.dataset.c]: b.value }); }
    for (const b of $$('[data-motif]', zone)) b.onclick = () => poser({ motif: b.dataset.motif }); for (const b of $$('[data-police-choix]', zone)) b.onclick = () => poser({ police: b.dataset.policeChoix });
  }
  dessiner(); return () => th;
}
