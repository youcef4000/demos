// L'annuaire : les magasins qui ont choisi d'y être. La distance se calcule dans ce téléphone, la position n'est envoyée nulle part.
import { CLE, DEMO, appeler, demo } from './api.js';
import { ico } from './icones.js';
import { deviner, dico, langue, mot, nombre, parler } from './langues.js';
import { METIERS } from './metiers.js';
import { ANNUAIRE, PAGE } from './mots-pages.js';
import { $, $$, html, lienCarte } from './outils.js';
import { choixLangue, traduire } from './page.js';
import { menu } from './regles.js';
import { embleme, POLICES, styleDe } from './theme.js';

const t = dico(PAGE), f = $('#trouver'), simple = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); let tous = null, metier = '', ici = null;
const metres = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000; };
const loin = (m) => (m < 950 ? t('loin.m', { n: nombre(Math.max(50, Math.round(m / 50) * 50)) }) : t('loin.km', { n: nombre(m < 9500 ? Math.round(m / 100) / 10 : Math.round(m / 1000)) }));
function cadeau(b) { if (b.mode === 'cagnotte') return `<b>${t('cagnotte', { n: nombre(b.taux) })}</b>`; const g = menu(b)[0]; return `<b dir="auto">${html(g.cadeau)}</b> <small>${t(`des.${b.mode}`, { n: g.cout, a: b.avance })}</small>`; }
const fiche = (b) => `<li><article style="${styleDe(b.theme)}"><h2 class="panneau" dir="auto" style="font-family:${POLICES[b.theme.police].replaceAll('"', "'")};font-weight:${b.theme.police === 'ronde' ? 900 : 400}${b.theme.police === 'affiche' ? ';text-transform:uppercase' : ''}">${html(b.nom)}</h2><div class="banne"></div><div class="interieur"><p class="quoi">${embleme(b)}<span>${mot(METIERS[b.metier]?.noms)}${b.loin === undefined ? '' : `<small>${loin(b.loin)}</small>`}</span></p><p class="gagne">${cadeau(b)}</p>${b.adresse ? `<p class="ou">${ico('map-pin')}<bdi>${html(b.adresse)}</bdi></p>` : ''}<p class="gestes"><a class="bouton magasin" href="${html(lienCarte({ b: b.slug, s: 'annuaire' }))}">${t('prendre')}</a>${b.lieu ? `<a class="lien" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&amp;destination=${b.lieu.lat},${b.lieu.lng}">${t('aller')}</a>` : ''}</p></div></article></li>`;
function liste() {
  if (!tous) return; const mots = simple(f.q.value).split(/\s+/).filter(Boolean), l = tous.filter((b) => (!metier || b.metier === metier) && mots.every((m) => simple(`${b.nom} ${b.adresse} ${METIERS[b.metier]?.noms.join(' ')}`).includes(m))).map((b) => (ici && b.lieu ? { ...b, loin: metres(ici, b.lieu) } : b)); if (ici) l.sort((a, b) => (a.loin ?? 1e12) - (b.loin ?? 1e12));
  $('#compte').textContent = !tous.length ? t('vide') : l.length ? `${t('compte', { n: l.length })}${ici ? `. ${t('pres.fait')}` : ''}` : t('rien'); $('#liste').innerHTML = l.map(fiche).join('');
}
function tout() {
  traduire(ANNUAIRE); choixLangue($('#langues'), tout); $('#pres').innerHTML = `${ico('navigation-arrow')}${t('pres')}`;
  const la = [...new Set((tous || []).map((b) => b.metier))]; $('#metiers').hidden = la.length < 2; $('#metiers').innerHTML = ['', ...la].map((m) => `<button type="button" data-metier="${m}" aria-pressed="${m === metier}">${m ? mot(METIERS[m]?.noms).split(/[,،]/)[0] : t('tous')}</button>`).join(''); for (const b of $$('[data-metier]')) b.onclick = () => { metier = b.dataset.metier; for (const x of $$('[data-metier]')) x.setAttribute('aria-pressed', x === b); liste(); }; liste();
}
f.oninput = liste; f.onsubmit = (e) => { e.preventDefault(); liste(); };
$('#pres').onclick = () => navigator.geolocation?.getCurrentPosition((p) => { ici = { lat: p.coords.latitude, lng: p.coords.longitude }; liste(); }, () => { $('#compte').textContent = t('pres.non'); }, { timeout: 12000, maximumAge: 6e4 });
parler(deviner()); tout();
try {
  // la démonstration est encore vide : on ouvre le quartier d'exemple, le même que dans l'application
  if (DEMO) { const { depot } = await demo(); if (!depot.tous('boutiques').length) { const { semer } = await import('./exemple.js'), ar = langue() === 'ar', s = semer({ nom: ar ? 'قهوة أطلس' : 'Café Atlas', langue: ar ? 'ar' : 'fr', infos: { adresse: ar ? '8 شارع ديدوش، الجزائر' : '8 rue Didouche, Alger' } }), texte = s.depot.ecrit(); try { localStorage.setItem(CLE, texte); localStorage.setItem('zidli-exemple', '1'); } catch { /* navigation privée */ } depot.lire(texte); } else for (const b of depot.tous('boutiques')) if (b.compte === 'voisin' && !b.infos.annuaire) depot.changer('boutiques', b.id, { infos: { ...b.infos, annuaire: true } }); }
  tous = (await appeler('annuaire')).magasins; tout();
} catch (e) { console.error(e); $('#compte').textContent = t('panne'); }
