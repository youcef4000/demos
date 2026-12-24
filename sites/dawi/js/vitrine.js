import { EXEMPLES } from './exemples.js';
import { PACKS } from './marque.js';
import { PROMPTS, SECTEURS } from './prompts.js';
import { IMAGES, NIVEAUX, VIDEOS, prix } from './recettes.js';
import { confier, enDonnees, reduire } from './photo.js';
import { produit, scene } from './scenes.js';
import { Rayon, balayer } from './lumiere.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), da = (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' ');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Le rayon de l'ouverture ── */
const rayon = new Rayon($('#rayon'), { calme }), haut = $('#haut'); let place;
const mesurer = () => { const o = $('#lieu'), petit = innerWidth < 821; place = { cx: o.offsetLeft + o.offsetWidth / 2, cy: o.offsetTop + o.offsetHeight / 2, haut: o.offsetHeight, max: petit ? innerWidth * 0.52 : innerWidth * 0.3, large: petit ? 0.36 : 0.27, pas: petit ? 4 : 5 }; };
if (rayon.ok) {
  mesurer(); rayon.cadrer(() => place); new ResizeObserver(() => { mesurer(); if (calme) rayon.image(0); }).observe(haut);
  rayon.montre(produit()).then(() => { rayon.lancer(); eclairer(); }); haut.addEventListener('pointermove', (e) => { rayon.sy = e.clientY / innerHeight - 0.5; }, { passive: true });
} else { haut.classList.add('sans'); $('#lieu').innerHTML = produit(); $('#dit-t').textContent = 'Le flacon est un dessin, pas une création de l’IA.'; }
function eclairer() { if (calme || !window.gsap) { Object.assign(rayon.etat, { entree: 1, ouvre: 1 }); if (calme) rayon.image(0); return; } gsap.fromTo(rayon.etat, { entree: 0 }, { entree: 1, duration: 0.9, ease: 'power2.in', overwrite: 'auto' }); gsap.fromTo(rayon.etat, { ouvre: 0 }, { ouvre: 1, duration: 1.5, delay: 0.85, ease: 'expo.out' }); }
$$('[data-scene]').forEach((x) => balayer(x, scene(...x.dataset.scene.split('-')), { teinte: Number(x.dataset.teinte ?? -1), calme }));

/* ── La demande : photo, type, phrase, puis le studio ── */
let choix = { type: 'video', recette: 'deballage' }, photo = null;
const GAMMES = [['video', 'deballage', 'Unboxing'], ['video', 'ugc', 'UGC sans visage'], ['video', 'demo', 'Démonstration'], ['image', 'blanc', 'Photo fond blanc'], ['image', 'situation', 'Photo en situation'], ['video', 'matiere', 'Gros plans']];
const IDEES = { deballage: 'Deux mains ouvrent le colis sur une table en bois…', ugc: 'Filmé au téléphone dans une vraie cuisine, le matin…', demo: 'On branche l’appareil, il chauffe, on voit le résultat…', blanc: 'Fond blanc, de face, ombre légère…', situation: 'Sur une étagère de salle de bain, lumière du matin…', matiere: 'La lumière glisse sur le verre, puis sur l’étiquette…' };
$('#gammes').innerHTML = GAMMES.map(([t, r, n], i) => `<button type="button" class="puce" aria-pressed="${!i}" data-t="${t}" data-r="${r}">${n}</button>`).join('');
$('#gammes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; choix = { type: b.dataset.t, recette: b.dataset.r }; $$('#gammes button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#idee').placeholder = IDEES[b.dataset.r]; };
async function poser(f) {
  if (!f) return; const l = $('#joindre span');
  try { const { blob } = await reduire(f, 1600); photo = await enDonnees(blob); l.textContent = 'Photo ajoutée'; const c = $('#joindre'), i = c.querySelector('img') || document.createElement('img'); i.alt = ''; i.src = photo; c.querySelector('svg')?.replaceWith(i); if (rayon.ok) { await rayon.montre(photo, { detache: true }); eclairer(); $('#dit-t').textContent = 'Ton produit, relu par la lumière. Ta photo reste sur ton appareil tant que tu n’ouvres pas le studio.'; } else { const p = document.createElement('img'); p.alt = ''; p.src = photo; $('#lieu').replaceChildren(p); $('#dit-t').textContent = 'Ta photo reste sur ton appareil tant que tu n’ouvres pas le studio.'; } } catch (e) { l.textContent = e.message; }
}
$('#fichier').onchange = (e) => poser(e.target.files[0]);
const boite = $('#demande'); for (const t of ['dragover', 'dragleave', 'drop']) boite.addEventListener(t, (e) => { e.preventDefault(); boite.classList.toggle('dessus', t === 'dragover'); if (t === 'drop') poser(e.dataTransfer.files[0]); });
boite.onsubmit = (e) => { e.preventDefault(); confier({ ...choix, idee: $('#idee').value.trim(), photo }); location.href = 'studio/'; };

/* ── Recettes ── */
const filmee = (id) => EXEMPLES.find((x) => x.type === 'video' && x.recette === id);
$('#rail').innerHTML = VIDEOS.map((v) => {
  let t = 0; const plans = v.plans.map(([k]) => { const a = t; t += k; return `<i style="flex:${k};--d:${(k * 3).toFixed(2)}s;--r:${(a * 3).toFixed(2)}s"></i>`; }).join(''), x = filmee(v.id);
  return `<a class="recette" href="studio/#video-${v.id}"><div class="image">${x ? `<video muted loop playsinline preload="none" poster="${esc(x.affiche)}" data-src="${esc(x.fichier)}"></video>` : ''}<div class="montage" aria-hidden="true">${plans}</div></div><h3>${v.nom}</h3><p>${v.dit}, ${v.duree} s</p></a>`;
}).join('');
// chaque recette a sa longueur d'onde, du rouge au bleu
$$('#rail .recette').forEach((a, i) => { const v = VIDEOS[i], x = a.querySelector('.image'); if (filmee(v.id)) return; const h = document.createElement('div'); x.prepend(h); balayer(h, scene('video', v.id), { teinte: i / (VIDEOS.length - 1), calme }).then((l) => { if (!l) return; for (const [t, b] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) a.addEventListener(t, () => l.vif(b)); }); });
if (EXEMPLES.length) { const o = new IntersectionObserver((l) => l.forEach((e) => { const v = e.target; if (e.isIntersecting && !calme) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.4 }); $$('#rail video').forEach((v) => o.observe(v)); }

/* ── Images ── */
$('#planche').innerHTML = `<ul class="noms">${IMAGES.map((x) => `<li><a href="studio/#image-${x.id}"><b>${x.nom}</b><span>${x.dit}</span></a></li>`).join('')}</ul><div class="ecran" aria-hidden="true"><div class="image" id="ecran"></div></div>`;
const noms = $$('.noms a'), ecran = $('#ecran'); let vue = -1, dessin = null;
function regarder(i) {
  if (i === vue) return; vue = i; const v = IMAGES[i], x = EXEMPLES.find((e) => e.type === 'image' && e.recette === v.id); noms.forEach((a, k) => a.classList.toggle('ici', k === i));
  ecran.querySelector('img')?.remove(); if (x) { const p = document.createElement('img'); p.src = x.fichier; p.alt = ''; ecran.append(p); } else dessin?.then((l) => l ? l.montrer(scene('image', v.id), v.id) : (ecran.innerHTML = scene('image', v.id)));
}
dessin = balayer(ecran, scene('image', IMAGES[0].id), { calme, pas: 5 }); noms.forEach((a, i) => { a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && regarder(i)); a.addEventListener('focus', () => regarder(i)); }); regarder(0);
// au doigt, c'est le défilement qui choisit
if (!matchMedia('(hover:hover)').matches || innerWidth < 821) addEventListener('scroll', () => { const h = innerWidth < 821 ? innerHeight * 0.7 : innerHeight / 2, k = noms.findIndex((a) => a.getBoundingClientRect().bottom > h); if (noms[0].getBoundingClientRect().top < innerHeight) regarder(k < 0 ? noms.length - 1 : k); }, { passive: true });
const paire = EXEMPLES.find((x) => x.type === 'image' && x.brut);
if (paire) { $('#comparer').innerHTML = `<div class="avant"><img src="${esc(paire.brut)}" alt="Photo de départ, prise au téléphone"><img src="${esc(paire.fichier)}" alt="Image créée par Dawi"><i class="poignee"></i><input type="range" min="0" max="100" value="50" aria-label="Comparer avant et après"></div>`; const a = $('.avant'); $('input', a).oninput = (e) => a.style.setProperty('--x', `${e.target.value}%`); }

/* ── Carnet ── */
$('#combien').textContent = `${PROMPTS.length} prompts écrits pour des produits qu’on vend ici, du miel aux baskets. Tu copies, tu remplaces les mots entre crochets, c’est prêt.`;
$('#pages').innerHTML = ['v01', 'v36', 'v41', 'i05'].map((id) => PROMPTS.find((p) => p.id === id) || PROMPTS[0]).map((p, i) => `<article class="page" style="--i:${i}"><h3>${p.titre}</h3><p>${esc(p.texte).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>')}</p><div class="bas"><span>${SECTEURS[p.secteur]}</span><button class="puce" data-p="${p.id}">Essayer</button></div></article>`).join('');
$('#pages').onclick = (e) => { const p = PROMPTS.find((x) => x.id === e.target.dataset?.p); if (p) { confier({ type: p.type, recette: p.recette, format: p.format, duree: p.duree, idee: p.texte }); location.href = 'studio/'; } };

/* ── Tarifs ── */
const N = NIVEAUX, LIGNES = [['Images Éclair', prix('image', 'eclair')], ['Images Pro', prix('image', 'pro')], ['Vidéos de 5 s, Rapide', prix('video', 'rapide', { duree: 5 })], ['Vidéos de 10 s, Pro', prix('video', 'pro', { duree: 10 })], ['Vidéos de 15 s, Cinéma', prix('video', 'cinema', { duree: 15 })]], vu = { da: 0 };
function compter() { const p = PACKS[$('#budget').value]; $('#credits').textContent = `${da(p.credits)} crédits, à dépenser comme tu veux. Par exemple :`; $('#donne').innerHTML = LIGNES.map(([n, c], i) => `<div><dt>${i ? 'ou ' : ''}${n.toLowerCase().replace(/éclair|pro$|rapide|cinéma/, (m) => m[0].toUpperCase() + m.slice(1))}</dt><dd>${Math.floor(p.credits / c)}</dd></div>`).join(''); const fin = () => { $('#da').textContent = da(Math.round(vu.da)); }; if (window.gsap && !calme) gsap.to(vu, { da: p.da, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: fin }); else { vu.da = p.da; fin(); } }
$('#budget').oninput = compter; compter();
$('#packs').innerHTML = PACKS.map((p) => `<div class="pack${p.phare ? ' clair' : ''}"><h3>${p.nom}</h3><p class="doux">${p.dit}</p><p class="da">${da(p.da)} DA</p><p class="doux">${da(p.credits)} crédits, ou ${p.eur} € par carte</p><a class="bouton${p.phare ? '' : ' fil'}" href="studio/#credits">Prendre ce pack</a></div>`).join('');

const tete = $('.tete'), blanche = $('#regle'); addEventListener('scroll', () => { const r = blanche.getBoundingClientRect(), h = tete.offsetHeight; tete.classList.toggle('pose', scrollY > 20); tete.classList.toggle('clair', r.top < h * 0.4 && r.bottom > h * 0.6); }, { passive: true });

/* ── Mouvement : tout suit le défilement, rien ne cache le contenu si le script manque ── */
const vues = $$('#moniteur .vue'), pas = $$('.etapes li'); let ici = 0;
const montre = (i) => { if (i === ici) return; ici = i; vues.forEach((v, k) => v.classList.toggle('ici', k === i)); pas.forEach((v, k) => v.classList.toggle('ici', k === i)); };
if (window.gsap && window.ScrollTrigger && !calme) {
  gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia();
  gsap.from('.ouverture h1 span', { opacity: 0, x: (i) => (i ? 40 : -40), duration: 1.3, ease: 'expo.out', stagger: 0.9 });
  // en défilant, on entre dans le film : le spectre s'ouvre jusqu'à remplir l'écran
  mm.add('(min-width:821px)', () => { if (!rayon.ok) return; const base = place.large; gsap.timeline({ scrollTrigger: { trigger: haut, start: () => `top ${$('.tete').offsetHeight}px`, end: '+=95%', pin: true, scrub: 0.4 } }).to(['.entre', '.dire'], { xPercent: -35, opacity: 0, duration: 0.5 }, 0).to('.sort', { xPercent: 35, opacity: 0, duration: 0.5 }, 0).to(['.demande', '.dit-t'], { y: 90, opacity: 0, duration: 0.4 }, 0).to(rayon.etat, { film: 2.2, zoom: 1.5, duration: 1, ease: 'power1.in' }, 0).to(rayon.etat, { plus: 0.95, duration: 1, ease: 'power2.in' }, 0); return () => { place.large = base; }; });
  mm.add('(max-width:820px)', () => { gsap.to(rayon.etat, { film: 1.4, plus: 0.3, ease: 'none', scrollTrigger: { trigger: haut, start: 'top 60px', end: '45% top', scrub: 0.4 } }); });
  // le découpage : l'écran reste fixe, le défilement fait avancer le tournage
  const barres = $$('.bobine .plan>div'), note = $('.verdict .note').firstChild;
  ScrollTrigger.create({ trigger: '.decoupage', start: 'top top', end: () => `+=${innerHeight * 3.2}`, pin: '.scene', scrub: true, onUpdate: ({ progress: p }) => {
    montre(Math.min(3, Math.floor(p * 4))); $('.tetelecture i').style.setProperty('--p', p); const q = (p - 0.5) * 4 * 1.25; barres.forEach((b, i) => b.style.setProperty('--k', Math.max(0, Math.min(1, q * 4 - i)))); note.data = String(Math.round(Math.max(0, Math.min(1, (p - 0.75) * 7)) * 9));
  } });
  mm.add('(min-width:821px)', () => { const r = $('#rail'), l = () => r.scrollWidth - innerWidth + 2 * parseFloat(getComputedStyle(r.parentElement).paddingLeft); gsap.to(r, { x: () => -l(), ease: 'none', scrollTrigger: { trigger: '#videos', start: 'top top+=40', end: () => `+=${l()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } }); });
  // une ligne de lumière s'ouvre et devient la page
  gsap.fromTo('.regle', { clipPath: 'inset(46% 0% 53.6% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.in', scrollTrigger: { trigger: '.regle', start: 'top 62%', end: 'top 12%', scrub: true } });
  gsap.fromTo('.barre', { '--k': 0 }, { '--k': 1, ease: 'none', scrollTrigger: { trigger: '.regle', start: 'top 14%', end: 'top -22%', scrub: true } });
  gsap.timeline({ scrollTrigger: { trigger: '#attente', start: 'top 88%', end: 'center 62%', scrub: 0.4 } }).fromTo('#attente', { '--k': 0 }, { '--k': 1, ease: 'none' }, 0).fromTo('#attente', { '--f': 0 }, { '--f': 1, ease: 'none' }, 0.5);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
} else { // sans mouvement : on touche une étape pour la voir
  $$('.bobine .plan>div').forEach((b) => b.style.setProperty('--k', 1)); pas.forEach((l, i) => { l.style.cursor = 'pointer'; l.onclick = () => montre(i); });
}
