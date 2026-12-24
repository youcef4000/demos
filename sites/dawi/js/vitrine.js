import { EXEMPLES } from './exemples.js';
import { PACKS } from './marque.js';
import { PROMPTS, SECTEURS } from './prompts.js';
import { IMAGES, NIVEAUX, VIDEOS, prix } from './recettes.js';
import { confier, enDonnees, reduire } from './photo.js';
import { FIN, TABLE, scene } from './scenes.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), da = (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' ');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Les dessins ── */
$('#tableau').insertAdjacentHTML('afterbegin', TABLE); $('#fin').insertAdjacentHTML('afterbegin', FIN); $('#jeton').innerHTML = scene('image', 'blanc').replaceAll('#fff"/>', '#F5D5DA"/>'); $('#film').insertAdjacentHTML('afterbegin', scene('image', 'studio').replace('0 0 300 400', '-70 112 440 248')); $$('[data-scene]').forEach((x) => { x.innerHTML = scene(...x.dataset.scene.split('-')); });

/* ── La demande : photo, type, phrase, puis le studio ── */
let choix = { type: 'video', recette: 'deballage' }, photo = null;
const GAMMES = [['video', 'deballage', 'Unboxing'], ['video', 'ugc', 'UGC sans visage'], ['video', 'demo', 'Démonstration'], ['image', 'blanc', 'Photo fond blanc'], ['image', 'situation', 'Photo en situation'], ['video', 'matiere', 'Gros plans']];
const IDEES = { deballage: 'Deux mains ouvrent le colis sur une table en bois…', ugc: 'Filmé au téléphone dans une vraie cuisine, le matin…', demo: 'On branche l’appareil, il chauffe, on voit le résultat…', blanc: 'Fond blanc, de face, ombre légère…', situation: 'Sur une étagère de salle de bain, lumière du matin…', matiere: 'La lumière glisse sur le verre, puis sur l’étiquette…' };
$('#gammes').innerHTML = GAMMES.map(([t, r, n], i) => `<button type="button" class="puce" aria-pressed="${!i}" data-t="${t}" data-r="${r}">${n}</button>`).join('');
$('#gammes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; choix = { type: b.dataset.t, recette: b.dataset.r }; $$('#gammes button').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#idee').placeholder = IDEES[b.dataset.r]; };
async function poser(f) {
  if (!f) return; const l = $('#joindre span');
  try { const { blob } = await reduire(f, 1600); photo = await enDonnees(blob); l.textContent = 'Photo ajoutée'; for (const [z, q] of [['#jeton', 1], ['#joindre', 0]]) { const c = $(z), i = c.querySelector('img') || document.createElement('img'); i.alt = ''; i.src = photo; const s = c.querySelector('svg'); if (s) s.replaceWith(i); if (q && window.gsap && !calme) gsap.fromTo(c, { scale: 0.7, rotate: -14 }, { scale: 1, rotate: -4, duration: 0.8, ease: 'elastic.out(1,.55)' }); } } catch (e) { l.textContent = e.message; }
}
$('#fichier').onchange = (e) => poser(e.target.files[0]);
const boite = $('#demande'); for (const t of ['dragover', 'dragleave', 'drop']) boite.addEventListener(t, (e) => { e.preventDefault(); boite.classList.toggle('dessus', t === 'dragover'); if (t === 'drop') poser(e.dataTransfer.files[0]); });
boite.onsubmit = (e) => { e.preventDefault(); confier({ ...choix, idee: $('#idee').value.trim(), photo }); location.href = 'studio/'; };

/* ── Recettes ── */
const filmee = (id) => EXEMPLES.find((x) => x.type === 'video' && x.recette === id);
$('#rail').innerHTML = VIDEOS.map((v) => {
  let t = 0; const plans = v.plans.map(([k]) => { const a = t; t += k; return `<i style="flex:${k};--d:${(k * 3).toFixed(2)}s;--r:${(a * 3).toFixed(2)}s"></i>`; }).join(''), x = filmee(v.id);
  return `<a class="recette" href="studio/#video-${v.id}"><div class="image">${x ? `<video muted loop playsinline preload="none" poster="${esc(x.affiche)}" data-src="${esc(x.fichier)}"></video>` : scene('video', v.id)}<div class="montage" aria-hidden="true">${plans}</div></div><h3>${v.nom}</h3><p>${v.dit}, ${v.duree} s</p></a>`;
}).join('');
if (EXEMPLES.length) { const o = new IntersectionObserver((l) => l.forEach((e) => { const v = e.target; if (e.isIntersecting && !calme) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { threshold: 0.4 }); $$('#rail video').forEach((v) => o.observe(v)); const f = EXEMPLES.find((x) => x.type === 'video'); if (f) { $('#film').innerHTML = `<video muted loop playsinline autoplay src="${esc(f.fichier)}" poster="${esc(f.affiche)}"></video>`; } }

/* ── Images ── */
$('#planche').innerHTML = IMAGES.map((v) => { const x = EXEMPLES.find((e) => e.type === 'image' && e.recette === v.id); return `<a href="studio/#image-${v.id}"><div class="image${v.id === 'blanc' && !x ? ' clair' : ''}">${x ? `<img src="${esc(x.fichier)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">` : scene('image', v.id)}</div><h3>${v.nom}</h3><p>${v.dit}</p></a>`; }).join('');
const paire = EXEMPLES.find((x) => x.type === 'image' && x.brut);
if (paire) { $('#comparer').innerHTML = `<div class="avant"><img src="${esc(paire.brut)}" alt="Photo de départ, prise au téléphone"><img src="${esc(paire.fichier)}" alt="Image créée par Dawi"><i class="poignee"></i><input type="range" min="0" max="100" value="50" aria-label="Comparer avant et après"></div>`; const a = $('.avant'); $('input', a).oninput = (e) => a.style.setProperty('--x', `${e.target.value}%`); }

/* ── Carnet ── */
$('#combien').textContent = `${PROMPTS.length} prompts écrits pour des produits qu’on vend ici, du miel aux baskets. Tu copies, tu remplaces les mots entre crochets, c’est prêt.`;
const PAPIERS = ['--p:#F5D5DA', '--p:#F8E78F', '--p:#CFE0DA', '--p:#6A1228;--e:#FFF6F2'];
$('#pages').innerHTML = ['v01', 'v36', 'v41', 'i05'].map((id) => PROMPTS.find((p) => p.id === id) || PROMPTS[0]).map((p, i) => `<article class="page" style="--i:${i};${PAPIERS[i % 4]}"><h3>${p.titre}</h3><p>${esc(p.texte)}</p><div class="bas"><span>${SECTEURS[p.secteur]}</span><button class="puce" data-p="${p.id}">Essayer</button></div></article>`).join('');
$('#pages').onclick = (e) => { const p = PROMPTS.find((x) => x.id === e.target.dataset?.p); if (p) { confier({ type: p.type, recette: p.recette, format: p.format, duree: p.duree, idee: p.texte }); location.href = 'studio/'; } };

/* ── Tarifs ── */
const N = NIVEAUX, LIGNES = [['Images Éclair', prix('image', 'eclair')], ['Images Pro', prix('image', 'pro')], ['Vidéos de 5 s, Rapide', prix('video', 'rapide', { duree: 5 })], ['Vidéos de 10 s, Pro', prix('video', 'pro', { duree: 10 })], ['Vidéos de 15 s, Cinéma', prix('video', 'cinema', { duree: 15 })]], vu = { da: 0 };
function compter() { const p = PACKS[$('#budget').value]; $('#credits').textContent = `${da(p.credits)} crédits, à dépenser comme tu veux. Par exemple :`; $('#donne').innerHTML = LIGNES.map(([n, c], i) => `<div><dt>${i ? 'ou ' : ''}${n.toLowerCase().replace(/éclair|pro$|rapide|cinéma/, (m) => m[0].toUpperCase() + m.slice(1))}</dt><dd>${Math.floor(p.credits / c)}</dd></div>`).join(''); const fin = () => { $('#da').textContent = da(Math.round(vu.da)); }; if (window.gsap && !calme) gsap.to(vu, { da: p.da, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: fin }); else { vu.da = p.da; fin(); } }
$('#budget').oninput = compter; compter();
$('#packs').innerHTML = PACKS.map((p) => `<div class="pack${p.phare ? ' sombre' : ''}"><h3>${p.nom}</h3><p class="doux">${p.dit}</p><p class="da">${da(p.da)} DA</p><p class="doux">${da(p.credits)} crédits, ou ${p.eur} € par carte</p><a class="bouton${p.phare ? '' : ' fil'}" href="studio/#credits">Prendre ce pack</a></div>`).join('');

addEventListener('scroll', () => $('.tete').classList.toggle('pose', scrollY > 20), { passive: true });

/* ── Mouvement : tout suit le défilement, rien ne cache le contenu si le script manque ── */
const vues = $$('#moniteur .vue'), pas = $$('.etapes li'); let ici = 0;
const montre = (i) => { if (i === ici) return; ici = i; vues.forEach((v, k) => v.classList.toggle('ici', k === i)); pas.forEach((v, k) => v.classList.toggle('ici', k === i)); };
if (window.gsap && window.ScrollTrigger && !calme) {
  gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia();
  gsap.from('.ouverture h1 .l > *', { yPercent: 60, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07 });
  // la lumière suit la souris : les ombres de la table tournent avec elle
  const tab = $('#tableau'); $('#haut').addEventListener('pointermove', (e) => tab.style.setProperty('--sk', `${(-62 + (e.clientX / innerWidth) * 34).toFixed(1)}deg`), { passive: true });
  gsap.from(tab, { y: 90, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.25 });
  // le cadre du téléphone passe d'un produit à l'autre pendant qu'on défile
  const petit = innerWidth < 821; gsap.fromTo('#cadre', { left: petit ? '34%' : '14%', '--k': 0 }, { left: petit ? '66%' : '82%', '--k': 1, ease: 'none', scrollTrigger: { trigger: tab, start: 'top 72%', end: 'bottom 55%', scrub: 0.5 } }); gsap.to(tab, { '--coin': '0px', ease: 'none', scrollTrigger: { trigger: tab, start: 'top 60%', end: 'top 10%', scrub: true } });
  // le découpage : l'écran reste fixe, le défilement fait avancer le tournage
  const barres = $$('.bobine .plan>div'), note = $('.verdict .note').firstChild;
  ScrollTrigger.create({ trigger: '.decoupage', start: 'top top', end: () => `+=${innerHeight * 3.2}`, pin: '.scene', scrub: true, onUpdate: ({ progress: p }) => {
    montre(Math.min(3, Math.floor(p * 4))); $('.tetelecture i').style.setProperty('--p', p); const q = (p - 0.5) * 4 * 1.25; barres.forEach((b, i) => b.style.setProperty('--k', Math.max(0, Math.min(1, q * 4 - i)))); note.data = String(Math.round(Math.max(0, Math.min(1, (p - 0.75) * 7)) * 9));
  } });
  mm.add('(min-width:821px)', () => { const r = $('#rail'), l = () => r.scrollWidth - innerWidth + 2 * parseFloat(getComputedStyle(r.parentElement).paddingLeft); gsap.to(r, { x: () => -l(), ease: 'none', scrollTrigger: { trigger: '#videos', start: 'top top+=40', end: () => `+=${l()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } }); });
  gsap.fromTo('.barre', { '--k': 0 }, { '--k': 1, ease: 'none', scrollTrigger: { trigger: '.regle', start: 'top 55%', end: 'top 10%', scrub: true } });
  gsap.from('.fin h2', { x: petit ? 0 : -60, y: petit ? 40 : 0, ease: 'none', scrollTrigger: { trigger: '.fin', start: 'top bottom', end: 'center center', scrub: true } });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
} else { // sans mouvement : on touche une étape pour la voir
  $$('.bobine .plan>div').forEach((b) => b.style.setProperty('--k', 1)); pas.forEach((l, i) => { l.style.cursor = 'pointer'; l.onclick = () => montre(i); });
}
