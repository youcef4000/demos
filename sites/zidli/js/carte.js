// La carte du client. Trois écrans : prendre sa carte, sa carte, et la liste de ses cartes sur ce téléphone.
import { DEMO, appeler } from './api.js';
import { ico } from './icones.js';
import { dansPhrase, deviner, dico, heure, jourMois, langue, LANGUES, monnaieDe, mot, nombre, nomJour, parler, retenir, somme, vir } from './langues.js';
import { METIERS } from './metiers.js';
import { CARTE } from './mots-carte.js';
import { $, $$, bulle, copier, feuille, html, lienCarte, lienMessage, qr } from './outils.js';
import { PAYS } from './pays.js';
import { embleme, habiller, styleDe } from './theme.js';

const t = dico(CARTE), zone = $('#carte'), q = new URLSearchParams(location.search), GARDE = DEMO ? 'zidli-cartes-demo' : 'zidli-cartes';
const gardees = () => { try { return JSON.parse(localStorage.getItem(GARDE) || '{}'); } catch { return {}; } }, garder = (o) => { try { localStorage.setItem(GARDE, JSON.stringify(o)); } catch { /* navigation privée */ } };
const dire = (e) => bulle(t(`refus.${e.code || 'serveur'}`, e.infos), 'non');
let jeton = q.get('j') || '', vue = null, boutique = null;

const choixLangue = () => `<div class="langues" role="group" aria-label="Langue">${Object.keys(LANGUES).map((l) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}">${l === 'ar' ? 'ع' : l.toUpperCase()}</button>`).join('')}</div>`;
const devanture = (b, sous = '') => `<header class="devanture">${embleme(b)}<div><h1>${html(b.nom)}</h1>${sous ? `<p class="doux">${sous}</p>` : ''}</div></header><div class="toile"></div>`;
const pied = () => `${DEMO ? `<p class="demo">${t('demo')}</p>` : ''}<div style="display:flex;justify-content:center">${choixLangue()}</div><a class="faite" href="../">${t('fait')} <img src="../img/mot.svg" alt="Zidli"></a>`;
function avantDessin(b) { habiller(document.documentElement, b.theme); document.querySelector('meta[name=theme-color]').content = b.theme.c1; }

// ── Prendre sa carte
function dessinerEntree() {
  const b = boutique, p = b.par, m = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat(langue() === 'ar' ? 'ar-DZ' : langue(), { month: 'long' }).format(Date.UTC(2028, i, 15))); avantDessin(b); document.title = `${b.nom} · Zidli`;
  zone.innerHTML = `${devanture(b, html(mot(METIERS[b.metier]?.noms)))}<div class="corps">
    ${p ? `<section class="offre"><p>${t(`${p.sorte}.offre`, { nom: html(p.nom) })}</p><strong>${html(p.cadeau)}</strong><p>${t('par.quand')}</p></section>` : ''}
    <section class="suite"><h2>${t('neuf.titre')}</h2><p>${t(`neuf.avance.${b.mode}`, { n: b.avance, total: b.objectif, cadeau: html(dansPhrase(b.cadeau)) })}</p></section>
    <form class="prendre" novalidate>
      <label class="champ"><span>${t('prenom')}</span><input name="prenom" autocomplete="given-name" maxlength="30" required></label>
      <label class="champ"><span>${t('tel')}</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="${PAYS[b.pays].exemple}" required><small>${t('tel.aide')}</small></label>
      ${b.anniversaire ? `<div class="champ"><span id="fete">${t('anniv')}</span><div class="deux" role="group" aria-labelledby="fete"><select name="j" aria-label="${t('jour')}"><option value="">${t('jour')}</option>${Array.from({ length: 31 }, (_, i) => `<option value="${String(i + 1).padStart(2, '0')}">${i + 1}</option>`).join('')}</select><select name="m" aria-label="${t('mois')}"><option value="">${t('mois')}</option>${m.map((x, i) => `<option value="${String(i + 1).padStart(2, '0')}">${x}</option>`).join('')}</select></div><small>${t('anniv.aide', { cadeau: html(dansPhrase(b.anniversaire)) })}</small></div>` : ''}
      <label class="coche"><input type="checkbox" name="accord"><span>${t('accord', { nom: html(b.nom) })}</span></label>
      <button class="bouton magasin">${t('prendre')}</button><p class="doux" style="font-size:.88rem">${t('donnees', { nom: html(b.nom) })} <a href="../mentions/#clients">${t('donnees.lien')}</a></p>
    </form><footer class="bas">${pied()}</footer></div>`;
  $('form', zone).addEventListener('submit', async (e) => {
    e.preventDefault(); const f = new FormData(e.target), bouton = $('.bouton', e.target); bouton.disabled = true;
    try { const r = await appeler('inscrire', { b: b.slug, a: q.get('a') || '', v: q.get('v') || '', prenom: f.get('prenom'), tel: f.get('tel'), anniv: f.get('m') && f.get('j') ? `${f.get('m')}-${f.get('j')}` : '', accord: f.get('accord') === 'on' }); jeton = r.jeton; history.replaceState(null, '', `?j=${jeton}`); scrollTo(0, 0); await montrerCarte(); } catch (x) { bouton.disabled = false; dire(x); const n = $(`[name=${x.code}]`, zone); if (n) n.focus(); }
  });
}

// ── Sa carte
const resteDe = (c) => c.boutique.objectif - c.points;
function dessinerCarte(avant) {
  const c = vue, b = c.boutique, nouveau = avant && c.passages > avant.passages, ids = new Set((avant?.cadeaux || []).map((g) => g.id)), dessin = METIERS[b.metier]?.icone || 'star', pays = PAYS[b.pays] || PAYS.DZ; avantDessin(b); document.title = t('titre.carte', { nom: b.nom });
  const cases = Array.from({ length: b.objectif }, (_, i) => { const plein = i < c.points, but = i === b.objectif - 1; return `<span class="case${plein ? ' pleine' : ''}${but ? ' but' : ''}${nouveau && plein && i >= (avant.points < c.points ? avant.points : 0) ? ' neuve' : ''}">${but ? ico('gift') : plein ? ico(dessin) : i + 1}</span>`; }).join('');
  const jours = b.calme ? b.calme.jours.map((j) => nomJour(j)).join(vir()) : '';
  zone.innerHTML = `${devanture(b, t('bonjour', { prenom: html(c.prenom) }))}<div class="corps">
    <section class="suite"><p>${b.mode === 'montant' ? t('encore.montant', { n: somme(resteDe(c) * b.pas, monnaieDe(b.pays)) }) : t('encore.passages', { n: resteDe(c) })}</p><strong>${html(b.cadeau)}</strong>
      ${b.mode === 'montant' ? `<div class="jauge" role="img" aria-label="${t('points', { n: c.points, total: b.objectif })}"><i style="width:${Math.max(4, (c.points / b.objectif) * 100)}%"></i></div><p class="compte">${t('points', { n: nombre(c.points), total: nombre(b.objectif) })}</p>` : `<div class="cases" style="--col:${b.objectif > 12 ? 6 : b.objectif === 8 || b.objectif === 12 ? 4 : b.objectif === 6 || b.objectif === 9 || b.objectif === 3 ? 3 : 5}" role="img" aria-label="${t('points', { n: c.points, total: b.objectif })}">${cases}</div>`}</section>
    ${c.calme ? `<p class="encemoment">${ico('lightning')}<span>${t('calme', { x: t('calme.fois', { n: b.calme.fois }) })}</span></p>` : ''}
    <button class="montre" type="button">${qr(`ZIDLI:${c.code}`)}<span><b>${html(c.code)}</b>${t('montrer')}<br><span class="lien">${t('agrandir')}</span></span></button>
    ${c.cadeaux.length ? `<section><h2>${t('cadeaux')}</h2><ul class="cadeaux">${c.cadeaux.map((g) => `<li class="cadeau${g.pret ? '' : ' attend'}${avant && !ids.has(g.id) ? ' arrive' : ''}"><span class="rond">${ico('gift')}</span><span><small>${t(`sorte.${g.sorte}`)}</small><b>${html(g.texte)}</b><small>${t(g.pret ? 'cadeau.pret' : 'cadeau.demain', { date: jourMois(g.expire) })}</small></span></li>`).join('')}</ul></section>` : ''}
    ${b.ami && c.passages > 0 ? `<section class="donner"><h2>${t('ami.titre')}</h2><dl><div><dt>${t('ami.lui')}</dt><dd>${html(b.ami.cadeau)}</dd></div>${b.ami.merci ? `<div><dt>${t('ami.vous')}</dt><dd>${html(b.ami.merci)}</dd></div>` : ''}</dl>${c.amis ? `<p>${t('ami.compte', { n: c.amis })}</p>` : ''}<a class="bouton" id="inviter" target="_blank" rel="noopener" href="#">${ico(pays.canal === 'sms' ? 'chat-circle-text' : 'whatsapp-logo')}${t(`ami.envoyer.${pays.canal}`)}</a><button class="lien" type="button" id="partager">${t('ami.autre')}</button></section>` : ''}
    ${c.voisin ? `<section class="dacote" style="${styleDe(c.voisin.theme)}"><div class="banne"></div><div class="fond"><h2>${t('voisin.titre')}</h2><div class="qui">${embleme(c.voisin)}<span><b>${html(c.voisin.nom)}</b><br><span class="doux"><bdi>${html(c.voisin.adresse || mot(METIERS[c.voisin.metier]?.noms))}</bdi></span></span></div><p class="quoi">${html(c.voisin.cadeau)}</p><p class="doux">${t('voisin.jusque', { date: jourMois(c.voisin.expire) })}</p><a class="bouton magasin" href="?${new URLSearchParams({ b: c.voisin.slug, v: c.voisin.jeton })}">${t('voisin.prendre')}</a></div></section>` : ''}
    ${b.calme && !c.calme ? `<p class="encemoment">${ico('clock')}<span>${t('calme.quand', { n: b.calme.fois, jours, de: b.calme.de, a: b.calme.a })}</span></p>` : ''}
    ${b.infos.adresse || b.infos.horaires || b.infos.tel ? `<section><h2>${t('infos')}</h2><ul class="magasin-infos">${b.infos.adresse ? `<li>${ico('map-pin')}<span><bdi>${html(b.infos.adresse)}</bdi></span></li>` : ''}${b.infos.horaires ? `<li>${ico('clock')}<span><bdi>${html(b.infos.horaires)}</bdi></span></li>` : ''}${b.infos.tel ? `<li>${ico('phone')}<a href="tel:${html(b.infos.tel.replace(/[^\d+]/g, ''))}" dir="ltr">${html(b.infos.tel)}</a></li>` : ''}</ul></section>` : ''}
    ${b.infos.avis && c.passages >= 3 ? `<section><a class="bouton creux large" href="${html(b.infos.avis)}" target="_blank" rel="noopener">${ico('star')}${t('avis')}</a><p class="doux" style="text-align:center;font-size:.88rem;margin-top:.5rem">${t('avis.aide')}</p></section>` : ''}
    ${c.derniers.length ? `<section><h2>${t('derniers')}</h2><ul class="passes">${c.derniers.map((p) => `<li><span>${jourMois(p.le)}${vir()}${heure(p.le)}</span><b dir="ltr">+${p.points}</b></li>`).join('')}</ul></section>` : ''}
    <footer class="bas"><label class="inter"><span>${t('accord', { nom: html(b.nom) })}</span><input type="checkbox" role="switch" id="accord"${c.accord ? ' checked' : ''}></label><button class="lien" type="button" id="accueil">${t('accueil')}</button><button class="lien" type="button" id="effacer">${t('effacer')}</button>${pied()}</footer></div>`;
  const lien = lienCarte({ b: b.slug, a: c.invite }), texte = t('ami.message', { nom: b.nom, cadeau: dansPhrase(b.ami?.cadeau || ''), lien }); if ($('#inviter')) { $('#inviter').href = lienMessage(pays.canal, '', texte); $('#partager').onclick = async () => { if (navigator.share) { try { await navigator.share({ text: texte }); } catch { /* fermé */ } } else if (await copier(texte)) bulle(t('copie')); }; }
  $('.montre', zone).onclick = () => { const d = feuille(`${qr(`ZIDLI:${c.code}`)}<b>${html(c.code)}</b><p style="text-align:center">${t('montrer')}</p>`, { classe: 'grand', fermer: t('fermer') }); navigator.wakeLock?.request('screen').then((v) => d.addEventListener('close', () => v.release())).catch(() => {}); };
  $('#accord').onchange = async (e) => { try { vue = await appeler('regler-carte', { j: jeton, accord: e.target.checked }); } catch (x) { e.target.checked = !e.target.checked; dire(x); } };
  $('#accueil').onclick = () => feuille(`<h2>${t('accueil')}</h2><p>${t(/iPhone|iPad/.test(navigator.userAgent) ? 'accueil.ios' : 'accueil.autre')}</p>`, { fermer: t('fermer') });
  $('#effacer').onclick = () => { const d = feuille(`<h2>${t('effacer')}</h2><p>${t('effacer.sur')}</p><button class="bouton danger large" type="button">${t('effacer.oui')}</button>`, { fermer: t('fermer') }); $('.danger', d).onclick = async () => { try { await appeler('effacer-carte', { j: jeton }); const g = gardees(); delete g[b.slug]; garder(g); d.close(); jeton = ''; history.replaceState(null, '', location.pathname); await mesCartes(); bulle(t('efface')); } catch (x) { dire(x); } }; };
  if (nouveau) bulle(t(c.cadeaux.some((g) => !ids.has(g.id)) ? 'merci.cadeau' : 'merci.passage', { prenom: c.prenom }));
}
async function montrerCarte() {
  vue = await appeler('carte', { j: jeton }); const b = vue.boutique, g = gardees(); g[b.slug] = { j: jeton, nom: b.nom, metier: b.metier, theme: b.theme, le: Date.now() }; garder(g);
  if (!DEMO && !$('link[rel=manifest]')) document.head.insertAdjacentHTML('beforeend', `<link rel="manifest" href="carte.webmanifest?j=${encodeURIComponent(jeton)}"><link rel="apple-touch-icon" href="icone.png?b=${encodeURIComponent(b.slug)}"><meta name="apple-mobile-web-app-title" content="${html(b.nom)}">`);
  dessinerCarte(null); veiller();
}
// La carte bouge toute seule quand le commerçant valide.
let veille = false, dernierGeste = Date.now(); for (const e of ['pointerdown', 'scroll', 'visibilitychange']) addEventListener(e, () => (dernierGeste = Date.now()), { passive: true });
async function rafraichir() { if (!jeton || document.hidden || $('dialog[open]:not(.grand)')) return; try { const avant = vue, n = await appeler('carte', { j: jeton }); if (JSON.stringify(n) === JSON.stringify(avant)) return; vue = n; $$('dialog.grand').forEach((d) => d.close()); const h = scrollY; dessinerCarte(avant); scrollTo(0, n.passages > avant.passages ? 0 : h); } catch (e) { if (e.code === 'carte') { jeton = ''; mesCartes(); } } }
function veiller() { if (veille) return; veille = true; if (DEMO) return addEventListener('zidli-change', rafraichir); let dernier = 0; setInterval(() => { const t0 = Date.now(), pas = t0 - dernierGeste < 18e4 ? 4000 : 30000; if (t0 - dernier >= pas) { dernier = t0; rafraichir(); } }, 1000); addEventListener('visibilitychange', () => !document.hidden && rafraichir()); }

// ── Toutes ses cartes
async function mesCartes(message = '') {
  const l = Object.entries(gardees()).sort((a, b) => b[1].le - a[1].le); document.title = `${t('titre.mes')} · Zidli`; document.documentElement.removeAttribute('style');
  zone.innerHTML = `<div class="mescartes"><h1>${t('titre.mes')}</h1>${message ? `<p>${message}</p>` : ''}${l.length ? l.map(([, c]) => `<a class="une" style="${styleDe(c.theme)}" href="?j=${encodeURIComponent(c.j)}">${embleme(c)}<span>${html(c.nom)}</span>${ico('caret-right', 'sens')}</a>`).join('') : message ? '' : `<p>${t('mes.vide')}</p>`}${DEMO ? `<a class="bouton" href="../essai/">${t('demo.essayer')}</a>` : ''}<footer class="bas">${pied()}</footer></div>`;
}
async function ouvrir() {
  try {
    if (jeton) return await montrerCarte(); const b = q.get('b'); if (!b) return await mesCartes();
    const g = gardees()[b]; if (g && !q.get('nouvelle')) try { jeton = g.j; await montrerCarte(); history.replaceState(null, '', `?j=${jeton}`); return; } catch { jeton = ''; } // on a déjà sa carte ici
    boutique = await appeler('vitrine', { b, a: q.get('a') || '', v: q.get('v') || '' }); if (!q.get('l')) try { if (!localStorage.getItem('zidli-langue') && boutique.langue !== langue() && !['fr', 'ar', 'en'].includes((navigator.language || '').slice(0, 2))) parler(boutique.langue); } catch { /* rien */ } dessinerEntree();
  } catch (e) { jeton = ''; await mesCartes(['boutique', 'carte'].includes(e.code) && DEMO ? t('demo.absent') : t(`refus.${e.code || 'serveur'}`, e.infos)); if (!e.code) console.error(e); }
}
document.addEventListener('click', (e) => { const l = e.target.closest('[data-langue]')?.dataset.langue; if (!l) return; parler(l); retenir(l); const h = scrollY; if (vue && jeton) dessinerCarte(null); else if (boutique) dessinerEntree(); else mesCartes(); scrollTo(0, h); });
parler(deviner()); ouvrir();
