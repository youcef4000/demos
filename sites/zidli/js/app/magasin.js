// Le magasin : son allure, sa carte, ses infos, son affiche, son équipe, sa formule.
import { DEMO, appeler } from '../api.js';
import { dessiner, enBlob, FORMATS } from '../affiche.js';
import { ico } from '../icones.js';
import { jourMois, LANGUES, langue, parler, retenir, somme } from '../langues.js';
import { MARQUE, PRIX } from '../offres.js';
import { $, $$, bulle, copier, feuille, html, lienCarte, lienMessage, qr, racine, telecharger } from '../outils.js';
import { allure } from './allure.js';
import { apercu, legendeApercu } from './apercu.js';
import { S, appel, argent, lireMontant, pays, symbole, t, tenter } from './commun.js';
import { nouveauMagasin } from './entree.js';

export function magasin(zone, vers = '') {
  const b = S.boutique, r = b.regles, tarif = PRIX[pays().zone], prix = (n) => somme(n * 100, tarif.monnaie);
  const ligne = (id, icone, titre, sous) => `<li><button type="button" class="ligne" data-ouvrir="${id}">${ico(icone)}<span class="n"><b>${titre}</b><small>${sous}</small></span>${ico('caret-right', 'sens')}</button></li>`;
  zone.innerHTML = `<h1>${t('b.titre')}</h1><div class="devanture-reglages"><div class="vue">${apercu(b, Math.max(r.avance, Math.round(r.objectif * 0.6)))}${legendeApercu()}</div><ul class="liste reglages">
    ${ligne('allure', 'palette', t('b.allure'), t('b.allure.t'))}${ligne('regle', 'gift', t('b.regle'), t(`b.regle.${r.mode}`, { n: r.objectif, cadeau: html(r.cadeau) }))}${ligne('affiche', 'printer', t('b.affiche'), t('b.affiche.t'))}${ligne('infos', 'map-pin', t('b.infos'), b.infos.adresse ? `<bdi>${html(b.infos.adresse)}</bdi>` : '…')}${ligne('equipe', 'users-three', t('b.equipe'), t('b.equipe.t'))}${ligne('plus', 'star', t('b.plus'), b.plus ? t('b.plus.actif', { date: jourMois(b.plus_fin) }) : t('b.plus.gratuit', { n: Math.min(b.amenes, 10), total: 10 }))}</ul></div>
    <section class="reste"><div class="rang"><span>${t('b.langue')}</span><div class="langues">${Object.entries(LANGUES).map(([l, n]) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}">${n}</button>`).join('')}</div></div>
    ${S.boutiques.length > 1 ? `<h2>${t('b.autres')}</h2><ul class="liste">${S.boutiques.map((x) => `<li><button type="button" class="ligne" data-magasin="${x.id}">${ico(x.id === b.id ? 'check' : 'storefront')}<span class="n"><b>${html(x.nom)}</b></span></button></li>`).join('')}</ul>` : ''}
    <button class="bouton doux" type="button" id="neuf">${ico('plus')}${t('b.nouveau')}</button><a class="lien" target="_blank" rel="noopener" href="${html(lienMessage('whatsapp', MARQUE.whatsapp, t('aide.bonjour', { nom: b.nom })))}">${t('b.aide')}</a><a class="lien" href="../mentions/">${t('b.conditions')}</a>${DEMO ? `<button class="lien" type="button" id="vider">${t('b.recommencer')}</button>` : `<button class="lien" type="button" id="sortir">${t('b.sortir')}</button>`}</section>`;
  for (const x of $$('[data-ouvrir]', zone)) x.onclick = () => FEUILLES[x.dataset.ouvrir](prix); for (const x of $$('[data-langue]', zone)) x.onclick = () => { parler(x.dataset.langue); retenir(x.dataset.langue); S.redessiner(true); };
  for (const x of $$('[data-magasin]', zone)) x.onclick = () => S.choisir(x.dataset.magasin); $('#neuf', zone).onclick = () => nouveauMagasin();
  $('#vider', zone)?.addEventListener('click', () => { const d = feuille(`<h2>${t('b.recommencer')}</h2><p>${t('b.recommencer.t')}</p><button class="bouton danger" type="button">${t('b.recommencer')}</button>`, { fermer: t('fermer') }); $('.danger', d).onclick = () => S.vider(); });
  $('#sortir', zone)?.addEventListener('click', async () => { await appeler('sortir').catch(() => {}); location.replace('./'); });
  if (vers && FEUILLES[vers]) FEUILLES[vers](prix);
}
const enregistrer = (d, x, bouton) => tenter(bouton, async () => { S.boutique = await appel('modifier', x); d.close(); bulle(t('garde')); S.redessiner(true); });
const FEUILLES = {
  allure() {
    const b = S.boutique, d = feuille(`<h2>${t('b.allure')}</h2><div class="vue"></div><div class="choix"></div><button class="bouton large" type="button" id="ok">${t('garder')}</button>`, { fermer: t('fermer') }), voir = (th) => { $('.vue', d).innerHTML = apercu({ ...b, theme: th }, Math.max(b.regles.avance, Math.round(b.regles.objectif * 0.6))); };
    const lire = allure($('.choix', d), b.theme, b.metier, voir); voir(b.theme); $('#ok').onclick = (e) => enregistrer(d, { theme: lire() }, e.target);
  },
  regle() {
    const b = S.boutique, r = b.regles; let mode = r.mode; const d = feuille('', { fermer: t('fermer') }), z = $('.dedans', d);
    const montrer = (o) => {
      z.innerHTML = `<h2>${t('b.regle')}</h2><form novalidate><p class="etiquette">${t('b.mode')}</p><div class="filtres">${['passages', 'montant'].map((m) => `<button type="button" data-mode="${m}" aria-pressed="${m === mode}">${t(`b.mode.${m}`)}</button>`).join('')}</div><p class="doux petit">${t('b.mode.aide')}</p>
        <label class="champ"><span>${t('b.cadeau')}</span><input name="cadeau" maxlength="80" value="${html(o.cadeau)}"></label><div class="paire"><label class="champ"><span>${t(`b.objectif.${mode}`)}</span><input name="objectif" type="number" inputmode="numeric" value="${o.objectif}"></label><label class="champ"><span>${t('b.avance')}</span><input name="avance" type="number" inputmode="numeric" value="${o.avance}"></label></div><p class="doux petit">${t('b.avance.aide')}</p>
        ${mode === 'montant' ? `<label class="champ"><span>${t('b.pas', { monnaie: symbole() })}</span><input name="pas" inputmode="decimal" value="${o.pas / 100}"></label><p class="doux" id="vaut"></p>` : ''}<button class="bouton large">${t('garder')}</button></form>`;
      const f = $('form', z), vaut = () => { const v = $('#vaut'); if (v) v.textContent = t('b.vaut', { x: argent(lireMontant(f.pas.value) * Math.max(0, f.objectif.value - f.avance.value)) }); }; vaut(); f.oninput = vaut;
      for (const m of $$('[data-mode]', f)) m.onclick = () => { if (m.dataset.mode === mode) return; mode = m.dataset.mode; montrer(mode === r.mode ? { ...r, cadeau: f.cadeau.value } : { cadeau: f.cadeau.value, objectif: mode === 'montant' ? 100 : 8, avance: mode === 'montant' ? 20 : 2, pas: { DZD: 10000, MAD: 1000, TND: 300 }[pays().monnaie] || 100 }); };
      f.onsubmit = (e) => { e.preventDefault(); enregistrer(d, { regles: { mode, cadeau: f.cadeau.value, objectif: f.objectif.value, avance: f.avance.value, ...(mode === 'montant' ? { pas: lireMontant(f.pas.value) } : {}) } }, $('.large', f)); };
    }; montrer(r);
  },
  infos() {
    const i = S.boutique.infos, d = feuille(`<h2>${t('b.infos')}</h2><form novalidate><label class="champ"><span>${t('b.nom')}</span><input name="nom" dir="auto" maxlength="40" value="${html(S.boutique.nom)}"></label><label class="champ"><span>${t('b.adresse')}</span><input name="adresse" dir="auto" maxlength="120" value="${html(i.adresse)}"></label><label class="champ"><span>${t('b.horaires')}</span><input name="horaires" dir="auto" maxlength="160" value="${html(i.horaires)}"></label><label class="champ"><span>${t('b.tel')}</span><input name="tel" type="tel" dir="ltr" maxlength="24" value="${html(i.tel)}"></label><label class="champ"><span>${t('b.avis')}</span><input name="avis" type="url" dir="ltr" placeholder="https://g.page/r/…" value="${html(i.avis)}"><small>${t('b.avis.aide')}</small></label><label class="champ"><span>${t('c.langue')}</span><select name="langue">${Object.entries(LANGUES).map(([l, n]) => `<option value="${l}"${l === S.boutique.langue ? ' selected' : ''}>${n}</option>`).join('')}</select></label><button class="bouton large">${t('garder')}</button></form>`, { fermer: t('fermer') });
    $('form', d).onsubmit = (e) => { e.preventDefault(); const { nom, langue: l, ...infos } = Object.fromEntries(new FormData(e.target)); enregistrer(d, { nom, langue: l, infos }, $('.large', e.target)); };
  },
  affiche() {
    const b = S.boutique, L = b.langue, r = b.regles, lien = lienCarte({ b: b.slug }); let format = 'a4';
    const mots = { cadeau: r.cadeau, quand: `${t(`af.${r.mode}`, { n: r.objectif }, L)}. ${t('af.avance', { n: r.avance }, L)}`, scan: t('af.scan', {}, L), rien: t('af.rien', {}, L) }; if (!r.avance) mots.quand = `${t(`af.${r.mode}`, { n: r.objectif }, L)}`;
    const d = feuille(`<h2>${t('b.affiche')}</h2><div class="filtres">${Object.keys(FORMATS).map((f) => `<button type="button" data-format="${f}" aria-pressed="${f === format}">${t(`b.affiche.${f}`)}</button>`).join('')}</div><div class="planche" aria-live="polite"></div><div class="paire"><button class="bouton" type="button" id="prendre">${ico('download-simple')}${t('b.affiche.prendre')}</button><button class="bouton nuit" type="button" id="donner">${ico('share-network')}${t('b.affiche.partager')}</button></div>`, { classe: 'affiches', fermer: t('fermer') }), nom = () => `${b.slug}-${format}.png`; let toile;
    const faire = async () => { for (const x of $$('[data-format]', d)) x.setAttribute('aria-pressed', x.dataset.format === format); toile = await dessiner(b, format, lien, mots); toile.setAttribute('role', 'img'); toile.setAttribute('aria-label', t(`b.affiche.${format}`)); $('.planche', d).replaceChildren(toile); };
    for (const x of $$('[data-format]', d)) x.onclick = () => { format = x.dataset.format; faire(); }; faire();
    $('#prendre').onclick = async () => telecharger(nom(), await enBlob(toile)); const p = $('#donner'); if (!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] })) p.remove(); else p.onclick = async () => { try { await navigator.share({ files: [new File([await enBlob(toile)], nom(), { type: 'image/png' })], text: lien }); } catch { /* fermé */ } };
  },
  async equipe() {
    const d = feuille('', { fermer: t('fermer') }), z = $('.dedans', d), montrer = (l) => {
      z.innerHTML = `<h2>${t('b.equipe')}</h2><p>${t('b.equipe.t')}</p>${l.map((e) => `<details class="membre"><summary>${html(e.prenom)}</summary><p>${t(DEMO ? 'b.equipe.demo' : 'b.equipe.scan')}</p><div class="qr-magasin">${qr(`${racine()}app/#equipe/${e.jeton}`)}</div>${DEMO ? '' : `<button class="bouton doux" type="button" data-copier="${e.jeton}">${ico('copy')}${t('x.lien')}</button>`}<button class="lien" type="button" data-oter="${e.id}">${t('b.equipe.oter')}</button></details>`).join('')}<form class="codemain"><label class="champ"><span>${t('b.equipe.prenom')}</span><input name="prenom" maxlength="30" autocomplete="off"></label><button class="bouton nuit">${t('b.equipe.ajouter')}</button></form>`;
      $('form', z).onsubmit = (e) => { e.preventDefault(); tenter($('.nuit', e.target), async () => montrer((await appel('equipe-ajouter', { prenom: new FormData(e.target).get('prenom') })).equipe)); };
      for (const x of $$('[data-oter]', z)) x.onclick = () => tenter(x, async () => montrer((await appel('equipe-oter', { id: x.dataset.oter })).equipe)); for (const x of $$('[data-copier]', z)) x.onclick = async () => (await copier(`${racine()}app/#equipe/${x.dataset.copier}`)) && bulle(t('copie'));
    }; const r = await tenter(null, () => appel('equipe')); if (r) montrer(r.equipe);
  },
  plus(prix) {
    const b = S.boutique, z = pays().zone, tarif = PRIX[z], ecrire = lienMessage('whatsapp', MARQUE.whatsapp, t('aide.bonjour', { nom: b.nom })), p = prix || ((n) => somme(n * 100, tarif.monnaie));
    const d = feuille(`<h2>${t('b.plus')}</h2><p>${t('b.plus.t')}</p>${b.plus ? `<p class="encemoment">${ico('check')}<span>${t('b.plus.actif', { date: jourMois(b.plus_fin) })}</span></p>` : `<p class="doux">${t('g.offerts', { n: Math.min(10, b.amenes), total: 10 })}</p><span class="mesure"><i style="width:${Math.min(100, b.amenes * 10)}%"></i></span>`}
      ${!DEMO && z === 'dz' ? `<label class="champ"><span>${t('b.plus.moyen')}</span><select id="moyen"><option value="edahabia">${t('b.plus.edahabia')}</option><option value="cib">CIB</option></select></label>` : ''}${b.abonne ? `<p>${t('b.plus.abonne')}</p>` : `<div class="tarifs">${['mois', 'an'].map((k) => `<button type="button" data-payer="${k}"${DEMO ? ' disabled' : ''}><b>${t(`b.plus.${k}`, { x: p(tarif[k]) })}</b>${k === 'an' ? `<small>${t('b.plus.an.d')}</small>` : ''}</button>`).join('')}</div>`}${DEMO ? `<p class="doux petit">${t('b.plus.demo')}</p>` : `<form class="codemain"><label class="champ"><span>${t('b.plus.code')}</span><input name="code" autocomplete="off" autocapitalize="characters" dir="ltr" placeholder="ZID-XXXX-XXXX"></label><button class="bouton nuit">${t('b.plus.activer')}</button></form>${b.abonne ? `<button class="lien" type="button" id="gerer">${t('b.plus.gerer')}</button>` : ''}`}<a class="bouton ${DEMO ? '' : 'creux '}large" target="_blank" rel="noopener" href="${html(ecrire)}">${ico('whatsapp-logo')}${t('b.plus.ecrire')}</a>`, { fermer: t('fermer') });
    if (DEMO) return; $('form', d).onsubmit = (e) => { e.preventDefault(); tenter($('.nuit', e.target), async () => { S.boutique = await appel('activer', { code: new FormData(e.target).get('code') }); d.close(); bulle(t('b.plus.active', { date: jourMois(S.boutique.plus_fin) })); S.redessiner(true); }); };
    for (const x of $$('[data-payer]', d)) x.onclick = () => tenter(x, async () => { const r = await appel('payer', { duree: x.dataset.payer, langue: langue(), moyen: $('#moyen')?.value }); location.href = r.url; }); $('#gerer')?.addEventListener('click', (e) => tenter(e.target, async () => { location.href = (await appel('gerer')).url; }));
  },
};
