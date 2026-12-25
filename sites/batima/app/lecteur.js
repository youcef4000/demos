/* Le lecteur : la vidéo, le programme, les notes et les questions accrochées à la seconde, le texte qui suit la voix. */
import { api } from '../js/api.js';
import { chrono, environ, lecons, prochaine, s } from '../js/regles.js';
import { $, $$, esc, ic, teinte, quand, connexion, proposerAbo, dire, calme } from '../js/ui.js';

let R = null; /* le lecteur ouvert */
export function fermerLecteur() { if (!R) return; R.fin(); R = null; document.body.classList.remove('lit'); }

const lireVtt = async (u) => { try { const t = await (await fetch(u)).text(), sec = (x) => x.split(':').reduce((a, b) => a * 60 + parseFloat(b), 0); return t.replace(/\r/g, '').split('\n\n').map((b) => { const l = b.split('\n'), i = l.findIndex((x) => x.includes('-->')); if (i < 0) return null; const [a, z] = l[i].split('-->').map((x) => sec(x.trim().split(' ')[0])); return { a, z, t: l.slice(i + 1).join(' ') }; }).filter(Boolean); } catch { return []; } };
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem(`batima-${k}`); localStorage.setItem(`batima-${k}`, v); } catch {} };

export async function ouvrirLecteur(vue, { slug, lecon, t, titre }) {
  const [c, pro, m] = await Promise.all([api.cours(slug), api.progres(), api.moi()]), l = lecons(c), p = pro[c.id] || {}, y = l.find((x) => x.id === lecon) || prochaine(c, p);
  if (!y) throw new Error('Ce cours n’a pas encore de leçon.');
  if (!lecon) history.replaceState(null, '', `#/lire/${c.slug}/${y.id}`);
  const i = l.indexOf(y), suite = l[i + 1], ouvert = (x) => x.gratuit || m?.abonne || c.mien; titre(y.titre);
  fermerLecteur(); document.body.classList.add('lit');
  let src = null, refus = null; try { src = await api.source(c.id, y.id); } catch (e) { refus = e; }
  const [notes, questions] = await Promise.all([api.notes(c.id), api.questions(c.id)]), mesNotes = notes.filter((n) => n.lecon === y.id), mesQ = questions.filter((q) => q.lecon === y.id), texte = src?.soustitres ? await lireVtt(src.soustitres) : [];
  let num = 0;
  vue.innerHTML = `<div class="lecteur nuit" style="${teinte(c.cat)}">
  <div class="scene">
    <div class="cadre-video" id="cv">${src ? `<video id="v" playsinline preload="metadata" poster="${esc(src.poster || c.image)}" src="${esc(src.url)}">${src.soustitres ? `<track kind="subtitles" srclang="fr" label="Français" src="${esc(src.soustitres)}">` : ''}</video><p class="st" id="st" hidden></p>
      <button class="grand" type="button" data-a="lire" aria-label="Lire la vidéo">${ic('lire')}</button>
      <div class="suivante" id="suivante" hidden></div>
      <div class="commandes"><div class="ligne" id="ligne" role="slider" tabindex="0" aria-label="Position dans la vidéo" aria-valuemin="0" aria-valuemax="${Math.round(y.duree)}" aria-valuenow="0"><i class="charge"></i><i class="fait"></i><span class="reperes"></span><b class="bulle-t" hidden></b></div>
        <div class="boutons"><button type="button" data-a="lire" aria-label="Lire ou mettre en pause" id="bl">${ic('lire')}</button><button type="button" data-a="recul" aria-label="Reculer de 10 secondes">−10</button><button type="button" data-a="avance" aria-label="Avancer de 10 secondes">+10</button><span class="son"><button type="button" data-a="muet" aria-label="Couper ou remettre le son" id="bm">${ic('son')}</button><input type="range" min="0" max="1" step="0.05" value="${pref('volume') || 1}" id="vol" aria-label="Volume"></span><span class="ou" id="ou">0:00 / ${chrono(y.duree)}</span>
        <span class="droite"><button type="button" data-a="vitesse" id="bv" aria-label="Vitesse de lecture">1×</button>${texte.length ? '<button type="button" data-a="st" id="bs" aria-label="Sous-titres" aria-pressed="false">ST</button>' : ''}<button type="button" data-a="mini" id="bp" aria-label="Garder la vidéo dans un coin" hidden>${ic('mini')}</button><button type="button" data-a="plein" aria-label="Plein écran">${ic('plein')}</button></span></div></div>`
    : `<div class="ferme"><img src="${esc(c.image)}" alt=""><div>${ic('cadenas')}<h2>${refus.code === 'abonnement' ? 'Cette leçon est dans l’abonnement.' : 'Cette vidéo n’est pas disponible.'}</h2><p>${refus.code === 'abonnement' ? 'Il ouvre toutes les leçons de tous les cours.' : esc(refus.message)}</p>${refus.code === 'abonnement' ? '<p class="actions"><button class="btn c" type="button" data-abo>M’abonner</button></p>' : ''}</div></div>`}</div>
    <div class="sous-video"><div><a class="retour" href="#/cours/${c.slug}">${esc(c.titre)}</a><h1>${esc(y.titre)}</h1><p>${esc(c.formateur.nom)}, leçon ${i + 1} sur ${l.length}</p></div>
      ${src ? `<p class="actions"><button class="btn blanc petit" type="button" data-a="noter">${ic('stylo')}Noter</button><button class="btn blanc petit" type="button" data-a="demander">${ic('bulle')}Demander</button></p>` : ''}</div>
    ${y.fichiers?.length ? `<p class="fichiers">${y.fichiers.map((f) => `<a class="btn blanc petit" href="${esc(f.url)}" download="${esc(f.nom)}">${ic('fichier')}${esc(f.nom)}</a>`).join('')}</p>` : ''}
  </div>
  <aside class="volet"><div class="volet-onglets" role="tablist">${[['programme', 'Programme'], ['notes', `Notes${mesNotes.length ? ` ${mesNotes.length}` : ''}`], ['questions', `Questions${mesQ.length ? ` ${mesQ.length}` : ''}`], ...(texte.length ? [['texte', 'Texte']] : [])].map(([k, n]) => `<button type="button" role="tab" id="o-${k}" aria-controls="p-${k}" data-o="${k}">${n}</button>`).join('')}</div>
    <div class="pan" id="p-programme" role="tabpanel" aria-labelledby="o-programme">${c.sections.map((g) => `<h2>${esc(g.titre)}</h2><ol>${g.lecons.map((x) => { num++; const q = p[x.id]; return `<li><a href="#/lire/${c.slug}/${x.id}" ${x === y ? 'aria-current="true"' : ''} ${q?.fini ? 'data-fini' : ''}><b>${q?.fini ? ic('coche') : ouvert(x) ? num : ic('cadenas')}</b><span>${esc(x.titre)}</span><small>${chrono(x.duree)}</small></a></li>`; }).join('')}</ol>`).join('')}</div>
    <div class="pan" id="p-notes" role="tabpanel" aria-labelledby="o-notes" hidden></div><div class="pan" id="p-questions" role="tabpanel" aria-labelledby="o-questions" hidden></div>
    ${texte.length ? `<div class="pan texte" id="p-texte" role="tabpanel" aria-labelledby="o-texte" hidden>${texte.map((x) => `<button type="button" data-t="${x.a}">${esc(x.t)}</button>`).join(' ')}</div>` : ''}</aside></div>`;

  const D = $('.lecteur', vue), v = $('#v', D), ab = new AbortController(), sur = (e, n, f, o) => e?.addEventListener(n, f, { signal: ab.signal, ...o });
  const volet = (k) => { $$('[data-o]', D).forEach((b) => b.setAttribute('aria-selected', b.dataset.o === k)); $$('.pan', D).forEach((x) => { x.hidden = x.id !== `p-${k}`; }); if (k === 'texte') suivre(true); };
  sur($('.volet-onglets', D), 'click', (e) => { const k = e.target.closest('[data-o]')?.dataset.o; if (k) volet(k); });
  sur($('.volet-onglets', D), 'keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key], b = $$('[data-o]', D); if (!d) return; const n = b[(b.indexOf(document.activeElement) + d + b.length) % b.length]; n.focus(); volet(n.dataset.o); });
  volet('programme');
  sur($('[data-abo]', D), 'click', async () => { if (await proposerAbo('Un abonnement, tous les cours')) dispatchEvent(new Event('hashchange')); });
  R = { fin() { sauver(); ab.abort(); v?.pause(); if (src?.url.startsWith('blob:')) URL.revokeObjectURL(src.url); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } };
  let vu = 0, avantT = 0; const sauver = (fini) => { if (!v || (!vu && !fini && !v.currentTime)) return; const plus = Math.round(vu); vu = 0; api.avancer(c.id, y.id, { position: fini ? 0 : Math.floor(v.currentTime), plus, fini }).catch(() => {}); };
  if (!v) return;

  /* notes et questions, accrochées à la ligne du temps */
  const dur = () => v.duration && isFinite(v.duration) ? v.duration : y.duree || 1;
  const reperes = () => { $('.reperes', D).innerHTML = [...mesNotes.map((n) => ({ t: n.t, k: 'n' })), ...mesQ.map((q) => ({ t: q.t, k: 'q' }))].map((x) => `<i class="${x.k}" style="left:${x.t / dur() * 100}%"></i>`).join(''); };
  const listes = () => {
    $('#p-notes', D).innerHTML = `<form class="ecrire"><label class="vh" for="in">Ta note</label><textarea id="in" maxlength="600" placeholder="Ta note, à la seconde où tu en es" required></textarea><button class="btn c petit">Noter à <span data-ici>${chrono(v.currentTime)}</span></button></form>${mesNotes.length ? `<ul class="fil-notes">${mesNotes.map((n) => `<li><button type="button" data-t="${n.t}">${chrono(n.t)}</button><p>${esc(n.texte)}</p><button type="button" class="oter" data-oter="${n.id}" aria-label="Effacer cette note">${ic('poubelle')}</button></li>`).join('')}</ul>` : '<p class="rien">Tes notes sont à toi seul. Touche l’heure d’une note pour y revenir.</p>'}`;
    $('#p-questions', D).innerHTML = `<form class="ecrire"><label class="vh" for="iq">Ta question</label><textarea id="iq" maxlength="600" placeholder="Qu’est-ce qui n’est pas clair, ici ?" required></textarea><button class="btn c petit">Demander à <span data-ici>${chrono(v.currentTime)}</span></button></form>${mesQ.length ? `<ul class="fil-notes">${mesQ.map((q) => `<li><button type="button" data-t="${q.t}">${chrono(q.t)}</button><div><p>${esc(q.texte)}</p><small>${esc(q.de)}, ${quand(q.le)}</small>${q.reponse ? `<p class="reponse">${esc(q.reponse)}</p>` : `<small>${c.exemple ? 'Cours d’exemple : personne ne répondra ici.' : 'En attente du formateur'}</small>`}</div></li>`).join('')}</ul>` : '<p class="rien">Le formateur voit ta question avec le moment exact de la vidéo.</p>'}`;
    const compte = (k, n, t) => { $(`#o-${k}`, D).textContent = `${t}${n ? ` ${n}` : ''}`; }; compte('notes', mesNotes.length, 'Notes'); compte('questions', mesQ.length, 'Questions'); reperes();
  };
  listes();
  const ecrire = (k) => { v.pause(); volet(k); const z = $(`#p-${k} textarea`, D); z.focus({ preventScroll: matchMedia('(min-width:1000px)').matches }); };
  sur(D, 'submit', async (e) => { e.preventDefault(); const z = $('textarea', e.target), x = z.value.trim(); if (!x) return; if (!m && !await connexion('Entre pour garder ça')) return; const o = { cours: c.id, lecon: y.id, t: Math.floor(v.currentTime), texte: x }; try { if (z.id === 'in') { mesNotes.push(await api.noter(o)); mesNotes.sort((a, b) => a.t - b.t); } else { mesQ.push(await api.demander(o)); mesQ.sort((a, b) => a.t - b.t); dire('Question envoyée'); } listes(); } catch (er) { dire(er.message); } });

  /* commandes */
  const aller = (x) => { v.currentTime = Math.max(0, Math.min(dur() - .1, x)); $('#suivante', D).hidden = true; clearInterval(R.compte); };
  const vitesses = [1, 1.25, 1.5, 2, .75]; let st = pref('st') !== '0' && (c.langue === 'en' || c.langue === 'x' || pref('st') === '1');
  const A = {
    lire: () => v.paused ? v.play().catch(() => {}) : v.pause(), recul: () => aller(v.currentTime - 10), avance: () => aller(v.currentTime + 10), muet: () => { v.muted = !v.muted; },
    vitesse: () => { v.playbackRate = vitesses[(vitesses.indexOf(v.playbackRate) + 1) % vitesses.length]; pref('vitesse', v.playbackRate); }, st: () => { st = !st; pref('st', st ? '1' : '0'); sous(); },
    mini: () => (document.pictureInPictureElement ? document.exitPictureInPicture() : v.requestPictureInPicture()).catch(() => {}), plein: () => { const b = $('#cv', D); document.fullscreenElement ? document.exitFullscreen() : b.requestFullscreen ? b.requestFullscreen().catch(() => {}) : v.webkitEnterFullscreen?.(); },
    noter: () => ecrire('notes'), demander: () => ecrire('questions'),
  };
  sur(D, 'click', async (e) => { const a = e.target.closest('[data-a]')?.dataset.a, tt = e.target.closest('[data-t]')?.dataset.t, o = e.target.closest('[data-oter]')?.dataset.oter; if (a) A[a](); else if (tt) { aller(+tt); v.play().catch(() => {}); } else if (o) { await api.effacerNote(o); mesNotes.splice(mesNotes.findIndex((n) => n.id === o), 1); listes(); } else if (e.target === v) { if (matchMedia('(hover:none)').matches && !v.paused && !$('#cv').classList.contains('actif')) reveiller(); else A.lire(); } });
  sur(D, 'dblclick', (e) => { if (e.target === v) A.plein(); });
  sur(document, 'keydown', (e) => { if (e.target.closest?.('input,textarea,select,dialog') || e.ctrlKey || e.metaKey || e.altKey) return; const k = { ' ': 'lire', k: 'lire', ArrowLeft: 'recul', ArrowRight: 'avance', f: 'plein', m: 'muet', c: 'st', n: 'noter', q: 'demander' }[e.key]; if (!k || (e.key === ' ' && e.target.closest?.('button,a')) || (e.key.startsWith('Arrow') && e.target.closest?.('[role=tab]'))) return; e.preventDefault(); A[k]?.(); });
  /* la ligne du temps : souris, doigt, clavier */
  const li = $('#ligne', D), bu = $('.bulle-t', D), xy = (e) => { const r = li.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); }; let tire = false;
  sur(li, 'pointerdown', (e) => { tire = true; li.setPointerCapture(e.pointerId); aller(xy(e) * dur()); }); sur(li, 'pointerup', () => { tire = false; });
  sur(li, 'pointermove', (e) => { const f = xy(e); bu.hidden = false; bu.style.left = `${f * 100}%`; bu.textContent = chrono(f * dur()); if (tire) aller(f * dur()); }); sur(li, 'pointerleave', () => { bu.hidden = true; });
  let rv; const cv = $('#cv', D), reveiller = () => { cv.classList.add('actif'); clearTimeout(rv); rv = setTimeout(() => { if (!v.paused) cv.classList.remove('actif'); }, 2600); }; sur(cv, 'pointermove', reveiller); sur(cv, 'focusin', reveiller); reveiller();
  /* sous-titres et texte qui suit */
  const zst = $('#st', D), sous = () => { $('#bs', D)?.setAttribute('aria-pressed', st); const x = st && texte.find((z) => v.currentTime >= z.a && v.currentTime < z.z); zst.hidden = !x; if (x && zst.textContent !== x.t) zst.textContent = x.t; };
  const suivre = (force) => { const b = $$('#p-texte button', D); if (!b.length) return; const k = texte.findLastIndex((z) => v.currentTime >= z.a - .05); if (k === suivre.k && !force) return; suivre.k = k; b.forEach((z, j) => z.toggleAttribute('aria-current', j === k)); const pan = $('#p-texte', D); if (b[k] && !pan.hidden) pan.scrollTo({ top: b[k].offsetTop - pan.clientHeight / 2, behavior: calme ? 'auto' : 'smooth' }); };
  /* le temps qui passe : seules les secondes vraiment regardées comptent */
  sur(v, 'loadedmetadata', () => { const q = p[y.id]; if (t != null) v.currentTime = t; else if (q?.position && q.position < dur() - 4) { v.currentTime = q.position; } v.playbackRate = +pref('vitesse') || 1; v.volume = +(pref('volume') || 1); reperes(); li.setAttribute('aria-valuemax', Math.round(dur())); });
  sur(v, 'timeupdate', () => { const d = v.currentTime - avantT; if (d > 0 && d < 1.6 * v.playbackRate + .4 && !v.seeking) vu += d; avantT = v.currentTime; $('.fait', D).style.width = `${v.currentTime / dur() * 100}%`; $('#ou', D).textContent = `${chrono(v.currentTime)} / ${chrono(dur())}`; li.setAttribute('aria-valuenow', Math.round(v.currentTime)); li.setAttribute('aria-valuetext', chrono(v.currentTime)); $$('[data-ici]', D).forEach((x) => { x.textContent = chrono(v.currentTime); }); sous(); suivre(); if (vu > 12) sauver(); });
  sur(v, 'progress', () => { if (v.buffered.length) $('.charge', D).style.width = `${v.buffered.end(v.buffered.length - 1) / dur() * 100}%`; });
  const etat = () => { $('#bl', D).innerHTML = ic(v.paused ? 'lire' : 'pause'); cv.classList.toggle('en-pause', v.paused); if (!v.paused) reveiller(); }; sur(v, 'play', () => { avantT = v.currentTime; etat(); $('#suivante', D).hidden = true; }); sur(v, 'pause', () => { etat(); sauver(); });
  sur(v, 'volumechange', () => { $('#bm', D).innerHTML = ic(v.muted || !v.volume ? 'muet' : 'son'); $('#vol', D).value = v.muted ? 0 : v.volume; if (!v.muted) pref('volume', v.volume); }); sur($('#vol', D), 'input', (e) => { v.muted = false; v.volume = +e.target.value; }); sur(v, 'ratechange', () => { $('#bv', D).textContent = `${String(v.playbackRate).replace('.', ',')}×`; });
  if (document.pictureInPictureEnabled) $('#bp', D).hidden = false; sur(document, 'visibilitychange', () => { if (document.hidden) sauver(); }); sur(window, 'pagehide', () => sauver());
  sur(v, 'error', () => { dire('La vidéo ne s’ouvre pas. Vérifie ta connexion.'); });
  sur(v, 'ended', () => {
    sauver(true); const b = $(`.pan a[aria-current]`, D); if (b) { b.dataset.fini = ''; $('b', b).innerHTML = ic('coche'); } const z = $('#suivante', D); z.hidden = false; const complet = l.every((x) => x === y || p[x.id]?.fini);
    if (complet) { z.innerHTML = `<h2>Tu as tout regardé.</h2><p>${s(l.length, 'leçon')}, ${environ(l.reduce((a, x) => a + x.duree, 0))}. Ton attestation est prête.</p><p class="actions"><a class="btn c" href="#/attestation/${c.slug}">Voir mon attestation</a><button class="btn blanc" type="button" data-t="0">Revoir la leçon</button></p>`; return; }
    if (!suite) { z.innerHTML = `<h2>Dernière leçon vue.</h2><p>Il te reste des leçons plus haut dans le programme.</p><p class="actions"><a class="btn c" href="#/cours/${c.slug}">Voir le programme</a></p>`; return; }
    let n = 6; const ouv = ouvert(suite), dess = () => { z.innerHTML = `<p>${ouv ? 'Leçon suivante' : 'La suite est dans l’abonnement'}</p><h2>${esc(suite.titre)}</h2><p class="actions"><a class="btn c" href="#/lire/${c.slug}/${suite.id}">${ouv ? `Continuer${n < 7 && !calme ? ` (${n})` : ''}` : 'Voir la suite'}</a><button class="btn blanc" type="button" data-t="0">Revoir</button></p>`; }; dess();
    if (ouv && !calme) R.compte = setInterval(() => { if (!R || ab.signal.aborted) return; n--; if (n <= 0) { clearInterval(R.compte); location.hash = `#/lire/${c.slug}/${suite.id}`; } else dess(); }, 1000);
  });
  ab.signal.addEventListener('abort', () => clearInterval(R?.compte)); etat(); sous();
  if (ouvrirLecteur.deja) v.play().catch(() => {}); ouvrirLecteur.deja = true;
}
