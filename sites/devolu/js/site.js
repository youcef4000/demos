// Page d'accueil.
import { $, $$, esc, src } from './commun.js';
import * as D from './donnees.js';
import { D as LETTRE, MOT } from './logo.js';
import { commission, documents, ETATS, euros } from './regles.js';
import { fond, vignette } from './vues.js';
import { calme, ondule } from './fluide.js';

const P = (i) => D.PIECES.find((p) => p.id === i), lien = (p) => `piece/index.html#${p.id}`;

/* ─── La vitrine : cinq pièces debout sur leurs plaques. Celle qu'on approche s'ouvre. ─── */
const rang = $('#h-plaques');
rang.innerHTML = D.VITRINE.map(P).map((p, n) => `<li class="plaque ${fond(p)}${n === 1 ? ' ici' : ''}" style="--n:${n}"><a href="${lien(p)}"><span class="q-haut">${esc(p.maison)}</span><img src="${src(p.photos[0])}" alt="" width="960" height="1200" draggable="false" ${n < 2 ? 'fetchpriority="high"' : ''}><span class="q-bas"><b>${esc(p.titre)}</b><span class="nombre">${euros(p.prix)}</span></span></a></li>`).join('');
const plaques = $$('.plaque', rang), ouvre = (li) => { if (!li || li.classList.contains('ici')) return; plaques.forEach((x) => x.classList.toggle('ici', x === li)); const b = li.getBoundingClientRect(); ondule(b.left + b.width / 2, b.top + b.height / 2); };
if (matchMedia('(hover:hover)').matches) rang.addEventListener('pointerover', (e) => ouvre(e.target.closest('.plaque')));
rang.addEventListener('focusin', (e) => ouvre(e.target.closest('.plaque')));
if (calme) rang.classList.add('pose'); else { rang.classList.add('entre'); Promise.all(plaques.slice(0, 5).map((x) => $('img', x).decode().catch(() => {}))).then(() => requestAnimationFrame(() => rang.classList.add('pose'))); setTimeout(() => rang.classList.add('pose'), 1500); }

/* ─── Les pièces et la fiche du sac ─── */
$('#grille').innerHTML = D.ARRIVEES.map(P).map((p) => vignette(p, { lien: lien(p) })).join('');
const d = P('sac-cognac'), liste = (l) => l.join(', ').replace(/^./, (c) => c.toUpperCase());
$('#d-photo').href = lien(d); $('#d-photo').innerHTML = `<img src="${src('sac-cognac-2')}" alt="La boucle en cuir du ${esc(d.titre)}" loading="lazy">`;
$('#d-fiche').innerHTML = `<dl class="faits"><div><dt>Pièce</dt><dd>${esc(d.maison)}, ${esc(d.titre.toLowerCase())}</dd></div><div><dt>État</dt><dd>${ETATS[d.etat].nom}. ${esc(d.defauts)}</dd></div><div><dt>Papiers</dt><dd>${liste(documents(d.categorie).filter((x) => d.docs.includes(x.id)).map((x) => x.nom.split(',')[0].toLowerCase()))}</dd></div><div><dt>Manque</dt><dd>${liste(documents(d.categorie).filter((x) => !d.docs.includes(x.id)).map((x) => x.nom.toLowerCase()))}</dd></div><div><dt>Prix</dt><dd>${euros(d.prix)}, tout compris</dd></div></dl><p style="margin-top:34px"><a class="b" href="${lien(d)}">Voir le sac</a></p>`;

/* ─── Le calcul : un lingot qui se remplit ─── */
const r = $('#prix'), maj = () => { const c = commission(r.value); r.style.setProperty('--v', `${(r.value - r.min) / (r.max - r.min) * 100}%`); $('#c-prix').textContent = euros(r.value); $('#c-com').textContent = euros(c.commission); $('#c-net').textContent = euros(c.net); };
r.oninput = maj; maj();

$('#c-logo').innerHTML = LETTRE;
$('#geant').innerHTML = MOT.replace('role="img" aria-label="Dévolu"', '').replaceAll('fill="currentColor"', 'fill="url(#coule)"');
