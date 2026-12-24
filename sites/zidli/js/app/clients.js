// Les clients : qui vient, qui s'éloigne, qui amène du monde. Et la fiche de chacun.
import { ico } from '../icones.js';
import { heure, ilYA, jourMois, nombre, vir } from '../langues.js';
import { DEMO } from '../api.js';
import { $, $$, bulle, feuille, html, lienCarte, qr, telecharger } from '../outils.js';
import { joli } from '../pays.js';
import { passage, nouveauClient } from './caisse.js';
import { ecrireA } from './ecrire.js';
import { S, appel, argent, initiale, progression, provenance, t, tenter, vide } from './commun.js';

const FILTRES = { tous: () => true, fideles: (c) => c.passages >= 4 && !c.absent, absents: (c) => c.absent, unefois: (c) => c.passages === 1, cadeau: (c) => c.cadeaux.some((g) => g.des_le <= Date.now()), amenes: (c) => c.origine === 'ami' || c.origine === 'voisin' };
let filtre = 'tous', combien = 30;
const plat = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export async function clients(zone) {
  const { clients: l } = await appel('clients'); if (!l.length) { zone.innerHTML = vide('users-three', t('l.vide'), t('l.vide.t'), `<button class="bouton" type="button" id="donner">${t('x.titre')}</button>`); $('#donner', zone).onclick = nouveauClient; return; }
  zone.innerHTML = `<h1>${t('l.titre')}</h1><div class="chercher"><label class="cache" for="qc">${t('k.chercher')}</label>${ico('magnifying-glass')}<input id="qc" type="search" autocomplete="off" placeholder="${t('k.chercher')}"></div><div class="filtres" role="group">${Object.keys(FILTRES).map((k) => `<button type="button" data-filtre="${k}" aria-pressed="${k === filtre}">${t(`l.${k}`)} <b>${l.filter(FILTRES[k]).length}</b></button>`).join('')}</div><ul class="liste clients"></ul><button class="bouton doux" type="button" id="plus">${t('l.plus')}</button><button class="lien" type="button" id="csv">${ico('download-simple')} ${t('l.export')}</button>`;
  const liste = $('.clients', zone), q = $('#qc', zone);
  const remplir = () => { const s = plat(q.value.trim()), n = s.replace(/\D/g, ''), v = l.filter(FILTRES[filtre]).filter((c) => !s || plat(c.prenom).includes(s) || (n.length > 2 && c.tel?.includes(n.replace(/^0+/, '')))); $('#plus', zone).hidden = v.length <= combien;
    liste.innerHTML = v.length ? v.slice(0, combien).map((c) => `<li><button type="button" class="ligne" data-id="${c.id}">${initiale(c)}<span class="n"><b>${html(c.prenom)}</b><small>${c.dernier_le ? ilYA(c.dernier_le) : t('l.jamais')}${c.passages ? `${vir()}${t('p.nieme', { n: c.passages })}` : ''}</small></span>${c.absent ? `<span class="etat loin">${t('l.absents')}</span>` : c.fete !== null && c.fete <= 7 ? `<span class="aprendre">${ico('cake')}</span>` : c.cadeaux.some((g) => g.des_le <= Date.now()) ? `<span class="aprendre">${ico('gift')}</span>` : ''}${ico('caret-right', 'sens')}</button></li>`).join('') : `<li class="doux">${t('l.aucun')}</li>`; for (const b of $$('[data-id]', liste)) b.onclick = () => ouvrirFiche(b.dataset.id); };
  q.oninput = remplir; for (const b of $$('[data-filtre]', zone)) b.onclick = () => { filtre = b.dataset.filtre; combien = 30; for (const x of $$('[data-filtre]', zone)) x.setAttribute('aria-pressed', x === b); remplir(); }; $('#plus', zone).onclick = () => { combien += 60; remplir(); };
  $('#csv', zone).onclick = () => { const cel = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; }, jour = (x) => (x ? new Date(x).toISOString().slice(0, 10) : ''); telecharger(`clients-${S.boutique.slug}.csv`, new Blob([`\ufeff${[['prenom', 'telephone', 'accord_messages', 'origine', 'passages', 'montant', 'points', 'premier_passage', 'dernier_passage'], ...l.map((c) => [c.prenom, joli(c.tel, S.boutique.pays), c.accord ? 'oui' : 'non', c.origine, c.passages, c.total / 100, c.points, jour(c.premier_le), jour(c.dernier_le)])].map((x) => x.map(cel).join(';')).join('\r\n')}`], { type: 'text/csv' })); };
  remplir();
}
export async function ouvrirFiche(id) {
  let c = await tenter(null, () => appel('fiche', { client: id })); if (!c) return; const d = feuille('', { classe: 'fiche', fermer: t('fermer'), apres: () => S.redessiner() }), zone = $('.dedans', d);
  const montrer = () => {
    zone.innerHTML = `<header class="quiest">${initiale(c)}<div><h2>${html(c.prenom)}</h2><p class="doux"><span dir="ltr">${html(joli(c.tel, S.boutique.pays))}</span>${c.par ? `<br>${provenance(c)}` : ''}</p></div></header>${progression(S.boutique, c.points)}
      <dl class="trois"><div><dd>${nombre(c.passages)}</dd><dt>${t('f.passages')}</dt></div>${c.total ? `<div><dd>${argent(c.total)}</dd><dt>${t('f.depense')}</dt></div>` : ''}<div><dd>${nombre(c.amenes)}</dd><dt>${t('f.amenes')}</dt></div></dl>
      <p class="doux">${c.rythme ? `${t('f.rythme', { n: Math.round(c.rythme) })}. ` : ''}${t('f.depuis', { date: jourMois(c.cree_le) })}.${c.absent ? ` <b class="loin">${t('l.absents')}</b>` : ''}</p>
      ${c.cadeaux.length ? `<ul class="gains">${c.cadeaux.map((g) => `<li class="gain${g.des_le <= Date.now() ? '' : ' attend'}">${ico('gift')}<span><b>${html(g.texte)}</b><small>${g.des_le <= Date.now() ? t('p.avant', { date: jourMois(g.expire) }) : t('p.demain')}</small></span></li>`).join('')}</ul>` : ''}
      <div class="paire"><button class="bouton" type="button" id="passer">${t('f.passer')}</button><button class="bouton nuit" type="button" id="lui"${c.accord ? '' : ' disabled'}>${t('f.ecrire')}</button></div>${c.accord ? '' : `<p class="doux petit">${t('f.sansaccord')}</p>`}
      <details><summary>${t('f.geste')}</summary><form class="geste"><label class="champ"><span>${t('f.geste.quoi')}</span><input name="texte" maxlength="80"></label><button class="bouton petit nuit">${t('f.geste.b')}</button></form></details>
      <details><summary>${t('f.rendre')}</summary><p>${t('f.rendre.t')}</p><div class="qr-magasin">${qr(lienCarte({ j: c.jeton }))}</div>${DEMO ? `<a class="lien" target="_blank" href="${html(lienCarte({ j: c.jeton }))}">${t('x.onglet')}</a>` : ''}</details>
      ${c.passages_liste.length ? `<details><summary>${t('f.histoire')}</summary><ul class="histoire">${c.passages_liste.map((p) => `<li><span>${jourMois(p.le)}${vir()}${heure(p.le)}${p.qui ? `${vir()}${html(p.qui)}` : ''}</span><b dir="auto">${p.montant ? argent(p.montant) : `+${p.points}`}</b></li>`).join('')}</ul></details>` : ''}
      <details><summary>${t('f.effacer')}</summary><p>${t('f.effacer.t')}</p><button class="bouton danger" type="button" id="effacer">${t('f.effacer')}</button></details>`;
    $('#passer').onclick = () => { d.close(); passage(c); }; $('#lui').onclick = () => { d.close(); ecrireA([c.id], c.absent && S.boutique.ouvert ? 'reveil' : c.cadeaux.some((g) => g.sorte === 'retour' && g.des_le <= Date.now()) ? 'retour' : c.passages >= 3 && S.boutique.ouvert && S.boutique.regles.ami.actif ? 'invitation' : 'libre'); };
    $('.geste', d).onsubmit = (e) => { e.preventDefault(); tenter($('.bouton', e.target), async () => { c = await appel('geste', { client: c.id, texte: new FormData(e.target).get('texte') }); montrer(); bulle(t('f.geste.ok')); }); };
    $('#effacer').onclick = (e) => tenter(e.target, async () => { await appel('effacer-client', { client: c.id }); d.close(); bulle(t('f.efface')); });
  };
  montrer();
}
