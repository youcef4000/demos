/* L'espace formateur : mes cours, l'atelier d'un cours (vidéos, présentation, envoi), questions, chiffres, profil. */
import { api, DEMO } from '../js/api.js';
import { RUBRIQUES, ORDRE, NIVEAUX, LANGUES, REGLES, chrono, environ, lecons, duree, verifierVideo, verifierCours, da, eur, s, nb } from '../js/regles.js';
import { $, $$, esc, ic, carte, teinte, initiale, quand, poserLogos, connexion, confirmer, fenetre, dire, barreDemo, RACINE } from '../js/ui.js';
import { analyser, imageCouverture, portrait, enVtt } from '../js/video.js';
import { filmer, peutFilmer, peutEcran } from './tournage.js';

const vue = $('#vue'); poserLogos(); barreDemo('enseigner');
const ETATS = { brouillon: ['Brouillon', '#dcdfe4', '#0d0d12'], relecture: ['En relecture', '#ffc914', '#0d0d12'], a_revoir: ['À reprendre', '#ff8412', '#0d0d12'], publie: ['En ligne', '#0a8641', '#fff'], change: ['En ligne, changements à envoyer', '#a4e0c3', '#0d0d12'], retire: ['Retiré', '#dcdfe4', '#0d0d12'] };
const etat = (x) => { const [n, c, e] = ETATS[x]; return `<span class="etiquette" style="--c:${c};--e:${e}">${n}</span>`; };
const couleurs = (l) => { const u = [...new Set([...l, 'mecanique', 'energie', 'artisanat'])].slice(0, 3).map((k) => RUBRIQUES[k].c); vue.style.cssText = `--a1:${u[0]};--a2:${u[1]};--a3:${u[2]}`; };
const id = () => Math.random().toString(36).slice(2, 10);

/* — ouvrir son espace — */
function bienvenue(m) {
  document.title = 'Devenir formateur | Batima'; couleurs([]);
  vue.innerHTML = `<div class="cadre ouvrir"><div><h1>Ouvre ton espace. Ensuite, on ne parle que de tes vidéos.</h1><ol class="chemin">${[['Tu envoies tes vidéos', 'Depuis ton téléphone, ton ordinateur, ou filmées ici.'], ['Tu les ranges en leçons', 'Un titre par vidéo, une leçon gratuite pour donner envie.'], ['Quelqu’un de l’équipe regarde', 'On vérifie l’image, le son et les droits. On te répond, toujours.'], ['Tu es en ligne', 'Chaque minute regardée te rapporte, chaque mois.']].map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join('')}</ol></div>
  <form class="vitre champ" id="ouvrir" novalidate><h2>Toi</h2><label class="champ"><span>Le nom que les élèves verront</span><input name="nom" maxlength="60" value="${esc(m?.prenom || '')}" autocomplete="name" required></label><label class="champ"><span>Ce que tu fais, en une ligne</span><input name="metier" maxlength="90" placeholder="Mécanicien à Blida depuis quinze ans" required></label><label class="champ"><span>Quelques mots sur toi</span><textarea name="bio" maxlength="500"></textarea><small>Tu pourras changer tout ça plus tard.</small></label><p class="erreur" role="alert"></p><button class="btn">Ouvrir mon espace</button>${DEMO ? '<button class="lien" type="button" data-exemple>Visiter avec un compte d’exemple</button>' : ''}</form></div>`;
  $('#ouvrir').onsubmit = async (e) => { e.preventDefault(); const f = e.target, o = { nom: f.nom.value.trim(), metier: f.metier.value.trim(), bio: f.bio.value.trim() }; if (!o.nom || !o.metier) { $('.erreur', f).textContent = 'Il manque ton nom ou ce que tu fais.'; return; } try { if (!await api.moi()) { if (DEMO) await api.entrer({ prenom: o.nom.split(' ')[0] }); else if (!await connexion('Crée ton compte')) return; } await api.enseigner(o); location.hash = '#/'; aller(); } catch (x) { $('.erreur', f).textContent = x.message; } };
  $('[data-exemple]')?.addEventListener('click', async () => { await api.remplir(); aller(); });
}

const PAGES = {
  async ''(_, m) {
    document.title = 'Mes cours | Espace formateur'; const [l, ch] = await Promise.all([api.mesCours(), api.chiffres()]); couleurs(l.map((c) => c.cat));
    vue.innerHTML = `<div class="cadre page"><header class="page-titre"><h1>Mes cours</h1><button class="btn" type="button" data-neuf>${ic('plus')}Nouveau cours</button></header>${m.exemple ? '<p class="exemple">Compte d’exemple. Les deux cours en ligne et les chiffres sont là pour montrer. Tes propres cours marchent vraiment, dans ce navigateur.</p>' : ''}
    <div class="resume"><a class="vitre" href="#/chiffres"><span>Minutes regardées, 30 jours</span><b>${nb(ch.secondes / 60)}</b></a><a class="vitre" href="#/chiffres"><span>Tes gains ce mois-ci</span><b>${da(ch.gain)}</b></a><a class="vitre" href="#/questions"><span>Questions sans réponse</span><b data-qs>…</b></a></div>
    ${l.length ? `<ul class="mes-cours">${l.map((c) => { const v = verifierCours(c), ok = v.filter((x) => x.ok).length, n = lecons(c).length; return `<li class="vitre" style="${teinte(c.cat)}"><span class="vignette">${c.image ? `<img src="${esc(c.image)}" alt="">` : ''}<span class="tranche"><b>${RUBRIQUES[c.cat].nom}</b></span></span><div><p>${etat(c.enLigne && c.statut === 'brouillon' ? 'change' : c.statut)}</p><h2><a href="${c.demo ? `../app/#/cours/${c.slug}` : `#/cours/${c.id}`}">${esc(c.titre)}</a></h2><p>${n ? `${s(n, 'leçon')}, ${environ(duree(c))}` : 'Pas encore de vidéo'}${c.statut === 'brouillon' || c.statut === 'a_revoir' ? `, ${ok} points réglés sur ${v.length}` : ''}</p>${c.retour ? `<p class="retour-mot"><strong>L’équipe te répond :</strong> ${esc(c.retour)}</p>` : ''}</div><p class="actions">${c.demo ? '<a class="btn clair petit" href="../app/#/cours/' + c.slug + '">Voir la page</a>' : `<a class="btn petit" href="#/cours/${c.id}">${c.statut === 'publie' ? 'Modifier' : 'Continuer'}</a>`}</p></li>`; }).join('')}</ul>` : `<div class="vitre premier"><h2>Ton premier cours commence par une vidéo.</h2><p>Une leçon, c’est un geste ou une idée, cinq à dix minutes. Filme-toi en train de faire, comme si tu montrais à un ami.</p><p class="actions"><button class="btn" type="button" data-neuf>Créer mon premier cours</button><a class="lien" href="../enseigner/#filmer">Comment bien filmer</a></p></div>`}</div>`;
    const q = await api.mesQuestions(); $('[data-qs]') && ($('[data-qs]').textContent = q.filter((x) => !x.reponse).length);
    $$('[data-neuf]').forEach((b) => { b.onclick = neuf; });
  },

  async cours([x, etape = 'videos']) { await atelier(x, etape); },

  async questions() {
    document.title = 'Questions | Espace formateur'; const l = await api.mesQuestions(); couleurs([]);
    vue.innerHTML = `<div class="cadre page etroit"><header class="page-titre"><h1>Questions</h1></header>${l.length ? `<ul class="questions">${l.map((q) => `<li class="vitre"><p><a class="etiquette" style="--c:#0d0d12;--e:#fff" href="../app/#/lire/${q.cours}/${q.lecon}?t=${q.t}">${ic('lire')}${chrono(q.t)}</a> <strong>${esc(q.titre)}</strong></p><p class="q">${esc(q.texte)}</p><small>${esc(q.de)}, ${quand(q.le)}</small>${q.reponse ? `<p class="reponse">${esc(q.reponse)}</p>` : `<form class="champ" data-q="${q.id}"><label class="champ"><span class="vh">Ta réponse</span><textarea maxlength="800" placeholder="Réponds comme si la personne était devant toi" required></textarea></label><button class="btn petit">Répondre</button></form>`}</li>`).join('')}</ul>` : '<div class="vitre premier"><h2>Aucune question pour l’instant.</h2><p>Quand un élève bloque, sa question arrive ici avec la seconde exacte de la vidéo.</p></div>'}</div>`;
    $$('[data-q]').forEach((f) => { f.onsubmit = async (e) => { e.preventDefault(); const t = $('textarea', f).value.trim(); if (!t) return; await api.repondre(f.dataset.q, t); dire('Réponse envoyée'); aller(); }; });
  },

  async chiffres(_, m) {
    document.title = 'Chiffres et gains | Espace formateur'; const c = await api.chiffres(), max = Math.max(600, ...c.jours.map((x) => x.secondes)), mc = Math.max(1, ...c.cours.map((x) => x.secondes)); couleurs(c.cours.map((x) => x.cat));
    const mois = new Date().toLocaleDateString('fr-FR', { month: 'long' }), lien = `${RACINE}?de=${m.formateur.code}`, haut = Math.ceil(max / 60 / 30) * 30, jj = (j) => new Date(`${j}T12:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
    vue.innerHTML = `<div class="cadre page"><header class="page-titre"><h1>Chiffres et gains</h1></header>${c.exemple ? '<p class="exemple">Chiffres inventés, pour montrer la page. Ce que tu regardes toi-même s’y ajoute en direct.</p>' : DEMO ? '<p class="exemple">Dans cette démonstration, tes propres visionnages comptent, pour que tu voies le compteur bouger. Sur le vrai site, ils ne comptent pas.</p>' : ''}
    <div class="chiffres"><section class="vitre gain"><h2>En ${mois}</h2><p class="gros">${da(c.gain)}${c.gainEur ? `<small> + ${eur(c.gainEur)}</small>` : ''}</p><p>Estimation du jour. Le mois est arrêté le 9 du mois suivant, versé le 10${c.gain && c.gain < REGLES.seuilDa ? `. Sous ${da(REGLES.seuilDa)}, on reporte au mois d’après` : ''}.</p></section>
    <section class="vitre"><h2>Élèves qui t’ont regardé</h2><p class="gros">${nb(c.eleves)}</p><p>Depuis le début du mois.</p></section>
    <section class="vitre courbe"><div class="courbe-titre"><h2>Minutes regardées</h2><p>30 derniers jours, ${nb(c.secondes / 60)} au total</p></div><div class="barres" id="barres"><span class="repere" style="bottom:100%"><small>${haut} min</small></span><span class="repere" style="bottom:50%"><small>${haut / 2}</small></span>${c.jours.map((x) => `<button type="button" data-j="${jj(x.jour)}" data-m="${nb(x.secondes / 60)}" aria-label="${jj(x.jour)} : ${nb(x.secondes / 60)} minutes"><i style="height:${x.secondes / 60 / haut * 100}%"></i></button>`).join('')}<b class="info" hidden></b></div><div class="axe"><span>${jj(c.jours[0].jour)}</span><span>${jj(c.jours[14].jour)}</span><span>aujourd’hui</span></div><details><summary>Voir les nombres</summary><table><thead><tr><th>Jour</th><th>Minutes</th></tr></thead><tbody>${c.jours.map((x) => `<tr><td>${jj(x.jour)}</td><td>${nb(x.secondes / 60)}</td></tr>`).join('')}</tbody></table></details></section>
    <section class="vitre par-cours"><h2>Par cours</h2>${c.cours.length ? `<ul>${c.cours.map((x) => `<li style="${teinte(x.cat)}"><p><strong>${esc(x.titre)}</strong><span>${x.secondes && x.secondes < 60 ? 'moins d’une' : nb(x.secondes / 60)} min</span></p><i><b style="width:${x.secondes / mc * 100}%"></b></i><small>${s(x.eleves, 'élève')}, ${nb(x.finis)} jusqu’au bout</small></li>`).join('')}</ul>` : '<p>Publie un cours pour voir ses minutes ici.</p>'}</section>
    <section class="vitre partage"><h2>Amène du monde</h2><p>Quand quelqu’un s’abonne avec ton lien, tu reçois ${REGLES.parrain * 100} % du net de son premier abonnement, en plus.</p><p class="lien-perso"><input readonly value="${esc(lien)}" aria-label="Ton lien"><button class="btn petit" type="button" data-copier>Copier</button></p></section>
    <section class="vitre versements"><h2>Versements</h2>${c.versements.length ? `<table><tbody>${c.versements.map((v) => `<tr><td>${esc(v.mois)}</td><td>${da(v.da)}${v.eur ? ` + ${eur(v.eur)}` : ''}</td><td>${esc(v.etat)}</td></tr>`).join('')}</tbody></table>` : '<p>Ton premier versement apparaîtra ici.</p>'}<p><a class="lien" href="../enseigner/#gains">Comment c’est calculé</a></p></section></div></div>`;
    const b = $('#barres'), info = $('.info', b), voir = (e) => { const z = e.target.closest('button'); if (!z) return; info.hidden = false; info.textContent = `${z.dataset.m} min, ${z.dataset.j}`; const p = (z.offsetLeft + z.offsetWidth / 2) / b.clientWidth; info.style.left = `${Math.max(12, Math.min(88, p * 100))}%`; }; b.addEventListener('pointerover', voir); b.addEventListener('focusin', voir); b.addEventListener('pointerleave', () => { info.hidden = true; });
    $('[data-copier]').onclick = async () => { try { await navigator.clipboard.writeText(lien); dire('Lien copié'); } catch { $('.lien-perso input').select(); } };
  },

  async profil(_, m) {
    document.title = 'Profil | Espace formateur'; couleurs([]); const f = m.formateur; let photo = f.photo;
    vue.innerHTML = `<div class="cadre page etroit"><header class="page-titre"><h1>Ton profil</h1></header><form class="vitre champ" id="pf"><div class="photo"><span class="bonhomme">${photo ? `<img src="${esc(photo)}" alt="">` : esc(initiale(f.nom))}</span><label class="btn clair petit">Choisir une photo<input class="vh" type="file" accept="image/*" name="ph"></label></div><label class="champ"><span>Nom affiché</span><input name="nom" value="${esc(f.nom)}" maxlength="60" required></label><label class="champ"><span>Ce que tu fais</span><input name="metier" value="${esc(f.metier)}" maxlength="90"></label><label class="champ"><span>Quelques mots sur toi</span><textarea name="bio" maxlength="500">${esc(f.bio)}</textarea></label>${DEMO ? '<p>Le vrai site te demande ici où verser tes gains (RIP, RIB). Pas la démonstration : n’écris jamais tes coordonnées bancaires dans une démonstration.</p>' : `<label class="champ"><span>Où verser tes gains (RIP ou RIB)</span><input name="rib" value="${esc(f.rib || '')}" maxlength="40" inputmode="numeric"></label>`}<button class="btn">Enregistrer</button></form></div>`;
    $('[name=ph]').onchange = async (e) => { if (!e.target.files[0]) return; try { photo = await portrait(e.target.files[0]); $('.photo .bonhomme').innerHTML = `<img src="${photo}" alt="">`; } catch { dire('Cette image ne s’ouvre pas.'); } };
    $('#pf').onsubmit = async (e) => { e.preventDefault(); const z = e.target; await api.enseigner({ nom: z.nom.value.trim(), metier: z.metier.value.trim(), bio: z.bio.value.trim(), photo, ...(z.rib ? { rib: z.rib.value.trim() } : {}) }); dire('Profil enregistré'); };
  },
};

async function neuf() {
  const c = await fenetre(`<h2>Ton nouveau cours</h2><form class="champ"><label class="champ"><span>Qu’est-ce qu’on saura faire ?</span><input name="t" maxlength="80" placeholder="Changer un robinet qui fuit" required><small>Ce sera le titre. Tu peux le changer jusqu’à la publication.</small></label><label class="champ"><span>Catégorie</span><select name="c" required><option value="">Choisir</option>${ORDRE.map((k) => `<option value="${k}">${RUBRIQUES[k].nom}</option>`).join('')}</select></label><button class="btn">Créer</button></form>`, (d, fin) => { $('form', d).onsubmit = async (e) => { e.preventDefault(); try { fin(await api.creer({ titre: e.target.t.value.trim(), cat: e.target.c.value })); } catch (x) { dire(x.message); } }; });
  if (c) location.hash = `#/cours/${c.id}`;
}

/* — l'atelier d'un cours — */
let C = null, minuteur = null, enCours = 0;
const garder = (vite) => { clearTimeout(minuteur); const z = $('#etat-garde'); if (z) z.textContent = 'J’enregistre…'; minuteur = setTimeout(async () => { try { await api.enregistrer(C); if ($('#etat-garde')) $('#etat-garde').textContent = 'Enregistré'; } catch (e) { if ($('#etat-garde')) $('#etat-garde').textContent = e.message; } }, vite ? 0 : 500); };
async function atelier(x, etape) {
  if (C?.id !== x) C = await api.monCours(x); document.title = `${C.titre} | Espace formateur`; couleurs([C.cat]);
  const E = { videos: 'Vidéos', page: 'Présentation', envoi: C.statut === 'publie' ? 'Publication' : 'Vérifier et envoyer' }, v = verifierCours(C), manque = v.filter((y) => y.bloque).length;
  vue.innerHTML = `<div class="cadre page atelier" style="${teinte(C.cat)}"><header class="page-titre"><div><a class="retour" href="#/">Mes cours</a><h1>${esc(C.titre)}</h1></div><p>${etat(C.enLigne && C.statut === 'brouillon' ? 'change' : C.statut)} <span id="etat-garde" role="status">Enregistré</span></p></header>
  ${C.retour ? `<p class="retour-mot vitre"><strong>L’équipe te répond :</strong> ${esc(C.retour)}</p>` : ''}
  <nav class="etapes" aria-label="Étapes">${Object.entries(E).map(([k, n], i) => `<a href="#/cours/${C.id}/${k}" ${k === etape ? 'aria-current="step"' : ''}><b>${i + 1}</b>${n}${k === 'envoi' && manque ? `<small>${manque} à régler</small>` : ''}</a>`).join('')}</nav><div id="etape"></div></div>`;
  ({ videos: etapeVideos, page: etapePage, envoi: etapeEnvoi })[etape]($('#etape'));
}

/* 1. les vidéos */
const minuscule = (n) => { const t = n.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/^(vid|mov|img|pxl|whatsapp video)\b.*$/i, '').trim(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const pellicule = (l) => `<span class="pellicule">${(l.vignettes || []).map((x) => `<img src="${x}" alt="">`).join('')}</span>`;
function etapeVideos(z) {
  const nL = lecons(C).length; let k = 0;
  z.innerHTML = `<div class="depot vitre" id="depot"><div><h2>${nL ? 'Ajouter des vidéos' : 'Dépose ta première vidéo ici'}</h2><p>Une vidéo devient une leçon. MP4, MOV ou WebM, filmée à l’horizontale. ${DEMO ? 'Dans cette démonstration, elle reste dans ton navigateur.' : 'Si la connexion coupe, l’envoi reprend tout seul.'}</p></div><p class="actions"><label class="btn">${ic('monter')}Choisir des vidéos<input class="vh" type="file" accept="video/*" multiple id="choisir"></label>${peutFilmer() ? `<button class="btn clair" type="button" data-filmer="camera">${ic('camera')}Filmer ici</button>` : ''}${peutEcran() ? `<button class="btn clair" type="button" data-filmer="ecran">${ic('ecran')}Mon écran</button>` : ''}</p></div>
  <div class="sections">${C.sections.map((g, gi) => `<section class="vitre chapitre-e" data-g="${gi}"><header><label class="champ"><span class="vh">Titre du chapitre</span><input value="${esc(g.titre)}" data-gt maxlength="80" aria-label="Titre du chapitre ${gi + 1}"></label>${C.sections.length > 1 ? `<button class="rond" type="button" data-goter aria-label="Supprimer ce chapitre">${ic('poubelle')}</button>` : ''}</header>${g.lecons.length ? `<ol>${g.lecons.map((l, li) => { k++; return `<li class="lecon-e" data-l="${l.id}">${ligneLecon(l, k, li, gi)}</li>`; }).join('')}</ol>` : '<p class="rien">Les prochaines vidéos arriveront dans ce chapitre si tu les déposes ici.</p>'}</section>`).join('')}</div>
  <p class="actions apres"><button class="btn clair" type="button" data-chapitre>${ic('plus')}Ajouter un chapitre</button><a class="btn" href="#/cours/${C.id}/page">Continuer : la présentation</a></p>`;
  const refaire = () => { garder(); etapeVideos(z); }, cherche = (e) => { const i = e.target.closest('[data-l]')?.dataset.l, g = C.sections.find((y) => y.lecons.some((l) => l.id === i)); return { g, l: g?.lecons.find((y) => y.id === i) }; };
  z.oninput = (e) => { const { l } = cherche(e); if (e.target.matches('[data-lt]')) l.titre = e.target.value; else if (e.target.matches('[data-gt]')) C.sections[+e.target.closest('[data-g]').dataset.g].titre = e.target.value; else return; garder(); };
  z.onchange = async (e) => { const { l } = cherche(e), f = e.target.files; if (e.target.id === 'choisir' && f.length) return recevoir([...f], C.sections.at(-1)); if (e.target.matches('[data-libre]')) { l.gratuit = e.target.checked; garder(); } if (e.target.matches('[data-remplacer]') && f[0]) { await api.oterVideo(l.video); return preparer(l, f[0]); } if (e.target.matches('[data-st]') && f[0]) { l.soustitres = enVtt(await f[0].text()).slice(0, 2e5); garder(); dire('Sous-titres ajoutés'); etapeVideos(z); } };
  z.onclick = async (e) => {
    const { g, l } = cherche(e), b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.filmer) { const r = await filmer(d.filmer); if (r) recevoir([r.fichier], C.sections.at(-1), r.duree); }
    if ('chapitre' in d) { C.sections.push({ id: id(), titre: `Chapitre ${C.sections.length + 1}`, lecons: [] }); refaire(); $$('[data-gt]').at(-1).select(); }
    if ('goter' in d) { const gi = +b.closest('[data-g]').dataset.g, x = C.sections[gi]; if (x.lecons.length) { C.sections[gi ? gi - 1 : 1].lecons.push(...x.lecons); } C.sections.splice(gi, 1); refaire(); }
    if (d.bouge) { const s1 = +d.bouge, i = g.lecons.indexOf(l), gi = C.sections.indexOf(g); if (g.lecons[i + s1]) [g.lecons[i], g.lecons[i + s1]] = [g.lecons[i + s1], g.lecons[i]]; else if (C.sections[gi + s1]) { g.lecons.splice(i, 1); C.sections[gi + s1].lecons[s1 > 0 ? 'unshift' : 'push'](l); } refaire(); $(`[data-l="${l.id}"] [data-bouge="${d.bouge}"]`)?.focus(); }
    if ('oter' in d && await confirmer('Supprimer cette leçon ?', 'Sa vidéo sera effacée aussi.', 'Supprimer')) { g.lecons.splice(g.lecons.indexOf(l), 1); await api.oterVideo(l.video); refaire(); }
    if ('voir' in d) { const r = await api.source(C.id, l.id); await fenetre(`<h2>${esc(l.titre || 'Sans titre')}</h2><video class="apercu" src="${r.url}" controls autoplay playsinline></video>`); }
  };
  const dp = $('#depot'); let n = 0; z.ondragenter = (e) => { if (![...e.dataTransfer.types].includes('Files')) return; n++; dp.classList.add('survol'); }; z.ondragleave = () => { if (--n <= 0) { n = 0; dp.classList.remove('survol'); } }; z.ondragover = (e) => e.preventDefault();
  z.ondrop = (e) => { e.preventDefault(); n = 0; dp.classList.remove('survol'); const gi = e.target.closest?.('[data-g]')?.dataset.g, f = [...e.dataTransfer.files].filter((y) => y.type.startsWith('video/')); if (f.length) recevoir(f, gi ? C.sections[+gi] : C.sections.at(-1)); else dire('Dépose un fichier vidéo.'); };
}
function ligneLecon(l, k, li, gi) {
  const c = l.video && l.l ? verifierVideo(l) : [];
  return `<span class="num">${k}</span><div class="lecon-corps"><label class="champ"><span class="vh">Titre de la leçon ${k}</span><input value="${esc(l.titre)}" data-lt maxlength="90" placeholder="Titre de la leçon"></label>
  <button type="button" class="pelli" data-voir aria-label="Revoir la vidéo de la leçon ${k}">${pellicule(l)}<span class="temps">${l.duree ? chrono(l.duree) : '…'}</span></button>
  <p class="controles" role="status">${l.travail ? `<span class="travail">${esc(l.travail)}</span>` : l.conversion ? '<span class="travail">Batima prépare ta vidéo. Tu peux continuer.</span>' : l.souci ? `<span class="non">${esc(l.souci)}</span>` : c.map((y) => `<span class="${y.ok ? 'oui' : y.bloque ? 'non' : 'bof'}">${ic(y.ok ? 'coche' : 'drapeau')}${esc(y.texte)}</span>`).join('')}</p>
  <div class="outils"><label class="case"><input type="checkbox" data-libre ${l.gratuit ? 'checked' : ''}><span>Gratuite</span></label><label class="lien">${l.soustitres ? 'Changer les sous-titres' : 'Ajouter des sous-titres'}<input class="vh" type="file" accept=".vtt,.srt" data-st></label><label class="lien">Remplacer la vidéo<input class="vh" type="file" accept="video/*" data-remplacer></label></div></div>
  <div class="bouger"><button class="rond" type="button" data-bouge="-1" aria-label="Monter la leçon ${k}" ${li || gi ? '' : 'disabled'}>${ic('monter')}</button><button class="rond" type="button" data-bouge="1" aria-label="Descendre la leçon ${k}">${ic('descendre')}</button><button class="rond" type="button" data-oter aria-label="Supprimer la leçon ${k}">${ic('poubelle')}</button></div>`;
}
/* chaque fichier devient une leçon ; la pellicule se remplit image par image pendant qu'on le regarde */
function recevoir(fichiers, g, dureeConnue) {
  const l = fichiers.map((f, i) => { const x = { id: id(), titre: minuscule(f.name), duree: 0, gratuit: !lecons(C).length && !i, video: null, vignettes: [], travail: 'Je regarde ta vidéo…' }; g.lecons.push(x); return x; }); if ($('#etape') && location.hash.includes(C.id)) etapeVideos($('#etape'));
  fichiers.reduce((p, f, i) => p.then(() => preparer(l[i], f, dureeConnue)), Promise.resolve());
}
async function preparer(l, f, dureeConnue) {
  const cours = C, maj = () => { const z = $(`[data-l="${l.id}"]`), t = lecons(cours).indexOf(l); if (z && C === cours) { const foc = z.contains(document.activeElement) && document.activeElement.matches('[data-lt]'), gi = cours.sections.findIndex((g) => g.lecons.includes(l)); z.innerHTML = ligneLecon(l, t + 1, cours.sections[gi].lecons.indexOf(l), gi); if (foc) { const n = $('[data-lt]', z); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
  enCours++; Object.assign(l, { vignettes: [], souci: null, conversion: false, travail: 'Je regarde ta vidéo…', video: null }); maj();
  try {
    let a; try { a = await analyser(f, { dureeConnue, image: (x) => { l.vignettes.push(x); const z = $(`[data-l="${l.id}"] .pellicule`); if (z) z.insertAdjacentHTML('beforeend', `<img src="${x}" alt="">`); } }); } catch (e) { if (DEMO) throw e; a = { vignettes: [] }; }
    Object.assign(l, a); if (Math.min(a.l || 999, a.h || 999) < 480) throw new Error(verifierVideo(a)[0].texte);
    l.travail = DEMO ? 'Je la range…' : 'Envoi, 0 %'; maj(); const r = await api.televerser(cours.id, l.id, f, (p) => { l.travail = `Envoi, ${Math.round(p * 100)} %`; const z = $(`[data-l="${l.id}"] .travail`); if (z) z.textContent = l.travail; }); Object.assign(l, r); if (!cours.image && l.poster) cours.image = l.poster;
  } catch (e) { l.souci = e.message; } delete l.travail; enCours--; if (C === cours) garder(true); else await api.enregistrer(cours); maj();
}
/* sur le vrai site, la conversion se fait sur le serveur : on vient voir où elle en est */
setInterval(async () => {
  if (DEMO || !C || enCours || document.hidden || !lecons(C).some((l) => l.conversion)) return;
  const x = C, n = await api.monCours(x.id).catch(() => null); if (!n || C !== x) return; let change = false;
  for (const l of lecons(x)) { const m = lecons(n).find((y) => y.id === l.id && y.video === l.video); if (!m || !l.conversion || m.conversion) continue; Object.assign(l, m, { titre: l.titre, gratuit: l.gratuit, conversion: false, souci: m.souci || null }); change = true; }
  if (change && !document.activeElement?.closest?.('#etape input,#etape textarea')) aller();
}, 6000);
addEventListener('beforeunload', (e) => { if (enCours) e.preventDefault(); });

/* 2. la présentation, avec la carte et la page qui se remplissent à côté */
function etapePage(z) {
  const liste = (k, t, aide, ex) => `<fieldset class="champ" data-liste="${k}"><legend>${t}</legend><small>${aide}</small>${C[k].map((x, i) => `<input value="${esc(x)}" data-i="${i}" maxlength="120" placeholder="${esc(ex[i] || '')}" aria-label="${t}, ligne ${i + 1}">`).join('')}<button class="lien" type="button" data-plus="${k}">Ajouter une ligne</button></fieldset>`;
  z.innerHTML = `<div class="deux"><form class="vitre champ" id="infos"><label class="champ"><span>Titre</span><input name="titre" value="${esc(C.titre)}" maxlength="80"><small>Dis ce qu’on saura faire, avec les mots d’un élève.</small></label><label class="champ"><span>En une phrase</span><input name="accroche" value="${esc(C.accroche)}" maxlength="140" placeholder="Une fuite réparée en vingt minutes, sans plombier"></label>
  <div class="trois"><label class="champ"><span>Catégorie</span><select name="cat">${ORDRE.map((k) => `<option value="${k}" ${k === C.cat ? 'selected' : ''}>${RUBRIQUES[k].nom}</option>`).join('')}</select></label><label class="champ"><span>Niveau</span><select name="niveau">${Object.entries(NIVEAUX).map(([k, n]) => `<option value="${k}" ${k === C.niveau ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="champ"><span>Langue</span><select name="langue">${Object.entries(LANGUES).map(([k, n]) => `<option value="${k}" ${k === C.langue ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  <label class="champ"><span>Présentation</span><textarea name="description" maxlength="1500" rows="6">${esc(C.description)}</textarea><small>À qui tu parles, ce qu’on va faire, pourquoi toi. Au moins 120 caractères.</small></label>
  ${liste('acquis', 'À la fin, on saura', 'Trois à six choses concrètes, qui commencent par un verbe.', ['Couper l’eau sans panique', 'Changer un joint', 'Vérifier l’étanchéité'])}${liste('prerequis', 'Ce qu’il faut préparer', 'Outils, matériel, logiciel. Laisse vide si on peut commencer sans rien.', ['Une clé à molette'])}
  <label class="champ"><span>Pour qui ?</span><input name="pourqui" value="${esc(C.pourqui)}" maxlength="140" placeholder="Pour ceux qui louent et n’osent rien toucher"></label></form>
  <aside><div class="vitre"><h2>L’image du cours</h2><p>Une image nette de ton cours en action. Évite le texte dessus.</p><div class="images" id="images"></div><p class="actions"><label class="btn clair petit">Choisir un fichier<input class="vh" type="file" accept="image/*" id="im"></label></p></div><div class="vitre"><h2>Ce que les élèves verront</h2><div id="apercu"></div></div></aside></div>
  <p class="actions apres"><a class="btn" href="#/cours/${C.id}/envoi">Continuer : vérifier et envoyer</a></p>`;
  const apercu = async () => { const m = await api.moi(); $('#apercu') && ($('#apercu').innerHTML = carte({ ...C, formateur: { nom: m.formateur.nom }, lecons: lecons(C).length, duree: duree(C) }, { href: `../app/#/cours/${C.id}` })); };
  const images = () => { const l = lecons(C).flatMap((x) => x.poster ? [x.poster] : []).slice(0, 8), t = C.image && !l.includes(C.image) ? [C.image, ...l] : l; $('#images').innerHTML = t.length ? t.map((x) => `<button type="button" aria-pressed="${x === C.image}" aria-label="Prendre cette image"><img src="${x}" alt=""></button>`).join('') : '<p class="rien">Ajoute une vidéo : ses images apparaîtront ici.</p>'; };
  apercu(); images();
  $('#infos').addEventListener('submit', (e) => e.preventDefault());
  $('#infos').addEventListener('input', (e) => { const n = e.target.name, li = e.target.closest('[data-liste]')?.dataset.liste; if (n) C[n] = e.target.value; else if (li) C[li][+e.target.dataset.i] = e.target.value; if (n === 'cat') { couleurs([C.cat]); $('.atelier').style.cssText = teinte(C.cat); } if (n === 'titre') $('.page-titre h1').textContent = C.titre; garder(); apercu(); });
  z.onclick = (e) => { const p = e.target.closest('[data-plus]')?.dataset.plus, im = e.target.closest('#images button img'); if (p && C[p].length < 8) { C[p].push(''); etapePage(z); $$(`[data-liste=${p}] input`).at(-1).focus(); } if (im) { C.image = im.src; garder(); images(); apercu(); } };
  $('#im').onchange = async (e) => { try { C.image = await imageCouverture(e.target.files[0]); garder(); images(); apercu(); } catch { dire('Cette image ne s’ouvre pas.'); } };
}

/* 3. vérifier et envoyer */
const retirer = async () => { if (await confirmer('Retirer ce cours ?', 'Il disparaît du catalogue et redevient un brouillon. Ceux qui l’ont commencé ont trente jours pour le finir. Tes gains déjà acquis restent.', 'Retirer')) { C = await api.retirer(C.id); aller(); } };
function etapeEnvoi(z) {
  const v = verifierCours(C), manque = v.filter((x) => x.bloque), conseils = v.filter((x) => !x.ok && !x.bloque), pret = !manque.length && !enCours;
  if (C.statut === 'relecture') { z.innerHTML = `<div class="vitre premier"><h2>Quelqu’un regarde ton cours.</h2><p>Envoyé ${quand(C.envoyeLe)}. On répond sous cinq jours ouvrés, avec un mot si quelque chose est à reprendre.</p><p class="actions">${DEMO ? '<a class="btn" href="../admin/">Jouer l’équipe et le relire</a>' : ''}<button class="lien" type="button" data-reprendre>Le reprendre pour le modifier</button></p></div>`; $('[data-reprendre]').onclick = async () => { C = await api.retirer(C.id); aller(); }; return; }
  if (C.statut === 'publie') { z.innerHTML = `<div class="vitre premier"><h2>Ton cours est en ligne.</h2><p>Partage-le avec ton lien : les gens qui s’abonnent grâce à toi te rapportent en plus.</p><p class="actions"><a class="btn" href="../app/#/cours/${C.id}">Voir la page du cours</a><a class="btn clair" href="#/chiffres">Mes chiffres</a><button class="lien" type="button" data-reprendre>Le retirer du catalogue</button></p></div>`; $('[data-reprendre]').onclick = retirer; return; }
  z.innerHTML = `<div class="deux"><section class="vitre"><h2>${manque.length ? `Encore ${s(manque.length, 'point')} à régler` : 'Tout est là.'}</h2><ul class="verif">${v.filter((x) => x.bloque || x.ok).map((x) => `<li class="${x.ok ? 'oui' : 'non'}">${ic(x.ok ? 'coche' : 'drapeau')}<span>${esc(x.texte)}</span>${x.ok ? '' : `<a class="lien" href="#/cours/${C.id}/${x.ou === 'infos' ? 'page' : 'videos'}">Régler</a>`}</li>`).join('')}</ul>${conseils.length ? `<h3>Pour aller plus loin</h3><ul class="verif">${conseils.map((x) => `<li class="bof">${ic('drapeau')}<span>${esc(x.texte)}</span></li>`).join('')}</ul>` : ''}</section>
  <section class="vitre envoi"><h2>${C.enLigne ? 'Envoyer tes changements' : 'Envoyer en relecture'}</h2><p>${C.enLigne ? 'La version en ligne ne bouge pas en attendant. ' : ''}Une personne de l’équipe regarde tes vidéos en entier. Elle vérifie l’image, le son, les droits et la sécurité des gestes. Elle ne juge pas ton accent.</p><label class="case"><input type="checkbox" id="droits"><span>J’ai tourné ces vidéos, ou j’ai le droit de les utiliser. Les personnes filmées sont d’accord.</span></label><p class="actions"><button class="btn" type="button" id="envoyer" ${pret ? '' : 'disabled'}>Envoyer mon cours</button><a class="lien" href="../app/#/cours/${C.id}">Voir la page</a></p><p class="actions">${C.enLigne ? '<button class="lien" type="button" data-reprendre>Le retirer du catalogue</button>' : '<button class="lien" type="button" data-supprimer>Supprimer ce brouillon</button>'}</p></section></div>`;
  $('#envoyer').onclick = async () => { if (!$('#droits').checked) { dire('Coche d’abord la case sur les droits.'); $('#droits').focus(); return; } try { clearTimeout(minuteur); await api.enregistrer(C); C = await api.envoyer(C.id); aller(); scrollTo(0, 0); } catch (e) { dire(e.message); } };
  $('[data-reprendre]')?.addEventListener('click', retirer);
  $('[data-supprimer]')?.addEventListener('click', async () => { if (await confirmer('Supprimer ce cours ?', 'Ses vidéos et ses textes seront effacés pour de bon.', 'Supprimer')) try { await api.supprimer(C.id); C = null; location.hash = '#/'; } catch (e) { dire(e.message); } });
}

let tour = 0;
async function aller() {
  const moi = ++tour, [page = '', ...reste] = location.hash.slice(1).split('?')[0].split('/').filter(Boolean).map(decodeURIComponent), m = await api.moi(); if (moi !== tour) return;
  $('#menu').hidden = !m?.formateur; if (!m?.formateur) return bienvenue(m);
  $$('#menu a').forEach((a) => { const h = a.getAttribute('href').slice(2); h === page || (page === 'cours' && !h) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (page !== 'cours') { if (C) { clearTimeout(minuteur); if ($('#etat-garde')?.textContent !== 'Enregistré') await api.enregistrer(C).catch(() => {}); } if (!enCours) C = null; }
  try { await (PAGES[page] || PAGES[''])(reste, m); } catch (e) { vue.innerHTML = `<div class="cadre page"><div class="vitre premier"><h2>Ça a coincé.</h2><p>${esc(e.message)}</p><p class="actions"><a class="btn" href="#/">Mes cours</a></p></div></div>`; if (!e.code) console.error(e); }
}
addEventListener('hashchange', async () => { await aller(); scrollTo({ top: 0, behavior: 'instant' }); });
if (new URLSearchParams(location.search).has('exemple') && DEMO) await api.remplir();
await aller();
