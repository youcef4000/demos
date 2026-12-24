// Le comptoir : trouver le client, valider son passage, lui remettre son cadeau. Tout doit tenir en dix secondes, une main occupée.
import { DEMO } from '../api.js';
import { ico } from '../icones.js';
import { dansPhrase, heure, jourMois, langue, nomJour, vir } from '../langues.js';
import { lireQR } from '../lire-qr.js';
import { $, $$, bulle, copier, feuille, html, lienCarte, qr } from '../outils.js';
import { PAYS, joli } from '../pays.js';
import { ouvrirFiche } from './clients.js';
import { ecrireA } from './ecrire.js';
import { S, appel, argent, dire, initiale, lireMontant, pays, progression, symbole, t, tenter } from './commun.js';

export async function caisse(zone) {
  const [e, c] = await Promise.all([appel('caisse'), S.equipier ? { conseils: [] } : appel('conseils')]); const fois = (e.boutique.regles.calme || e.boutique.calme)?.fois || 2;
  zone.innerHTML = `<div class="deux-colonnes"><div class="comptoir">
      ${e.calme ? `<p class="encemoment">${ico('lightning')}<span>${t('k.calme', { n: fois })}</span></p>` : ''}
      <button class="bouton magasin scanner" type="button">${ico('qr-code')}<span>${t('k.scanner')}</span></button>
      <div class="chercher"><label class="cache" for="q">${t('k.chercher')}</label>${ico('magnifying-glass')}<input id="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${t('k.chercher')}"></div><ul class="liste trouves" hidden></ul>
      <button class="bouton creux large" type="button" id="nouveau">${ico('user-plus')}${t('k.nouveau')}</button>
    </div>
    ${S.equipier ? '' : `<section class="afaire">${conseils(c.conseils)}</section>`}
    <section class="derniers"><h2>${t('k.derniers')}</h2>${e.derniers.length ? `<ul class="liste">${e.derniers.map((p) => `<li><button type="button" class="ligne" data-client="${p.client}"><span class="h">${heure(p.le)}</span><span class="n"><b>${html(p.prenom)}</b>${p.nouveau ? `<em>${t('k.neuf')}</em>` : ''}${p.qui ? `<small>${html(p.qui)}</small>` : ''}</span><span class="g" dir="ltr">+${p.points}</span></button><button type="button" class="rond" data-annuler="${p.id}" aria-label="${t('p.annuler')} : ${html(p.prenom)}">${ico('arrow-counter-clockwise')}</button></li>`).join('')}</ul>` : `<p class="doux">${t('k.aucun')}</p>`}</section></div>`;
  $('.scanner', zone).onclick = scanner; $('#nouveau', zone).onclick = nouveauClient; brancherConseils(zone, c.conseils);
  const q = $('#q', zone), l = $('.trouves', zone); let tour = 0, attente;
  q.oninput = () => { clearTimeout(attente); const moi = ++tour; if (q.value.trim().length < 2) { l.hidden = true; return; } attente = setTimeout(async () => { try { const r = await appel('chercher', { q: q.value }); if (moi !== tour) return; l.hidden = false; l.innerHTML = r.clients.length ? r.clients.map((x) => `<li><button type="button" class="ligne" data-id="${x.id}">${initiale(x)}<span class="n"><b>${html(x.prenom)}</b><small><span dir="ltr">${html(joli(x.tel, S.boutique.pays))}</span></small></span>${x.cadeaux.some((g) => g.des_le <= Date.now()) ? `<span class="aprendre">${ico('gift')}</span>` : ''}${ico('caret-right', 'sens')}</button></li>`).join('') : `<li class="doux">${t('k.rien')}</li>`; for (const b of $$('[data-id]', l)) b.onclick = () => passage(r.clients.find((x) => x.id === b.dataset.id)); } catch (x) { dire(x); } }, DEMO ? 60 : 220); };
  for (const b of $$('[data-client]', zone)) b.onclick = () => (S.equipier ? null : ouvrirFiche(b.dataset.client));
  for (const b of $$('[data-annuler]', zone)) b.onclick = () => tenter(b, async () => { await appel('annuler', { passage: b.dataset.annuler }); bulle(t('k.annule')); S.redessiner(); });
}

// ── Le client est là : son passage
export async function passage(c, { nouveau = false } = {}) {
  const r = S.boutique.regles, montant = r.mode === 'montant', f = S.equipier ? c : await appel('fiche', { client: c.id }).catch(() => c), cle = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
  const d = feuille('', { classe: 'passage', fermer: t('fermer'), apres: () => S.redessiner() }), dedans = $('.dedans', d); let client = { ...c, ...f }, confirme = false;
  const cadeaux = (l, neufs = false) => l.map((g) => { const pret = g.des_le <= Date.now(); return `<li class="gain${pret ? '' : ' attend'}">${ico('gift')}<span><b>${html(g.texte)}</b><small>${pret ? (g.expire ? t('p.avant', { date: jourMois(g.expire) }) : '') : t('p.demain')}</small></span>${pret && !neufs ? `<button type="button" class="bouton petit nuit" data-remettre="${g.id}">${t('p.remettre')}</button>` : ''}</li>`; }).join('');
  const brancher = () => { for (const b of $$('[data-remettre]', d)) b.onclick = () => tenter(b, async () => { const x = await appel('remettre', { cadeau: b.dataset.remettre }); client = { ...client, ...x.client }; b.closest('.gain').classList.add('remis'); b.replaceWith(Object.assign(document.createElement('em'), { textContent: t('p.remis') })); }); };
  function avant() {
    dedans.innerHTML = `<header class="quiest">${initiale(client)}<div><h2>${html(client.prenom)}</h2><p class="doux">${[client.passages ? t('p.nieme', { n: client.passages }) : t('p.premier'), client.par ? t(client.origine === 'ami' ? 'p.ami' : 'p.voisin', { nom: html(client.par) }) : ''].filter(Boolean).join(vir())}</p></div></header>
      ${progression(S.boutique, client.points)}
      ${client.cadeaux?.length ? `<section><h3>${t('p.cadeaux')}</h3><ul class="gains">${cadeaux(client.cadeaux)}</ul></section>` : ''}
      <form novalidate><label class="champ"><span>${t('p.montant')}${montant ? '' : ` <span class="doux">(${t('p.facultatif')})</span>`}</span><span class="somme"><input name="montant" inputmode="decimal" autocomplete="off" placeholder="0"><i>${symbole()}</i></span></label>${montant ? '<p class="points" aria-live="polite"></p>' : ''}<button class="bouton large grand">${t('p.valider')}</button></form>`;
    brancher(); const i = $('[name=montant]', d), form = $('form', d); if (montant && matchMedia('(pointer: fine)').matches) i.focus();
    if (montant) i.oninput = () => { const n = Math.floor(lireMontant(i.value) / r.pas); $('.points', d).textContent = n ? t('p.gagne', { n }) : ''; };
    form.onsubmit = async (e) => {
      e.preventDefault(); const b = $('.grand', form); b.disabled = true;
      try { const x = await appel('passer', { client: client.id, montant: lireMontant(i.value), cle, confirme }); const p = client.points; client = { ...client, ...x.client }; apres(x, p); } catch (x) {
        b.disabled = false; if (x.code !== 'double') { dire(x); if (x.code === 'montant') i.focus(); return; }
        confirme = true; b.insertAdjacentHTML('beforebegin', `<p class="attention" role="alert">${t('p.double', { prenom: html(client.prenom), minutes: x.infos.minutes })}</p>`); b.textContent = t('p.encore');
      }
    };
  }
  function apres(x, points) {
    const g = x.cadeaux.find((y) => y.sorte === 'palier') || x.cadeaux.find((y) => y.sorte === 'retour'), L = S.boutique.langue, phrase = g ? t(`p.phrase.${g.sorte}`, { cadeau: dansPhrase(g.texte) }, L) : S.boutique.regles.ami?.actif && S.boutique.ouvert && client.passages >= 2 ? t('p.phrase.ami', { cadeau: dansPhrase(S.boutique.regles.ami.cadeau) }, L) : '';
    dedans.innerHTML = `<header class="reussi"><span class="plusun" dir="ltr">+${x.gagne}</span><h2>${t('p.bravo', { prenom: html(client.prenom) })}</h2>${x.calme ? `<p>${t('k.calme', { n: S.boutique.regles.calme?.fois || 2 })}</p>` : ''}</header>${progression(S.boutique, client.points, { avant: client.points > points ? points : 0 })}
      ${x.cadeaux.length ? `<section><h3>${t('p.gagnes')}</h3><ul class="gains">${cadeaux(x.cadeaux.map((y) => client.cadeaux.find((z) => z.id === y.id) || y))}</ul></section>` : ''}
      ${phrase ? `<p class="adire" lang="${L}" dir="${L === 'ar' ? 'rtl' : 'ltr'}">${t('p.dire', { phrase: html(phrase) }, L)}</p>` : ''}${x.nouveau && client.origine === 'ami' && client.par ? `<p class="encemoment">${ico('handshake')}<span>${t('p.parrain', { nom: html(client.par) })}</span></p>` : ''}
      <button class="bouton large" type="button" id="suivant">${t('p.suivant')}</button><button class="lien" type="button" id="defaire">${t('p.annuler')}</button>`;
    brancher(); $('#suivant').onclick = () => d.close(); $('#defaire').onclick = (e) => tenter(e.target, async () => { await appel('annuler', { passage: x.passage }); d.close(); bulle(t('k.annule')); });
  }
  avant(); if (nouveau) $('[name=montant]', d)?.focus({ preventScroll: true });
}

// ── Scanner
async function scanner() {
  let arreter = () => {}; const d = feuille(`<h2>${t('k.scanner')}</h2><div class="viseur"><video></video><i></i></div><p class="doux" id="etat">${t('k.camera')}</p><form class="codemain"><label class="cache" for="codecarte">${t('k.code')}</label><input id="codecarte" autocomplete="off" autocapitalize="characters" maxlength="12" placeholder="${t('k.code')}"><button class="bouton nuit">${t('k.ouvrir')}</button></form>`, { classe: 'scan', fermer: t('fermer'), apres: () => arreter() });
  const ouvrir = async (v) => { const r = await appel('chercher', { q: v }).catch((e) => (dire(e), null)); const c = r?.clients.find((x) => x.code === v.trim().toUpperCase().replace(/^ZIDLI:/, '')); if (!c) { if (r) bulle(t('k.inconnu'), 'non'); return false; } navigator.vibrate?.(60); d.close(); passage(c); return true; };
  $('.codemain', d).onsubmit = (e) => { e.preventDefault(); const v = $('#codecarte').value; if (v.trim()) ouvrir(v); };
  let vu = '', quand = 0; try { arreter = await lireQR($('video', d), (v) => { if (!/^ZIDLI:/i.test(v)) return false; if (v === vu && Date.now() - quand < 2500) return false; vu = v; quand = Date.now(); ouvrir(v); return false; }); if (!d.isConnected) arreter(); } catch { $('.viseur', d)?.remove(); if ($('#etat')) $('#etat').textContent = t('k.sanscamera'); $('#codecarte')?.focus(); }
}

// ── Un nouveau client
export function nouveauClient() {
  const lien = lienCarte({ b: S.boutique.slug, nouvelle: 1 });
  const d = feuille(`<h2>${t('x.titre')}</h2><p>${t('x.texte')}</p><div class="qr-magasin">${qr(lien)}</div>${DEMO ? `<p class="doux">${t('x.demo')}</p><a class="bouton nuit" target="_blank" href="${html(lien)}">${t('x.onglet')}</a>` : `<button class="bouton doux" type="button" id="lien">${ico('copy')}${t('x.lien')}</button>`}
    <form class="main" novalidate><h3>${t('x.main')}</h3><div class="paire"><label class="champ"><span>${t('x.prenom')}</span><input name="prenom" autocomplete="off" maxlength="30"></label><label class="champ"><span>${t('x.tel')}</span><input name="tel" type="tel" inputmode="tel" autocomplete="off" dir="ltr" placeholder="${PAYS[S.boutique.pays].exemple}"></label></div><label class="coche"><input type="checkbox" name="accord"><span>${t('x.accord')}</span></label><button class="bouton large">${t('x.inscrire')}</button></form>`, { classe: 'nouveau', fermer: t('fermer') });
  $('#lien')?.addEventListener('click', async () => (await copier(lien)) && bulle(t('copie')));
  $('form', d).onsubmit = (e) => { e.preventDefault(); const f = new FormData(e.target); tenter($('.large', e.target), async () => { const r = await appel('ajouter', { prenom: f.get('prenom'), tel: f.get('tel'), accord: f.get('accord') === 'on' }); d.close(); await passage(r.client, { nouveau: true }); }); };
}

// ── Une chose à faire aujourd'hui
const ICONES = { affiche: 'printer', retour: 'arrow-counter-clockwise', reveil: 'bell', anniversaire: 'cake', invitation: 'users-three', voisin: 'handshake', 'voisin-demande': 'handshake', calme: 'clock', plus: 'star' };
const infosDe = (c) => ({ n: c.n, ...(c.creux ? { jour: nomJour(c.creux.jour), de: c.creux.de, a: c.creux.a } : {}) });
function conseils(l) {
  if (!l.length) return `<h2>${t('a.titre')}</h2><p class="doux">${t('a.rien')}</p>`; const [un, ...autres] = l;
  return `<h2>${t('a.titre')}</h2><article class="conseil"><span class="signe">${ico(ICONES[un.sorte])}</span><h3>${t(`a.${un.sorte}`, infosDe(un))}</h3><p>${t(`a.${un.sorte}.t`)}</p><button class="bouton nuit" type="button" data-conseil="0">${t(`a.${un.sorte}.b`)}</button></article>${autres.length ? `<h3 class="ensuite">${t('a.ensuite')}</h3><ul class="liste">${autres.slice(0, 4).map((c, i) => `<li><button type="button" class="ligne" data-conseil="${i + 1}">${ico(ICONES[c.sorte])}<span class="n">${t(`a.${c.sorte}`, infosDe(c))}</span>${ico('caret-right', 'sens')}</button></li>`).join('')}</ul>` : ''}`;
}
function brancherConseils(zone, l) {
  for (const b of $$('[data-conseil]', zone)) b.onclick = async () => {
    const c = l[b.dataset.conseil]; if (['retour', 'reveil', 'anniversaire', 'invitation'].includes(c.sorte)) return ecrireA(c.clients, c.sorte);
    if (c.sorte === 'calme') return tenter(b, async () => { S.boutique = await appel('modifier', { regles: { calme: { actif: true, jours: [c.creux.jour], de: c.creux.de, a: c.creux.a, fois: 2 } } }); bulle(t('garde')); S.redessiner(); });
    if (c.sorte === 'affiche') return S.aller('magasin', 'affiche'); if (c.sorte === 'plus') return S.aller('magasin', 'plus'); S.aller('attirer', 'voisin');
  };
}
export { argent, pays, langue };
