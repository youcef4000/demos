// Entrer : se connecter (site installé), ou créer sa carte en trois étapes, avec l'aperçu qui change sous les yeux.
import { CLE, DEMO, appeler, demo } from '../api.js';
import { ico } from '../icones.js';
import { LANGUES, langue, mot, parler, retenir } from '../langues.js';
import { METIERS, preparer } from '../metiers.js';
import { $, $$, html } from '../outils.js';
import { PAYS } from '../pays.js';
import { allure } from './allure.js';
import { apercu, legendeApercu } from './apercu.js';
import { nomMetier, nomPays, S, t, tenter } from './commun.js';

const q = new URLSearchParams(location.search); export const VOISIN = q.get('voisin') || '';
const cadre = (contenu, cote = '') => `<div class="entree"><header><a class="marque" href="../"><img src="../img/mot.svg" alt="Zidli"></a><div class="langues">${Object.keys(LANGUES).map((l) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}">${l === 'ar' ? 'ع' : l.toUpperCase()}</button>`).join('')}</div></header><main>${contenu}</main>${cote ? `<aside>${cote}</aside>` : ''}</div>`;
const langues = (refaire) => { for (const b of $$('.entree [data-langue]')) b.onclick = () => { parler(b.dataset.langue); retenir(b.dataset.langue); refaire(); }; };
export const deviner = () => { const f = Intl.DateTimeFormat().resolvedOptions().timeZone; return Object.keys(PAYS).find((p) => PAYS[p].fuseau === f) || (/^America\//.test(f) ? 'US' : /^Europe\//.test(f) ? 'FR' : 'DZ'); };

// ── Le site installé : une adresse, un code
export function connexion(zone, apres) {
  let mail = '';
  const un = () => { zone.innerHTML = cadre(`<h1>${t('e.titre')}</h1><p class="chapeau">${t('e.texte')}</p><form novalidate><label class="champ"><span>${t('e.mail')}</span><input name="mail" type="email" autocomplete="email" inputmode="email" dir="ltr" value="${html(mail)}"><small>${t('e.mail.aide')}</small></label><button class="bouton large">${t('e.recevoir')}</button></form>`); langues(un); $('form', zone).onsubmit = (e) => { e.preventDefault(); mail = new FormData(e.target).get('mail').trim(); tenter($('.large', e.target), async () => { await appeler('entrer', { mail, langue: langue() }); deux(); }); }; };
  const deux = () => { zone.innerHTML = cadre(`<h1>${t('e.code')}</h1><p class="chapeau">${t('e.code.aide', { mail: html(mail) })}</p><form novalidate><label class="champ"><span class="cache">${t('e.code')}</span><input name="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" dir="ltr"></label><button class="bouton large">${t('e.entrer')}</button><button class="lien" type="button" id="autre">${t('e.autre')}</button></form>`); langues(deux); $('#autre').onclick = un; $('.code').focus(); $('form', zone).onsubmit = (e) => { e.preventDefault(); tenter($('.large', e.target), async () => { await appeler('code', { mail, code: new FormData(e.target).get('code') }); await apres(); }); }; };
  un();
}
// ── La démonstration : créer, ou regarder un exemple
export function bienvenue(zone) {
  zone.innerHTML = cadre(`<h1>${t('e.titre')}</h1><p class="chapeau">${t('e.texte')}</p><div class="paire"><button class="bouton" type="button" id="creer">${t('e.creer')}</button><button class="bouton creux" type="button" id="voir">${t('e.exemple')}</button></div><p class="doux">${t('demo.essai')}</p>`, apercu({ ...modele('cafe', deviner(), langue()), nom: { dz: 'Café Atlas', eu: 'Café Lune', us: 'Moonrise Coffee' }[PAYS[deviner()].zone] }, 6));
  langues(() => bienvenue(zone)); $('#creer').onclick = () => nouveauMagasin(); $('#voir').onclick = () => ouvrirExemple({});
}
const modele = (metier, pays, l) => ({ nom: '', metier, pays, langue: l, ...preparer(metier, pays, l) });
export async function ouvrirExemple(x) {
  const p = x.pays || deviner(), zone = $('#app'); zone.innerHTML = `<div class="patience">${ico('storefront')}<p>${t('prepare')}</p></div>`; await new Promise((ok) => setTimeout(ok, 60));
  const { semer } = await import('../exemple.js'), { depot } = await demo(), z = PAYS[p].zone, metier = METIERS[x.metier] ? x.metier : 'cafe', noms = { cafe: { dz: 'Café Atlas', eu: 'Café Lune', us: 'Moonrise Coffee' } };
  const s = semer({ nom: x.nom || noms[metier]?.[z] || nomMetier(metier).split(',')[0], metier, pays: p, langue: x.langue || langue(), theme: x.theme, infos: x.nom ? {} : { adresse: { dz: '8 rue Didouche, Alger', eu: '15 rue du Marché', us: '218 Maple St' }[z], horaires: { dz: '7 h – 22 h', eu: '8 h – 19 h', us: '7 am – 7 pm' }[z] } });
  const texte = s.depot.ecrit(); try { localStorage.setItem(CLE, texte); localStorage.setItem('zidli-exemple', '1'); } catch { /* navigation privée */ } depot.lire(texte); S.exemple = true; await S.ouvrir(); if (!x.discret) history.replaceState(null, '', './');
}
// ── Trois étapes
export function nouveauMagasin() {
  const zone = $('#app'); let b = modele(METIERS[q.get('metier')] ? q.get('metier') : 'cafe', deviner(), langue()), etape = 1, theme = null; b.nom = (q.get('nom') || '').slice(0, 40);
  const revenir = S.boutique && !S.exemple ? () => S.redessiner(true) : null;
  const preparerModele = (d) => { const nom = b.nom; b = { ...modele(d.metier ?? b.metier, d.pays ?? b.pays, d.langue ?? b.langue), nom }; if (theme) b.theme = theme; };
  const voir = () => { const v = $('.vue', zone); if (v) v.innerHTML = apercu(b) + legendeApercu(); };
  function dessiner() {
    const corps = etape === 1 ? `<h1>${t('c1.titre')}</h1><form novalidate><label class="champ"><span>${t('c.nom')}</span><input name="nom" maxlength="40" autocomplete="organization" value="${html(b.nom)}"></label><label class="champ"><span>${t('c.metier')}</span><select name="metier">${Object.keys(METIERS).map((m) => `<option value="${m}"${m === b.metier ? ' selected' : ''}>${nomMetier(m)}</option>`).join('')}</select></label><div class="paire"><label class="champ"><span>${t('c.pays')}</span><select name="pays">${Object.keys(PAYS).map((p) => `<option value="${p}"${p === b.pays ? ' selected' : ''}>${nomPays(p)}</option>`).join('')}</select></label><label class="champ"><span>${t('c.langue')}</span><select name="langue">${Object.entries(LANGUES).map(([l, n]) => `<option value="${l}"${l === b.langue ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div><button class="bouton large">${t('suite')}</button></form>`
      : etape === 2 ? `<h1>${t('c2.titre')}</h1><p class="chapeau">${t('c2.texte')}</p><div class="choix"></div><button class="bouton large" type="button" id="suite">${t('suite')}</button><button class="lien" type="button" id="arriere">${t('retour')}</button>`
        : `<h1>${t('c3.titre')}</h1><p class="chapeau">${t('c3.texte')}</p><form novalidate><label class="champ"><span>${t('b.cadeau')}</span><input name="cadeau" maxlength="80" value="${html(b.regles.cadeau)}"></label><label class="champ"><span>${t('g.retour.cadeau')}</span><input name="retour" maxlength="80" value="${html(b.regles.retour.cadeau)}"></label><button class="bouton large">${t('c3.fin')}</button><button class="lien" type="button" id="arriere">${t('retour')}</button></form>`;
    zone.innerHTML = cadre(`<p class="doux etape">${t('etape', { n: etape })}</p>${corps}${etape === 1 && revenir ? `<button class="lien" type="button" id="abandon">${t('annuler')}</button>` : ''}`, '<div class="vue"></div>'); voir(); langues(() => { preparerModele({ langue: langue() }); dessiner(); }); scrollTo(0, 0);
    $('#arriere')?.addEventListener('click', () => { etape--; dessiner(); }); $('#abandon')?.addEventListener('click', revenir); const f = $('form', zone);
    if (etape === 1) { f.nom.oninput = () => { b.nom = f.nom.value; voir(); }; for (const k of ['metier', 'pays', 'langue']) f[k].onchange = () => { if (k === 'metier') theme = null; preparerModele({ [k]: f[k].value }); voir(); }; f.onsubmit = (e) => { e.preventDefault(); b.nom = f.nom.value.trim(); if (!b.nom) { f.nom.focus(); return tenter(null, async () => { throw Object.assign(new Error(), { code: 'nom' }); }); } etape = 2; dessiner(); }; if (matchMedia('(pointer: fine)').matches) f.nom.focus(); }
    else if (etape === 2) { const lire = allure($('.choix', zone), b.theme, b.metier, (x) => { b.theme = x; theme = x; voir(); }, { detail: false }); $('#suite').onclick = () => { b.theme = theme = lire(); etape = 3; dessiner(); }; }
    else { f.cadeau.oninput = () => { b.regles.cadeau = f.cadeau.value; voir(); }; f.onsubmit = (e) => { e.preventDefault(); tenter($('.large', f), async () => {
      if (DEMO && S.exemple) { const { depot } = await demo(); depot.lire(''); S.exemple = false; try { localStorage.removeItem('zidli-exemple'); } catch { /* rien */ } }
      const n = await appeler('creer', { nom: b.nom, metier: b.metier, pays: b.pays, langue: b.langue, fuseau: PAYS[b.pays].fuseau, theme: b.theme, voisin: VOISIN || undefined }); await appeler('modifier', { boutique: n.id, regles: { cadeau: f.cadeau.value, retour: { cadeau: f.retour.value } } }); history.replaceState(null, '', './'); await S.ouvrir(n.id);
    }); }; }
  }
  dessiner();
}
export { mot };
