// Mon espace et lecteur. Tout reste sur l'appareil : clés, cases cochées, réponses.
// Adresses : lire/ (mes kits), lire/#kit (sommaire), lire/#kit/3 (jour 3), lire/?c=CLÉ (après paiement ; la clé est retirée de l'adresse aussitôt lue).
import { tourner } from './bandes.js';
import { ouvrir, journees, dechiffrer } from './coffre.js';
const recue = new URLSearchParams(location.search).get('c');
if (location.search) history.replaceState(null, '', location.pathname + location.hash);

const main = document.querySelector('main'), $ = (s, e = main) => e.querySelector(s), $$ = (s, e = main) => [...e.querySelectorAll(s)];
const WA = 'https://wa.me/213558678038?text=', ANIMAUX = ['cameleon', 'poisson', 'perroquet', 'taupe', 'souris', 'elephant', 'renard'];
const vide = () => ({ cles: {}, faits: {}, gestes: {}, notes: {} });
let S; try { S = { ...vide(), ...JSON.parse(localStorage.getItem('septain') || '{}') }; } catch { S = vide(); }
const garder = () => { try { localStorage.setItem('septain', JSON.stringify(S)); } catch { toast('Votre navigateur refuse d’enregistrer : vos réponses seront perdues en quittant la page.'); } };
const faits = k => S.faits[k] || [], fait = (k, n) => faits(k).includes(n);
const toast = t => { document.querySelector('.toast')?.remove(); const e = document.createElement('p'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 4200); };
const autre = (animal, i) => { const b = ANIMAUX.indexOf(animal); return ANIMAUX[(b + 1 + (i + b) % 6) % 7]; };
const tete = (k, n) => fait(k.slug, n) ? k.animal : autre(k.animal, n - 1);
const cache = {}, contenu = async k => cache[k.slug] ||= await journees(k.slug, S.cles[k.slug]);
let KITS;

const formulaire = id => `<form class="cle-form"><label for="${id}">Vous avez une clé d’accès ?</label><div><input id="${id}" name="c" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SEPT-…" required><button class="btn">Ouvrir</button></div><p role="alert"></p><p>Elle est dans le message reçu après votre achat. <a href="${WA}${encodeURIComponent('Bonjour, je ne retrouve plus ma clé d’accès Septain.')}" rel="noopener">Clé perdue ?</a></p></form>`;
async function debloquer(code) {
  const r = await ouvrir(code); if (!r) return null;
  Object.assign(S.cles, r.cles); garder(); return Object.keys(r.cles);
}
main.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, a = $('[role=alert]', f), b = $('button', f); a.textContent = ''; b.disabled = true;
  try { const l = await debloquer(f.c.value); if (l) { toast(l.length > 1 ? 'Vos kits sont ouverts.' : `« ${KITS[l[0]].titre} » est ouvert.`); afficher(); return; } a.textContent = 'Cette clé n’ouvre rien. Vérifiez qu’elle est complète, puis réessayez.'; }
  catch { a.textContent = 'Impossible de vérifier la clé. Regardez votre connexion, puis réessayez.'; }
  b.disabled = false;
});

function espace() {
  document.title = 'Mon espace | Septain';
  const carte = k => { const n = faits(k.slug).length, o = S.cles[k.slug];
    return `<li><ol class="bandes mini" aria-hidden="true">${k.jours.map(j => `<li class="a-${tete(k, j.n)}"><span class="bande"><i></i></span></li>`).join('')}</ol><div><h2><a href="#${k.slug}">${k.titre}</a></h2><p>${o ? (n === 7 ? 'Terminé. L’animal est entier.' : n ? `${n} jour${n > 1 ? 's' : ''} sur 7` : 'Ouvert, prêt à commencer') : 'Le jour 1 est gratuit'}</p><p><a class="btn${o ? '' : ' vide'}" href="#${k.slug}/${o ? suivant(k) : 1}">${o ? (n && n < 7 ? 'Reprendre' : n ? 'Relire' : 'Commencer') : 'Lire le jour 1'}</a></p></div></li>`; };
  main.innerHTML = `<div class="espace"><div><h1>Mon espace</h1><p class="chapo">Vos kits, vos cases et vos réponses. Tout est gardé sur cet appareil, rien n’est envoyé.</p></div><ul class="mes">${Object.values(KITS).map(carte).join('')}</ul>${formulaire('c0')}</div>`;
}
const suivant = k => k.jours.find(j => !fait(k.slug, j.n))?.n || 1;

function livre(k, n) {
  const ouvert = S.cles[k.slug], meme = main.dataset.kit === k.slug + !!ouvert && $('.livre');
  if (!meme) {
    main.dataset.kit = k.slug + !!ouvert;
    main.innerHTML = `<div class="livre"><nav class="sommaire" aria-label="Les sept jours"><div class="titre"><h1>${k.titre}</h1><p>${k.probleme}</p></div><ol class="bandes">${k.jours.map(j => `<li class="a-${tete(k, j.n)}"><span class="bande" aria-hidden="true"><i></i></span><a href="#${k.slug}/${j.n}"><b>${j.titre}</b><small></small></a></li>`).join('')}</ol><div class="outils"></div></nav><article class="jour"></article></div>`;
  }
  const L = $('.livre'); L.classList.toggle('lit', !!n);
  $$('.sommaire .bandes a').forEach((a, i) => { const j = k.jours[i], c = n === j.n; c ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); $('small', a).textContent = fait(k.slug, j.n) ? `Jour ${j.n}, fait` : `Jour ${j.n}, ${j.duree}${!ouvert && j.n === 1 ? ', gratuit' : ''}`; });
  $('.outils').innerHTML = ouvert
    ? `<div class="boutons"><button class="btn vide" type="button" data-f="pdf">PDF</button><button class="btn vide" type="button" data-f="epub">EPUB</button>${Object.keys(S.notes[k.slug] || {}).length ? '<button class="btn vide" type="button" data-f="txt">Mes réponses</button>' : ''}</div>`
    : `<a class="btn" href="../kits/${k.slug}/">Voir le kit complet</a>`;
  if (n) jour(k, n); else { document.title = `${k.titre} | Septain`; if (matchMedia('(min-width:980px)').matches) location.replace(`#${k.slug}/${suivant(k)}`); }
}

async function jour(k, n) {
  const j = k.jours[n - 1], A = $('.jour'), ouvert = S.cles[k.slug]; document.title = `Jour ${n}. ${j.titre} | Septain`;
  const haut = `<div class="haut"><a class="retour" href="#${k.slug}">Les sept jours</a><p class="duree">Jour ${n}, ${j.duree}</p><h1>${j.titre}</h1><p class="dvers">${j.vers}</p></div>`;
  let corps = j.html;
  if (!corps && ouvert) { try { corps = (await contenu(k))[n - 1]; } catch { A.innerHTML = haut + '<p>Ce jour n’a pas pu être chargé. Vérifiez votre connexion, puis rechargez la page.</p>'; return; } if (location.hash !== `#${k.slug}/${n}`) return; }
  if (!corps) {
    A.innerHTML = `${haut}<div class="verrou"><p>Le jour 1 est gratuit. Les six suivants font partie du kit.</p><p class="boutons"><a class="btn" href="../kits/${k.slug}/">Voir le kit et son prix</a><a class="btn vide" href="#${k.slug}/1">Lire le jour 1</a></p>${formulaire('c1')}</div>`; return;
  }
  A.innerHTML = `${haut}<div class="lecture a-${k.animal}">${corps}</div><div class="fin"></div>`; fin(k, n);
  const g = (S.gestes[k.slug] ||= {}), q = S.notes[k.slug]?.[n] || {};
  $$('[data-g]', A).forEach(c => { c.checked = (g[n] || []).includes(+c.dataset.g); c.addEventListener('change', () => { g[n] = $$('[data-g]:checked', A).map(x => +x.dataset.g); garder(); }); });
  $$('[data-q]', A).forEach(t => { t.value = q[t.dataset.q] || ''; t.addEventListener('input', () => { const o = ((S.notes[k.slug] ||= {})[n] ||= {}); o[t.dataset.q] = t.value; garder(); }); });
}

function fin(k, n) {
  const F = $('.fin'), ouvert = S.cles[k.slug], tout = faits(k.slug).length === 7;
  if (!fait(k.slug, n)) F.innerHTML = '<p>Vos gestes sont faits ? La bande du jour retourne à sa place.</p><p><button class="btn" type="button" data-fini>J’ai fini ce jour</button></p>';
  else if (tout) F.innerHTML = `<h2>L’animal est entier.</h2><p>Vos sept vers, dans l’ordre. C’est tout le kit, en une strophe.</p><blockquote class="poeme a-${k.animal}">${k.jours.map(j => `<span>${j.vers}</span>`).join('')}</blockquote><p class="boutons"><button class="btn" type="button" data-image>Garder l’image</button><a class="btn vide" href="./">Mes autres kits</a></p>`;
  else if (ouvert) { const s = k.jours.find(j => !fait(k.slug, j.n)); F.innerHTML = `<p>Jour ${n} fait, ${faits(k.slug).length} sur 7. À demain, ou tout de suite si vous avez de l’élan.</p><p class="boutons"><a class="btn" href="#${k.slug}/${s.n}">Jour ${s.n} : ${s.titre}</a><button class="btn vide" type="button" data-defaire>Pas encore fini</button></p>`; }
  else F.innerHTML = `<h2>Une bande de remise. Il en reste six.</h2><p>Demain : « ${k.jours[1].titre} ». Le kit complet vous mène jusqu’au septième jour, avec le PDF et l’EPUB.</p><p class="boutons"><a class="btn" href="../kits/${k.slug}/">Continuer la semaine</a></p>${formulaire('c2')}`;
}

main.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.form) return;
  const [slug, n] = lieu(), k = KITS[slug]; if (!k) return;
  if ('fini' in b.dataset || 'defaire' in b.dataset) {
    S.faits[slug] = 'fini' in b.dataset ? [...new Set([...faits(slug), n])].sort() : faits(slug).filter(x => x !== n); garder();
    tourner($$('.sommaire .bandes li')[n - 1], tete(k, n)); livreEtat(k, n); fin(k, n); $('.fin').scrollIntoView({ block: 'nearest' });
    if ('fini' in b.dataset) toast(faits(slug).length === 7 ? 'Sept sur sept. L’animal est entier.' : `Jour ${n} fait : une bande remise en place.`);
  } else if (b.classList.contains('copier')) {
    const t = b.previousElementSibling.textContent.replace(/\u00a0/g, ' ');
    try { await navigator.clipboard.writeText(t); b.textContent = 'Copié'; } catch { getSelection().selectAllChildren(b.previousElementSibling); b.textContent = 'Texte sélectionné'; }
    setTimeout(() => { b.textContent = 'Copier'; }, 2200);
  } else if (b.dataset.f) {
    if (b.dataset.f === 'txt') return remettre(new Blob([reponses(k)], { type: 'text/plain;charset=utf-8' }), `septain-${slug}-mes-reponses.txt`);
    b.disabled = true; const t = b.textContent; b.textContent = 'Un instant…';
    try { remettre(new Blob([await dechiffrer(`${slug}.${b.dataset.f}.bin`, S.cles[slug])], { type: b.dataset.f === 'pdf' ? 'application/pdf' : 'application/epub+zip' }), `septain-${slug}.${b.dataset.f}`); } catch { toast('Le téléchargement a échoué. Vérifiez votre connexion.'); }
    b.disabled = false; b.textContent = t;
  } else if ('image' in b.dataset) { b.disabled = true; try { remettre(await affiche(k), `septain-${slug}.png`); } catch { toast('L’image n’a pas pu être faite sur cet appareil.'); } b.disabled = false; }
});
const livreEtat = (k, n) => { const a = $$('.sommaire .bandes a')[n - 1]; $('small', a).textContent = fait(k.slug, n) ? `Jour ${n}, fait` : `Jour ${n}, ${k.jours[n - 1].duree}`; };
const remettre = (blob, nom) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); };
const reponses = k => `${k.titre}\n${k.probleme}\n\n` + k.jours.map(j => { const o = Object.values(S.notes[k.slug]?.[j.n] || {}).filter(Boolean); return o.length ? `Jour ${j.n}. ${j.titre}\n${o.join('\n\n')}\n` : ''; }).filter(Boolean).join('\n');

// À la fin : l'animal entier et la strophe, en image à garder ou à partager
async function affiche(k) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const st = getComputedStyle($('.poeme')), fond = st.getPropertyValue('--fond').trim(), sur = st.getPropertyValue('--sur').trim();
  await Promise.all([document.fonts.load('400 34px Literata'), document.fonts.load('900 60px Hubot')]);
  const img = new Image(); img.src = `../img/${k.animal}.svg`; await img.decode();
  x.fillStyle = fond; x.fillRect(0, 0, W, H); x.drawImage(img, 180, H - 740, 720, 900);
  x.fillStyle = sur; x.font = '900 58px Hubot'; x.fontStretch = 'expanded'; x.fillText(k.titre, 70, 116); x.font = '400 35px Literata'; k.jours.forEach((j, i) => x.fillText(j.vers, 70, 190 + i * 56));
  x.font = '900 30px Hubot'; x.textAlign = 'right'; x.fillText('septain', W - 70, 112);
  return new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(), 'image/png'));
}

function lieu() { const [k, n] = location.hash.slice(1).split('/'); return [k, Math.min(7, Math.max(0, parseInt(n) || 0))]; }
function afficher() {
  const [k, n] = lieu();
  if (KITS[k]) livre(KITS[k], n); else { delete main.dataset.kit; espace(); }
}
addEventListener('hashchange', () => { afficher(); scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); });

try {
  KITS = await (await fetch('../data/extraits.json')).json();
  if (recue) { const l = await debloquer(recue); if (l) { toast(l.length > 1 ? 'Merci. Vos trois kits sont ouverts.' : `Merci. « ${KITS[l[0]].titre} » est ouvert.`); if (l.length === 1 && !location.hash) history.replaceState(null, '', '#' + l[0]); } else toast('Cette clé n’ouvre rien. Écrivez-nous, nous la remplaçons.'); }
  afficher();
} catch (e) { console.error(e); main.innerHTML = '<div class="espace"><h1>Impossible de charger vos kits</h1><p>Vérifiez votre connexion, puis rechargez la page.</p></div>'; }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js').catch(() => {});
