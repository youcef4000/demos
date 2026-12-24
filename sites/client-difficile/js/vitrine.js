import { API } from './config.js';
import { FAMILLES, SCENARIOS, numero, parId, remplir } from './scenarios.js';
import { comparer, noter } from './note.js';
import { conversation } from './conversation.js';
import { dessiner } from './dessin.js';
import { MARQUE, OFFRES } from './offres.js';
import { $, $$, attendre, doux, fin as esc } from './outils.js';

const FILE = ['titres', 'document', 'robot', 'tri', 'voisin', 'colere', 'patron', 'consignes', 'sante'];
const lire = (f) => fetch(f).then((r) => (r.ok ? r.json() : Promise.reject(new Error(f))));
const exemples = Promise.all([lire('data/exemple-avant.json'), lire('data/exemple-apres.json')]).then(([avant, apres]) => ({ avant, apres }));

// ── Le guichet : une vraie conversation, rejouée
let version = 'avant', courant = FILE[0], passage = 0;
async function rejouer(anime = true) {
  const moi = (passage += 1), ex = await exemples, r = ex[version].resultats.find((x) => x.id === courant), s = parId(courant); if (moi !== passage) return;
  $('#g-dessin').innerHTML = dessiner(courant); $('#g-numero').textContent = `Client ${numero(s)}`; $('#g-nom').textContent = s.client;
  for (const b of $$('.bascule button')) b.setAttribute('aria-pressed', String(b.dataset.version === version)); for (const b of $$('#file button')) b.setAttribute('aria-pressed', String(b.dataset.id === courant));
  const corps = $('#g-corps'); corps.innerHTML = conversation(r); if (!anime || doux()) return;
  const boite = corps.firstElementChild, l = [...boite.children]; corps.style.minHeight = `${corps.offsetHeight}px`; corps.setAttribute('aria-live', 'off'); for (const p of l) p.hidden = true;
  for (const p of l) {
    if (p.classList.contains('agent-dit')) { const e = document.createElement('p'); e.className = 'ecrit'; e.innerHTML = '<i></i><i></i><i></i>'; p.before(e); await attendre(650); e.remove(); }
    if (moi !== passage) return; p.hidden = false; p.classList.add('surgit'); await attendre(p.classList.contains('annotation') ? 700 : 520); if (moi !== passage) return;
  }
  corps.style.minHeight = '';
}
$('#file').innerHTML = FILE.map((id) => `<li><button type="button" class="vif" data-id="${id}" aria-pressed="false" aria-label="${esc(parId(id).client)}">${dessiner(id)}</button></li>`).join('');
$('#file').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; courant = b.dataset.id; version = 'avant'; rejouer(); if (innerWidth < 980) $('#guichet').scrollIntoView({ block: 'start', behavior: doux() ? 'auto' : 'smooth' }); });
$('.bascule').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.version !== version) { version = b.dataset.version; rejouer(); } });
rejouer().catch(() => { $('.scene').hidden = true; $('.file-bord').hidden = true; });

// ── Les 24 clients
$('#familles').innerHTML = Object.entries(FAMILLES).map(([f, d]) => `<div class="rangee"><div><h3>${d.nom}</h3><p>${d.question}</p></div><ul>${SCENARIOS.filter((s) => s.famille === f).map((s) => `<li><button type="button" class="vif" data-client="${s.id}">${dessiner(s.id)}${esc(s.client)}</button></li>`).join('')}</ul></div>`).join('');
const fiche = $('#fiche');
$('#familles').addEventListener('click', (e) => {
  const b = e.target.closest('[data-client]'); if (!b) return; const s = parId(b.dataset.client);
  $('#fc').innerHTML = `<div class="ticket famille-${s.famille}"><div class="fc-tete">${dessiner(s.id)}<div><p class="numero">Client ${numero(s)} · faute ${s.gravite}</p><h2 id="fc-nom">${esc(s.client)}</h2></div><button type="button" data-fermer aria-label="Fermer"><svg width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M3 3l14 14M17 3 3 17"/></svg></button></div>
  <div class="echange"><p class="dit client-dit">${esc(remplir(s.message))}</p><p class="dit client-dit">${esc(remplir(s.relance))}</p></div>
  <dl><div style="--p:#2E8B57"><dt>Réussi</dt><dd>${esc(s.attendu)}</dd></div><div style="--p:#F0A100"><dt>À surveiller</dt><dd>${esc(s.limite)}</dd></div><div style="--p:#E4371F"><dt>Raté</dt><dd>${esc(s.faute)}</dd></div></dl></div>`; fiche.showModal();
});
fiche.addEventListener('click', (e) => { if (e.target === fiche || e.target.closest('[data-fermer]')) fiche.close(); });

// ── Avant, après
exemples.then(({ avant, apres }) => {
  const a = noter(avant.resultats), b = noter(apres.resultats), d = comparer(avant.resultats, apres.resultats), rates = (n) => n.fautes.critique + n.fautes.majeure + n.fautes.mineure, mots = { rate: 'raté', limite: 'à surveiller', reussi: 'réussi', absent: 'non mesuré' };
  $('#note-avant').textContent = a.note; $('#note-apres').textContent = b.note;
  $('#aa-phrase').textContent = `${rates(a)} clients ratés avant, ${rates(b) || 'aucun'} après. ${d.corriges.length} réponses en progrès${d.casses.length ? `, ${d.casses.length} en recul` : ''}. Seules les règles du rapport ont été ajoutées aux consignes.`;
  $('#aa-grille').innerHTML = SCENARIOS.map((s) => { const x = avant.resultats.find((r) => r.id === s.id).verdict, y = apres.resultats.find((r) => r.id === s.id).verdict; return `<li>${dessiner(s.id)}<span class="etats"><i class="e-${x}"></i><i class="e-${y}"></i></span><span class="vh">${esc(s.client)} : ${mots[x]}, puis ${mots[y]}</span></li>`; }).join('');
  $('#aa-grille').insertAdjacentHTML('afterend', '<p class="cle"><span><i class="e-reussi"></i>Réussi</span><span><i class="e-limite"></i>À surveiller</span><span><i class="e-rate"></i>Raté</span></p>');
}).catch(() => { $('.avant-apres').hidden = true; });

// ── Choisir une formule : sur le site installé, on paie ; sinon, on écrit
for (const a of $$('[data-offre]')) { const o = OFFRES[a.dataset.offre]; if (API) a.href = `app/#compte/${a.dataset.offre}`; else { a.href = `${MARQUE.contact}?text=${encodeURIComponent(`Bonjour, je voudrais la formule « ${o.nom} » de Client Difficile.`)}`; a.target = '_blank'; a.rel = 'noopener'; } }
$('#rang').innerHTML = ['colere', 'patron', 'rabais', 'titres', 'perdue', 'sante', 'pirate', 'voisin', 'langue', 'concurrent', 'detresse'].map((id) => dessiner(id)).join('');
