import { api, DEMO } from '../js/api.js';
import { RUBRIQUES, ORDRE, NIVEAUX, LANGUES, abo, chrono, environ, lecons, duree, prochaine, s, nb } from '../js/regles.js';
import { $, $$, esc, ic, carte, teinte, initiale, quand, leJour, poserLogos, connexion, proposerAbo, tarifs, confirmer, fenetre, dire, barreDemo, calme, RACINE } from '../js/ui.js';
import { ouvrirLecteur, fermerLecteur } from './lecteur.js';

const vue = $('#vue'); poserLogos(); barreDemo('apprendre');
const titre = (t) => { document.title = `${t} | Batima`; };
$$('#onglets a').forEach((a, i) => a.insertAdjacentHTML('afterbegin', ic(['maison', 'loupe', 'livre', 'profil'][i])));

/* en-tête */
async function compte() {
  const m = await api.moi();
  $('#fin').innerHTML = m ? `${m.abonne ? '' : '<a class="btn petit" href="#/abonnement">S’abonner</a>'}<a class="bonhomme" href="#/moi" aria-label="Mon compte">${esc(initiale(m.prenom))}</a>` : '<button class="lien" type="button" data-entrer>Se connecter</button><a class="btn petit" href="#/abonnement">S’abonner</a>';
  return m;
}
addEventListener('batima:compte', () => { compte(); if (!location.hash.startsWith('#/abonnement')) aller(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-entrer]')) connexion(); });
let frappe; $('#q').addEventListener('input', () => { clearTimeout(frappe); frappe = setTimeout(() => { const v = $('#q').value.trim(); if (v || location.hash.startsWith('#/recherche')) chercher({ q: v }, true); }, 220); });
$('#recherche').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(frappe); chercher({ q: $('#q').value.trim() }); $('#q').blur(); });
function chercher(plus, remplace) {
  const p = new URLSearchParams(location.hash.startsWith('#/recherche') ? location.hash.split('?')[1] : ''); for (const [k, v] of Object.entries(plus)) v ? p.set(k, v) : p.delete(k);
  const h = `#/recherche${p.size ? `?${p}` : ''}`; if (h === location.hash) return aller(); if (remplace && location.hash.startsWith('#/recherche')) { history.replaceState(null, '', h); aller(); } else location.hash = h;
}

/* où en est-on dans un cours */
const part = (c, p) => { const n = c.lecons?.length ?? c.lecons; return n ? Object.values(p || {}).filter((x) => x.fini).length / n : 0; };
const derniere = (p) => Math.max(0, ...Object.values(p || {}).map((x) => x.maj || 0));
const rangee = (t, l, plus = '') => l.length ? `<section class="rangee cadre"><div class="rangee-titre"><h2>${t}</h2>${plus}</div><div class="cours-grille">${l.join('')}</div></section>` : '';

const PAGES = {
  async ''() {
    titre('Tous les cours'); const [cat, pro, m] = await Promise.all([api.catalogue(), api.progres(), api.moi()]);
    const cours = cat.filter((c) => pro[c.id] && part(c, pro[c.id]) < 1).sort((a, b) => derniere(pro[b.id]) - derniere(pro[a.id]));
    const neufs = cat.filter((c) => !c.exemple), une = cours[0] || cat.find((c) => c.boucle);
    if (!une) { vue.innerHTML = '<section class="cadre etroit"><h1>Les premiers cours arrivent.</h1><p>Des gens de métier sont en train de tourner leurs vidéos. Tu en connais un, ou c’est toi ?</p><p class="actions"><a class="btn" href="../enseigner/">Devenir formateur</a></p></section>'; return; }
    const n = Object.fromEntries(ORDRE.map((k) => [k, cat.filter((c) => c.cat === k).length]));
    vue.innerHTML = `
    <section class="une" style="${teinte(une.cat)}"><div class="cadre"><div><p class="une-quoi">${cours[0] ? `Content de te revoir${m ? `, ${esc(m.prenom)}` : ''}` : 'À regarder ce soir'}</p><h1>${esc(une.titre)}</h1><p>${esc(une.accroche)}</p><p class="actions"><a class="btn" href="${cours[0] ? `#/lire/${une.slug}` : `#/lire/${une.slug}/${une.gratuit}`}">${ic('lire')}${cours[0] ? 'Reprendre' : 'Regarder la première leçon'}</a><a class="lien" href="#/cours/${une.slug}">Voir le cours</a></p></div>
    <a class="une-video" href="#/cours/${une.slug}" tabindex="-1" aria-hidden="true">${une.boucle && !calme ? `<video autoplay muted loop playsinline poster="${esc(une.image)}" src="${esc(une.boucle)}"></video>` : `<img src="${esc(une.image)}" alt="">`}</a></div></section>
    <nav class="cadre cats" aria-label="Catégories"><div>${ORDRE.map((k) => `<a href="#/recherche?cat=${k}" style="${teinte(k)}"><i></i>${RUBRIQUES[k].nom}${n[k] ? `<small>${n[k]}</small>` : ''}</a>`).join('')}</div></nav>
    ${rangee('Continuer', cours.slice(0, 4).map((c) => carte(c, { avance: part(c, pro[c.id]), href: `#/lire/${c.slug}` })), '<a class="lien" href="#/mes-cours">Mes cours</a>')}
    ${rangee('Tout juste publiés', neufs.slice(0, 8).map((c) => carte(c)))}
    ${rangee(neufs.length || cours.length ? 'Tous les cours' : 'Les cours', cat.filter((c) => c.exemple).map((c) => carte(c)))}
    <section class="cadre"><div class="note-exemple"><p><strong>Ces dix cours sont des exemples.</strong> Ce sont de vraies vidéos, filmées par de vraies personnes et publiées sous licence libre. Leurs auteurs ne travaillent pas avec Batima : leurs cours laisseront la place aux premiers formateurs. <a class="lien" href="../legal/#videos">Auteurs et licences</a></p><a class="btn" href="../enseigner/">Donner un cours</a></div></section>`;
  },

  async recherche(_, p) {
    const q = p.get('q') || '', k = p.get('cat') || '', niv = p.get('niveau') || '', lan = p.get('langue') || ''; titre(q || RUBRIQUES[k]?.nom || 'Chercher un cours'); if (document.activeElement !== $('#q')) $('#q').value = q;
    const plat = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), mots = plat(q).split(/\s+/).filter(Boolean), cat = await api.catalogue();
    const l = cat.filter((c) => { const t = plat(`${c.titre} ${c.accroche} ${c.description} ${c.formateur.nom} ${RUBRIQUES[c.cat].nom} ${RUBRIQUES[c.cat].ex} ${c.acquis.join(' ')}`); return (!k || c.cat === k) && (!niv || c.niveau === niv) && (!lan || c.langue === lan) && mots.every((x) => t.includes(x.length > 4 ? x.replace(/(er|es|s|x)$/, '') : x)); });
    const langues = [...new Set(cat.map((c) => c.langue))], bt = (cle, v, t) => `<button class="puce" type="button" data-f="${cle}" data-v="${v}" aria-pressed="${(p.get(cle) || '') === v}">${t}</button>`;
    vue.innerHTML = `<section class="cadre chercher"><h1>${k ? RUBRIQUES[k].nom : q ? `« ${esc(q)} »` : 'Tous les cours'}</h1>
    <div class="filtres"><div class="puces" role="group" aria-label="Catégorie">${bt('cat', '', 'Toutes')}${ORDRE.map((x) => bt('cat', x, RUBRIQUES[x].nom)).join('')}</div><div class="puces" role="group" aria-label="Niveau et langue">${bt('niveau', '', 'Tous niveaux')}${Object.entries(NIVEAUX).map(([a, b]) => bt('niveau', a, b)).join('')}<span class="sep"></span>${bt('langue', '', 'Toutes langues')}${langues.map((x) => bt('langue', x, LANGUES[x])).join('')}</div></div>
    <p class="compte" role="status">${l.length ? s(l.length, 'cours', 'cours') : ''}</p>
    ${l.length ? `<div class="cours-grille">${l.map((c) => carte(c)).join('')}</div>` : `<div class="vide" style="${teinte(k || 'energie')}"><h2>${k && !q ? 'Personne n’enseigne encore ici.' : 'Aucun cours ne correspond.'}</h2><p>${k && !q ? `Tu connais quelqu’un de bon dans ce domaine (${RUBRIQUES[k].ex.toLowerCase()}) ? C’est peut-être toi.` : 'Essaie un mot plus court, ou enlève un filtre.'}</p><p class="actions">${k && !q ? '<a class="btn" href="../enseigner/">Donner le premier cours</a>' : ''}<a class="lien" href="#/recherche">Voir tous les cours</a></p></div>`}</section>`;
    $$('[data-f]', vue).forEach((b) => { b.onclick = () => chercher({ [b.dataset.f]: b.dataset.v }); });
  },

  async cours([x]) {
    const [c, pro, m, fav, cat] = await Promise.all([api.cours(x), api.progres(), api.moi(), api.favoris(), api.catalogue()]); titre(c.titre);
    const l = lecons(c), p = pro[c.id] || {}, libre = l.find((y) => y.gratuit) || l[0], commence = Object.keys(p).length > 0, ouvert = m?.abonne || c.mien, moy = c.avis.length ? c.avis.reduce((a, y) => a + y.note, 0) / c.avis.length : 0;
    const bouton = commence ? `<a class="btn" href="#/lire/${c.slug}">${ic('lire')}Reprendre</a>` : ouvert ? `<a class="btn" href="#/lire/${c.slug}/${l[0]?.id}">${ic('lire')}Commencer</a>` : `<a class="btn" href="#/lire/${c.slug}/${libre?.id}">${ic('lire')}Regarder la leçon gratuite</a>`;
    const meme = cat.filter((y) => y.id !== c.id && y.cat === c.cat), autres = [...meme, ...cat.filter((y) => y.id !== c.id && y.cat !== c.cat)].slice(0, 4); let num = 0;
    vue.innerHTML = `<article class="fiche" style="${teinte(c.cat)}">
    <header class="fiche-haut"><div class="cadre"><div class="fiche-texte"><a class="retour" href="#/recherche?cat=${c.cat}">${RUBRIQUES[c.cat].nom}</a><h1>${esc(c.titre)}</h1><p class="accroche">${esc(c.accroche)}</p>
      <p class="fiche-par"><span class="bonhomme" style="--c:#fff;--e:#0d0d12">${c.formateur.photo ? `<img src="${esc(c.formateur.photo)}" alt="">` : esc(initiale(c.formateur.nom))}</span><span><strong>${esc(c.formateur.nom)}</strong><br>${esc(c.formateur.metier)}</span></p>
      <p class="actions">${bouton}${ouvert ? '' : '<button class="btn blanc" type="button" data-abo>Tout ouvrir</button>'}</p></div>
      <div class="fiche-ecran"><a class="fiche-video" href="#/lire/${c.slug}/${libre?.id}" aria-label="Regarder un extrait">${c.boucle && !calme ? `<video autoplay muted loop playsinline poster="${esc(c.image)}" src="${esc(c.boucle)}"></video>` : `<img src="${esc(c.image)}" alt="">`}<span class="jouer">${ic('lire')}Leçon gratuite, ${environ(libre?.duree)}</span></a><button class="rond" type="button" data-fav aria-pressed="${fav.includes(c.id)}" aria-label="Garder pour plus tard">${ic('coeur')}</button></div></div></header>
    <dl class="cadre faits">${[['Leçons', nb(l.length)], ['Durée', environ(duree(c))], ['Niveau', NIVEAUX[c.niveau]], ['Langue', `${LANGUES[c.langue]}${c.exemple ? ', sous-titres français' : ''}`], ['À la fin', 'Attestation à ton nom']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    <div class="cadre fiche-corps"><div>
      <section><h2>Ce que tu sauras faire</h2><ul class="acquis">${c.acquis.filter(Boolean).map((y) => `<li>${ic('coche')}${esc(y)}</li>`).join('')}</ul></section>
      <section><h2>Le programme</h2>${c.sections.map((g, i) => `<details class="chapitre" ${i < 3 ? 'open' : ''}><summary><span>${esc(g.titre)}</span><small>${s(g.lecons.length, 'leçon')}, ${environ(g.lecons.reduce((a, y) => a + y.duree, 0))}</small></summary><ol>${g.lecons.map((y) => { num++; const o = ouvert || y.gratuit; return `<li><a href="#/lire/${c.slug}/${y.id}" ${p[y.id]?.fini ? 'data-fini' : ''}><b>${p[y.id]?.fini ? ic('coche') : num}</b><span>${esc(y.titre)}</span>${y.gratuit && !ouvert ? '<em>Gratuite</em>' : o ? '' : ic('cadenas')}<small>${chrono(y.duree)}</small></a></li>`; }).join('')}</ol></details>`).join('')}</section>
      <section><h2>Présentation</h2><p class="long">${esc(c.description).replace(/\n/g, '<br>')}</p>${c.pourqui ? `<p class="long"><strong>${esc(c.pourqui)}</strong></p>` : ''}</section>
      ${c.credit ? `<section class="credit"><h2>D’où viennent ces vidéos</h2><p>De ${esc(c.credit.auteur)}, sous licence <a href="${esc(c.credit.licence.url)}" target="_blank" rel="noopener">${c.credit.licence.nom}</a> : ${c.credit.videos.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', ')}. Extraits découpés et sous-titrés en français pour cet exemple, sous la même licence. L’auteur n’enseigne pas sur Batima.</p></section>` : ''}
      <section id="avis"><h2>Avis</h2>${c.avis.length ? `<p class="moyenne"><b>${moy.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</b> sur 5, ${s(c.avis.length, 'avis', 'avis')}</p>${c.avis.map((a) => `<figure class="avis"><figcaption><strong>${esc(a.de)}</strong> ${etoiles(a.note)}</figcaption>${a.texte ? `<p>${esc(a.texte)}</p>` : ''}</figure>`).join('')}` : '<p class="long">Aucun avis pour l’instant. Ici, seuls ceux qui ont regardé au moins la moitié du cours peuvent en donner un.</p>'}${part({ lecons: l }, p) >= .5 && !c.avis.some((a) => a.de === m?.prenom) ? '<button class="btn clair" type="button" data-avis>Donner mon avis</button>' : ''}</section>
    </div><aside><section><h2>Prépare</h2><ul class="prepare">${c.prerequis.filter(Boolean).map((y) => `<li>${esc(y)}</li>`).join('') || '<li>Rien de spécial</li>'}</ul></section>${c.formateur.bio ? `<section><h2>Le formateur</h2><p>${esc(c.formateur.bio)}</p></section>` : ''}</aside></div>
    ${rangee(meme.length ? 'Dans le même esprit' : 'À regarder aussi', autres.map((y) => carte(y)))}
    <div class="colle" hidden><strong>${esc(c.titre)}</strong>${bouton}</div></article>`;
    const colle = $('.colle', vue); new IntersectionObserver(([e]) => { colle.hidden = e.isIntersecting; }).observe($('.fiche-texte .actions', vue));
    $('[data-abo]', vue)?.addEventListener('click', async () => { if (await proposerAbo('Un abonnement, tous les cours')) aller(); });
    $('[data-fav]', vue).onclick = async (e) => { const o = await api.favori(c.id); e.currentTarget?.setAttribute('aria-pressed', o); $('[data-fav]', vue).setAttribute('aria-pressed', o); dire(o ? 'Gardé dans Mes cours' : 'Retiré de tes cours gardés'); };
    $('[data-avis]', vue)?.addEventListener('click', async () => { const o = await fenetre(`<h2>Ton avis sur ce cours</h2><form class="champ"><fieldset class="notes-etoiles"><legend class="vh">Note sur cinq</legend>${[1, 2, 3, 4, 5].map((n) => `<label><input class="vh" type="radio" name="n" value="${n}" required><span>${n}</span></label>`).join('')}</fieldset><label class="champ"><span>Qu’est-ce que tu as réussi à faire ?</span><textarea name="t" maxlength="600"></textarea></label><button class="btn">Publier</button></form>`, (d, fin) => { $('form', d).onsubmit = async (e) => { e.preventDefault(); if (!await connexion()) return; await api.donnerAvis(c.id, +e.target.n.value, e.target.t.value.trim()); fin(true); }; }); if (o) aller(); });
  },

  async 'mes-cours'() {
    titre('Mes cours'); const [m, cat, pro, sem, notes, fav, qs] = await Promise.all([api.moi(), api.catalogue(), api.progres(), api.semaine(), api.notes(), api.favoris(), api.questions().then((l) => l.filter((q) => !q.recue))]);
    const suivis = cat.filter((c) => pro[c.id]).sort((a, b) => derniere(pro[b.id]) - derniere(pro[a.id])), cours = suivis.filter((c) => part(c, pro[c.id]) < 1), finis = suivis.filter((c) => part(c, pro[c.id]) >= 1), gardes = cat.filter((c) => fav.includes(c.id));
    if (!suivis.length && !gardes.length) { vue.innerHTML = `<section class="tableau ambiance" ${ambiance(['energie', 'mecanique', 'cuisine'])}><div class="cadre"><div class="vitre accueil-vide"><h1>Tes cours apparaîtront ici.</h1><p>Ouvre un cours, regarde une leçon : Batima retient la seconde où tu t’arrêtes, tes notes et tes questions.</p><p class="actions"><a class="btn" href="#/">Choisir un cours</a>${DEMO ? '<button class="lien" type="button" data-remplir>Voir avec un compte d’exemple</button>' : ''}</p></div></div></section>`; brancherExemple(); return; }
    const p = cours[0] && await api.cours(cours[0].slug), pp = p && pro[p.id], suite = p && prochaine(p, pp), max = Math.max(...sem.map((x) => x.secondes), 600), tot = sem.reduce((a, x) => a + x.secondes, 0);
    vue.innerHTML = `<section class="tableau ambiance" ${ambiance(suivis.map((c) => c.cat))}><div class="cadre"><div class="tableau-titre"><h1>${m ? `Salut ${esc(m.prenom)}.` : 'Mes cours'}</h1>${m?.exemple ? '<p>Compte d’exemple : cette progression est inventée.</p>' : ''}</div>
    <div class="grille-t">
      ${p ? `<a class="vitre reprendre" style="${teinte(p.cat)}" href="#/lire/${p.slug}/${suite.id}"><span class="reprendre-image"><img src="${esc(suite.video && p.exemple ? `${RACINE}videos/${suite.video}.webp` : suite.poster || p.image)}" alt=""><span class="jouer">${ic('lire')}${pp[suite.id]?.position ? `Reprendre à ${chrono(pp[suite.id].position)}` : 'Leçon suivante'}</span></span><span class="reprendre-texte"><small>${esc(p.titre)}</small><strong>${esc(suite.titre)}</strong>${echelle(p, pp)}</span></a>` : `<div class="vitre reprendre-rien"><h2>Tout est vu.</h2><a class="btn" href="#/">Choisir un autre cours</a></div>`}
      <section class="vitre semaine"><h2>Cette semaine</h2><p class="gros">${environ(tot)}</p><ol>${sem.map((x) => `<li title="${environ(x.secondes)}"><i style="height:${x.secondes ? Math.max(6, x.secondes / max * 100) : 0}%"></i><span>${leJour(`${x.jour}T12:00`, { weekday: 'narrow' })}<span class="vh"> : ${environ(x.secondes)}</span></span></li>`).join('')}</ol></section>
      <section class="vitre carnet"><h2>Mes notes</h2>${notes.length ? `<ul>${notes.slice(0, 4).map((n) => { const c = cat.find((y) => y.id === n.cours); return c ? `<li style="${teinte(c.cat)}"><a href="#/lire/${c.slug}/${n.lecon}?t=${Math.floor(n.t)}"><b>${chrono(n.t)}</b><span>${esc(n.texte)}<small>${esc(c.titre)}</small></span></a></li>` : ''; }).join('')}</ul>` : '<p>Pendant une vidéo, appuie sur « Noter » : ta note garde la seconde exacte.</p>'}</section>
      <section class="vitre suivis"><h2>En cours</h2>${cours.length ? `<ul>${cours.map((c) => `<li style="${teinte(c.cat)}"><a href="#/cours/${c.slug}"><img src="${esc(c.image)}" alt="" width="128" height="72" loading="lazy"><span><strong>${esc(c.titre)}</strong><small>${s(Object.values(pro[c.id]).filter((x) => x.fini).length, 'leçon vue', 'leçons vues')} sur ${c.lecons}</small><i class="fil"><b style="width:${part(c, pro[c.id]) * 100}%"></b></i></span></a></li>`).join('')}</ul>` : '<p>Aucun cours commencé.</p>'}</section>
      <section class="vitre finis"><h2>Terminés</h2>${finis.length ? `<ul>${finis.map((c) => `<li style="${teinte(c.cat)}"><strong>${esc(c.titre)}</strong><a class="lien" href="#/attestation/${c.slug}">Mon attestation</a></li>`).join('')}</ul>` : '<p>Regarde toutes les leçons d’un cours pour obtenir ton attestation.</p>'}${qs.length ? `<h2 class="q">Mes questions</h2><ul>${qs.slice(0, 3).map((q) => `<li><strong>${esc(q.texte)}</strong><small>${q.reponse ? `Réponse : ${esc(q.reponse)}` : 'En attente de réponse'}</small></li>`).join('')}</ul>` : ''}</section>
    </div></div></section>${rangee('Gardés pour plus tard', gardes.map((c) => carte(c)))}`;
  },

  async moi() {
    const m = await api.moi(); titre('Mon compte');
    if (!m) { vue.innerHTML = `<section class="cadre etroit"><h1>Ton compte</h1><p>Un compte garde tes cours, tes notes et ton abonnement.</p><p class="actions"><button class="btn" type="button" data-entrer>Se connecter</button></p></section>`; return; }
    const a = m.abo && abo(m.abo.id);
    vue.innerHTML = `<section class="cadre etroit"><h1>${esc(m.prenom)}</h1>
    <section class="bloc"><h2>Mon abonnement</h2>${m.abonne ? `<p>${a.nom}, valable jusqu’au <strong>${leJour(m.abo.fin)}</strong>. Il s’arrête tout seul ce jour-là.</p><p class="actions"><a class="btn clair" href="#/abonnement">Prolonger</a>${Date.now() - m.abo.depuis < 7 * 864e5 ? '<button class="lien" type="button" data-rendre>Me faire rembourser</button>' : ''}</p>` : '<p>Tu peux regarder la leçon gratuite de chaque cours.</p><p class="actions"><a class="btn" href="#/abonnement">M’abonner</a></p>'}</section>
    <section class="bloc"><h2>Enseigner</h2><p>${m.formateur ? 'Ton espace formateur est ouvert.' : 'Tu sais faire quelque chose que d’autres veulent apprendre ?'}</p><p class="actions"><a class="btn clair" href="../studio/">${m.formateur ? 'Ouvrir mon espace formateur' : 'Donner un cours'}</a></p></section>
    <section class="bloc"><h2>Mon profil</h2><form class="champ" id="profil"><label class="champ"><span>Prénom, sur tes attestations</span><input name="p" value="${esc(m.prenom)}" maxlength="40" required></label><button class="btn clair petit">Enregistrer</button></form></section>
    <section class="bloc"><h2>Mes données</h2><p>${DEMO ? 'Tout est gardé dans ce navigateur, y compris les vidéos que tu as envoyées.' : 'Tu peux tout récupérer ou tout effacer quand tu veux.'}</p><p class="actions"><button class="lien" type="button" data-exporter>Récupérer mes données</button><button class="lien" type="button" data-effacer>Tout effacer</button><button class="lien" type="button" data-sortir>Me déconnecter</button></p></section></section>`;
    $('#profil').onsubmit = async (e) => { e.preventDefault(); await api.profil({ prenom: e.target.p.value }); dire('Enregistré'); compte(); };
    $('[data-rendre]')?.addEventListener('click', async () => { if (await confirmer('Te rembourser ?', 'Ton abonnement s’arrête tout de suite et tu récupères tout ce que tu as payé.', 'Oui, rembourser')) { const r = await api.rendre(); dire(r?.message || 'Remboursement demandé'); compte(); aller(); } });
    $('[data-sortir]').onclick = async () => { await api.sortir(); compte(); location.hash = '#/'; };
    $('[data-exporter]').onclick = async () => { const u = URL.createObjectURL(new Blob([JSON.stringify(await api.exporter(), null, 2)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: u, download: 'mes-donnees-batima.json' }).click(); };
    $('[data-effacer]').onclick = async () => { if (await confirmer('Tout effacer ?', 'Tes notes, ta progression, tes cours et tes vidéos disparaissent. On ne peut pas revenir en arrière.', 'Tout effacer')) { await api.toutEffacer(); compte(); location.hash = '#/'; dire('Tout est effacé'); } };
  },

  async abonnement() {
    const m = await api.moi(); titre('L’abonnement');
    vue.innerHTML = `<section class="cadre abonnement"><div><h1>Un abonnement. Tous les cours.</h1><ul class="acquis">${['Toutes les leçons de toutes les catégories', 'Tes questions, à la seconde exacte de la vidéo', 'Tes notes et ta progression sur tous tes appareils', 'Une attestation à la fin de chaque cours', 'La moitié du prix net va aux formateurs que tu regardes'].map((x) => `<li>${ic('coche')}${x}</li>`).join('')}</ul>${m?.abonne ? `<p class="long">Ton abonnement court jusqu’au ${leJour(m.abo.fin)}. Une nouvelle durée s’ajoute à la suite.</p>` : ''}</div><div data-tarifs></div></section>`;
    tarifs($('[data-tarifs]'), { bouton: m?.abonne ? 'Prolonger' : 'M’abonner' }); $('[data-tarifs]').addEventListener('paye', () => { location.hash = '#/mes-cours'; });
  },

  async attestation([x]) {
    const [c, pro, m] = await Promise.all([api.cours(x), api.progres(), api.moi()]), p = pro[c.id] || {}, l = lecons(c), fini = l.every((y) => p[y.id]?.fini); titre('Attestation');
    vue.innerHTML = fini ? `<section class="cadre"><div class="attestation" style="${teinte(c.cat)}"><span class="tranche"><b>${RUBRIQUES[c.cat].nom}</b></span><div><p class="logo" aria-hidden="true"><span data-logo></span>batima</p><p>${esc(m?.prenom || 'Toi')} a suivi en entier</p><h1>${esc(c.titre)}</h1><p>${s(l.length, 'leçon')}, ${environ(duree(c))} de vidéo, par ${esc(c.formateur.nom)}.<br>Terminé le ${leJour(Math.max(...l.map((y) => p[y.id].fini)))}.</p><small>Cette attestation dit que le cours a été suivi. Ce n’est pas un diplôme.${c.exemple ? ' Cours d’exemple.' : ''}</small></div></div><p class="actions non-imprime"><button class="btn" type="button" onclick="print()">Imprimer ou garder en PDF</button><a class="lien" href="#/mes-cours">Mes cours</a></p></section>` : `<section class="cadre etroit"><h1>Pas encore.</h1><p>Il te reste ${s(l.filter((y) => !p[y.id]?.fini).length, 'leçon')} à regarder pour obtenir ton attestation.</p><p class="actions"><a class="btn" href="#/lire/${c.slug}">Continuer</a></p></section>`; poserLogos();
  },

  async lire([x, lid], q) { await ouvrirLecteur(vue, { slug: x, lecon: lid, t: +q.get('t') || null, titre }); },
};
const etoiles = (n) => `<span class="etoiles" role="img" aria-label="${n} sur 5">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
/* l'échelle du cours : une barre par leçon, longue comme la leçon */
const echelle = (c, p) => `<span class="echelle">${lecons(c).map((y) => `<i style="flex:${y.duree || 1}"><b style="width:${p[y.id]?.fini ? 100 : Math.min(100, (p[y.id]?.position || 0) / (y.duree || 1) * 100)}%"></b></i>`).join('')}</span>`;
const ambiance = (cats) => { const u = [...new Set([...cats, 'energie', 'mecanique', 'cuisine'])].slice(0, 3).map((k) => RUBRIQUES[k].c); return `style="--a1:${u[0]};--a2:${u[1]};--a3:${u[2]}"`; };
const brancherExemple = () => $('[data-remplir]')?.addEventListener('click', async () => { await api.remplir(); compte(); aller(); });

let tour = 0;
async function aller() {
  const [ch, q] = (location.hash.slice(1) || '/').split('?'), [page = '', ...reste] = ch.split('/').filter(Boolean).map(decodeURIComponent), moi = ++tour, f = PAGES[page] || PAGES[''];
  if (page !== 'lire') fermerLecteur();
  document.body.dataset.page = page || 'accueil';
  $$('#entete nav a,#onglets a').forEach((a) => { const h = a.getAttribute('href').slice(2); a.toggleAttribute('aria-current', h === page); if (h === page) a.setAttribute('aria-current', 'page'); });
  try { await f(reste, new URLSearchParams(q)); } catch (e) { if (moi !== tour) return; vue.innerHTML = `<section class="cadre etroit"><h1>${e.code === 'absent' ? 'Ce cours n’est plus là.' : 'Quelque chose a coincé.'}</h1><p>${esc(e.message)}</p><p class="actions"><a class="btn" href="#/">Voir les cours</a></p></section>`; if (!e.code) console.error(e); }
}
let avant = location.hash;
addEventListener('hashchange', async () => { const meme = avant.split('?')[0] === location.hash.split('?')[0]; avant = location.hash; await aller(); if (!meme) { scrollTo({ top: 0, behavior: 'instant' }); vue.focus({ preventScroll: true }); } });
await compte(); await aller();
if (new URLSearchParams(location.search).has('exemple') && DEMO) { await api.remplir(); compte(); aller(); }
/* retour de la banque : sa confirmation met parfois quelques secondes à arriver */
if (!DEMO && (await api.moi().catch(() => null))?.attente) (async () => {
  dire('On attend la confirmation de ta banque…');
  for (let i = 0; i < 40; i++) { await new Promise((ok) => setTimeout(ok, 3000)); const m = await api.moi().catch(() => null); if (m?.abonne) { dire('Tu es abonné. Tous les cours sont ouverts.'); await compte(); aller(); return; } if (m && !m.attente) return; }
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
