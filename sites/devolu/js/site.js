// Page d'accueil.
import { $, $$, esc, icone, src } from './commun.js';
import * as D from './donnees.js';
import { D as LETTRE, MOT } from './logo.js';
import { commission, documents, ETATS, euros } from './regles.js';
import { vignette } from './vues.js';
import { calme, ondule } from './fluide.js';

const P = (i) => D.PIECES.find((p) => p.id === i), lien = (p) => `piece/index.html#${p.id}`;

/* ─── La vitrine : une pièce dans sa lumière, sa fiche posée devant. On en choisit une autre dessous. ─── */
const vitrine = D.VITRINE.map(P), scene = $('#h-piece'), choix = $('#h-choix');
const image = (p) => { const i = new Image(960, 1200); i.src = src(p.photos[0]); i.alt = `${p.titre}, ${p.maison}`; i.draggable = false; return i; };
const carte = (p) => { const l = [ETATS[p.etat].nom, ...documents(p.categorie).filter((x) => p.docs.includes(x.id)).map((x) => x.nom.split(',')[0])].slice(0, 4); return `<span class="m">${esc(p.maison)}</span><b>${esc(p.titre)}</b><ul>${l.map((x, i) => `<li style="--i:${i}">${icone('coche')}<span>${esc(x)}</span></li>`).join('')}</ul><span class="bas"><span class="nombre">${euros(p.prix)}</span><span class="l">Voir la fiche</span></span>`; };
let montree = null;
async function montre(p) {
  if (p === montree) return; const avant = $('img:not(.part)', scene), i = image(p); montree = p;
  $$('button', choix).forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === p.id));
  await i.decode().catch(() => {}); if (montree !== p) return; // une autre pièce a été choisie entre-temps
  scene.href = $('#h-fiche').href = lien(p); $('#h-fiche').innerHTML = carte(p); if (avant && !calme) i.classList.add('vient'); scene.append(i);
  if (!avant) return; if (calme) return avant.remove(); avant.classList.add('part'); void i.offsetWidth; i.classList.remove('vient'); setTimeout(() => avant.remove(), 900);
  const c = scene.getBoundingClientRect(); ondule(c.left + c.width / 2, c.top + c.height / 2);
}
choix.innerHTML = vitrine.map((p) => `<li><button type="button" data-id="${p.id}" aria-label="${esc(p.titre)}, ${esc(p.maison)}"><img src="${src(p.photos[0], true)}" alt="" width="480" height="600"></button></li>`).join('');
choix.onclick = (e) => { const b = e.target.closest('button'); if (b) montre(P(b.dataset.id)); };
montre(P('sac-cognac'));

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

/* ─── Ce qui arrive en faisant défiler. Sans JavaScript ou sans animation, tout est déjà en place. ─── */
if (!calme) {
  const vu = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('vu'); vu.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.titre, .grille>.p, .reserve, .plan, .volet, .c-tete, .c-outil, .a-carte, .a-texte, .questions>*').forEach((x) => { if (x.getBoundingClientRect().top < innerHeight) return; x.classList.add('rev'); if (x.matches('.p, .volet')) x.style.setProperty('--r', [...x.parentNode.children].indexOf(x) % 4); x.addEventListener('transitionend', (e) => { if (e.target === x && e.propertyName === 'transform' && x.classList.contains('vu')) x.classList.remove('rev', 'vu'); }); vu.observe(x); });
}
