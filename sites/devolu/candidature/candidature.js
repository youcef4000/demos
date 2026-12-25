// Demande d'accès en trois étapes : vous, une pièce, l'envoi.
import { CATEGORIES, documents } from '../js/regles.js';
import { MAISONS } from '../js/donnees.js';
import { etat, garde, id, lisCode, devenir, CODE_ESSAI } from '../js/magasin.js';
import { $, esc, dit, photo, masque, ticketExemple } from '../js/commun.js';

window.palettes();
const CLE = 'devolu.candidature';
const vide = () => ({ etape: 0, prenom: '', nom: '', ville: '', pays: '', courriel: '', tel: '', majeur: false, parrain: '', lien: '', confirme: false, code: '', piece: { categorie: '', maison: '', titre: '', docs: [], fichiers: {} }, souhait: 'Acheter et vendre', motif: '', charte: false });
let c = vide();
try { const b = JSON.parse(localStorage.getItem(CLE) || '{}'); if (typeof b.parrain === 'string') c = { ...c, ...b }; } catch { /* rien à reprendre */ }
const note = () => { try { localStorage.setItem(CLE, JSON.stringify(c)); } catch { /* sans brouillon */ } };
const page = $('#page');
const champ = (k, nom, v, o = {}) => `<div class="champ"><label for="${k}">${nom}</label><input type="${o.type || 'text'}" id="${k}" value="${esc(v)}" maxlength="90" ${o.auto ? `autocomplete="${o.auto}"` : ''} ${o.liste ? `list="${o.liste}"` : ''} ${o.trou ? `placeholder="${o.trou}"` : ''}>${o.aide ? `<p class="aide">${o.aide}</p>` : ''}</div>`;
const CHARTE = ['Je suis bien la personne que je déclare être.', 'Ce que je vends m’appartient et est authentique.', 'Je signale les défauts.', 'Je ne partage ni les pièces ni les noms des membres.', 'Je réponds aux offres sous 24 heures.'];

const E = [
  { titre: 'Demander un accès', dit: 'Trois étapes. Ayez sous la main une pièce que vous possédez et sa preuve d’achat.',
    html: () => `<div class="deuxcol">${champ('prenom', 'Prénom', c.prenom, { auto: 'given-name' })}${champ('nom', 'Nom', c.nom, { auto: 'family-name' })}${champ('ville', 'Ville', c.ville, { auto: 'address-level2' })}${champ('pays', 'Pays', c.pays, { auto: 'country-name' })}${champ('courriel', 'Adresse électronique', c.courriel, { type: 'email', auto: 'email' })}${champ('tel', 'Téléphone', c.tel, { type: 'tel', auto: 'tel' })}</div>
<div class="deuxcol">${champ('parrain', 'Membre qui vous connaît, facultatif', c.parrain, { trou: 'Nom ou code d’invitation', aide: `Pour essayer un code : ${CODE_ESSAI}` })}${champ('lien', 'Comment vous connaissez-vous ?', c.lien)}</div>
<label class="coche"><input type="checkbox" id="majeur" ${c.majeur ? 'checked' : ''}><span>J’ai 18 ans ou plus</span></label>`,
    ok: () => (!c.prenom.trim() ? ['prenom', 'Indiquez votre prénom.'] : !c.nom.trim() ? ['nom', 'Indiquez votre nom.'] : !c.ville.trim() ? ['ville', 'Indiquez votre ville.'] : !c.pays.trim() ? ['pays', 'Indiquez votre pays.'] : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.courriel) ? ['courriel', 'Cette adresse électronique est incomplète.'] : c.tel.replace(/\D/g, '').length < 8 ? ['tel', 'Ce numéro de téléphone est incomplet.'] : !c.majeur ? ['majeur', 'L’accès est réservé aux personnes majeures.'] : null) },
  { titre: 'Une pièce que vous possédez', dit: 'Celle que vous aimeriez vendre, ou une autre. Nous vérifions seulement qu’elle est à vous.',
    html: () => { const d = documents(c.piece.categorie || 'autre'), cles = d.filter((x) => x.cle), p = cles.find((x) => c.piece.fichiers[x.id]); return `<div class="deuxcol"><div class="champ"><label for="categorie">Catégorie</label><select id="categorie"><option value="">Choisir</option>${Object.entries(CATEGORIES).map(([k, t]) => `<option value="${k}" ${c.piece.categorie === k ? 'selected' : ''}>${t.nom}</option>`).join('')}</select></div>${champ('maison', 'Maison', c.piece.maison, { liste: 'maisons' })}</div><datalist id="maisons">${MAISONS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
${champ('titre', 'Modèle ou description courte', c.piece.titre)}
<div><p style="font-weight:500;font-size:15px;margin-bottom:8px">Preuve d’achat</p><div class="preuve">${p ? `<div class="rang"><img src="${c.piece.fichiers[p.id]}" alt="Votre preuve d’achat, zones masquées"><span><b>${p.nom}</b><br><span class="doux">Photo ajoutée</span></span></div><button type="button" class="l" data-ote="${p.id}">Retirer</button>` : `<div class="champ"><label for="genre">Type de document</label><select id="genre">${cles.map((x) => `<option value="${x.id}">${x.nom}</option>`).join('')}</select></div><div class="rang" style="align-self:end"><label class="b vide petit" style="cursor:pointer">Ajouter la photo<input type="file" accept="image/*" class="vh" id="fichier"></label></div><button type="button" class="l" style="justify-self:start" data-exemple>Essayer avec un ticket inventé</button>`}</div><p class="aide" style="margin-top:8px">Vous masquez votre nom et votre carte avant l’envoi.</p></div>
<div><p style="font-weight:500;font-size:15px;margin-bottom:12px">Ce que vous avez aussi gardé</p><div class="verif" style="margin:0">${d.filter((x) => x.id !== p?.id).map((x) => `<label class="coche"><input type="checkbox" data-doc="${x.id}" ${c.piece.docs.includes(x.id) ? 'checked' : ''}><span>${x.nom}</span></label>`).join('')}</div></div>`; },
    ok: () => (!c.piece.categorie ? ['categorie', 'Choisissez une catégorie.'] : !c.piece.maison.trim() ? ['maison', 'Indiquez la maison.'] : !c.piece.titre.trim() ? ['titre', 'Décrivez la pièce en quelques mots.'] : !documents(c.piece.categorie).some((d) => d.cle && c.piece.fichiers[d.id]) ? ['genre', 'Ajoutez la photo d’une preuve d’achat : ticket, facture ou certificat.'] : null) },
  { titre: 'Votre projet', dit: 'Dernière étape.',
    html: () => `<fieldset class="choix"><legend>Vous voulez surtout</legend><div class="etats" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">${['Acheter', 'Vendre', 'Acheter et vendre'].map((v) => `<label><input type="radio" name="souhait" value="${v}" ${c.souhait === v ? 'checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
<div class="champ"><label for="motif">Que cherchez-vous, ou que voulez-vous vendre ?</label><textarea id="motif" maxlength="600">${esc(c.motif)}</textarea></div>
<div style="background:var(--t6);padding:20px 22px"><p style="font-weight:600;margin-bottom:8px">Les règles entre membres</p><ul style="display:grid;gap:7px">${CHARTE.map((x) => `<li>${x}</li>`).join('')}</ul></div>
<label class="coche"><input type="checkbox" id="charte" ${c.charte ? 'checked' : ''}><span>J’accepte ces règles</span></label>`,
    ok: () => (c.motif.trim().length < 20 ? ['motif', 'Écrivez une phrase ou deux.'] : !c.charte ? ['charte', 'Acceptez les règles pour envoyer votre demande.'] : null) },
];

function affiche(vers = c.etape, monte = true) {
  c.etape = Math.max(0, Math.min(E.length - 1, vers)); note();
  const e = E[c.etape], der = c.etape === E.length - 1;
  page.innerHTML = `<h1>${e.titre}</h1><p class="doux" style="margin-top:10px">${e.dit}</p><div class="av" role="img" aria-label="Étape ${c.etape + 1} sur ${E.length}">${E.map((_, i) => `<i class="${i <= c.etape ? 'ok' : ''}"></i>`).join('')}</div>
<form class="pile" novalidate>${e.html()}<p class="erreur" role="alert"></p><div class="rang"><button class="b">${der ? 'Envoyer ma demande' : 'Continuer'}</button>${c.etape ? '<button type="button" class="l" data-retour>Revenir</button>' : ''}</div></form>`;
  if (monte) { scrollTo(0, 0); page.focus({ preventScroll: true }); }
}
page.addEventListener('input', (e) => {
  const t = e.target, k = t.id;
  if (['prenom', 'nom', 'ville', 'pays', 'courriel', 'tel', 'motif', 'lien'].includes(k)) c[k] = t.value;
  if (k === 'parrain') { c.parrain = t.value; c.code = ''; c.confirme = false; }
  if (k === 'maison' || k === 'titre') c.piece[k] = t.value;
  if (k === 'majeur' || k === 'charte') c[k] = t.checked;
  if (t.name === 'souhait') c.souhait = t.value;
  if (t.dataset.doc) c.piece.docs = t.checked ? [...new Set([...c.piece.docs, t.dataset.doc])] : c.piece.docs.filter((x) => x !== t.dataset.doc);
  if (k === 'categorie') { c.piece = { ...c.piece, categorie: t.value, docs: [], fichiers: {} }; affiche(1, false); $('#categorie').focus(); }
  const err = $('.erreur', page); if (err) err.textContent = ''; note();
});
const pose = async (genre, image) => { const m = await masque(image); if (!m) return; c.piece.fichiers[genre] = m; c.piece.docs = [...new Set([...c.piece.docs, genre])]; affiche(1, false); dit('Document ajouté.'); };
page.addEventListener('change', async (e) => { if (e.target.id === 'fichier' && e.target.files[0]) { try { await pose($('#genre').value, await photo(e.target.files[0], 760)); } catch (x) { dit(x.message); } } });
page.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if ('retour' in b.dataset) affiche(c.etape - 1);
  if ('exemple' in b.dataset) pose($('#genre').value, ticketExemple(c.piece.maison || undefined));
  if ('ote' in b.dataset) { delete c.piece.fichiers[b.dataset.ote]; c.piece.docs = c.piece.docs.filter((x) => x !== b.dataset.ote); affiche(1, false); }
});
/** Le champ « membre qui vous connaît » accepte un nom ou un code. */
function liscode() {
  if (!/^\s*dv/i.test(c.parrain)) return null;
  const r = lisCode(c.parrain);
  if (!r) return ['parrain', 'Ce code n’est pas reconnu. Laissez le champ vide pour continuer sans parrain.'];
  if (r.genre === 'entree') { devenir(r); location.href = '../app/index.html'; return ['parrain', '']; }
  c.code = r.code; c.confirme = true; return null;
}
page.addEventListener('submit', (e) => {
  e.preventDefault();
  const ko = (c.etape === 0 && liscode()) || E[c.etape].ok();
  if (ko) { $('.erreur', page).textContent = ko[1]; $(`#${ko[0]}`)?.focus(); return; }
  if (c.etape < E.length - 1) return affiche(c.etape + 1);
  const trou = E.findIndex((x) => x.ok()); // un brouillon ancien peut avoir un trou plus haut
  if (trou >= 0) { affiche(trou); $('.erreur', page).textContent = E[trou].ok()[1]; return; }
  envoie();
});
function envoie() {
  const inv = c.code && etat().invitations.find((x) => x.code === c.code), par = c.confirme ? 'Membre ' + (lisCode(c.code)?.parrain || etat().moi.numero) : c.parrain.trim();
  const k = { id: id('k'), prenom: c.prenom.trim(), nom: c.nom.trim(), ville: c.ville.trim(), pays: c.pays.trim(), courriel: c.courriel, tel: c.tel, date: new Date().toISOString(), souhait: c.souhait, motif: c.motif.trim(), parrains: par ? [{ nom: par, lien: c.lien.trim(), confirme: c.confirme }] : [], piece: { ...c.piece, photos: [] }, portes: { majeur: true, charte: true, identite: false, preuve: false }, grille: {}, statut: 'attente', ici: true };
  etat().candidatures.unshift(k); if (inv) inv.statut = 'candidature';
  if (!garde()) dit('Le navigateur est plein : la photo du document n’a pas été gardée.');
  localStorage.removeItem(CLE); c = vide();
  page.innerHTML = `<h1>Demande envoyée</h1><p style="margin:12px 0 30px">Merci ${esc(k.prenom)}. Voici la suite.</p><ol class="etapes"><li class="ok"><b>Demande reçue</b><p>Aujourd’hui.</p></li><li><b>Vérification</b><p>${k.parrains.length ? 'Nous interrogeons le membre que vous citez et nous relisons' : 'Nous relisons'} votre preuve d’achat, sous deux jours ouvrés.</p></li><li><b>Appel de quinze minutes</b><p>Vous choisissez l’horaire.</p></li><li><b>Réponse écrite</b><p>Sous cinq jours ouvrés, avec la raison si c’est non.</p></li></ol>
<div class="essai"><span>Démonstration : rien n’a quitté votre appareil. Vous pouvez voir cette demande comme le propriétaire la verrait.</span><a class="l" href="../comite/index.html#demandes-${k.id}">Ouvrir dans le bureau</a></div><p style="margin-top:28px"><a class="b vide" href="../index.html">Retour au site</a></p>`;
  scrollTo(0, 0); page.focus({ preventScroll: true });
}
affiche(location.hash === '#invitation' ? 0 : c.etape, false);
if (location.hash === '#invitation') $('#parrain').focus();
