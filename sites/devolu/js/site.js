// Page d'accueil.
import { $, $$, esc, src } from './commun.js';
import * as D from './donnees.js';
import { commission, documents, ETATS, euros } from './regles.js';
import { vignette } from './vues.js';
import { calme, ondule } from './fluide.js';

const P = (i) => D.PIECES.find((p) => p.id === i), lien = (p) => `piece/index.html#${p.id}`;
const VITRINE = D.VITRINE.map(P);
const ARRIVEES = D.ARRIVEES.map(P);

/* ─── La vitrine ─── */
const hero = $('#vitrine'), scene = $('#h-scene'), index = $('#h-index'), pause = $('#h-pause'), mot = $('#h-mot'), racine = document.documentElement;
// Chaque mariage ouvre sur la pièce qui le porte le mieux. Le nude reste clair ; les deux autres s'ouvrent dans le noir.
const PREMIERE = { nude: 'solitaire', rouge: 'escarpins-velours', orange: 'sac-cognac' }, depart = () => Math.max(0, D.VITRINE.indexOf(PREMIERE[racine.dataset.mariage]));
let ici = depart(), joue = !calme, debut = ici;
scene.innerHTML = VITRINE.map((p, n) => `<img src="${src(p.photos[0])}" alt="${n === ici ? esc(p.titre) : ''}" width="960" height="1200" draggable="false" ${n === ici ? 'class="ici" fetchpriority="high"' : 'loading="lazy"'}>`).join('');
$('ol', index).innerHTML = VITRINE.map((p, n) => `<li><button type="button" data-n="${n}"><span>${esc(p.titre)}</span></button></li>`).join('');
const images = $$('img', scene), carte = $('#h-fiche');
const ambiance = () => { const f = racine.dataset.mariage !== 'nude'; hero.dataset.fonce = f ? 1 : 0; hero.classList.toggle('nuit', f); }; ambiance();
function ecrit(t, anime) {
  const avant = mot.lastElementChild; mot.style.setProperty('--l', t.length); mot.querySelectorAll('.part').forEach((x) => x.remove());
  if (!anime || calme || !avant) { mot.innerHTML = `<span>${t}</span>`; return; }
  avant.className = 'part'; const s = document.createElement('span'); s.className = 'entre'; s.textContent = t; mot.append(s); void s.offsetWidth; s.className = ''; setTimeout(() => avant.remove(), 700);
}
function montre(n, onde = true) {
  const avant = ici; ici = (n + VITRINE.length) % VITRINE.length; const p = VITRINE[ici], sens = n >= avant ? 1 : -1;
  if (avant !== ici) images.forEach((im, i) => {
    if (i === avant) { im.classList.replace('ici', 'parti'); im.style.transform = sens < 0 ? 'translateX(20%) scale(.86)' : ''; im.alt = ''; }
    else if (i === ici) { im.style.transition = 'none'; im.classList.remove('parti'); im.style.transform = sens < 0 ? 'translateX(-22%) scale(.86)' : ''; void im.offsetWidth; im.style.transition = ''; im.style.transform = ''; im.classList.add('ici'); im.alt = p.titre; }
    else { im.classList.remove('parti'); im.style.transform = ''; }
  });
  if (avant !== ici || !mot.firstChild) ecrit(D.MOTS[p.id], onde);
  carte.href = lien(p); carte.innerHTML = `<b>${esc(p.titre)}</b><span class="doux m">${esc(p.maison)}, ${esc(p.annee)}</span><span class="nombre">${euros(p.prix)}</span>`;
  $$('button[data-n]', index).forEach((b, i) => (i === ici ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  if (onde) { const r = scene.getBoundingClientRect(); ondule(r.left + r.width / 2, r.top + r.height * .58); }
}
const joueSi = (o) => { joue = o; index.classList.toggle('joue', o); pause.setAttribute('aria-pressed', !o); pause.setAttribute('aria-label', o ? 'Arrêter le défilement' : 'Reprendre le défilement'); pause.innerHTML = o ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5h2.5v14H8zM13.5 5H16v14h-2.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>'; };
montre(ici, false); joueSi(joue);
racine.addEventListener('mariage', () => { ambiance(); debut = depart(); montre(debut); });
// La vitrine fait un tour complet, puis s'arrête sur la première pièce. Un geste l'arrête aussi.
index.addEventListener('animationend', (e) => { if (e.animationName !== 'file' || !joue) return; montre(ici + 1); if (ici === debut) joueSi(false); });
index.addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { joueSi(false); montre(Number(b.dataset.n)); } }); pause.onclick = () => joueSi(!joue);
new IntersectionObserver(([x]) => { index.classList.toggle('joue', joue && x.isIntersecting); }).observe(hero);
let x0 = null; const lache = (e) => { if (x0 === null) return; const d = e.clientX - x0; x0 = null; scene.style.removeProperty('--d'); if (Math.abs(d) > 46) montre(ici + (d < 0 ? 1 : -1)); };
scene.addEventListener('pointerdown', (e) => { if (e.target.closest('a')) return; x0 = e.clientX; joueSi(false); scene.setPointerCapture(e.pointerId); });
scene.addEventListener('pointermove', (e) => { if (x0 !== null) scene.style.setProperty('--d', `${(e.clientX - x0) * .55}px`); }); scene.addEventListener('pointerup', lache); scene.addEventListener('pointercancel', lache);
// La pièce suit très légèrement le regard
if (!calme && matchMedia('(pointer:fine)').matches) { let vx = 0, vy = 0, x = 0, y = 0, tourne = false; const suit = () => { x += (vx - x) * .06; y += (vy - y) * .06; scene.style.setProperty('--px', `${x.toFixed(2)}px`); scene.style.setProperty('--py', `${y.toFixed(2)}px`); if (Math.abs(vx - x) + Math.abs(vy - y) > .05) requestAnimationFrame(suit); else tourne = false; }; hero.addEventListener('pointermove', (e) => { vx = (e.clientX / innerWidth - .5) * -26; vy = (e.clientY / innerHeight - .5) * -16; if (!tourne) { tourne = true; requestAnimationFrame(suit); } }, { passive: true }); }

/* ─── Les pièces et la fiche de la montre ─── */
$('#grille').innerHTML = ARRIVEES.map((p) => vignette(p, { lien: lien(p) })).join('');
const d = P('montre-meridienne'), liste = (l) => l.join(', ').replace(/^./, (c) => c.toUpperCase());
$('#d-photo').href = lien(d); $('#d-photo').innerHTML = `<img src="${src('montre-meridienne-2')}" alt="Le cadran de la ${esc(d.titre)}" loading="lazy">`;
$('#d-fiche').innerHTML = `<dl class="faits"><div><dt>Pièce</dt><dd>${esc(d.maison)}, ${esc(d.titre.toLowerCase())}</dd></div><div><dt>État</dt><dd>${ETATS[d.etat].nom}. ${esc(d.defauts)}</dd></div><div><dt>Papiers</dt><dd>${liste(documents(d.categorie).filter((x) => d.docs.includes(x.id)).map((x) => x.nom.split(',')[0].toLowerCase()))}</dd></div><div><dt>Manque</dt><dd>${liste(documents(d.categorie).filter((x) => !d.docs.includes(x.id)).map((x) => x.nom.toLowerCase()))}</dd></div><div><dt>Prix</dt><dd>${euros(d.prix)}, tout compris</dd></div></dl><p style="margin-top:30px"><a class="b" href="${lien(d)}">Voir la montre</a></p>`;

const r = $('#prix'), maj = () => { const c = commission(r.value); r.style.setProperty('--v', `${(r.value - r.min) / (r.max - r.min) * 100}%`); $('#c-prix').textContent = euros(r.value); $('#c-com').textContent = euros(c.commission); $('#c-net').textContent = euros(c.net); };
r.oninput = maj; maj();
