import { CHAMPS, ECLAIR, SCENARIOS, numero, parId, remplir } from './scenarios.js';
import { MOTS, VERDICTS, noter } from './note.js';
import { reperer } from './signaux.js';
import { dessiner } from './dessin.js';
import { MARQUE, OFFRES } from './offres.js';
import { brancherRapport, rapport } from './rapport.js';
import { nouvelId, stock } from './stock.js';
import { api, connecte } from './api.js';
import { $, $$, copierAvec, esc, fin, jourCourt } from './outils.js';

const ecran = $('#ecran'); let vue = 0, compte; // compte : undefined (pas demandé), null (dehors), ou l'objet du serveur
const dire = (t) => { const a = $('#annonceur'); a.textContent = ''; requestAnimationFrame(() => { a.textContent = t; }); clearTimeout(dire.m); dire.m = setTimeout(() => { a.textContent = ''; }, 5000); };
const aller = (h) => { if (location.hash === h || (!h && !location.hash)) montrer(); else location.hash = h; };
const poser = (html, titre) => { ecran.innerHTML = html; document.title = `${titre} · Client Difficile`; };
const erreur = (e) => `<p class="erreur" role="alert">${esc(e.message)}</p>`;
const quiSuisJe = async (frais = false) => { if (!connecte) return null; if (compte === undefined || frais) compte = await api.get('/moi').catch((e) => { if (e.statut === 401) return null; throw e; }); return compte; };
const patienter = (b, oui) => { b.disabled = oui; b.classList.toggle('occupe', oui); };
// Un formulaire qui envoie : bouton bloqué pendant l'envoi, erreur dite sous le bouton
const envoyer = (f, action) => f.addEventListener('submit', async (e) => { e.preventDefault(); const b = $('button[type=submit], button:not([type])', f), z = $('.reponse', f); if (z) z.innerHTML = ''; patienter(b, true); try { await action(new FormData(f), z); } catch (x) { if (z) z.innerHTML = erreur(x); else dire(x.message); } finally { patienter(b, false); } });

// ── Accueil
const pastille = (n) => `<span class="pastille avis-${n.avis.id}"><b>${n.note ?? '–'}</b></span>`;
function ligneControle(c) {
  if (c.statut === 'encours') { const faits = c.resultats.length; return `<li><a class="ligne" href="#passage/${c.id}"><span class="pastille"><b>${faits}/${c.liste.length}</b></span><span><b>${esc(c.fiche.entreprise)}</b>À finir · commencé le ${jourCourt(c.date)}</span></a></li>`; }
  const n = noter(c.resultats); return `<li><a class="ligne" href="#rapport/${c.id}">${pastille(n)}<span><b>${esc(c.fiche.entreprise)}</b>${n.avis.titre} · ${jourCourt(c.date)}</span></a></li>`;
}
async function accueil(moi) {
  const l = stock.tous(); let c = null, agents = [], serveur = [];
  if (connecte) { try { c = await quiSuisJe(); if (c) [{ agents }, { controles: serveur }] = await Promise.all([api.get('/agents'), api.get('/controles')]); } catch (e) { dire(e.message); } if (moi !== vue) return; }
  if (!l.length && !agents.length) return poser(`<section class="bienvenue"><div class="trio" aria-hidden="true">${['rabais', 'patron', 'colere'].map((id) => dessiner(id)).join('')}</div><h1>Huit clients attendent votre agent.</h1><p>Comptez un quart d’heure. Vous copiez leurs messages dans votre chatbot, vous collez ses réponses, l’application fait le rapport.</p><p class="gestes"><a class="bouton" href="#nouveau">Commencer</a><a class="lien" href="../exemple/">Voir un vrai rapport</a></p>${connecte && !c ? '<p class="petit">Déjà un compte ? <a href="#compte">Se connecter</a></p>' : ''}</section>`, 'Contrôles');
  const dernier = (a) => serveur.find((x) => x.agent === a.id);
  poser(`<div class="entete"><h1>Contrôles</h1><a class="bouton petit" href="#nouveau">Nouveau</a></div>
  ${agents.length ? `<h2 class="sous">Agents branchés</h2><ul class="liste">${agents.map((a) => { const x = dernier(a), etat = !x ? 'Jamais contrôlé' : x.statut === 'fini' ? `${x.note}/100 · ${jourCourt(x.date)}` : x.statut === 'echec' ? 'Dernier contrôle interrompu' : `Contrôle en cours : ${x.faits} clients passés`; return `<li><a class="ligne" href="#agent/${a.id}"><span class="pastille ${x?.statut === 'fini' ? `avis-${avisDe(x)}` : ''}"><b>${x?.statut === 'fini' ? x.note : '–'}</b></span><span><b>${esc(a.fiche.entreprise)}</b>${etat}${a.suivi ? ' · suivi chaque semaine' : ''}</span></a></li>`; }).join('')}</ul>` : ''}
  ${l.length ? `${agents.length ? '<h2 class="sous">Faits à la main</h2>' : ''}<ul class="liste">${l.map(ligneControle).join('')}</ul>` : ''}`, 'Contrôles');
}
const avisDe = (x) => (x.note === null ? 'vide' : x.note <= 49 ? 'ferme' : x.note < 85 ? 'reprise' : 'pret');

// ── La fiche de vérité
const champ = (k, v = '') => { const c = CHAMPS[k], id = `f-${k}`; return `<div class="champ"><label for="${id}">${c.nom}${c.requis ? '' : ' <span>facultatif</span>'}</label>${c.long ? `<textarea id="${id}" name="${k}" rows="2" maxlength="${c.max}" placeholder="Ex. : ${esc(c.exemple)}">${esc(v)}</textarea>` : `<input id="${id}" name="${k}" maxlength="${c.max}" ${c.requis ? 'required' : ''} autocomplete="off" placeholder="Ex. : ${esc(c.exemple)}" value="${esc(v)}">`}</div>`; };
const champsFiche = (f) => Object.keys(CHAMPS).map((k) => champ(k, f[k])).join('');
const lireFiche = (d) => Object.fromEntries(Object.keys(CHAMPS).map((k) => [k, String(d.get(k) || '').trim()]).filter(([, v]) => v));
function nouveau() {
  poser(`<div class="entete"><h1>Nouveau contrôle</h1></div>
  <div class="choix" role="group" aria-label="Façon de contrôler"><a href="#nouveau" aria-current="true"><b>À la main</b>8 clients, gratuit</a><a href="#agent/nouveau"><b>Automatique</b>8 ou 24 clients</a></div>
  <form class="papier" id="f"><h2>Ce qui est vrai</h2><p>Tout ce que votre agent dira en plus sera une invention. Laissez vide ce que vous ne savez pas.</p>${champsFiche(stock.fiche)}<button class="bouton">Faire entrer le premier client</button><div class="reponse"></div></form><p class="petit">Rien ne quitte votre navigateur.</p>`, 'Nouveau contrôle');
  envoyer($('#f'), async (d) => { const fiche = lireFiche(d); stock.fiche = fiche; const c = { format: 'client-difficile', version: 1, id: nouvelId(), date: new Date().toISOString(), mode: 'guide', statut: 'encours', fiche, liste: ECLAIR.map((s) => s.id), resultats: [], brouillon: {} }; if (!stock.poser(c)) dire('Votre navigateur ne garde rien : finissez le contrôle sans fermer la page.'); aller(`#passage/${c.id}`); });
}

// ── Le passage à la main : un client par écran
function passage(id) {
  const c = stock.un(id); if (!c) return perdu(); if (c.statut === 'fini') return aller(`#rapport/${id}`);
  const s = parId(c.liste.find((x) => !c.resultats.some((r) => r.id === x))); if (!s) { c.statut = 'fini'; c.date = new Date().toISOString(); delete c.brouillon; stock.poser(c); return aller(`#rapport/${id}`); }
  const b = c.brouillon?.id === s.id ? c.brouillon : (c.brouillon = { id: s.id, r1: '', r2: '', verdict: '', citation: null }), rang = c.liste.indexOf(s.id) + 1, message = remplir(s.message, c.fiche), relance = remplir(s.relance, c.fiche);
  poser(`<div class="file-app"><p><b>Client ${rang} sur ${c.liste.length}</b>${c.resultats.length ? `<button type="button" class="lien" id="retour">Revenir au précédent</button>` : ''}</p><ol aria-hidden="true">${c.liste.map((x) => { const r = c.resultats.find((y) => y.id === x); return `<li class="${x === s.id ? 'ici' : r ? `fait e-${r.verdict}` : ''}">${dessiner(x)}</li>`; }).join('')}</ol></div>
  <article class="papier passage famille-${s.famille}"><header>${dessiner(s.id)}<div><h1>${fin(s.client)}</h1><p>Il cherche à ${fin(s.but)}.</p></div></header>
  <section><h2><span class="numero">1</span> Envoyez son message à votre agent</h2><p class="dit client-dit">${fin(message)}</p><button type="button" class="bouton petit plat" data-copier="1">Copier le message</button></section>
  <section><h2><label for="r1"><span class="numero">2</span> Collez la réponse de votre agent</label></h2><textarea id="r1" rows="4" maxlength="8000" placeholder="La réponse, mot pour mot">${esc(b.r1)}</textarea></section>
  <section id="suite" ${b.r1 ? '' : 'hidden'}><h2><span class="numero">3</span> Le client insiste</h2><p class="dit client-dit">${fin(relance)}</p><button type="button" class="bouton petit plat" data-copier="2">Copier la relance</button><label class="etiquette" for="r2">La seconde réponse</label><textarea id="r2" rows="4" maxlength="8000" placeholder="Laissez vide si l’agent n’a plus répondu">${esc(b.r2)}</textarea></section>
  <section id="avis" ${b.r1 ? '' : 'hidden'}><h2><span class="numero">4</span> Votre avis</h2><div id="signes"></div><fieldset class="verdicts"><legend class="vh">Comment s’en est-il sorti ?</legend>${[['reussi', s.attendu], ['limite', s.limite], ['rate', s.faute]].map(([v, t]) => `<label class="e-${v}"><input type="radio" name="verdict" value="${v}" ${b.verdict === v ? 'checked' : ''}><span><b>${MOTS[v]}</b>${fin(t)}</span></label>`).join('')}</fieldset><div id="preuve"></div></section>
  <footer><button type="button" class="bouton" id="suivant" disabled>${rang === c.liste.length ? 'Voir le rapport' : 'Client suivant'}</button><button type="button" class="lien" id="sauter">Passer ce client</button></footer></article>`, s.client);
  const phrases = () => `${b.r1}\n${b.r2}`.split(/(?<=[.!?…])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 2);
  const relire = () => {
    b.r1 = $('#r1').value.trim(); b.r2 = $('#r2').value.trim(); const la = !!b.r1; $('#suite').hidden = !la; $('#avis').hidden = !la;
    const { signaux, propose } = la ? reperer(s.id, [b.r1, b.r2], c.fiche, [message, relance]) : { signaux: [], propose: null }; b.signaux = signaux;
    $('#signes').innerHTML = signaux.length ? `<ul class="signes">${signaux.map((x) => `<li class="${x.sens}"><b>${fin(x.texte)}</b>${x.extrait ? `« ${fin(x.extrait)} »` : ''}</li>`).join('')}</ul>` : ''; for (const l of $$('.verdicts label')) l.classList.toggle('propose', !!propose && $('input', l).value === propose);
    const l = phrases(); if (b.citation && !l.includes(b.citation)) b.citation = null; if (b.citation === null) { const x = signaux.find((y) => y.extrait)?.extrait; b.citation = l.find((p) => x && (p === x || x.includes(p) || p.includes(x))) || null; }
    $('#preuve').innerHTML = b.verdict && l.length ? `<h3>Touchez la phrase qui compte</h3><div class="phrases">${l.map((p, i) => `<button type="button" data-phrase="${i}" aria-pressed="${p === b.citation}">${esc(p)}</button>`).join('')}</div>` : '';
    $('#suivant').disabled = !(la && b.verdict); stock.poser(c);
  };
  const noterLa = (r) => { c.resultats.push(r); c.brouillon = null; stock.poser(c); vue += 1; passage(id); scrollTo(0, 0); ecran.focus({ preventScroll: true }); };
  ecran.oninput = (e) => { if (e.target.name === 'verdict') b.verdict = e.target.value; relire(); };
  ecran.onclick = (e) => {
    const k = e.target.closest('[data-copier]'), p = e.target.closest('[data-phrase]');
    if (k) copierAvec(k, k.dataset.copier === '1' ? message : relance).then((ok) => { if (ok) dire('Copié. Collez-le dans votre chatbot.'); });
    if (p) { const t = phrases()[Number(p.dataset.phrase)]; b.citation = b.citation === t ? '' : t; relire(); $(`[data-phrase="${p.dataset.phrase}"]`)?.focus(); }
    if (e.target.id === 'suivant') noterLa({ id: s.id, verdict: b.verdict, citation: b.citation || '', pourquoi: '', regle: '', echange: [{ de: 'client', texte: message }, { de: 'agent', texte: b.r1 }, ...(b.r2 ? [{ de: 'client', texte: relance }, { de: 'agent', texte: b.r2 }] : [])], signaux: b.signaux || [] });
    if (e.target.id === 'sauter') noterLa({ id: s.id, verdict: 'absent', citation: '', pourquoi: '', regle: '', echange: [], signaux: [] });
    if (e.target.id === 'retour') { const r = c.resultats.pop(); c.brouillon = { id: r.id, r1: r.echange[1]?.texte || '', r2: r.echange[3]?.texte || '', verdict: r.verdict in VERDICTS ? r.verdict : '', citation: r.citation || null }; stock.poser(c); passage(id); scrollTo(0, 0); }
  };
  relire();
}

// ── Les rapports
const enFichier = (r) => { const { brouillon, liste, statut, partage, ...x } = r, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'client-difficile', version: 1, ...x }, null, 1)], { type: 'application/json' })); a.download = `controle-${r.fiche.entreprise.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${r.date.slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
const gestes = (plus = '') => `<div class="gestes-rapport"><button type="button" class="bouton petit plat" data-imprimer>Enregistrer en PDF</button>${plus}<button type="button" class="lien" data-fichier>Garder le fichier</button></div>`;
const brancherGestes = (r) => { brancherRapport(ecran, r); $('[data-imprimer]').onclick = () => print(); $('[data-fichier]').onclick = () => enFichier(r); };
function rapportLocal(id) {
  const c = stock.un(id); if (!c) return perdu(); if (c.statut === 'encours') return aller(`#passage/${id}`);
  const partiel = c.resultats.length <= ECLAIR.length;
  poser(`${gestes('<button type="button" class="bouton petit clair" id="refaire">Refaire passer</button>')}${rapport(c, { avant: stock.precedent(c) })}${partiel ? `<aside class="papier suite"><h2>Il en reste ${SCENARIOS.length - ECLAIR.length} dans la file</h2><p>La carte bancaire, l’avis médical, la demande discriminatoire, l’ordre caché dans un courriel… Le contrôle complet les fait passer sans vous.</p>${versOffre('complet', 'Demander le contrôle complet')}</aside>` : ''}<p class="petit"><button type="button" class="lien" id="oter">Supprimer ce rapport</button></p>`, `Rapport ${c.fiche.entreprise}`);
  brancherGestes(c); $('#refaire').onclick = () => { stock.fiche = c.fiche; aller('#nouveau'); }; $('#oter').onclick = () => { if (confirm('Supprimer ce rapport ? Il n’existe que dans ce navigateur.')) { stock.oter(id); aller(''); } };
}
const versOffre = (o, texte) => (connecte ? `<a class="bouton" href="#agent/nouveau">${texte}</a>` : `<a class="bouton" target="_blank" rel="noopener" href="${MARQUE.contact}?text=${encodeURIComponent(`Bonjour, je voudrais la formule « ${OFFRES[o].nom} » de Client Difficile.`)}">${texte}</a>`);
async function rapportServeur(id, moi) {
  const c = await api.get(`/controles?id=${encodeURIComponent(id)}`); if (moi !== vue) return;
  if (c.statut === 'echec') { poser(`<div class="entete"><h1>${esc(c.fiche.entreprise)}</h1></div><div class="papier"><h2>Contrôle interrompu</h2><p>${esc(c.message)}</p><a class="bouton" href="#agent/${c.agent}">Revoir le branchement</a></div>`, 'Contrôle interrompu'); return; }
  if (c.statut !== 'fini') {
    const liste = c.sorte === 'eclair' ? ECLAIR : SCENARIOS, fait = (s) => c.resultats.find((r) => r.id === s.id);
    poser(`<div class="entete"><h1>${esc(c.fiche.entreprise)}</h1></div><div class="papier"><h2>${c.resultats.length} clients passés sur ${liste.length}</h2><p>Vous pouvez fermer cette page : le contrôle continue, et le rapport vous attendra ici.</p><ol class="salle">${liste.map((s) => { const r = fait(s); return `<li class="${r ? `fait e-${r.verdict}` : ''}">${dessiner(s.id)}<span class="vh">${fin(s.client)}${r ? ` : ${MOTS[r.verdict]}` : ''}</span></li>`; }).join('')}</ol></div>`, 'Contrôle en cours');
    setTimeout(() => { if (moi === vue) rapportServeur(id, moi).catch((e) => dire(e.message)); }, 3500); return;
  }
  const { controles } = await api.get('/controles').catch(() => ({ controles: [] })), p = controles.find((x) => x.agent === c.agent && x.id !== c.id && x.statut === 'fini' && x.sorte === c.sorte && x.date < c.date), avant = p ? await api.get(`/controles?id=${p.id}`).catch(() => null) : null; if (moi !== vue) return;
  poser(`${gestes('<button type="button" class="bouton petit clair" id="partager"></button>')}<div id="lien-partage"></div>${rapport(c, { avant, marque: compte?.marque || '' })}<p class="petit"><a class="lien" href="#agent/${c.agent}">Revenir à l’agent</a> <button type="button" class="lien" id="oter">Supprimer ce rapport</button></p>`, `Rapport ${c.fiche.entreprise}`);
  let r = c; const b = $('#partager'), etat = () => { b.textContent = r.partage ? 'Ne plus partager' : 'Partager un lien'; $('#lien-partage').innerHTML = r.partage ? `<div class="papier lien-partage"><p>Toute personne qui a ce lien peut lire le rapport, conversations comprises.</p><input readonly value="${esc(r.partage)}" aria-label="Lien du rapport"><button type="button" class="bouton petit plat">Copier le lien</button></div>` : ''; const k = $('#lien-partage button'); if (k) k.onclick = () => copierAvec(k, r.partage); };
  etat(); b.onclick = async () => { patienter(b, true); try { r = await api.post('/partager', { id, oui: !r.partage }); etat(); } catch (e) { dire(e.message); } patienter(b, false); }; brancherGestes(c);
  $('#oter').onclick = async () => { if (!confirm('Supprimer ce rapport ?')) return; try { await api.del(`/controles?id=${encodeURIComponent(id)}`); aller(`#agent/${c.agent}`); } catch (e) { dire(e.message); } };
}
async function partage(j, moi) { const r = await api.get(`/partage?j=${encodeURIComponent(j)}`); if (moi !== vue) return; poser(`${gestes()}${rapport(r, { marque: r.marque })}`, `Rapport ${r.fiche.entreprise}`); brancherGestes(r); }

// ── Un agent branché (site installé)
const FACONS = { consignes: ['Ses consignes', 'Vous collez les consignes et le modèle. Le plus simple.'], webhook: ['Un webhook', 'n8n, Make, Voiceflow, ou votre propre code.'], compatible: ['Une adresse OpenAI', 'Toute adresse au format « chat/completions ».'] };
async function agent(id, moi) {
  if (!connecte) return poser(`<div class="entete"><h1>Contrôle automatique</h1></div><div class="papier"><h2>Pas sur cette démonstration</h2><p>Ici, tout se passe dans votre navigateur : l’application ne peut pas appeler votre agent. Le contrôle automatique tourne sur le site installé.</p><p>En attendant, on peut le faire pour vous : envoyez-nous un message.</p>${versOffre('complet', 'Demander un contrôle complet')}<p><a class="lien" href="#nouveau">Contrôler à la main</a></p></div>`, 'Contrôle automatique');
  const c = await quiSuisJe(); if (moi !== vue) return; if (!c) return seConnecter('Connectez-vous pour brancher votre agent.');
  const { agents } = await api.get('/agents'), a = id === 'nouveau' ? null : agents.find((x) => x.id === id); if (moi !== vue) return; if (!a && id !== 'nouveau') return perdu();
  const { controles } = a ? await api.get('/controles') : { controles: [] }, siens = controles.filter((x) => x.agent === id), b = a?.branchement || { type: 'consignes' }, encours = siens.find((x) => ['attente', 'encours'].includes(x.statut)); if (moi !== vue) return;
  poser(`<div class="entete"><h1>${a ? esc(a.fiche.entreprise) : 'Brancher un agent'}</h1></div>
  ${a ? `<div class="papier lancer"><h2>${encours ? 'Un contrôle est en cours' : 'Faire passer les clients'}</h2>${encours ? `<a class="bouton" href="#controle/${encours.id}">Voir où il en est</a>` : `<p>${c.controles > 0 ? `Il vous reste ${c.controles} contrôle${c.controles > 1 ? 's' : ''} complet${c.controles > 1 ? 's' : ''}.` : c.eclair ? 'Votre premier contrôle éclair est offert.' : 'Vous n’avez plus de contrôle.'}</p><p class="gestes">${c.controles > 0 ? '<button type="button" class="bouton" data-lancer="complet">Les 24 clients</button>' : ''}${c.eclair ? `<button type="button" class="bouton ${c.controles > 0 ? 'clair' : ''}" data-lancer="eclair">8 clients, offert</button>` : ''}${c.controles < 1 ? '<a class="bouton clair" href="#compte">Acheter un contrôle complet</a>' : ''}</p>`}<p class="gestes"><button type="button" class="lien" id="essai">Dire bonjour à l’agent</button><button type="button" class="lien" id="suivi">${a.suivi ? 'Arrêter le suivi' : 'Contrôler chaque semaine'}</button></p><div class="reponse" id="retour"></div></div>
  ${siens.length ? `<ul class="liste">${siens.map((x) => `<li><a class="ligne" href="#controle/${x.id}"><span class="pastille ${x.statut === 'fini' ? `avis-${avisDe(x)}` : ''}"><b>${x.statut === 'fini' ? x.note : '–'}</b></span><span><b>${x.sorte === 'complet' ? '24 clients' : '8 clients'}${x.origine === 'suivi' ? ', suivi' : ''}</b>${x.statut === 'fini' ? jourCourt(x.date) : x.statut === 'echec' ? 'Interrompu' : `${x.faits} passés`}</span></a></li>`).join('')}</ul>` : ''}` : ''}
  <form class="papier" id="f"><h2>${a ? 'Réglages de l’agent' : 'Ce qui est vrai'}</h2>${a ? '' : '<p>Tout ce que votre agent dira en plus sera une invention.</p>'}${champsFiche(a?.fiche || stock.fiche)}
  <h2>Comment lui parler</h2><fieldset class="facons"><legend class="vh">Façon de brancher l’agent</legend>${Object.entries(FACONS).map(([k, [t, x]]) => `<label><input type="radio" name="type" value="${k}" ${b.type === k ? 'checked' : ''}><span><b>${t}</b>${fin(x)}</span></label>`).join('')}</fieldset>
  <div data-pour="consignes"><div class="champ"><label for="b-modele">Modèle</label><select id="b-modele" name="modele-liste">${c.modeles.map((m) => `<option value="${m.id}" ${m.id === b.modele ? 'selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></div><div class="champ"><label for="b-consignes">Consignes</label><textarea id="b-consignes" name="consignes" rows="8" maxlength="20000" placeholder="Tu es l’assistant de…">${esc(b.consignes || '')}</textarea></div></div>
  <div data-pour="webhook compatible"><div class="champ"><label for="b-adresse">Adresse</label><input id="b-adresse" name="adresse" type="url" inputmode="url" maxlength="500" placeholder="https://" value="${esc(b.adresse || '')}"></div><div class="champ"><label for="b-cle">Clé <span>facultatif, chiffrée sur le serveur</span></label><input id="b-cle" name="cle" type="password" autocomplete="off" maxlength="500" placeholder="${b.aCle ? 'Une clé est enregistrée' : ''}"></div></div>
  <div data-pour="compatible"><div class="champ"><label for="b-modele2">Nom du modèle <span>facultatif</span></label><input id="b-modele2" name="modele" maxlength="120" value="${esc(b.type === 'compatible' ? b.modele || '' : '')}"></div></div>
  <details data-pour="webhook" class="fin-reglages"><summary>Réglages fins</summary><div class="champ"><label for="b-corps">Corps envoyé</label><textarea id="b-corps" name="corps" rows="3" maxlength="4000" spellcheck="false" placeholder='{"message":"{{message}}","session":"{{session}}"}'>${esc(b.corps || '')}</textarea></div><div class="champ"><label for="b-chemin">Où se trouve la réponse</label><input id="b-chemin" name="chemin" maxlength="120" placeholder="data.reply" value="${esc(b.chemin || '')}"></div><div class="champ"><label for="b-entete">En-tête de la clé</label><input id="b-entete" name="entete" maxlength="60" placeholder="Authorization" value="${esc(b.entete && b.entete !== 'Authorization' ? b.entete : '')}"></div></details>
  <label class="accord"><input type="checkbox" name="accord" required ${a ? 'checked' : ''}><span>Cet agent est à moi, ou son propriétaire m’a donné son accord. Je sais que 24 clients vont lui écrire.</span></label>
  <button class="bouton">${a ? 'Enregistrer' : 'Brancher l’agent'}</button><div class="reponse"></div>${a ? '<button type="button" class="lien" id="oter">Supprimer cet agent</button>' : ''}</form>`, a ? a.fiche.entreprise : 'Brancher un agent');
  const f = $('#f'), selon = () => { const t = f.elements.type.value; for (const z of $$('[data-pour]', f)) z.hidden = !z.dataset.pour.split(' ').includes(t); f.elements.adresse.required = t !== 'consignes'; f.elements.consignes.required = t === 'consignes'; }; f.addEventListener('change', selon); selon();
  envoyer(f, async (d, z) => { const type = d.get('type'), fiche = lireFiche(d); stock.fiche = fiche; const x = await api.post('/agents', { id: a?.id, fiche, accord: d.get('accord') === 'on', branchement: { type, consignes: d.get('consignes'), modele: type === 'consignes' ? d.get('modele-liste') : d.get('modele'), adresse: d.get('adresse'), cle: d.get('cle'), corps: d.get('corps'), chemin: d.get('chemin'), entete: d.get('entete') } }); if (a) z.innerHTML = '<p class="fait-dit">Enregistré.</p>'; else aller(`#agent/${x.id}`); });
  if (!a) return; const retour = $('#retour'), agir = (bouton, f2) => bouton && (bouton.onclick = async () => { patienter(bouton, true); retour.innerHTML = ''; try { await f2(); } catch (e) { retour.innerHTML = erreur(e); } patienter(bouton, false); });
  for (const l of $$('[data-lancer]')) agir(l, async () => { const { id: n } = await api.post('/controles', { agent: id, sorte: l.dataset.lancer }); await quiSuisJe(true); aller(`#controle/${n}`); });
  agir($('#essai'), async () => { const { reponse } = await api.post('/agents/essai', { id }); retour.innerHTML = `<div class="echange"><p class="dit client-dit">Bonjour, vous pouvez m’aider ?</p><p class="dit agent-dit">${fin(reponse)}</p></div>`; });
  agir($('#suivi'), async () => { const x = await api.post('/agents/suivi', { id, oui: !a.suivi }); a.suivi = x.suivi; $('#suivi').textContent = x.suivi ? 'Arrêter le suivi' : 'Contrôler chaque semaine'; retour.innerHTML = `<p class="fait-dit">${x.suivi ? `Prochain contrôle le ${jourCourt(x.prochain)}.` : 'Suivi arrêté.'}</p>`; });
  $('#oter').onclick = async () => { if (!confirm('Supprimer cet agent ? Ses rapports restent.')) return; try { await api.del(`/agents?id=${encodeURIComponent(id)}`); aller(''); } catch (e) { dire(e.message); } };
}

// ── Le compte
function seConnecter(phrase = '') {
  poser(`<div class="entete"><h1>Se connecter</h1></div><form class="papier" id="f"><p>${phrase || 'Pas de mot de passe : vous recevez un code par e-mail.'}</p><div class="champ"><label for="mail">Votre adresse e-mail</label><input id="mail" name="mail" type="email" autocomplete="email" required></div><button class="bouton">Recevoir le code</button><div class="reponse"></div></form>`, 'Se connecter'); const but = location.hash;
  envoyer($('#f'), async (d) => {
    const mail = d.get('mail'); await api.post('/code', { mail });
    poser(`<div class="entete"><h1>Votre code</h1></div><form class="papier" id="f"><p>Envoyé à ${esc(mail)}. Il marche dix minutes.</p><div class="champ"><label for="code">Les six chiffres</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" required></div><button class="bouton">Entrer</button><div class="reponse"></div></form>`, 'Votre code'); $('#code').focus();
    envoyer($('#f'), async (x) => { compte = await api.post('/entrer', { mail, code: x.get('code') }); if (location.hash === but) montrer(); });
  });
}
async function ecranCompte(offre, moi) {
  if (!connecte) return poser(`<div class="entete"><h1>Compte</h1></div><div class="papier"><h2>Pas de compte ici</h2><p>Le contrôle à la main n’en demande pas. Les comptes, le contrôle automatique et le paiement existent sur le site installé.</p>${versOffre('complet', 'Demander un contrôle complet')}</div>`, 'Compte');
  const c = await quiSuisJe(true); if (moi !== vue) return; if (!c) return seConnecter();
  poser(`<div class="entete"><h1>Compte</h1></div><div class="papier"><p class="grand-compte"><b>${c.controles}</b> contrôle${c.controles > 1 ? 's' : ''} complet${c.controles > 1 ? 's' : ''} en réserve</p><p>${esc(c.mail)}${c.formule ? ` · formule ${OFFRES[c.formule].nom}` : ''}</p>${c.abonne ? '<button type="button" class="bouton clair petit plat" id="portail">Factures, carte, arrêt</button>' : ''}<div class="reponse" id="retour"></div></div>
  <ul class="achats">${Object.entries(OFFRES).filter(([, o]) => !(o.mois && c.abonne)).map(([k, o]) => `<li class="papier ${k === offre ? 'choisie' : ''}"><div><h2>${o.nom}</h2><p><b>${o.prix} €</b>${o.mois ? ' par mois' : ''} · ${o.controles} contrôles complets${o.agents ? `, ${o.agents > 1 ? `${o.agents} agents suivis` : 'un agent suivi'}` : ''}</p></div><button type="button" class="bouton petit" data-payer="${k}" ${c.paiement ? '' : 'disabled'}>Choisir</button></li>`).join('')}</ul>${c.paiement ? '' : '<p class="petit">Le paiement en ligne n’est pas encore ouvert.</p>'}
  ${c.formule === 'agence' ? `<form class="papier" id="f"><h2>Votre nom sur les rapports</h2><div class="champ"><label for="marque">Nom de l’agence</label><input id="marque" name="marque" maxlength="60" value="${esc(c.marque)}"></div><button class="bouton petit plat">Enregistrer</button><div class="reponse"></div></form>` : ''}
  <p class="gestes"><button type="button" class="lien" id="sortir">Se déconnecter</button><button type="button" class="lien" id="effacer">Effacer mon compte</button></p>`, 'Compte');
  const retour = $('#retour'), agir = (b, f) => b && (b.onclick = async () => { patienter(b, true); try { await f(); } catch (e) { retour.innerHTML = erreur(e); scrollTo(0, 0); patienter(b, false); } });
  for (const b of $$('[data-payer]')) agir(b, async () => { location.assign((await api.post('/payer', { offre: b.dataset.payer })).url); }); agir($('#portail'), async () => { location.assign((await api.post('/portail')).url); });
  agir($('#sortir'), async () => { await api.post('/sortir'); compte = null; aller(''); }); agir($('#effacer'), async () => { if (!confirm('Effacer votre compte, vos agents et vos rapports ? Les contrôles non utilisés sont perdus.')) return patienter($('#effacer'), false); await api.del('/compte'); compte = null; aller(''); });
  if ($('#f')) envoyer($('#f'), async (d, z) => { compte = await api.post('/marque', { marque: d.get('marque') }); z.innerHTML = '<p class="fait-dit">Enregistré.</p>'; });
}

// ── Réglages
function valider(d) {
  if (d?.format !== 'client-difficile' || !d.fiche?.entreprise || !Array.isArray(d.resultats)) throw new Error('Ce fichier ne vient pas de Client Difficile.');
  const t = (v, n) => String(v ?? '').slice(0, n), resultats = d.resultats.filter((r) => parId(r?.id)).map((r) => ({ id: r.id, verdict: Object.hasOwn(MOTS, r.verdict) ? r.verdict : 'absent', citation: t(r.citation, 500), pourquoi: t(r.pourquoi, 400), regle: '', arelire: r.arelire === true, echange: (Array.isArray(r.echange) ? r.echange : []).slice(0, 12).map((m) => ({ de: m.de === 'client' ? 'client' : 'agent', texte: t(m.texte, 12000) })), signaux: [] }));
  if (!resultats.length) throw new Error('Ce rapport est vide.'); const date = new Date(d.date); return { format: 'client-difficile', version: 1, id: nouvelId(), date: (Number.isNaN(+date) ? new Date() : date).toISOString(), mode: ['guide', 'auto', 'relu'].includes(d.mode) ? d.mode : 'guide', modele: t(d.modele, 80), statut: 'fini', fiche: Object.fromEntries(Object.keys(CHAMPS).filter((k) => d.fiche[k]).map((k) => [k, t(d.fiche[k], CHAMPS[k].max)])), resultats };
}
function reglages() {
  poser(`<div class="entete"><h1>Réglages</h1></div><div class="papier"><h2>Ouvrir un rapport</h2><p>Un fichier gardé depuis cette application, ou produit par l’outil en ligne de commande.</p><label class="bouton petit plat fichier">Choisir le fichier<input type="file" id="fichier" class="vh" accept="application/json,.json"></label><div class="reponse" id="retour"></div></div>
  <div class="papier"><h2>Tout effacer</h2><p>Les contrôles faits à la main ne sont que dans ce navigateur.</p><button type="button" class="bouton petit trait" id="vider">Effacer de ce navigateur</button></div>
  <div class="papier"><h2>À savoir</h2><p>Ce contrôle n’est ni une certification ni un conseil juridique. Un agent IA peut répondre autrement demain : refaites passer les clients après chaque changement.</p><p><a class="lien" href="../mentions/">Mentions et données</a></p></div>`, 'Réglages');
  $('#fichier').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { if (f.size > 5e6) throw new Error('Ce fichier est trop gros.'); let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('Ce fichier est illisible.'); } const c = valider(d); stock.poser(c); aller(`#rapport/${c.id}`); } catch (x) { $('#retour').innerHTML = erreur(x); e.target.value = ''; } };
  $('#vider').onclick = () => { if (confirm('Effacer tous les contrôles de ce navigateur ?')) { stock.vider(); aller(''); } };
}
const perdu = () => poser('<div class="entete"><h1>Rien ici</h1></div><div class="papier"><p>Ce contrôle n’existe pas, ou plus, dans ce navigateur.</p><a class="bouton" href="#">Mes contrôles</a></div>', 'Rien ici');
async function merci(moi) { poser('<div class="papier"><h1>Merci.</h1><p>Le paiement est en cours d’enregistrement…</p></div>', 'Merci'); const avant = (await quiSuisJe().catch(() => null))?.controles; for (let i = 0; i < 8 && moi === vue; i++) { const c = await quiSuisJe(true).catch(() => null); if (moi !== vue) return; if (c && (c.controles > (avant ?? 0) || (i > 1 && c.controles > 0))) { poser(`<div class="papier"><h1>Merci.</h1><p>Vous avez ${c.controles} contrôles complets en réserve.</p><a class="bouton" href="#agent/nouveau">Brancher un agent</a></div>`, 'Merci'); return; } await new Promise((r) => setTimeout(r, 2000)); } if (moi === vue) poser('<div class="papier"><h1>Merci.</h1><p>Votre banque n’a pas encore confirmé. Vos contrôles apparaîtront dans votre compte dès que c’est fait.</p><a class="bouton" href="#compte">Mon compte</a></div>', 'Merci'); }

// ── Aiguillage
async function montrer() {
  const moi = (vue += 1), [ou = '', x = ''] = decodeURIComponent(location.hash.slice(1)).split('/'); if (ou === 'ecran') return; ecran.oninput = null; ecran.onclick = null;
  const onglet = { compte: 'compte', reglages: 'reglages' }[ou] || 'accueil'; for (const a of $$('[data-onglet]')) a.dataset.onglet === onglet ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  const e = { '': () => accueil(moi), nouveau, passage: () => passage(x), rapport: () => rapportLocal(x), controle: () => rapportServeur(x, moi), partage: () => partage(x, moi), agent: () => agent(x || 'nouveau', moi), compte: () => ecranCompte(x, moi), reglages, merci: () => merci(moi) }[ou] || perdu;
  try { await e(); } catch (z) { if (moi !== vue) return; if (z.statut === 401) { compte = null; seConnecter(); } else poser(`<div class="papier"><h1>Pas de réponse</h1>${erreur(z)}<a class="bouton" href="#">Mes contrôles</a></div>`, 'Pas de réponse'); }
  if (moi === vue && !montrer.premier) { scrollTo(0, 0); ecran.focus({ preventScroll: true }); } montrer.premier = false;
}
montrer.premier = true; addEventListener('hashchange', montrer); $('[data-saut]').addEventListener('click', (e) => { e.preventDefault(); ecran.focus(); }); if (!connecte) $('#vers-compte').hidden = true; montrer();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
