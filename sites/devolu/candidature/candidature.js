import { sceau, mot, cachet } from '../js/sceau.js';
import { choix } from '../js/ambiance.js';
import { TIROIRS, indiceProvenance, SEUILS } from '../js/regles.js';
import { MAISONS } from '../js/donnees.js';
import { etat, garde, id, lisCode, devenir, CODE_ESSAI } from '../js/magasin.js';
import { $, $$, esc, dit, lignesDossier, brancheDossier, jauge } from '../js/commun.js';

const CLE = 'devolu.candidature';
const vide = () => ({ etape: 0, prenom: '', nom: '', ville: '', pays: '', courriel: '', tel: '', majeur: false, parrains: [{ nom: '', lien: '' }], code: '', piece: { categorie: 'sacs', maison: '', titre: '', docs: [], fichiers: {} }, souhait: 'les deux', motif: '', signe: false });
let c = vide();
try { c = { ...c, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { /* rien à reprendre */ }
const note = () => { try { localStorage.setItem(CLE, JSON.stringify(c)); } catch { /* sans brouillon */ } };

$('#sceau').innerHTML = sceau({ grave: false });
$('#mot').innerHTML = mot({});
$('#ambiance').innerHTML = choix();
const page = $('#page');

function graveNom() {
  const n = `${c.prenom} ${c.nom}`.trim();
  $('#cachet').innerHTML = cachet(n || 'Dévolu');
  $('#nom-plume').textContent = n || 'Votre nom';
}

const champ = (n, nom, o = {}) => `<div class="champ"><label for="${n}">${nom}</label><input type="${o.type || 'text'}" id="${n}" name="${n}" value="${esc(o.val ?? c[n])}" ${o.auto ? `autocomplete="${o.auto}"` : ''} ${o.liste ? `list="${o.liste}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} maxlength="90" ${o.requis === false ? '' : 'required'}>${o.aide ? `<small>${o.aide}</small>` : ''}</div>`;

const CHARTE = [
  ['Je suis bien qui je dis être.', 'Mon identité sera vérifiée avant ma première vente ou mon premier achat.'],
  ['Ce que je vends m’appartient.', 'Pièce authentique, payée, sans litige ni gage. Aucune contrefaçon, jamais, même signalée.'],
  ['Je montre les défauts.', 'Une trace tue se voit à l’expertise, et l’expertise fait foi.'],
  ['Ce que je vois ici reste ici.', 'Ni capture, ni partage, ni nom de membre à l’extérieur du cercle.'],
  ['Je réponds sous vingt-quatre heures.', 'À une offre comme à la conciergerie. Le silence bloque quelqu’un d’autre.'],
  ['Je réponds de mes invités.', 'Si une personne que j’ai fait entrer manque à la charte, le bureau m’en parle d’abord.'],
];

const ETAPES = [
  {
    nom: 'Vous', titre: 'Faisons connaissance.', dit: 'Le nom que vous donnez ici n’est lu que par le bureau. Les autres membres ne verront qu’un numéro et une ville.',
    html: () => `<div class="pile"><div class="deux">${champ('prenom', 'Prénom', { auto: 'given-name' })}${champ('nom', 'Nom', { auto: 'family-name' })}${champ('ville', 'Ville', { auto: 'address-level2' })}${champ('pays', 'Pays', { auto: 'country-name' })}${champ('courriel', 'Adresse e-mail', { type: 'email', auto: 'email' })}${champ('tel', 'Téléphone', { type: 'tel', auto: 'tel', aide: 'Pour l’entretien. Avec l’indicatif du pays.' })}</div>
<label class="coche"><input type="checkbox" id="majeur" ${c.majeur ? 'checked' : ''}><span>J’ai dix-huit ans ou plus.</span></label>
<p class="aide">Pièce d’identité : elle sera contrôlée plus tard par un prestataire spécialisé, jamais envoyée par e-mail ni gardée par Dévolu.</p></div>`,
    ok: () => (!c.prenom.trim() || !c.nom.trim() ? ['prenom', 'Indiquez votre prénom et votre nom.'] : !c.ville.trim() || !c.pays.trim() ? ['ville', 'Indiquez votre ville et votre pays.'] : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.courriel) ? ['courriel', 'Cette adresse e-mail semble incomplète.'] : c.tel.replace(/\D/g, '').length < 8 ? ['tel', 'Ce numéro de téléphone semble incomplet.'] : !c.majeur ? ['majeur', 'Le cercle est réservé aux personnes majeures.'] : null),
  },
  {
    nom: 'Vos parrains', titre: 'Qui répond de vous ?', dit: 'Un membre qui vous connaît, ou deux. Il recevra une seule question : « Lui vendriez-vous une pièce à laquelle vous tenez ? »',
    html: () => `<div class="pile"><div class="champ"><label for="code">Code d’invitation, si vous en avez un</label><div class="rang"><input type="text" id="code" value="${esc(c.code)}" placeholder="DV-0000" autocapitalize="characters" autocomplete="off" maxlength="9" style="max-width:200px"><button type="button" class="bouton fin petit" data-verif>Vérifier</button></div><small id="code-dit">${c.code ? `Code reconnu : le membre ${esc(c.parrains[0].nom.replace('Membre ', ''))} vous parraine.` : `Pour essayer la démonstration : ${CODE_ESSAI}`}</small></div>
${c.parrains.map((p, i) => `<fieldset class="parrain"><legend class="vh">Parrain ${i + 1}</legend>${champ(`p${i}`, i ? 'Second parrain' : 'Nom ou numéro de votre parrain', { val: p.nom, requis: false, aide: i ? '' : 'Laissez vide si vous ne connaissez encore personne ici.' })}${champ(`l${i}`, 'Comment vous connaissez-vous ?', { val: p.lien, requis: false })}</fieldset>`).join('')}
${c.parrains.length < 2 ? '<button type="button" class="lien" data-plus>Ajouter un second parrain</button>' : ''}
<p class="aide">Personne à citer ? Continuez. L’entretien comptera davantage, et votre dossier attendra un peu plus longtemps.</p></div>`,
    ok: () => null,
  },
  {
    nom: 'Votre pièce', titre: 'Montrez-nous une pièce à vous.', dit: 'Celle que vous vendriez, ou celle que vous garderez toujours. C’est elle qui parle de vous, pas votre salaire : nous ne vous le demanderons jamais.',
    html: () => `<div class="pile"><div class="champ"><label for="categorie">Tiroir</label><select id="categorie">${Object.entries(TIROIRS).map(([k, t]) => `<option value="${k}" ${c.piece.categorie === k ? 'selected' : ''}>${t.nom}</option>`).join('')}</select></div>
<div class="deux">${champ('maison', 'Maison ou créateur', { val: c.piece.maison, liste: 'maisons' })}${champ('titre', 'Quelle pièce ?', { val: c.piece.titre, aide: 'Modèle, matière, année si vous la connaissez.' })}</div>
<datalist id="maisons">${MAISONS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
<div><h2 style="font-size:1.6rem;margin-bottom:6px">Ce que vous avez gardé</h2><p class="aide" style="margin-bottom:14px">Cochez ce que vous possédez encore. Une photo du ticket ou du certificat suffit pour candidater, le reste viendra à la vente.</p><ul class="dossier-liste" id="docs">${lignesDossier(c.piece)}</ul></div>
<div id="jauge">${jauge({ ...c.piece, id: `${c.prenom} ${c.nom}` })}</div></div>`,
    branche: () => brancheDossier($('#docs'), c.piece, () => { note(); $('#docs').innerHTML = lignesDossier(c.piece); $('#jauge').innerHTML = jauge({ ...c.piece, id: `${c.prenom} ${c.nom}` }); }),
    ok: () => (!c.piece.maison.trim() || !c.piece.titre.trim() ? ['maison', 'Dites-nous la maison et la pièce.'] : !indiceProvenance(c.piece.categorie, c.piece.docs).cle ? ['docs', 'Il faut au moins une preuve : ticket, facture, garantie ou certificat.'] : null),
  },
  {
    nom: 'Vos intentions', titre: 'Pourquoi entrer ?', dit: 'Quelques lignes suffisent. Le bureau cherche des personnes qui apportent autant qu’elles prennent.',
    html: () => `<div class="pile"><fieldset><legend style="margin-bottom:10px">Vous venez surtout pour</legend><div class="choix">${[['vendre', 'Vendre'], ['acheter', 'Acheter'], ['les deux', 'Les deux']].map(([v, n]) => `<label><input type="radio" name="souhait" value="${v}" ${c.souhait === v ? 'checked' : ''}>${n}</label>`).join('')}</div></fieldset>
<div class="champ"><label for="motif">En quelques lignes</label><textarea id="motif" maxlength="600" placeholder="Ce que vous aimeriez transmettre, ce que vous cherchez…">${esc(c.motif)}</textarea><small><span id="compte">${c.motif.length}</span> sur 600</small></div></div>`,
    ok: () => (c.motif.trim().length < 20 ? ['motif', 'Une phrase ou deux, pour que le bureau ait de quoi vous lire.'] : null),
  },
  {
    nom: 'La charte', titre: 'Six phrases, une signature.', dit: 'Elles s’appliquent à tout le monde, bureau compris.',
    html: () => `<div class="pile"><ol class="charte">${CHARTE.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>
<div class="signe"><button type="button" id="signer" class="${c.signe ? 'signee' : ''}" aria-label="Signer la charte">${sceau({ grave: true })}<svg class="trait-p" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" pathLength="100"/></svg></button><p id="signe-dit" role="status">${c.signe ? 'Charte signée.' : 'Maintenez le sceau pour signer.'}</p></div></div>`,
    branche: () => {
      const b = $('#signer'); let m;
      const signe = () => { c.signe = true; note(); b.className = 'signee'; $('#signe-dit').textContent = 'Charte signée.'; navigator.vibrate?.(20); };
      const debut = () => { if (c.signe) return; b.classList.add('tient'); m = setTimeout(signe, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1200); };
      const fin = () => { clearTimeout(m); b.classList.remove('tient'); };
      b.onpointerdown = debut; b.onpointerup = b.onpointerleave = b.onpointercancel = fin;
      b.oncontextmenu = (e) => e.preventDefault();
      b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); debut(); } };
      b.onkeyup = fin;
      b.onclick = (e) => { if (e.detail === 0 && e.pointerType === '') signe(); };
    },
    ok: () => (c.signe ? null : ['signer', 'Maintenez le sceau jusqu’à ce que le cercle se ferme.']),
  },
  {
    nom: 'Relecture', titre: 'Tout y est ?', dit: 'Relisez, corrigez, envoyez.',
    html: () => { const i = indiceProvenance(c.piece.categorie, c.piece.docs); const l = [['Vous', `${esc(c.prenom)} ${esc(c.nom)}, ${esc(c.ville)} (${esc(c.pays)})<br>${esc(c.courriel)}, ${esc(c.tel)}`, 0], ['Parrains', c.parrains.filter((p) => p.nom.trim()).map((p) => esc(p.nom)).join(', ') || 'Aucun pour l’instant', 1], ['Pièce', `${esc(c.piece.maison)}, ${esc(c.piece.titre)}<br>${i.mention}, indice ${i.indice} sur 100`, 2], ['Intentions', `${esc(c.souhait[0].toUpperCase() + c.souhait.slice(1))}. ${esc(c.motif)}`, 3], ['Charte', 'Signée', 4]];
      return `<dl class="recap">${l.map(([a, b, n]) => `<div><dt>${a}</dt><dd>${b}</dd><button type="button" class="lien" data-vers="${n}" aria-label="Modifier : ${a}">Modifier</button></div>`).join('')}</dl>`; },
    ok: () => null,
  },
];

function affiche(vers = c.etape, focus = true) {
  c.etape = Math.max(0, Math.min(ETAPES.length - 1, vers)); note();
  const e = ETAPES[c.etape], der = c.etape === ETAPES.length - 1;
  page.innerHTML = `<ol class="etapes" aria-hidden="true">${ETAPES.map((_, i) => `<li class="${i < c.etape ? 'fait' : i === c.etape ? 'ici' : ''}"></li>`).join('')}</ol>
<p class="doux" style="margin-top:12px">${e.nom}, étape ${c.etape + 1} sur ${ETAPES.length}</p>
<h1>${e.titre}</h1><p class="chapeau">${e.dit}</p><form novalidate>${e.html()}<p class="erreur" role="alert"></p>
<div class="cand-pied">${c.etape ? '<button type="button" class="bouton fin" data-vers="retour">Revenir</button>' : '<a class="bouton fin" href="../index.html">Quitter</a>'}<button class="bouton">${der ? 'Envoyer ma candidature' : 'Continuer'}</button></div></form>`;
  graveNom(); e.branche?.();
  if (focus) { scrollTo(0, 0); page.focus({ preventScroll: true }); }
}

page.addEventListener('input', (e) => {
  const t = e.target, k = t.id;
  if (['prenom', 'nom', 'ville', 'pays', 'courriel', 'tel', 'motif'].includes(k)) c[k] = t.value;
  if (k === 'maison' || k === 'titre') c.piece[k] = t.value;
  if (k === 'majeur') c.majeur = t.checked;
  if (t.name === 'souhait') c.souhait = t.value;
  if (/^[pl]\d$/.test(k)) c.parrains[+k[1]][k[0] === 'p' ? 'nom' : 'lien'] = t.value;
  if (k === 'motif') $('#compte').textContent = t.value.length;
  if (k === 'prenom' || k === 'nom') graveNom();
  if (k === 'categorie') { c.piece = { ...c.piece, categorie: t.value, docs: [], fichiers: {} }; note(); affiche(2, false); $('#categorie').focus(); }
  const err = $('.erreur', page); if (err) err.textContent = '';
  note();
});
page.addEventListener('click', (e) => {
  const v = e.target.closest('[data-vers]')?.dataset.vers;
  if (v) affiche(v === 'retour' ? c.etape - 1 : +v);
  if (e.target.closest('[data-plus]')) { c.parrains.push({ nom: '', lien: '' }); affiche(1, false); $('#p1').focus(); }
  if (e.target.closest('[data-verif]')) {
    const r = lisCode($('#code').value);
    if (!r) { $('#code-dit').textContent = 'Ce code n’est pas reconnu. Vérifiez auprès de la personne qui vous l’a donné.'; $('#code-dit').className = 'erreur'; return; }
    if (r.genre === 'entree') { devenir(r); location.href = '../app/index.html'; return; }
    c.code = r.code; c.parrains[0] = { nom: `Membre ${r.parrain}`, lien: c.parrains[0].lien, confirme: true };
    if (c.prenom) affiche(1, false); else { affiche(0); dit(`Invitation reconnue : le membre ${r.parrain} vous parraine.`); }
  }
});
page.addEventListener('submit', (e) => {
  e.preventDefault();
  const ko = ETAPES[c.etape].ok();
  if (ko) { $('.erreur', page).textContent = ko[1]; ($(`#${ko[0]} input`) || $(`#${ko[0]}`))?.focus(); return; }
  if (c.etape < ETAPES.length - 1) return affiche(c.etape + 1);
  // La dernière étape relit tout : un brouillon ancien peut avoir un trou plus haut
  const trou = ETAPES.findIndex((x) => x.ok());
  if (trou >= 0) { affiche(trou); $('.erreur', page).textContent = ETAPES[trou].ok()[1]; return; }
  envoie();
});

function envoie() {
  const k = { id: id('k'), prenom: c.prenom.trim(), nom: c.nom.trim(), ville: c.ville.trim(), pays: c.pays.trim(), courriel: c.courriel, tel: c.tel, date: new Date().toISOString(), souhait: c.souhait, motif: c.motif.trim(),
    parrains: c.parrains.filter((p) => p.nom.trim()).map((p) => ({ nom: p.nom.trim(), lien: p.lien, confirme: Boolean(p.confirme) })),
    piece: { ...c.piece, photos: [] }, portes: { majeur: true, charte: true, identite: false, preuve: false }, grille: {}, statut: 'attente', ici: true };
  etat().candidatures.unshift(k);
  if (c.code) { const i = etat().invitations.find((x) => x.code === c.code); if (i) i.statut = 'candidature'; }
  if (!garde()) dit('Le navigateur est plein : la photo du document n’a pas été gardée.');
  try { localStorage.removeItem(CLE); } catch { /* rien */ }
  const nom = `${k.prenom} ${k.nom}`;
  page.innerHTML = `<div class="recu"><div class="r-cachet">${cachet(nom)}</div><div><h1 style="margin-top:0">C’est entre nos mains, ${esc(k.prenom)}.</h1><p class="chapeau" style="margin:0">Votre dossier est gravé. Gardez ce cachet : il deviendra celui de votre compte.</p></div>
<ol class="suite"><li><b>Sous deux jours</b>${k.parrains.length ? 'Votre parrain reçoit sa question, et le bureau relit votre pièce.' : 'Le bureau relit votre pièce.'}</li><li><b>Un quart d’heure au téléphone</b>Si votre dossier est retenu, vous choisissez le créneau. Votre identité est contrôlée le même jour.</li><li><b>Une réponse écrite</b>Oui, pas encore, ou non, avec la raison. À partir de ${SEUILS.admis} points sur 100, la porte s’ouvre.</li></ol>
<div class="demo-bloc"><p>Démonstration : rien n’a quitté votre appareil. Passez du côté du bureau pour lire ce dossier et décider.</p><a class="bouton petit" href="../comite/index.html">Ouvrir le bureau</a></div><a class="lien" href="../index.html">Revenir au site</a></div>`;
  c = vide(); scrollTo(0, 0); page.focus({ preventScroll: true });
}

affiche(location.hash === '#invitation' ? 1 : c.etape, false);
if (location.hash === '#invitation') { page.querySelector('.chapeau').textContent = 'Entrez votre code. Si c’est un code d’entrée, la porte s’ouvre tout de suite ; si c’est une invitation, votre parrain est noté et vous reprenez au début.'; $('#code').focus(); }
$$('a[href="#page"]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); page.focus(); }));
