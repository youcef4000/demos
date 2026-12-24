// La section « Modèles » de la gestion : ce qui tourne, ce qui vient de sortir, l'essai côte à côte, la mise en service.
import { api, dire, esc } from './api.js';
import { NIVEAUX } from './recettes.js';
const usd = (n, d = 3) => `${n.toFixed(d).replace('.', ',')} $`, pc = (n) => `${Math.round(n * 100)} %`, jour = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }), court = (n) => esc(String(n).replace(/^[^:]+: /, '')), nomNiveau = (t, n) => `${t === 'video' ? 'Vidéo' : 'Image'} ${NIVEAUX[t][n].nom}`;
const EN_COURS = ['attente', 'envoye', 'controle'], E = { photo: null, vue: '', cle: 'video pro', id: '' }; let d, z, recharger, minuteur;

const actuel = (t, n) => d.service.find((s) => s.type === t && s.niveau === n), nomDe = (id) => court(d.modeles.find((m) => m.id === id)?.nom || id);
const choixPour = (t, n) => d.modeles.filter((m) => m.type === t && !m.niveaux[n].manques.length && m.id !== actuel(t, n).id).sort((a, b) => (b.etat === 'nouveau') - (a.etat === 'nouveau') || b.references - a.references || (b.sorti || 0) - (a.sorti || 0));
function devis(t, n) { const m = d.modeles.find((x) => x.id === E.id), s = actuel(t, n); if (t === 'image') return 'Environ 0,10 $ pour les deux images'; const c = 5 * ((m?.usd ?? 0.15) + s.usd) * 1.055; return `Environ ${usd(c, 2)} pour deux vidéos de 5 secondes`; }

function essais() {
  if (!d.essais.length) return '<p class="doux">Aucun essai pour l’instant. Le résultat s’affichera ici, à côté de celui de ton modèle actuel.</p>';
  return `<div class="essais">${d.essais.map((x) => {
    const s = actuel(x.type, x.niveau), la = s.id === x.modele, m = d.modeles.find((y) => y.id === x.modele), non = m?.niveaux[x.niveau].empeche, court_ = EN_COURS.includes(x.statut);
    const vue = x.url ? (x.type === 'video' ? `<video src="${x.url}" ${x.apercu ? `poster="${x.apercu}"` : ''} controls playsinline preload="none"></video>` : `<img src="${x.url}" alt="Essai de ${nomDe(x.modele)}" loading="lazy">`) : `<p>${court_ ? 'En cours…' : 'Raté'}</p>`;
    return `<article class="verre essai"><div class="vue ${x.type}">${vue}</div><div><h3>${nomDe(x.modele)}</h3><p class="doux">${nomNiveau(x.type, x.niveau)}, ${jour(x.le)}</p>${x.statut === 'fini' ? `<dl><div><dt>Ressemblance</dt><dd>${x.fidele === null ? 'non contrôlée' : `${x.fidele}/10`}</dd></div><div><dt>Coût</dt><dd>${usd(x.usd)}</dd></div><div><dt>Attente</dt><dd>${Math.round(x.secondes)} s</dd></div><div><dt>Il te reste</dt><dd>${x.marge === null ? '' : pc(x.marge)}</dd></div></dl>${x.note ? `<p class="doux">${esc(x.note)}</p>` : ''}${la ? '<p class="la">En service</p>' : non ? `<p class="non">${esc(non)}</p>` : `<button class="bouton petit" data-activer="${esc(x.modele)}" data-t="${x.type}" data-n="${x.niveau}">Mettre en service</button>`}` : `<p class="${court_ ? 'doux' : 'non'}">${court_ ? 'La page se met à jour toute seule.' : esc(x.message)}</p>`}</div></article>`;
  }).join('')}</div>`;
}
function formulaire() {
  const [t, n] = E.cle.split(' '), l = choixPour(t, n); if (!l.some((m) => m.id === E.id)) E.id = l[0]?.id || '';
  return `<label class="photo-essai">${E.vue ? `<img src="${E.vue}" alt="Ton produit">` : '<span>Photo du produit</span>'}<input type="file" accept="image/*" id="photo-essai"></label>
  <label>Pour le niveau<select class="champ" id="niveau-essai">${d.service.map((s) => `<option value="${s.type} ${s.niveau}" ${E.cle === `${s.type} ${s.niveau}` ? 'selected' : ''}>${nomNiveau(s.type, s.niveau)}</option>`).join('')}</select></label>
  <label class="large">Modèle à essayer<select class="champ" id="modele-essai">${l.map((m) => `<option value="${esc(m.id)}" ${m.id === E.id ? 'selected' : ''}>${m.etat === 'nouveau' ? 'Nouveau : ' : ''}${court(m.nom)}${m.usd ? `, ${usd(m.usd, 2)} la seconde` : ''}${m.references ? '' : ' (photos de référence à vérifier)'}</option>`).join('')}</select></label>
  <button class="bouton petit" ${l.length ? '' : 'disabled'}>Lancer l’essai</button><p class="doux large">${devis(t, n)}, payés sur ton compte OpenRouter. Aucun crédit client n’est touché.</p>`;
}
export function section(x, sources) {
  d = x; const neufs = d.modeles.filter((m) => m.etat === 'nouveau');
  return `<section class="modeles" id="modeles"><div class="entete"><h2>Modèles</h2><p class="doux">${sources.map((s, i) => `${esc(s.nom)}${i ? ' (secours)' : ''} : ${s.panne ? 'en panne' : s.pret ? 'branché' : 'non branché'}`).join('. ')}.</p></div>
  <table><thead><tr>${['Niveau', 'Modèle en service', 'Coût', 'Il te reste', ''].map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${d.service.map((s) => `<tr><td>${nomNiveau(s.type, s.niveau)}</td><td>${nomDe(s.id)}</td><td>${usd(s.usd)}${s.type === 'video' ? ' la seconde' : ''}</td><td>${pc(s.marge)}</td><td>${s.choisi ? `<button class="lien" data-revenir="${s.niveau}" data-t="${s.type}">Remettre le modèle d’origine</button>` : ''}</td></tr>`).join('')}</tbody></table>
  <div class="entete"><h3>${neufs.length ? `${neufs.length > 1 ? `${neufs.length} nouveaux modèles` : 'Un nouveau modèle'}` : 'Aucun nouveau modèle'}</h3><p class="doux">${d.le ? `Dernière recherche le ${jour(d.le)}. Elle se fait seule chaque jour.` : 'Pas encore de recherche.'} <button class="lien" id="chercher">Chercher maintenant</button></p></div>
  ${neufs.length ? `<ul class="neufs-m">${neufs.map((m) => `<li class="verre"><b>${court(m.nom)}</b><span class="doux">${m.type === 'video' ? 'Vidéo' : 'Image'}${m.usd ? `, ${usd(m.usd, 2)} la seconde en ${m.definition}` : ''}</span><span><button class="puce" data-essayer="${esc(m.id)}" data-t="${m.type}">Essayer</button> <button class="lien" data-ecarter="${esc(m.id)}">Ignorer</button></span></li>`).join('')}</ul>` : ''}
  <h3>Essayer un modèle sur ton produit</h3><form id="f-essai">${formulaire()}</form><div id="essais">${essais()}</div></section>`;
}
const repeindre = () => { const f = z.querySelector('#f-essai'); if (f) f.innerHTML = formulaire(); };
const envoyer = async (chemin, corps, mot) => { try { recharger(await api(chemin, corps)); dire(mot); } catch (e) { dire(e.message); } };
// Pendant un essai, seuls les résultats sont repeints : ce que l'équipe est en train de remplir ne bouge pas.
export function suivre() { clearTimeout(minuteur); if (d?.essais.some((x) => EN_COURS.includes(x.statut))) minuteur = setTimeout(async () => { try { const avant = JSON.stringify(d.essais), r = await api('/gestion'); d = r.veille; const e = z.querySelector('#essais'); if (e && JSON.stringify(d.essais) !== avant && ![...e.querySelectorAll('video')].some((v) => !v.paused)) e.innerHTML = essais(); } catch { /* on réessaie au tour suivant */ } suivre(); }, 5000); }
export function brancher(zone, peindre) {
  z = zone; recharger = peindre;
  z.addEventListener('change', async (e) => {
    if (e.target.id === 'niveau-essai') { E.cle = e.target.value; repeindre(); } if (e.target.id === 'modele-essai') { E.id = e.target.value; repeindre(); }
    if (e.target.id === 'photo-essai' && e.target.files[0]) try { const i = await createImageBitmap(e.target.files[0]), k = Math.min(1, 1800 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92)); E.photo = (await api('/photos', b, { type: 'image/jpeg' })).id; E.vue = URL.createObjectURL(b); repeindre(); } catch (x) { dire(x.statut ? x.message : 'Cette photo ne s’ouvre pas. Essaie en JPG ou PNG.'); }
  });
  z.addEventListener('submit', async (e) => { if (e.target.id !== 'f-essai') return; e.preventDefault(); if (!E.photo) return dire('Ajoute la photo d’un produit.'); const [type, niveau] = E.cle.split(' '); await envoyer('/gestion/essayer', { type, niveau, id: E.id, photo: E.photo }, 'Essai lancé'); });
  z.addEventListener('click', (e) => {
    const x = e.target.dataset || {}; if (e.target.id === 'chercher') envoyer('/gestion/veille', {}, 'Liste à jour'); if (x.ecarter) envoyer('/gestion/ecarter', { id: x.ecarter }, 'Modèle ignoré');
    if (x.essayer) { const n = Object.keys(NIVEAUX[x.t]).find((k) => choixPour(x.t, k).some((m) => m.id === x.essayer)); if (!n) return dire(`Ce modèle ne convient à aucun niveau : ${d.modeles.find((m) => m.id === x.essayer).niveaux[Object.keys(NIVEAUX[x.t])[0]].manques.join(', ')}.`); const v = NIVEAUX[x.t].pro && choixPour(x.t, 'pro').some((m) => m.id === x.essayer) ? 'pro' : n; Object.assign(E, { cle: `${x.t} ${v}`, id: x.essayer }); repeindre(); z.querySelector('#f-essai').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }
    if (x.activer) envoyer('/gestion/activer', { type: x.t, niveau: x.n, id: x.activer }, 'Nouveau modèle en service'); if (x.revenir) envoyer('/gestion/revenir', { type: x.t, niveau: x.revenir }, 'Modèle d’origine remis');
  });
}
