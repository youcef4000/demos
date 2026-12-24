import { couleurs, teindre } from './ambiance.js';
import { EXEMPLES } from './exemples.js';
import { PACKS } from './marque.js';
import { affiche, bande, cadre, cree, film, jouer, lacher, mini, photo } from './medias.js';
import { PROMPTS, SECTEURS } from './prompts.js';
import { IMAGES, NIVEAUX, VIDEOS, prix, recette } from './recettes.js';
import { confier, enDonnees, reduire } from './photo.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), da = (n) => n.toLocaleString('fr-FR').replace(/\s/g, ' ');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, petit = () => innerWidth < 821, phare = PACKS.find((p) => p.phare) || PACKS[0];

/* ── Le tableau de bord : photo, type, phrase, et l'exemple qui va avec ── */
// de la photo de départ (d) au résultat ; m remplace l'image de la recette quand une paire du même produit existe
const GAMMES = [
  { t: 'video', r: 'demo', n: 'Démonstration', d: 'latte', idee: 'Le café coule dans la tasse blanche, on verse la crème, puis elle reste seule sur le bois.' },
  { t: 'video', r: 'deballage', n: 'Unboxing', d: 'cadeau', idee: 'Le colis arrive, on ouvre le papier, le bijou apparaît dans sa boîte.' },
  { t: 'image', r: 'main', n: 'Photo en main', d: 'parfum-table', idee: 'Une main tient le flacon, fond rose, lumière franche.' },
  { t: 'image', r: 'situation', n: 'Photo en situation', d: 'flacon-blanc', idee: 'Sur le bois d’un salon de barbier, lumière du matin derrière.' },
  { t: 'video', r: 'ugc', n: 'UGC sans visage', d: 'creme', idee: 'Filmé au téléphone, juste des mains, on ouvre le pot et on applique.' },
  { t: 'image', r: 'blanc', n: 'Photo fond blanc', d: 'flacon-serviette', m: 'flacon-blanc', idee: 'Fond blanc, de face, ombre légère, prêt pour la boutique.' },
];
let choix = GAMMES[0], maphoto = null; const ecranH = $('#ecran-h'), idee = $('#idee');
$('#gammes').innerHTML = GAMMES.map((g, i) => `<button type="button" class="puce" aria-pressed="${!i}" data-i="${i}">${g.n}</button>`).join('');
const FORMATS = [['9/16', 'Story'], ['1/1', 'Boutique'], ['16/9', 'Site']];
function presenter(g) {
  const v = g.t === 'video', x = recette(g.t, g.r), c = v ? prix('video', 'pro', { duree: x.duree }) : prix('image', 'pro'); lacher($('.film', ecranH));
  ecranH.innerHTML = maphoto ? `<div class="film"><img class="plan" src="${maphoto}" alt="Ta photo"></div>` : film(g.t, g.r, x.plans?.map(([k]) => k), { plein: true, media: g.m }); const f = $('.film', ecranH);
  $('#nom-h').textContent = maphoto ? `Ta photo, prête pour « ${x.nom} »` : v ? `${x.nom}, ${f.dataset.k.split(',').length} plans` : x.nom; $('#bande-h').innerHTML = v && !maphoto ? bande(f.dataset.k) : ''; jouer(f, $('.ecran-h'));
  $('#prix-h').textContent = `${da(Math.round((c * phare.da) / phare.credits))} DA`; $('#detail-h').textContent = v ? `Une vidéo de ${x.duree} secondes, niveau Pro : ${c} crédits avec le pack ${phare.nom}.` : `Une image, niveau Pro : ${c} crédits avec le pack ${phare.nom}.`;
  const s = maphoto || (g.m ? photo(g.m) : affiche(g.t, g.r)), ou = maphoto || g.m ? '' : cadre(g.t, g.r); $('#formats').innerHTML = FORMATS.map(([r, n]) => { const [a, b] = r.split('/'); return `<figure style="--l:${(a / b) ** 0.5};--f:${r}"><div class="f"><img src="${s}" alt="" style="width:100%;height:100%;object-fit:cover;object-position:${ou || '50% 50%'}"></div><figcaption>${n}</figcaption></figure>`; }).join('');
  if (!maphoto) { $('#depart').src = mini(g.d); const h = couleurs(s); h.then((l) => { if (l && scrollY < innerHeight) teindre(l); if (l) $('#haut').dataset.ton = l.map(Math.round); }).catch(() => {}); }
}
idee.placeholder = GAMMES[0].idee; presenter(choix);
$('#gammes').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; choix = GAMMES[b.dataset.i]; $$('#gammes button').forEach((x) => x.setAttribute('aria-pressed', x === b)); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calme ? 'auto' : 'smooth' }); idee.placeholder = choix.idee; presenter(choix); };
async function poser(f) {
  if (!f) return; const l = $('#dit-photo'), g = $('#dit-geste');
  try { const { blob } = await reduire(f, 1600); maphoto = await enDonnees(blob); $('#depart').src = maphoto; l.textContent = 'Ta photo est là'; g.textContent = 'La changer'; $('#dit-t').textContent = 'Ta photo reste sur ton appareil tant que tu n’ouvres pas le studio. Le site vient de prendre ses couleurs.'; presenter(choix); const c = await couleurs(maphoto).catch(() => null); if (c) teindre(c, { garder: true }); else $('#dit-t').textContent = 'Ta photo reste sur ton appareil tant que tu n’ouvres pas le studio.'; } catch (e) { g.textContent = e.message; }
}
$('#fichier').onchange = (e) => poser(e.target.files[0]);
const boite = $('#demande'); for (const t of ['dragover', 'dragleave', 'drop']) boite.addEventListener(t, (e) => { e.preventDefault(); boite.classList.toggle('dessus', t === 'dragover'); if (t === 'drop') poser(e.dataTransfer.files[0]); });
boite.onsubmit = (e) => { e.preventDefault(); confier({ type: choix.t, recette: choix.r, idee: idee.value.trim(), photo: maphoto }); location.href = 'studio/'; };

/* ── Le film derrière la phrase ── */
$('#fond-m').innerHTML = film('video', 'demo'); jouer($('#fond-m .film'));

/* ── Recettes ── */
$('#rail').innerHTML = VIDEOS.map((v) => { const f = film('video', v.id, v.plans.map(([k]) => k)); return `<a class="recette" href="studio/#video-${v.id}">${f}<div class="sous fume flou"><h3>${v.nom}</h3><p>${v.dit}, ${v.duree} s</p>${bande(/data-k="([^"]*)"/.exec(f)[1])}</div></a>`; }).join('');
$$('#rail .recette').forEach((a) => jouer($('.film', a), a));

/* ── Images ── */
$('#planche').innerHTML = `<ul class="noms verre">${IMAGES.map((x) => `<li><a href="studio/#image-${x.id}"><b>${x.nom}</b><span>${x.dit}</span></a></li>`).join('')}</ul><div class="ecran" id="ecran" aria-hidden="true"></div>`;
const noms = $$('.noms a'), ecran = $('#ecran'), section = $('#images'), tons = {}; let vue = -1;
function regarder(i) {
  if (i === vue) return; const premier = vue < 0; vue = i; const v = IMAGES[i]; noms.forEach((a, k) => a.classList.toggle('ici', k === i)); lacher($('.film', ecran));
  ecran.innerHTML = film('image', v.id) + (v.texte && !cree('image', v.id) ? '<div class="promo"><b>Ton titre ici</b><span>Ton prix</span></div>' : ''); jouer($('.film', ecran)); const s = affiche('image', v.id);
  (tons[v.id] ||= couleurs(s).catch(() => null)).then((l) => { if (vue !== i || !l) return; section.dataset.ton = l.map(Math.round); const r = section.getBoundingClientRect(); if (!premier && r.top < innerHeight / 2 && r.bottom > innerHeight / 2) teindre(l); });
}
noms.forEach((a, i) => { a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && regarder(i)); a.addEventListener('focus', () => regarder(i)); }); regarder(4);
// au doigt, c'est le défilement qui choisit
if (!matchMedia('(hover:hover)').matches || petit()) addEventListener('scroll', () => { const h = petit() ? innerHeight * 0.72 : innerHeight / 2, k = noms.findIndex((a) => a.getBoundingClientRect().bottom > h); if (noms[0].getBoundingClientRect().top < innerHeight) regarder(k < 0 ? noms.length - 1 : k); }, { passive: true });
const paire = EXEMPLES.find((x) => x.type === 'image' && x.brut);
if (paire) { $('#comparer').innerHTML = `<div class="avant"><img src="${esc(paire.brut)}" alt="Photo de départ, prise au téléphone"><img src="${esc(paire.fichier)}" alt="Image créée par Filmini"><i class="poignee"></i><input type="range" min="0" max="100" value="50" aria-label="Comparer avant et après"></div>`; const a = $('.avant'); $('input', a).oninput = (e) => a.style.setProperty('--x', `${e.target.value}%`); }

/* ── Carnet ── */
$('#combien').textContent = `${PROMPTS.length} prompts écrits pour des produits qu’on vend ici, du miel aux baskets. Tu copies, tu remplaces les mots entre crochets, c’est prêt.`;
$('#pages').innerHTML = ['v01', 'v36', 'v41', 'i05'].map((id) => PROMPTS.find((p) => p.id === id) || PROMPTS[0]).map((p, i) => `<article class="page verre flou" style="--i:${i}"><h3>${p.titre}</h3><p>${esc(p.texte).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>')}</p><div class="bas"><span>${SECTEURS[p.secteur]}</span><button class="bouton petit" data-p="${p.id}">Essayer</button></div></article>`).join('');
$('#pages').onclick = (e) => { const p = PROMPTS.find((x) => x.id === e.target.dataset?.p); if (p) { confier({ type: p.type, recette: p.recette, format: p.format, duree: p.duree, idee: p.texte }); location.href = 'studio/'; } };

/* ── Tarifs ── */
const LIGNES = [['Images Éclair', prix('image', 'eclair')], ['Images Pro', prix('image', 'pro')], ['Vidéos de 5 s, Rapide', prix('video', 'rapide', { duree: 5 })], ['Vidéos de 10 s, Pro', prix('video', 'pro', { duree: 10 })], ['Vidéos de 15 s, Cinéma', prix('video', 'cinema', { duree: 15 })]], vu = { da: 0 };
function compter() { const p = PACKS[$('#budget').value]; $('#credits').textContent = `${da(p.credits)} crédits, à dépenser comme tu veux. Par exemple :`; $('#donne').innerHTML = LIGNES.map(([n, c], i) => `<div><dt>${i ? 'ou ' : ''}${n.toLowerCase().replace(/éclair|pro$|rapide|cinéma/, (m) => m[0].toUpperCase() + m.slice(1))}</dt><dd>${Math.floor(p.credits / c)}</dd></div>`).join(''); const fin = () => { $('#da').textContent = da(Math.round(vu.da)); }; if (window.gsap && !calme) gsap.to(vu, { da: p.da, duration: 0.6, ease: 'power3.out', overwrite: true, onUpdate: fin }); else { vu.da = p.da; fin(); } }
$('#budget').oninput = compter; compter();
$('#packs').innerHTML = PACKS.map((p) => `<div class="pack ${p.phare ? 'fume' : 'verre'}"><h3>${p.nom}</h3><p class="doux">${p.dit}</p><p class="da">${da(p.da)} DA</p><p class="doux">${da(p.credits)} crédits, ou ${p.eur} € par carte</p><a class="bouton${p.phare ? '' : ' fil'}" href="studio/#credits">Prendre ce pack</a></div>`).join('');

/* ── La bande de photos de la fin ── */
const LIGNE = [['baskets', 'parfum-main', 'cafe-grains', 'lait', 'sac-rouge', 'vernis', 'ananas', 'gousset', 'flacon-salon'], ['bijoux', 'brosses', 'sac-jaune', 'lunettes-jaune', 'patchs', 'confettis', 'micro', 'sac-rose', 'plante', 'vacances']];
$('#defile').innerHTML = LIGNE.map((l) => `<div>${[...l, ...l].map((n) => `<img src="${photo(n)}" alt="" loading="lazy" decoding="async">`).join('')}</div>`).join('');
// le défilé ne tourne que lorsqu'on le voit
new IntersectionObserver(([e]) => $$('#defile>div').forEach((d) => { d.style.animationPlayState = e.isIntersecting ? 'running' : 'paused'; })).observe($('#defile'));

/* ── Mouvement : tout suit le défilement, rien ne cache le contenu si le script manque ── */
const vues = $$('#moniteur .vue'), pas = $$('.etapes li'); let ici = 0;
const montre = (i) => { if (i === ici) return; ici = i; vues.forEach((v, k) => v.classList.toggle('ici', k === i)); pas.forEach((v, k) => v.classList.toggle('ici', k === i)); };
const plans = $$('.plan-b');
if (window.gsap && window.ScrollTrigger && !calme) {
  gsap.registerPlugin(ScrollTrigger); const mm = gsap.matchMedia();
  gsap.from('.titre h1', { yPercent: 38, clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.out', clearProps: 'all' });
  // en défilant, le tableau de bord passe devant le titre et le verre le floute
  mm.add('(min-width:821px)', () => { gsap.to('.titre h1', { yPercent: 62, ease: 'none', scrollTrigger: { trigger: '#haut', start: 'top top', end: 'bottom 30%', scrub: true } }); });
  // le vrai film s'ouvre d'une fenêtre à tout l'écran, puis le défilement fait avancer le tournage
  const fond = $('#fond-m'); gsap.fromTo(fond, { '--o': '26%', '--p': '22%', '--q': '40px' }, { '--o': '0%', '--p': '0%', '--q': '0px', ease: 'none', scrollTrigger: { trigger: '.scene', start: 'top 88%', end: 'top top', scrub: true } });
  gsap.from('.table>*', { y: 130, opacity: 0, stagger: 0.12, ease: 'power2.out', scrollTrigger: { trigger: '.scene', start: 'top 55%', end: 'top top', scrub: 0.4 } });
  ScrollTrigger.create({ trigger: '.scene', start: 'top top', end: () => `+=${innerHeight * 2.6}`, pin: true, scrub: true, onUpdate: ({ progress: p }) => { montre(Math.min(3, Math.floor(p * 4))); const q = (p - 0.5) * 4 * 1.2; plans.forEach((b, i) => b.style.setProperty('--k', Math.max(0, Math.min(1, q * 4 - i)))); } });
  mm.add('(min-width:821px)', () => { const r = $('#rail'), l = () => r.scrollWidth - innerWidth + 2 * parseFloat(getComputedStyle(r.parentElement).paddingLeft); gsap.to(r, { x: () => -l(), ease: 'none', scrollTrigger: { trigger: '#videos', start: () => `bottom bottom-=${Math.max(0, Math.min(40, innerHeight * 0.03))}`, end: () => `+=${l()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } }); });
  gsap.fromTo('.barre', { '--k': 0 }, { '--k': 1, ease: 'none', scrollTrigger: { trigger: '.barre', start: 'top 62%', end: 'top 26%', scrub: true } });
  gsap.from('.panneau>img', { clipPath: 'inset(100% 0 0 0 round 22px)', ease: 'none', scrollTrigger: { trigger: '.panneau', start: 'top 70%', end: 'top 10%', scrub: true } });
  gsap.from('#attente', { scale: 0.82, ease: 'none', scrollTrigger: { trigger: '#fin', start: 'top 80%', end: 'center 62%', scrub: 0.3 } });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
} else { // sans mouvement : on touche une étape pour la voir
  plans.forEach((b) => b.style.setProperty('--k', 1)); pas.forEach((l, i) => { l.style.cursor = 'pointer'; l.onclick = () => montre(i); });
}
