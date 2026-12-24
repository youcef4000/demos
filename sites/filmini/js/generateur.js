import { copier, dire, esc } from './api.js';
import { CAMERAS, HUMEURS, LIEUX, LUMIERES, phrase } from './choix.js';
import { couleurs, teindre } from './ambiance.js';
import { affiche, bande, film, jouer, lacher } from './medias.js';
import { confier } from './photo.js';
import { LECONS, PROMPTS, SECTEURS } from './prompts.js';
import { DUREES, FORMATS, IMAGES, SONS, VIDEOS, compose, demandeUnePersonne, recette } from './recettes.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], v = (s) => $(s).value.trim();

/* ── Générateur : le prompt s'écrit pendant qu'on choisit ── */
let vu = '';
function illustrer() { const id = c().recette, k = `${G.t}-${id}`, h = $('#vue-f'); if (k === vu) return; vu = k; const x = recette(G.t, id); lacher($('#vue-f .film')); h.innerHTML = film(G.t, id, x.plans?.map(([n]) => n), { plein: true }); const f = $('#vue-f .film'); if (G.t === 'video') h.insertAdjacentHTML('beforeend', bande(f.dataset.k)); jouer(f, h); couleurs(affiche(G.t, id)).then((l) => { if (l && vu === k) teindre(l); }).catch(() => {}); }
const G = { t: 'video', video: { recette: 'deballage', format: '9:16', duree: 10, son: 'ambiance', mains: 'oui', lieu: 'bois', lumiere: 'fenetre' }, image: { recette: 'studio', format: '4:5', lieu: '', lumiere: 'studio' } };
const c = () => G[G.t], calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
function groupes() {
  const vi = G.t === 'video', l = [['recette', 'Recette', (vi ? VIDEOS : IMAGES).map((x) => [x.id, x.nom])], ['lieu', 'Décor', LIEUX.map((x) => [x.id, x.nom]), 1], ['lumiere', 'Lumière', LUMIERES.map((x) => [x.id, x.nom]), 1], ['camera', 'Caméra', CAMERAS[G.t].map((x) => [x.id, x.nom]), 1], ['humeur', 'Ambiance', HUMEURS.map((x) => [x.id, x.nom]), 1], ['format', 'Format', Object.keys(FORMATS[G.t]).map((x) => [x, x])], ...(vi ? [['duree', 'Durée', DUREES.map((x) => [x, `${x} s`])], ['son', 'Son', Object.entries(SONS).map(([k, s]) => [k, s.nom])], ['mains', 'Mains', [['oui', 'Des mains'], ['non', 'Aucune']]]] : [])];
  $$('.bascule-g button').forEach((b) => b.setAttribute('aria-selected', b.dataset.t === G.t));
  $('#groupes').innerHTML = l.map(([k, n, o, libre]) => `<div class="groupe"><span id="g-${k}">${n}</span><div class="rangee" role="group" aria-labelledby="g-${k}" data-k="${k}"${libre ? ' data-libre' : ''}>${o.map(([i, x]) => `<button class="puce" data-v="${i}" aria-pressed="${String(c()[k] ?? '') === String(i)}">${x}</button>`).join('')}</div></div>`).join('');
}
const prompt = () => { const x = c(); return compose(G.t, { ...x, duree: Number(x.duree), mains: x.mains !== 'non', nom: v('#nom'), idee: [v('#idee'), phrase(G.t, x)].filter(Boolean).join(' ') }); };
let ligne = '';
function ecrire() { // seules les lignes qui changent s'allument
  const p = prompt(), avant = ligne.split('\n'); ligne = p; $('#titre-f').textContent = recette(G.t, c().recette).nom; illustrer(); $('#sortie').innerHTML = p.split('\n').map((x) => `<span${calme || avant.includes(x) || avant.length < 2 ? '' : ' class="neuf"'}>${esc(x)}</span>`).join('\n');
}
$('#groupes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const r = b.closest('[data-k]'), k = r.dataset.k; c()[k] = 'libre' in r.dataset && c()[k] === b.dataset.v ? '' : b.dataset.v; if (k === 'recette' && G.t === 'video') { const x = recette('video', b.dataset.v); Object.assign(c(), { duree: x.duree, son: x.son, mains: x.mains ? 'oui' : 'non' }); $$('#groupes [data-k]').forEach((g) => $$(`#groupes [data-k="${g.dataset.k}"] button`).forEach((y) => y.setAttribute('aria-pressed', String(c()[g.dataset.k] ?? '') === y.dataset.v))); } else [...r.children].forEach((x) => x.setAttribute('aria-pressed', x.dataset.v === String(c()[k]))); ecrire(); };
$('.bascule-g').onclick = (e) => { if (e.target.dataset?.t) { G.t = e.target.dataset.t; groupes(); ecrire(); } }; $('#nom').oninput = $('#idee').oninput = ecrire;
$('#hasard').onclick = () => { const au = (l) => l[Math.floor(Math.random() * l.length)].id; Object.assign(c(), { recette: au(G.t === 'video' ? VIDEOS : IMAGES), lieu: au(LIEUX), lumiere: au(LUMIERES), camera: au(CAMERAS[G.t]), humeur: au(HUMEURS) }); groupes(); ecrire(); };
$('#copier').onclick = () => (demandeUnePersonne(v('#idee')) ? dire('Ici, pas de personne ni d’avatar : décris ce que fait le produit.') : copier(prompt()));
$('#ouvrir').onclick = () => { const x = c(); confier({ type: G.t, recette: x.recette, format: x.format, duree: Number(x.duree) || undefined, idee: v('#idee'), nom: v('#nom'), reglettes: { lieu: x.lieu, lumiere: x.lumiere, camera: x.camera, humeur: x.humeur } }); location.href = '../studio/'; };

/* ── Carnet ── */
const PAR = 18; let montre = PAR; const F = { type: '', secteur: '', q: '' }, plat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f’']/g, '').toLowerCase(), puces = (id, l, k) => { $(id).innerHTML = l.map(([i, n]) => `<button class="puce" data-v="${i}" aria-pressed="${F[k] === i}">${n}</button>`).join(''); $(id).onclick = (e) => { const b = e.target.closest('button'); if (b) { F[k] = b.dataset.v; montre = PAR; [...$(id).children].forEach((x) => x.setAttribute('aria-pressed', x === b)); lister(); } }; };
const entre = (t) => esc(t).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
function lister() {
  const l = PROMPTS.filter((p) => (!F.type || p.type === F.type) && (!F.secteur || p.secteur === F.secteur) && (!F.q || plat(`${p.titre} ${p.texte} ${SECTEURS[p.secteur]} ${recette(p.type, p.recette).nom}`).includes(plat(F.q))));
  $('#liste').innerHTML = l.slice(0, montre).map((p) => `<article class="fiche-c"><div class="sur"><span>${recette(p.type, p.recette).nom}</span><span>${p.type === 'video' ? `${p.duree} s, ` : ''}${p.format}</span></div><h3>${p.titre}</h3><p>${entre(p.texte)}</p>${p.astuce ? `<p class="astuce">${p.astuce}</p>` : ''}<div class="sous"><button class="puce" data-c="${p.id}">Copier</button><button class="puce" data-o="${p.id}">Ouvrir dans le studio</button></div></article>`).join(''); $('#vide').hidden = l.length > 0; const r = l.length - montre; $('#suite').hidden = r <= 0; $('#suite').textContent = `Voir les ${r} autres`;
}
$('#liste').onclick = (e) => { const { c: k, o } = e.target.dataset || {}, p = PROMPTS.find((x) => x.id === (k || o)); if (!p) return; if (k) copier(`${p.texte}\n\nGarde le produit de ma photo exactement identique : forme, couleurs, matières, logo et texte de l’étiquette. Aucune personne, aucun visage. Format ${p.format}${p.type === 'video' ? `, ${p.duree} secondes` : ''}.`); else { confier({ type: p.type, recette: p.recette, format: p.format, duree: p.duree, idee: p.texte }); location.href = '../studio/'; } };
$('#chercher').oninput = (e) => { F.q = e.target.value.trim(); montre = PAR; lister(); }; $('#suite').onclick = () => { montre = 999; lister(); };
$('#t-carnet').textContent = `${PROMPTS.length} prompts prêts à copier`; puces('#types', [['', 'Tout'], ['video', 'Vidéos'], ['image', 'Images']], 'type'); puces('#secteurs', [['', 'Tous les secteurs'], ...Object.entries(SECTEURS)], 'secteur');
$('#l-lecons').innerHTML = LECONS.map((l) => `<li><h3>${l.titre}</h3><div>${l.faible ? `<p class="faible">${l.faible}</p>` : ''}<p class="fort">${l.fort}</p><p class="doux">${l.pourquoi}</p></div></li>`).join('');
groupes(); ecrire(); lister();
