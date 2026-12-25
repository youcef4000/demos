// L'essai guidé : le comptoir et le téléphone du client dans la même page. Les gestes se cochent quand ils sont vraiment faits.
import { CLE, demo } from './api.js';
import { semer } from './exemple.js';
import { ico } from './icones.js';
import { deviner, dico, langue, LANGUES, parler, retenir } from './langues.js';
import { ESSAI } from './mots-essai.js';
import { $, $$, html } from './outils.js';

const t = dico(ESSAI), zone = $('#essai'); parler(deviner());
const NOMS = { fr: ['Karima', 'Rafik'], ar: ['كريمة', 'رفيق'], en: ['Karima', 'Rafik'] }, noms = () => ({ karima: NOMS[langue()][0], ami: NOMS[langue()][1] });
let etape = 1, invite = false, d, bq, karima = null, ami = null, ecran = 'client';
const cadre = (n) => $(`#cadre-${n}`), ouvrirClient = (p) => { cadre('client').src = `../c/?${new URLSearchParams({ ...p, l: langue(), essai: 1 })}`; };

async function preparer() {
  const pays = { fr: 'DZ', ar: 'DZ', en: 'US' }[langue()], s = semer({ nom: pays === 'US' ? 'Moonrise Coffee' : langue() === 'ar' ? 'قهوة أطلس' : 'Café Atlas', metier: 'cafe', pays, langue: langue(), infos: { adresse: pays === 'US' ? '218 Maple St' : langue() === 'ar' ? '8 شارع ديدوش، الجزائر' : '8 rue Didouche, Alger' } }), texte = s.depot.ecrit();
  localStorage.setItem(CLE, texte); localStorage.setItem('zidli-exemple', '1'); localStorage.removeItem('zidli-magasin'); d = (await demo()).depot; d.lire(texte); bq = s.id; etape = 1; invite = false; karima = ami = null; ecran = 'client';
}
function dessiner() {
  const v = noms(), n = ['un', 'deux', 'trois', 'quatre'];
  zone.innerHTML = `<div class="scene"><section class="guide"><header><a class="marque" href="../"><img src="../img/mot-clair.svg" alt="Zidli"></a><div class="langues">${Object.keys(LANGUES).map((l) => `<button type="button" data-langue="${l}" aria-pressed="${l === langue()}" lang="${l}">${l === 'ar' ? 'ع' : l.toUpperCase()}</button>`).join('')}</div></header><div><h1>${t('titre')}</h1><p class="chapeau">${t('texte')}</p></div><ol class="gestes">${n.map((k, i) => `<li data-geste="${i + 1}"><span class="no">${i + 1}</span><h2>${t(k, v)}</h2><p>${t(`${k}.t`, v)}</p>${k === 'un' ? `<button class="bouton petit" type="button" id="b1">${t('un.b')}</button>` : k === 'trois' ? `<button class="bouton petit" type="button" id="b3">${t('trois.b')}</button>` : ''}</li>`).join('')}</ol><div class="fin" hidden><h2>${t('fin')}</h2><p>${t('fin.t', v)}</p><a class="bouton nuit" href="../app/">${t('fin.b')}</a><button class="lien" type="button" id="encore">${t('recommencer')}</button></div></section>
    <div><div class="choix-ecran"><button type="button" data-ecran="comptoir">${t('comptoir')}</button><button type="button" data-ecran="client">${t('telephone', { nom: v.karima })}</button></div><div class="ecrans"><figure data-figure="comptoir"><figcaption>${t('comptoir')}</figcaption><iframe id="cadre-comptoir" title="${t('comptoir')}" src="../app/?essai=1&l=${langue()}"></iframe></figure><figure data-figure="client"><figcaption id="legende">${t('telephone', { nom: v.karima })}</figcaption><iframe id="cadre-client" title="${t('telephone', { nom: v.karima })}"></iframe></figure></div></div></div>`;
  const slug = d.un('boutiques', { id: bq }).slug; ouvrirClient({ b: slug, nouvelle: 1 }); voir(ecran); marquer();
  $('#b1').onclick = () => remplir(v.karima, 'k'); $('#b3').onclick = () => { if (!invite) { invite = true; ouvrirClient({ b: slug, a: karima.invite, nouvelle: 1 }); titrer(v.ami); voir('client'); $('#b3').textContent = t('trois.c'); } else remplir(v.ami, 's'); };
  $('#encore').onclick = async () => { await preparer(); dessiner(); }; for (const b of $$('[data-ecran]')) b.onclick = () => voir(b.dataset.ecran);
  for (const b of $$('.guide [data-langue]')) b.onclick = async () => { parler(b.dataset.langue); retenir(b.dataset.langue); await preparer(); dessiner(); };
}
const titrer = (nom) => { const x = t('telephone', { nom }); $('#legende').textContent = x; $('[data-ecran=client]').textContent = x; cadre('client').title = x; };
function voir(e) { ecran = e; for (const f of $$('[data-figure]')) f.classList.toggle('vu', f.dataset.figure === e); for (const b of $$('[data-ecran]')) { b.setAttribute('aria-pressed', b.dataset.ecran === e); if (b.dataset.ecran === e) b.classList.remove('bouge'); } }
function marquer() { $('.scene').dataset.etape = etape; for (const l of $$('[data-geste]')) { const n = Number(l.dataset.geste); l.classList.toggle('ici', n === etape); l.classList.toggle('fait', n < etape); if (n < etape) $('.no', l).innerHTML = ico('check'); } if (etape > 4) { $('.fin').hidden = false; $('.fin').scrollIntoView({ block: 'nearest' }); } }
// écrire comme un client le ferait, dans son téléphone
function remplir(nom, qui) { voir('client'); const doc = cadre('client').contentDocument, f = doc.querySelector('form.prendre'); if (!f) return; const pays = d.un('boutiques', { id: bq }).pays; f.prenom.value = nom; f.tel.value = pays === 'US' ? (qui === 'k' ? '(212) 555-0198' : '(212) 555-0199') : qui === 'k' ? '0500 00 90 01' : '0500 00 90 02'; f.accord.checked = true; f.requestSubmit(); }

function suivre() {
  const l = d.tous('clients', { boutique: bq, efface_le: null }, { tri: 'cree_le', baisse: true, limite: 4 }), avant = etape;
  if (etape === 1 && l[0] && l[0].origine === 'comptoir' && Date.now() - l[0].cree_le < 36e5 && !l[0].passages) { karima = l[0]; etape = 2; }
  if (karima) karima = d.un('clients', { id: karima.id }) || karima;
  if (etape === 2 && karima.passages > 0) etape = 3;
  if (etape === 3) { const s = l.find((c) => c.parrain === karima.id); if (s) { ami = s; etape = 4; } }
  if (etape === 4 && d.un('clients', { id: ami.id })?.passages > 0) { etape = 5; titrer(karima.prenom); ouvrirClient({ j: karima.jeton }); }
  if (etape !== avant) { marquer(); const autre = etape === 2 || etape === 4 ? 'comptoir' : 'client'; if (ecran !== autre) $(`[data-ecran=${autre}]`).classList.add('bouge'); }
}
addEventListener('zidli-change', suivre);
try { await preparer(); dessiner(); } catch (e) { console.error(e); zone.innerHTML = `<div class="perdu"><h1>${t('titre')}</h1><a class="bouton" href="../app/">${t('fin.b')}</a></div>`; }
