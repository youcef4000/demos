// L'éditeur : l'affiche se redessine à chaque réglage, le ciel tourne vraiment quand la date ou le lieu change.
import { charger, instant, calculer, astres, faits, THEMES, rgba } from './ciel.js';
import { reperes, Ambiance, debloquer, DUREE } from './son.js';
import { normaliser } from './sons.js';
import { choixSon } from './choixson.js';
import { polices, affiche, geometrie } from './affiche.js';
import { encoder, ouvrirCoffre } from './cadeau.js';
import { champVille, chargerVilles, FR_DEFAUT, EN_DEFAUT } from './villes.js';
import { $, $$, lang, racine, doux, memoire, REGLAGES, mesure, consentement, iso, prix } from './commun.js';
import { T, OCCASIONS, STYLES, SONS_OCC, poserTextes } from './textes.js';

const en = lang === 'en'; document.title = T.titreCreer; poserTextes(); $('.marque').href = T.retour; consentement();
const param = new URLSearchParams(location.search), v0 = en ? EN_DEFAUT : FR_DEFAUT, ancien = memoire.lis('d') || {};
const occ = OCCASIONS[param.get('o')] ? param.get('o') : OCCASIONS[ancien.occasion] ? ancien.occasion : 'rencontre';
const sonDe = o => { const [son, son2, dose] = SONS_OCC[o]; return { son, son2, dose }; };
const d = { titre: OCCASIONS[occ][1], prenoms: '', message: '', de: '', date: iso(new Date()), heure: '22:00', lieu: v0.nom, pays: v0.pays, lat: v0.lat, lon: v0.lon, fuseau: v0.fuseau, theme: STYLES[occ][0], forme: STYLES[occ][1], lignes: true, noms: false, ...sonDe(occ), ...ancien, langue: lang, occasion: occ };
const estPreset = t => !t || Object.values(OCCASIONS).some(o => o[1] === t);
if (param.get('o') && ancien.occasion !== occ) { if (estPreset(d.titre)) d.titre = OCCASIONS[occ][1]; if (!d.style) [d.theme, d.forme] = STYLES[occ]; if (!d.sonChoisi) Object.assign(d, sonDe(occ)); }
if (ancien.titre && !ancien.son) d.son = 'mer'; // créé avant le choix du son : il garde la mer
if (!THEMES[d.theme]) d.theme = 'cyano'; Object.assign(d, normaliser(d));

// Réglages à choix
const radios = (cible, nom, liste, html) => { const z = $(cible); for (const [k, x] of liste) { const l = document.createElement('label'); l.innerHTML = `<input type="radio" name="${nom}" value="${k}"><span>${html(k, x)}</span>`; z.append(l); } };
radios('#occasions', 'occasion', Object.entries(OCCASIONS), (k, x) => x[0]);
radios('#tons', 'theme', Object.entries(THEMES), (k, x) => `<b style="background:${x.fond};--d:${x.disque};--e:${rgba(x.encre, .5)}"></b>${en ? x.en : x.fr}`);
radios('#formes', 'forme', [['rond', '<circle cx="10" cy="10" r="8"/>'], ['coeur', '<path d="M10 17.5C4 12.800 2 10 2 7a4 4 0 0 1 8-1.200A4 4 0 0 1 18 7c0 3-2 5.800-8 10.500z"/>'], ['plein', '<path d="M3 2h14v16H3zM3 13h14"/>']], (k, x) => `<svg viewBox="0 0 20 20" aria-hidden="true">${x}</svg>${T[k]}`);
const f = $('.reglages'), CH = ['date', 'heure', 'lieu', 'titre', 'prenoms', 'message', 'de'];
const remplir = () => { CH.forEach(k => { f.elements[k].value = d[k]; }); ['occasion', 'theme', 'forme'].forEach(k => { f.elements[k].value = d[k]; }); f.elements.lignes.checked = d.lignes; f.elements.noms.checked = d.noms; compte(); };
const compte = () => { const n = d.message.length; $('.compte').textContent = n ? `${n}/400` : ''; }; f.elements.date.max = iso(new Date(Date.now() + 63e9)); remplir();

let ciel, pa, offre = null, tour = 0, tourne = false, pret = false, prevu = 0; const amb = new Ambiance(d), cv = $('#affiche'), ov = $('#dessus'), g = cv.getContext('2d'), go = ov.getContext('2d');
let fini; const garder = () => { d.min = Math.round(+instant(d.date, d.heure, d.fuseau) / 6e4); memoire.ecris('d', d); $('#etat').textContent = T.garde; clearTimeout(fini); fini = setTimeout(() => { $('#etat').textContent = ''; }, 1800); };
const taille = () => { const b = cv.getBoundingClientRect(), k = Math.min(3, Math.max(1.5, devicePixelRatio || 1)), w = Math.max(200, Math.round(b.width * k)), h = Math.round(w * 1.4142); if (cv.width !== w) { cv.width = ov.width = w; cv.height = ov.height = h; } };
const peindre = () => { prevu = 0; if (!ciel) return; taille(); affiche(g, cv.width, cv.height, d, ciel, pa, { apercu: !offre }); cv.setAttribute('aria-label', `${d.titre} ${d.prenoms}, ${d.lieu}, ${d.date} ${d.heure}`); };
const rendre = () => { if (!prevu && pret) prevu = requestAnimationFrame(peindre); };
const direFaits = () => { const z = $('.faits'); z.replaceChildren(...faits(ciel, lang).map(x => { const p = document.createElement('p'); p.textContent = x.x; return p; })); };
async function nouveauCiel(anime) {
  const t = instant(d.date, d.heure, d.fuseau); if (isNaN(t)) return; const jeton = ++tour; tourne = true;
  if (anime && !doux) { taille(); const t0 = +t - 86164e3 * .45, deb = performance.now(), ms = 850; await new Promise(ok => { const pas = () => { if (jeton !== tour) return ok(); const x = Math.min(1, (performance.now() - deb) / ms), e = 1 - Math.pow(1 - x, 3); affiche(g, cv.width, cv.height, d, calculer(new Date(t0 + (+t - t0) * e), d.lat, d.lon, true), null, { apercu: !offre }); x < 1 ? requestAnimationFrame(pas) : ok(); }; pas(); }); if (jeton !== tour) return; }
  ciel = astres(calculer(t, d.lat, d.lon)); pa = reperes(ciel); tourne = false; peindre(); direFaits(); if (amb.joue) amb.recommencer(); bouton();
}
const change = (ciel_, style) => { if (style) d.style = 1; garder(); ciel_ ? nouveauCiel(true) : rendre(); };
f.addEventListener('submit', e => e.preventDefault());
f.addEventListener('input', e => {
  const n = e.target.name, v = e.target.value; if (n === 'lieu' || !n) return; if (n === 'lignes' || n === 'noms') { d[n] = e.target.checked; return change(false, true); }
  if (n === 'date') { if (!/^\d{4}-\d\d-\d\d$/.test(v) || +v.slice(0, 4) < 1900) return; d.date = v; return change(true); } if (n === 'heure') { if (!/^\d\d:\d\d/.test(v)) return; d.heure = v.slice(0, 5); return change(true); }
  if (n === 'occasion') { const avant = d.titre; d.occasion = v; if (estPreset(avant)) d.titre = OCCASIONS[v][1]; if (Object.values(OCCASIONS).some(o => o[2] === d.message)) d.message = OCCASIONS[v][2]; if (!d.style) [d.theme, d.forme] = STYLES[v]; if (!d.sonChoisi) { Object.assign(d, sonDe(v)); amb.regler(d); choix.peindre(); choix.ouvrir(); } remplir(); return change(false); }
  d[n] = v; compte(); change(false, n === 'theme' || n === 'forme');
});
champVille(f.elements.lieu, x => { Object.assign(d, { lieu: x.nom, pays: x.pays, lat: x.lat, lon: x.lon, fuseau: x.fuseau }); change(true); });
f.elements.lieu.addEventListener('blur', () => setTimeout(() => { f.elements.lieu.value = d.lieu; }, 200)); f.elements.lieu.addEventListener('focus', chargerVilles);
$('#exemple').addEventListener('click', () => { d.message = OCCASIONS[d.occasion][2]; remplir(); change(false); f.elements.message.focus({ preventScroll: true }); });
const tactile = matchMedia('(pointer:coarse)').matches; f.addEventListener('focusin', e => { if (tactile && /^(text|)$/.test(e.target.getAttribute('type') || '') && /INPUT|TEXTAREA/.test(e.target.tagName)) document.body.classList.add('saisie'); }); f.addEventListener('focusout', () => document.body.classList.remove('saisie'));

// Écouter : l'aiguille tourne sur l'affiche, chaque étoile brillante s'allume, le son choisi en fond.
const I = { j: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.500v13l10-6.500z"/></svg>', a: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>' }, bE = $('#ecoute');
const bouton = () => { const j = amb.joue; $('i', bE).innerHTML = j ? I.a : I.j; $('.court', bE).textContent = j ? T.arreter : T.ecouter; $('.long', bE).textContent = j ? T.arreter : T.ecouterLong; bE.setAttribute('aria-pressed', j); };
const battre = () => {
  go.clearRect(0, 0, ov.width, ov.height); if (!amb.joue) return; if (tourne || !pa) return requestAnimationFrame(battre); const W = ov.width, H = ov.height, { cx, cy, r, R, h } = geometrie(d, W, H), p = amb.position(), q = p % 1, ac = THEMES[d.theme].accent, u = W * .356;
  if (d.forme === 'rond') { const a = -q * 6.2832; go.strokeStyle = ac; go.lineWidth = Math.max(1.5, u * .007); go.beginPath(); go.moveTo(cx, cy); go.lineTo(cx + Math.sin(a) * r * 1.04, cy - Math.cos(a) * r * 1.04); go.stroke(); }
  for (const n of pa.traits) { let t = (q - n.a) * DUREE; if (t < 0) t += DUREE; if (t > 1.5 || p < n.a) continue; const X = cx + n.x * R, Y = cy + n.y * R; if (d.forme === 'plein' && Y > h) continue; const e = t / 1.5; go.strokeStyle = rgba(ac, 1 - e); go.lineWidth = Math.max(1, u * .008 * (1 - e)); go.beginPath(); go.arc(X, Y, u * (.02 + .09 * Math.sqrt(e) * n.v), 0, 6.2832); go.stroke(); go.fillStyle = rgba(ac, 1 - e); go.beginPath(); go.arc(X, Y, u * .015, 0, 6.2832); go.fill(); }
  requestAnimationFrame(battre);
};
const lancer = async () => { await amb.jouer(); battre(); bouton(); }, taire = () => { amb.arreter(); bouton(); };
bE.addEventListener('click', async () => { if (amb.joue) taire(); else await lancer(); choix.peindre(); });
const choix = choixSon($('#son .choix-son'), { lang, amb, lire: () => d, ecrire: r => { Object.assign(d, r, { sonChoisi: 1 }); garder(); }, jouer: lancer, arreter: taire });
$('#son').addEventListener('click', () => { debloquer(); }); // sur iPhone, le son ne peut démarrer que pendant un appui

// Aperçu du cadeau animé, dans le vrai lecteur.
$('#cadeau').addEventListener('click', () => {
  taire(); choix.peindre(); garder(); const z = document.createElement('div'); z.className = 'essai'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', T.essai);
  z.innerHTML = `<header><span></span><button class="ferme" type="button">×</button></header><iframe allow="autoplay" title=""></iframe>`; $('span', z).textContent = T.essai; $('button', z).setAttribute('aria-label', T.fermer); const i = $('iframe', z); i.title = T.essai; i.src = racine + 'c/?essai#1.' + encoder(d);
  const ferme = () => { z.remove(); document.body.style.overflow = ''; removeEventListener('keydown', esc); $('#cadeau').focus(); }, esc = e => { if (e.key === 'Escape') ferme(); }; $('button', z).addEventListener('click', ferme); addEventListener('keydown', esc); document.body.style.overflow = 'hidden'; document.body.append(z); $('button', z).focus(); mesure('ViewContent', { content_name: 'apercu-cadeau' });
});

// Offres et paiement
const dlg = $('#offres'), toast = x => { const t = document.createElement('p'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = x; document.body.append(t); setTimeout(() => t.remove(), 4200); };
$('.caisse p').textContent = T.des;
$('#obtenir').addEventListener('click', () => { garder(); if (offre === 'complet' || (offre && !param.get('suite'))) { location.href = racine + 'merci/'; return; } dlg.showModal(); mesure('AddToCart', { currency: 'EUR', value: REGLAGES.offres.complet.prix, content_name: 'cette-nuit-la' }); });
$('.ferme', dlg).addEventListener('click', () => dlg.close()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$$('[data-offre]', dlg).forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.offre, o = REGLAGES.offres[k]; garder(); if (!/^https:/.test(o.lien)) return toast(T.bientot); mesure('InitiateCheckout', { currency: 'EUR', value: o.prix, content_name: 'cette-nuit-la-' + k, num_items: 1 });
  b.disabled = true; const u = new URL(o.lien); u.searchParams.set('locale', lang); u.searchParams.set('client_reference_id', `cnl-${d.occasion}-${lang}-${Date.now().toString(36)}`); setTimeout(() => { location.href = u; }, 180);
}));
addEventListener('pageshow', () => $$('[data-offre]', dlg).forEach(b => { b.disabled = false; }));

// Application installable
let invite; addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; $('#installer').hidden = false; }); $('#installer').addEventListener('click', () => { if (invite) { invite.prompt(); invite = null; $('#installer').hidden = true; } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(racine + 'sw.js').catch(() => 0);

bouton();
Promise.all([charger(racine + 'data/ciel.json'), polices(), ouvrirCoffre(racine + 'data/coffre.json', memoire.lis('k')).catch(() => null)]).then(([, , c]) => {
  if (c) { offre = c.offre; $('#obtenir').textContent = T.telecharger; $('.caisse p').textContent = ''; $('.caisse p').hidden = true; const a = document.createElement('p'); a.className = 'aide'; a.textContent = T.actif; $('.reglages h1').after(a); }
  pret = true; garder(); $('#etat').textContent = ''; return nouveauCiel(true);
}).catch(e => { $('.faits').textContent = T.erreur; console.error(e); });
let larg = innerWidth; addEventListener('resize', () => { if (innerWidth !== larg) { larg = innerWidth; rendre(); } });
