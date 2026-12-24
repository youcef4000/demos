// Le studio : on règle à gauche, les créations arrivent à droite.
import { api, branche, copier, dire, esc, nombre as nb } from './api.js';
import { CAMERAS, HUMEURS, LIEUX, LUMIERES, phrase } from './choix.js';
import { MARQUE, PACKS } from './marque.js';
import { enDonnees, reduire, reprendre } from './photo.js';
import { couleurs, teindre } from './ambiance.js';
import { MEDIAS, affiche, bande, cadre, cree, film, jouer, lacher, vignette } from './medias.js';
import { DUREES, FORMATS, IMAGES, LANGUES, NIVEAUX, PACK, SONS, VIDEOS, compose, demandeUnePersonne, prix, recette } from './recettes.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const E = { type: 'video', recette: { video: 'deballage', image: 'blanc' }, format: { video: '9:16', image: '1:1' }, niveau: { video: 'pro', image: 'pro' }, duree: 10, son: 'ambiance', langue: 'fr', nombre: 1, reglettes: {} };
let photos = [], moi = null, config = { moyens: {} }, creations = [], suivi = null;
const estPack = () => E.type === 'image' && E.recette.image === 'pack', estLibre = () => E.recette[E.type] === 'libre', r = () => recette(E.type, E.recette[E.type]);

/* ── Réglages ── */
const rang = (id, l, actif) => { $(id).innerHTML = l.map(([k, n, t]) => `<button type="button" class="puce" data-v="${esc(k)}" aria-pressed="${String(k) === String(actif)}"${t ? ` title="${esc(t)}"` : ''}>${esc(n)}</button>`).join(''); };
const total = () => (estPack() ? prix('image', E.niveau.image) * PACK.length : prix(E.type, E.niveau[E.type], { duree: E.duree }) * (E.type === 'image' ? E.nombre : 1));
function peindre() {
  const v = E.type === 'video', k = E.recette[E.type], N = NIVEAUX[E.type];
  if (v && E.duree > N[E.niveau.video].max) E.niveau.video = 'pro';
  $$('.bascule button').forEach((b) => b.setAttribute('aria-selected', b.dataset.type === E.type)); $$('[data-video]').forEach((x) => { x.hidden = !v; });
  const cases = [...(v ? VIDEOS : IMAGES).map((x) => [x.id, x.nom, x.dit]), ...(v ? [] : [['pack', 'Pack de 5', 'Tout ce qu’il faut à une fiche produit']]), ['libre', 'Mon prompt', 'Je colle ou j’écris le mien']];
  $('#recettes').innerHTML = cases.map(([id, n, d]) => `<button type="button" data-v="${id}" aria-pressed="${id === k}"${MEDIAS[E.type][id] ? '' : ' class="large"'}>${MEDIAS[E.type][id] ? `<img class="mini" src="${vignette(E.type, id)}" alt="" loading="lazy" style="object-position:${cadre(E.type, id)}">` : ''}<span><b>${n}</b><small>${d}</small></span></button>`).join('');
  $('#idee').placeholder = estLibre() ? 'Colle ton prompt ici. On ajoute seulement ce qui protège ton produit.' : v ? 'Facultatif. « Sur une table en bois, un petit mot de remerciement dans le colis »' : 'Facultatif. « Fond vert sauge, ombre de feuille, place libre en haut »';
  rang('#format', Object.entries(FORMATS[E.type]).map(([f, d]) => [f, f, d]), E.format[E.type]); rang('#duree', DUREES.map((d) => [d, `${d} s`]), E.duree); rang('#son', Object.entries(SONS).map(([i, s]) => [i, s.nom]), E.son); rang('#langue', Object.entries(LANGUES).map(([i, s]) => [i, s.nom]), E.langue); rang('#nombre', [1, 2, 3, 4].map((n) => [n, n]), E.nombre);
  $('#niveau').innerHTML = Object.entries(N).map(([i, n]) => `<button type="button" data-v="${i}" aria-pressed="${i === E.niveau[E.type]}"${v && E.duree > n.max ? ' disabled' : ''}><b>${n.nom}</b><small>${v && E.duree > n.max ? `${n.max} secondes au plus` : n.dit}</small><span>${nb(prix(E.type, i, { duree: E.duree }))} cr.</span></button>`).join('');
  $('#bloc-voix').hidden = E.son !== 'voix'; $('#bloc-affiche').hidden = !r()?.texte; $('#bloc-nombre').hidden = v || estPack(); $('#bloc-mains').hidden = !v || r()?.sansMains === false; $('#modele-l').hidden = !v;
  $('#creer span').textContent = estPack() ? 'Créer les 5 images' : v ? 'Créer la vidéo' : E.nombre > 1 ? `Créer ${E.nombre} images` : 'Créer l’image'; $('#cout').textContent = `${nb(total())} crédits`;
  $('#reglettes').innerHTML = [['lieu', 'Décor', LIEUX], ['lumiere', 'Lumière', LUMIERES], ['camera', 'Caméra', CAMERAS[E.type]], ['humeur', 'Ambiance', HUMEURS]].map(([c, n, l]) => `<div><span class="nomme">${n}</span><div class="rang" role="group" aria-label="${n}" data-c="${c}">${l.map((x) => `<button type="button" class="puce" data-v="${x.id}" aria-pressed="${E.reglettes[c] === x.id}">${x.nom}</button>`).join('')}</div></div>`).join('');
  apercu();
}
const choisir = (id, f) => { $(id).onclick = (e) => { const b = e.target.closest('button[data-v]'); if (!b || b.disabled) return; const haut = $('#reglages').scrollTop; f(b.dataset.v, b); peindre(); $('#reglages').scrollTop = haut; }; };
function prendre(k) { E.recette[E.type] = k; const x = r(); if (x && E.type === 'video') { E.duree = x.duree; E.son = x.son; $('#mains').checked = x.mains; } }
choisir('#recettes', prendre); choisir('#format', (v) => { E.format[E.type] = v; }); choisir('#duree', (v) => { E.duree = Number(v); }); choisir('#son', (v) => { E.son = v; }); choisir('#langue', (v) => { E.langue = v; }); choisir('#nombre', (v) => { E.nombre = Number(v); }); choisir('#niveau', (v) => { E.niveau[E.type] = v; });
choisir('#reglettes', (v, b) => { const c = b.closest('[data-c]').dataset.c; E.reglettes[c] = E.reglettes[c] === v ? '' : v; }); $('#mains').onchange = () => peindre();
$('.bascule').onclick = (e) => { const t = e.target.dataset?.type; if (t) { E.type = t; E.reglettes.camera = ''; peindre(); } };
$('#surprise').onclick = () => { const au = (l) => l[Math.floor(Math.random() * l.length)].id; E.reglettes = { lieu: au(LIEUX), lumiere: au(LUMIERES), camera: au(CAMERAS[E.type]), humeur: au(HUMEURS) }; $('#reglettes').parentElement.open = true; peindre(); dire('Un décor, une lumière, une caméra : change ce qui ne va pas.'); };

/* ── Ce qui va être tourné, visible avant de payer ── */
// de vraies images montrent la recette ; le film n'est relancé que si elle change, et le fond prend ses couleurs
let montre = '', teinte = '', aMoi = null;
async function colorer(x) { const k = `${E.type}-${x.id}`; if (teinte === k || aMoi) return; teinte = k; const c = await couleurs(affiche(E.type, x.id)).catch(() => null); if (c && teinte === k && !aMoi) teindre(c); }
async function mesCouleurs() { const c = photos.length ? await couleurs(photos[0].vue).catch(() => null) : null; if (c) { aMoi = c; teindre(c, { garder: true }); } else if (!photos.length && aMoi) { aMoi = null; teindre(null, { garder: true }); teinte = ''; const x = r(); if (x) colorer(x); } }
function apercu() {
  const b = $('#apercu'), x = r(); b.hidden = creations.length > 0; if (x) colorer(x); if (b.hidden) { lacher($('.film', b)); montre = ''; return; }
  if (!x) { lacher($('.film', b)); montre = ''; b.innerHTML = estPack() ? `<div class="mots"><h2>Pack de 5</h2><p>Cinq images cohérentes, d’un seul geste.</p></div><div class="cinq">${PACK.map((id) => `<figure><img src="${affiche('image', id)}" alt="" style="object-position:${cadre('image', id)}"><figcaption>${recette('image', id).nom}</figcaption></figure>`).join('')}</div>` : `<div class="mots"><h2>Ton prompt</h2><p>Il part tel quel. On ajoute la règle qui garde ton produit identique, et celle qui interdit les personnes.</p></div>`; return; }
  const cle = `${E.type}-${x.id}`, video = E.type === 'video'; let t = 0;
  const plans = video ? `<ol class="suite">${x.plans.map(([k], i) => { const a = t; t += k; return `<li><b>${Math.round(a * E.duree)} à ${Math.round(t * E.duree)} s</b><span>${x.fr[i]}</span></li>`; }).join('')}</ol>` : `<p class="pour">${x.pour}.</p>`;
  if (montre !== cle) { lacher($('.film', b)); montre = cle; b.innerHTML = `<div class="cadre-a">${film(E.type, x.id, x.plans?.map(([k]) => k), { plein: true })}${x.texte && !cree('image', x.id) ? '<div class="promo"><b></b><span></span></div>' : ''}</div><div class="mots fume flou"><h2>${x.nom}</h2><p>${x.dit}</p><div class="bande-a"></div><div class="plans-a"></div>${cree(E.type, x.id) ? '' : '<small>Images libres de droits, pour montrer la recette. Ta création part de ta photo.</small>'}</div>`; const f = $('.film', b); if (video) $('.bande-a', b).innerHTML = bande(f.dataset.k); jouer(f, b); }
  $('.plans-a', b).innerHTML = plans; affichePromo();
}
const affichePromo = () => { const p = $('.promo'); if (p) { $('b', p).textContent = $('#titre').value.trim() || 'Ton titre ici'; $('span', p).textContent = $('#prix').value.trim() || 'Ton prix'; } }; for (const i of ['#titre', '#prix']) $(i).addEventListener('input', affichePromo);

/* ── Photos ── */
const ajout = '<label class="ajout" for="fichier"><svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span></span></label>';
function montrerPhotos() { $('#photos').innerHTML = photos.map((p, i) => `<figure class="${p.monte ? 'monte' : ''}"><img src="${p.vue}" alt="Photo ${i + 1} du produit"><button type="button" data-i="${i}" aria-label="Retirer la photo ${i + 1}">×</button></figure>`).join('') + (photos.length < 6 ? ajout : ''); const s = $('#photos .ajout span'); if (s) s.textContent = photos.length ? 'Encore' : 'Ajouter la photo du produit'; }
async function ajouter(l) {
  const a = $('#aide-photo');
  for (const f of [...l].filter((x) => x.type.startsWith('image/') || /\.(jpe?g|png|webp|heic)$/i.test(x.name || '')).slice(0, 6 - photos.length)) { try { const { blob, petit } = await reduire(f); photos.push({ blob, vue: URL.createObjectURL(blob) }); a.className = `aide${petit ? ' alerte' : ''}`; a.textContent = petit ? 'Cette photo est petite : l’étiquette risque d’être floue. Reprends-la de plus près si tu peux.' : photos.length === 1 ? 'Ajoute le dos et un détail : le modèle a moins à deviner.' : 'Six photos au plus. La première compte le plus.'; } catch (e) { a.className = 'aide alerte'; a.textContent = e.message; } }
  montrerPhotos(); mesCouleurs(); if (moi?.mail) envoyer().catch((e) => dire(e.message));
}
async function envoyer() { // une photo ne part qu'une fois, et seulement pour quelqu'un de connecté
  for (const p of photos) if (!p.id) { p.envoi ||= (async () => { p.monte = true; montrerPhotos(); try { p.id = (await api('/photos', p.blob, { type: 'image/jpeg' })).id; } finally { p.monte = false; p.envoi = null; montrerPhotos(); } })(); await p.envoi; }
  return photos.map((p) => p.id);
}
$('#fichier').onchange = (e) => { ajouter(e.target.files); e.target.value = ''; }; $('#photos').onclick = (e) => { const i = e.target.dataset?.i; if (i !== undefined) { photos.splice(i, 1); montrerPhotos(); mesCouleurs(); } };
const zone = $('#reglages'); for (const t of ['dragover', 'dragleave', 'drop']) zone.addEventListener(t, (e) => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); zone.classList.toggle('dessus', t === 'dragover'); if (t === 'drop') ajouter(e.dataTransfer.files); });
addEventListener('paste', (e) => { const l = [...(e.clipboardData?.files || [])]; if (l.length) ajouter(l); });

/* ── L'assistant ── */
const v = (id) => $(id).value.trim(), ressource = () => ({ nom: v('#nom'), fiche: v('#fiche'), avantages: v('#avantages') });
async function occuper(b, texte, f) { const a = b.textContent; b.textContent = texte; b.setAttribute('aria-busy', 'true'); b.disabled = true; try { return await f(); } catch (e) { if (e.statut === 401) demanderAdresse(); else if (e.statut === 402) ouvrirCredits(); dire(e.message); } finally { b.textContent = a; b.disabled = false; b.removeAttribute('aria-busy'); } }
const pret = () => { if (!branche) { dire('L’assistant marche sur le site installé. Les réglettes, elles, marchent ici.'); return false; } if (!moi?.mail) { demanderAdresse(); return false; } return true; };
$('#lire').onclick = (e) => { if (!photos.length) return dire('Ajoute d’abord une photo.'); if (!pret()) return; occuper(e.target, 'Je regarde ton produit', async () => { const d = await api('/lire', { photos: await envoyer() }); $('#nom').value = d.nom; $('#fiche').value = d.fiche; $('#avantages').value = d.avantages; $('#etat-fiche').textContent = 'remplie, à relire'; if (d.personne) dire('Quelqu’un est visible sur ta photo. Reprends-la avec le produit seul.'); else if (d.conseil) { $('#aide-photo').textContent = d.conseil; $('#aide-photo').className = 'aide alerte'; } }); };
$('#ameliorer').onclick = (e) => { if (!pret()) return; occuper(e.target, 'J’écris', async () => { $('#idee').value = (await api('/ecrire', { quoi: E.type, idee: v('#idee'), duree: E.duree, ...ressource() })).texte; }); };
$('#ecrire').onclick = (e) => { if (!pret()) return; occuper(e.target, 'J’écris', async () => { $('#voix').value = (await api('/ecrire', { quoi: 'voix', langue: E.langue, duree: E.duree, idee: v('#idee'), ...ressource() })).texte; }); };
$('#modele').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f || !pret()) return; if (f.size > 14e6) return dire('Cette vidéo dépasse 14 Mo. Coupe-la à 15 secondes.'); const b = $('#modele-l'); occuper(b, 'Je regarde la vidéo', async () => { $('#idee').value = (await api('/modele', f, { type: 'video/mp4' })).plan; E.recette.video = 'libre'; peindre(); dire('Le découpage est repris. Relis-le avant de créer.'); }); };

/* ── Le prompt ── */
function demande() { const idee = v('#idee'), p = phrase(E.type, E.reglettes), l = estLibre(); return { type: E.type, recette: l || estPack() ? undefined : E.recette[E.type], pack: estPack() || undefined, libre: l ? [idee, p].filter(Boolean).join('\n') : undefined, idee: l ? '' : [idee, p].filter(Boolean).join(' '), niveau: E.niveau[E.type], format: E.format[E.type], duree: E.duree, nombre: E.type === 'image' ? E.nombre : 1, son: E.son, langue: E.langue, voix: v('#voix'), mains: $('#mains').checked, titre: v('#titre'), prix: v('#prix'), cta: v('#cta'), ...ressource() }; }
function leprompt() { const d = demande(); return estPack() ? PACK.map((k) => compose('image', { ...d, recette: k, photos: Math.max(1, photos.length) })).join('\n\n──────────\n\n') : compose(E.type, { ...d, photos: Math.max(1, photos.length) }); }
function montrerPrompt(t) { $('#prompt').value = leprompt(); $('#t-prompt').textContent = t; $('#d-prompt').showModal(); }
$('#voir').onclick = () => { if (estLibre() && !v('#idee')) return dire('Écris ou colle d’abord ton prompt.'); montrerPrompt('C’est ce que reçoit le modèle. Tu peux le copier et l’essayer ailleurs avec tes photos.'); }; $('#copier').onclick = () => copier($('#prompt').value);

/* ── Créer ── */
$('#reglages').onsubmit = async (e) => {
  e.preventDefault(); const d = demande(), b = $('#creer');
  if (!photos.length) { dire('Il manque la photo du produit.'); $('#photos').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  if (estLibre() && !d.libre) return dire('Écris ou colle ton prompt.'); if ([d.idee, d.libre, d.titre].some(demandeUnePersonne)) return dire(`${MARQUE.nom} ne crée ni avatar ni personne. Garde le produit, et des mains si tu veux.`);
  if (!branche) return montrerPrompt('Ici, c’est la démonstration : la création se fait sur le site installé. Ton prompt, lui, est prêt.');
  if (!moi?.mail) return demanderAdresse(); if (moi.credits < total()) return ouvrirCredits(`Il te faut ${nb(total())} crédits, tu en as ${nb(moi.credits)}.`);
  b.disabled = true; try { const rep = await api('/creer', { ...d, photos: await envoyer(), cle: crypto.randomUUID?.() || String(Math.random()) }); moi.credits = rep.credits; creations = [...rep.creations, ...creations]; solde(); galerie(); suivre(); if (innerWidth < 901) $('.creations').scrollIntoView({ behavior: 'smooth' }); } catch (x) { if (x.statut === 401) demanderAdresse(); else if (x.statut === 402) ouvrirCredits(x.message); else dire(x.message); } finally { b.disabled = false; }
};

/* ── Galerie ── */
const attend = (c) => ['attente', 'envoye', 'controle'].includes(c.statut), nomDe = (c) => recette(c.type, c.recette)?.nom || 'Mon prompt', duree = (c) => { const s = Math.max(0, Math.round((Date.now() - c.le) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ETAPES = { attente: 'En préparation', envoye: (c) => (c.type === 'video' ? 'Tournage en cours' : 'Prise de vue'), controle: 'Comparaison avec ta photo' };
function carte(c) {
  const f = c.format.replace(':', '/'), leg = `<div class="legende"><b>${esc(nomDe(c))}</b><span>${c.type === 'video' ? `${c.duree} s` : c.format}</span></div>`;
  if (attend(c)) return `<div class="carte attend" data-id="${c.id}" style="--f:${f}"><div class="cadre"><div class="etape">${typeof ETAPES[c.statut] === 'function' ? ETAPES[c.statut](c) : ETAPES[c.statut]}${c.essai ? '<small>Deuxième prise, la première ne ressemblait pas assez</small>' : ''}<small data-le="${c.le}">${duree(c)}</small></div></div>${leg}</div>`;
  if (!c.url) return `<button class="carte rate" data-id="${c.id}" style="--f:${f}"><div class="cadre"><div class="etape">${esc(c.message || 'Fichier effacé.')}</div></div>${leg}</button>`;
  const n = c.avis ? `<span class="note${c.rendu ? ' bas' : ''}">${c.rendu ? 'Crédits rendus' : `Ressemblance ${c.avis.fidele}/10`}</span>` : '';
  return `<button class="carte" data-id="${c.id}" style="--f:${f}" aria-label="Ouvrir ${esc(nomDe(c))}"><div class="cadre">${c.type === 'video' ? `<video src="${c.url}#t=0.1" ${c.apercu ? `poster="${c.apercu}" preload="none"` : 'preload="metadata"'} muted loop playsinline></video>` : `<img src="${c.url}" alt="${esc(nomDe(c))}" loading="lazy">`}${n}</div>${leg}</button>`;
}
function galerie() { $('#galerie').innerHTML = creations.map(carte).join(''); $('#plus').hidden = creations.length < 40 || creations.length % 40 !== 0; apercu(); }
const g = $('#galerie'); g.addEventListener('pointerover', (e) => e.target.closest('.carte')?.querySelector('video')?.play().catch(() => {})); g.addEventListener('pointerout', (e) => { const c = e.target.closest('.carte'); if (c && !c.contains(e.relatedTarget)) c.querySelector('video')?.pause(); });
g.onclick = (e) => { const id = e.target.closest('button.carte')?.dataset.id; if (id) ouvrir(creations.find((c) => c.id === id)); };
$('#plus').onclick = async () => { try { const d = await api(`/creations?avant=${creations.at(-1).le}`); creations.push(...d.creations); galerie(); if (d.creations.length < 40) $('#plus').hidden = true; } catch (e) { dire(e.message); } };
function suivre() {
  clearTimeout(suivi); const l = creations.filter(attend); if (!l.length) return;
  suivi = setTimeout(async () => {
    try { const d = await api(`/etat?ids=${l.slice(0, 20).map((c) => c.id).join(',')}`); moi.credits = d.credits; solde(); let change = false;
      for (const n of d.creations) { const i = creations.findIndex((c) => c.id === n.id); if (creations[i].statut !== n.statut || creations[i].essai !== n.essai) { creations[i] = n; change = true; if (!attend(n)) dire(n.statut === 'echec' ? n.message : n.rendu ? 'Pas assez ressemblant : tes crédits sont rendus.' : `${nomDe(n)} : c’est prêt.`); } }
      if (change) galerie();
    } catch { /* réseau coupé : on réessaie au prochain tour */ } suivre();
  }, document.hidden ? 9000 : 2600);
}
setInterval(() => $$('[data-le]').forEach((x) => { x.textContent = duree({ le: Number(x.dataset.le) }); }), 1000);

function ouvrir(c) {
  const d = $('#d-vue'), x = c.reglages; $('.vue-c').innerHTML = `<div class="grand">${c.url ? (c.type === 'video' ? `<video src="${c.url}" controls autoplay loop playsinline></video>` : `<img src="${c.url}" alt="${esc(nomDe(c))}">`) : ''}</div><div class="cote"><h2>${esc(nomDe(c))}</h2><p>${c.type === 'video' ? `${c.duree} secondes, ` : ''}${c.format}, ${NIVEAUX[c.type][c.niveau].nom}, ${c.rendu ? 'crédits rendus' : `${nb(c.credits)} crédits`}</p>${c.message ? `<p>${esc(c.message)}</p>` : ''}${c.avis ? `<p><b style="color:var(--${c.rendu ? 'rouge' : 'vert'})">Ressemblance ${c.avis.fidele}/10.</b> ${esc(c.avis.note)}</p>` : c.url ? '<p>Le contrôle n’a pas pu se faire : compare toi-même l’étiquette avant de publier.</p>' : ''}${x.libre || x.idee ? `<details><summary>Ton idée</summary><p>${esc(x.libre || x.idee)}</p></details>` : ''}
  <div class="actions">${c.url ? `<a class="bouton" href="${c.url}?garder" download>Télécharger</a>` : ''}${c.url && navigator.canShare ? '<button class="bouton fil" data-a="partager">Partager</button>' : ''}${c.type === 'image' && c.url ? '<button class="bouton fil" data-a="animer">En faire une vidéo</button>' : ''}<button class="bouton fil" data-a="refaire">Reprendre ces réglages</button><button class="lien" data-a="effacer">Effacer</button><button class="lien fermer">Fermer</button></div></div>`; d.showModal();
  $('.actions', d).onclick = async (e) => { const a = e.target.dataset?.a; if (!a) return; try {
    if (a === 'refaire') { E.type = c.type; E.recette[c.type] = c.recette; E.format[c.type] = c.format; E.niveau[c.type] = c.niveau; if (c.duree) E.duree = c.duree; E.son = x.son; E.langue = x.langue; E.reglettes = {}; $('#idee').value = x.libre || x.idee || ''; $('#voix').value = x.voix || ''; $('#titre').value = x.titre || ''; $('#prix').value = x.prix || ''; $('#cta').value = x.cta || ''; $('#mains').checked = x.mains !== false; peindre(); d.close(); scrollTo({ top: 0, behavior: 'smooth' }); }
    if (a === 'animer') { const p = await api('/reprendre', { id: c.id }); photos = [{ id: p.id, vue: c.url }, ...photos.filter((y) => y.id !== p.id)].slice(0, 6); montrerPhotos(); E.type = 'video'; prendre('studio'); peindre(); d.close(); dire('L’image est en première photo. Garde aussi ta photo d’origine à côté.'); scrollTo({ top: 0, behavior: 'smooth' }); }
    if (a === 'effacer') { if (e.target.dataset.sur) { await api('/effacer', { id: c.id }); creations = creations.filter((y) => y.id !== c.id); galerie(); d.close(); } else { e.target.dataset.sur = 1; e.target.textContent = 'Effacer pour de bon ?'; } }
    if (a === 'partager') { const b = await fetch(c.url).then((y) => y.blob()), f = new File([b], `${c.recette}.${c.url.split('.').at(-1)}`, { type: b.type }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }); else dire('Ton téléphone ne partage pas ce fichier. Télécharge-le.'); }
  } catch (z) { if (z.name !== 'AbortError') dire(z.message); } };
}
$('#d-vue').addEventListener('close', () => { $('.vue-c').innerHTML = ''; }); document.addEventListener('click', (e) => { const d = e.target.closest('dialog'); if (d && (e.target === d || e.target.closest('.fermer'))) d.close(); });

/* ── Compte ── */
function solde() { const c = !!moi?.mail; $('#solde').hidden = !c; $('#solde').textContent = c ? `${nb(moi.credits)} crédits` : ''; $('#qui').hidden = c; }
$('#solde').onclick = () => ouvrirCredits(); $('#qui').onclick = () => (branche ? demanderAdresse() : dire('Ici, c’est la démonstration : le compte s’ouvre sur le site installé.'));
function demanderAdresse() { $('#l-code').hidden = true; $('#d-entrer .bouton').textContent = 'Recevoir le code'; $('#d-entrer .souci').textContent = ''; $('#t-entrer').textContent = `On t’envoie un code à six chiffres. Pas de mot de passe.${config.bienvenue ? ` ${config.bienvenue} crédits offerts pour essayer.` : ''}`; $('#d-entrer').showModal(); $('#mail').focus(); }
$('#d-entrer form').onsubmit = async (e) => { e.preventDefault(); const s = $('#d-entrer .souci'), b = $('#d-entrer .bouton'), code = v('#code'); s.textContent = ''; b.disabled = true; try {
  if ($('#l-code').hidden) { await api('/code', { mail: v('#mail') }); $('#l-code').hidden = false; b.textContent = 'Entrer'; $('#t-entrer').textContent = config.prive ? 'Essai privé : ton code s’affiche sur ton serveur. Lance là-bas la commande « filmini-code ».' : 'Regarde aussi dans les indésirables. Le code marche dix minutes.'; $('#code').value = ''; $('#code').focus(); }
  else { const d = await api('/entrer', { mail: v('#mail'), code }); $('#d-entrer').close(); await charger(d); dire(d.offert ? `Bienvenue : ${d.offert} crédits offerts.` : 'Te revoilà.'); }
} catch (x) { s.textContent = x.message; } finally { b.disabled = false; } };
let moyen = 'edahabia';
function ouvrirCredits(t) {
  if (branche && !moi?.mail) return demanderAdresse(); const m = config.moyens, l = [...(m.da ? [['edahabia', 'Edahabia'], ['cib', 'CIB']] : []), ...(m.eur ? [['carte', 'Carte en euros']] : [])]; if (l.length && !l.some(([k]) => k === moyen)) moyen = l[0][0];
  $('#t-credits').textContent = t || (branche ? `Il te reste ${nb(moi.credits)} crédits. Ils n’expirent pas.` : 'Les packs s’achètent sur le site installé. Voici les prix.'); rang('#moyens', l, moyen); $('#moyens').hidden = l.length < 2;
  $('#packs').innerHTML = PACKS.map((p) => `<button type="button" data-p="${p.id}" class="${p.phare ? 'phare' : ''}"${l.length ? '' : ' disabled'}><b>${p.nom}, ${nb(p.credits)} crédits</b><small>${p.dit}</small><span>${moyen === 'carte' ? `${p.eur} €` : `${nb(p.da)} DA`}</span></button>`).join('');
  $('#contact').innerHTML = MARQUE.whatsapp ? `Pas de carte ? <a class="lien" href="https://wa.me/${MARQUE.whatsapp}" target="_blank" rel="noopener">Demande un code sur WhatsApp</a>, payable par BaridiMob ou CCP.` : branche && !l.length ? 'Le paiement en ligne n’est pas encore ouvert. Utilise un code de recharge.' : ''; $('#d-credits .souci').textContent = ''; $$('.compte-bas > :not(.fermer), #histoire, #f-bon').forEach((x) => { x.hidden = !branche; }); if (!$('#d-credits').open) $('#d-credits').showModal();
}
choisir('#moyens', (k) => { moyen = k; ouvrirCredits(); });
$('#packs').onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; b.disabled = true; try { location.href = (await api('/payer', { pack: b.dataset.p, moyen })).url; } catch (x) { $('#d-credits .souci').textContent = x.message; b.disabled = false; } };
$('#f-bon').onsubmit = async (e) => { e.preventDefault(); try { const d = await api('/recharger', { code: v('#bon') }); moi.credits = d.credits; solde(); $('#bon').value = ''; $('#d-credits').close(); dire(`${nb(d.ajoute)} crédits ajoutés.`); } catch (x) { $('#d-credits .souci').textContent = x.message; } };
const QUOI = { achat: 'Pack acheté', bon: 'Code de recharge', bienvenue: 'Bienvenue', cadeau: 'Offert par l’équipe', creation: 'Création', rendu: 'Crédits rendus' };
$('#histoire').addEventListener('toggle', async (e) => { if (!e.target.open) return; try { $('#histoire dl').innerHTML = (await api('/mouvements')).lignes.map((m) => `<div><dt>${QUOI[m.quoi]}, ${new Date(m.le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</dt><dd style="margin:0">${m.n > 0 ? '+' : ''}${nb(m.n)}</dd></div>`).join('') || '<div>Rien pour l’instant.</div>'; } catch (x) { dire(x.message); } });
const partir = () => { moi = null; creations = []; photos.forEach((p) => { p.id = null; }); photos = photos.filter((p) => p.blob); $('#d-credits').close(); solde(); galerie(); montrerPhotos(); };
$('#sortir').onclick = async () => { await api('/sortir', {}).catch(() => {}); partir(); }; $('#oublier').onclick = async (e) => { if (!e.target.dataset.sur) { e.target.dataset.sur = 1; e.target.textContent = 'Tout effacer, crédits compris ?'; return; } try { await api('/compte', undefined, { methode: 'DELETE' }); partir(); dire('Ton compte et tes fichiers sont effacés.'); } catch (x) { dire(x.message); } };
async function charger(d) { moi = d; solde(); if (!moi?.mail) return; const l = await api('/creations'); creations = l.creations; moi.credits = l.credits; solde(); galerie(); suivre(); if (photos.some((p) => !p.id)) envoyer().catch((e) => dire(e.message)); }

/* ── Départ ── */
function route() { const h = location.hash.slice(1), m = /^(video|image)-(\w+)$/.exec(h); if (m && (recette(m[1], m[2]) || ['pack', 'libre'].includes(m[2]))) { E.type = m[1]; prendre(m[2]); peindre(); $('#recettes [aria-pressed=true]')?.scrollIntoView({ block: 'nearest' }); } if (h === 'credits') ouvrirCredits(); if (h === 'merci') { dire('Paiement reçu. Tes crédits arrivent dans un instant.'); setTimeout(() => charger(moi).catch(() => {}), 4000); } if (h) history.replaceState(null, '', location.pathname); }
const dep = reprendre(); prendre('deballage');
if (dep) { E.type = dep.type; prendre(dep.recette); if (dep.format) E.format[dep.type] = dep.format; if (dep.duree) E.duree = dep.duree; if (dep.reglettes) E.reglettes = dep.reglettes; $('#idee').value = dep.idee || ''; if (dep.nom) $('#nom').value = dep.nom; if (dep.photo) fetch(dep.photo).then((x) => x.blob()).then((b) => ajouter([new File([b], 'photo.jpg', { type: b.type })])).catch(() => {}); }
montrerPhotos(); peindre(); galerie(); solde();
if (branche) { try { config = await api('/config'); await charger(await api('/moi')); } catch (e) { dire(e.message); } } route(); addEventListener('hashchange', route);
