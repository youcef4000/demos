// Déposer une pièce, en six gestes. Le brouillon reste sur l'appareil.
import { etat, garde, id } from '../js/magasin.js';
import { TIROIRS, ETATS, TARIF, commission, euros, vigilance, indiceProvenance, manquePourSoumettre, documents } from '../js/regles.js';
import { MAISONS } from '../js/donnees.js';
import { $, $$, esc, src, dit, photo, jauge, lignesDossier, brancheDossier } from '../js/commun.js';

const CLE = 'devolu.brouillon';
const vide = () => ({ id: id('p'), etape: 0, categorie: '', maison: '', titre: '', matiere: '', couleur: '', annee: '', mesures: '', etat: '', mot: '', defauts: '', docs: [], fichiers: {}, photos: [], prix: '', negociable: true, voilee: etat().moi.reglages.voile });
let b = null;
const lis = () => { try { const t = localStorage.getItem(CLE); if (t) return { ...vide(), ...JSON.parse(t) }; } catch { /* rien */ } return vide(); };
const note = () => { try { localStorage.setItem(CLE, JSON.stringify(b)); } catch (e) { if (e?.name === 'QuotaExceededError') dit('Ce navigateur est plein : retirez une photo pour garder le brouillon.'); } };
/** Prépare un dépôt à partir d'une pièce du coffre. */
export function brouillonDepuis(c) { b = { ...vide(), categorie: c.categorie, maison: c.maison, titre: c.titre, etat: c.etat, docs: [...c.docs], fichiers: { ...(c.fichiers || {}) }, photos: [...c.photos], prix: c.valeur || '', coffre: c.id, etape: 1 }; note(); }

const champ = (n, nom, o = {}) => `<div class="champ"><label for="${n}">${nom}</label><input type="text" id="${n}" data-k="${n}" value="${esc(b[n])}" maxlength="90" ${o.liste ? `list="${o.liste}"` : ''} autocomplete="off">${o.aide ? `<small>${o.aide}</small>` : ''}</div>`;
const vues = () => TIROIRS[b.categorie]?.vues || TIROIRS.autre.vues;
// Photos d'exemple, pour essayer sans rien sortir du placard
const MODELES = { sacs: 'sac', montres: 'montre', joaillerie: 'bague', chaussures: 'escarpins' };

const ETAPES = [
  { nom: 'Le tiroir', titre: 'Dans quel tiroir la range-t-on ?', dit: 'Le tiroir choisi décide des papiers et des photos qu’on vous demandera ensuite.',
    html: () => `<fieldset><legend class="vh">Tiroir</legend><div class="choix larges">${Object.entries(TIROIRS).map(([k, t]) => `<label><input type="radio" name="categorie" value="${k}" ${b.categorie === k ? 'checked' : ''}><span>${t.nom}</span><small>${t.exemples}</small></label>`).join('')}</div></fieldset>`,
    ok: () => (b.categorie ? '' : 'Choisissez un tiroir. En cas de doute, prenez le tiroir libre.') },
  { nom: 'La pièce', titre: 'Présentez-la.', dit: 'Précis et honnête : c’est ce que l’expert comparera à la pièce.',
    html: () => `<div class="pile"><div class="deux">${champ('maison', 'Maison ou créateur', { liste: 'maisons' })}${champ('titre', 'Nom de la pièce', { aide: 'Modèle et taille, comme sur le ticket.' })}${champ('matiere', 'Matière')}${champ('couleur', 'Couleur')}${champ('annee', 'Année d’achat')}${champ('mesures', TIROIRS[b.categorie]?.mesures || 'Mesures')}</div><datalist id="maisons">${MAISONS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
<fieldset><legend style="margin-bottom:10px">État</legend><div class="choix larges">${Object.entries(ETATS).map(([k, s]) => `<label><input type="radio" name="etat" value="${k}" ${b.etat === k ? 'checked' : ''}><span>${s.nom}</span><small>${s.dit}</small></label>`).join('')}</div></fieldset>
<div class="champ"><label for="defauts">Défauts visibles</label><textarea id="defauts" data-k="defauts" maxlength="300" style="min-height:84px" placeholder="Une rayure, un fil, un angle marqué… ou aucun.">${esc(b.defauts)}</textarea></div><div class="champ"><label for="mot">Son histoire, en une phrase ou deux</label><textarea id="mot" data-k="mot" maxlength="240" style="min-height:84px">${esc(b.mot)}</textarea><small>Facultatif. Les pièces racontées trouvent plus vite leur membre.</small></div></div>`,
    ok: () => (!b.maison.trim() ? 'Indiquez la maison.' : !b.titre.trim() ? 'Donnez un nom à la pièce.' : !b.etat ? 'Choisissez l’état.' : '') },
  { nom: 'Le dossier', titre: 'Qu’avez-vous gardé ?', dit: 'Ticket, certificat, boîte : chaque élément monte l’indice, et le prix avec. Avant qu’une photo de document soit gardée, vous masquez votre nom et votre carte.',
    html: () => `<div class="pile"><div id="dj">${jauge(b)}</div><ul class="dossier-liste" id="dd">${lignesDossier(b)}</ul></div>`,
    branche: () => brancheDossier($('#dd'), b, () => { note(); $('#dd').innerHTML = lignesDossier(b); $('#dj').innerHTML = jauge(b); }),
    ok: () => { const i = indiceProvenance(b.categorie, b.docs); return !i.cle ? 'Il faut au moins une preuve : ticket, facture, garantie, certificat ou titre de propriété.' : documents(b.categorie).some((d) => d.cle && b.fichiers[d.id]) ? '' : 'Ajoutez la photo de votre preuve d’achat ou de votre certificat.'; } },
  { nom: 'Les photos', titre: 'Six vues, à la lumière du jour.', dit: 'Posez la pièce sur un fond uni, près d’une fenêtre, sans flash. Trois photos suffisent pour déposer, six rassurent.',
    html: () => `<div class="pile"><div class="prises">${vues().map((v, k) => `<div class="prise ${b.photos[k] ? 'prete' : ''}">${b.photos[k] ? `<img src="${src(b.photos[k], true)}" alt="${v}"><span class="legende">${v}</span><button type="button" class="prise-x" data-ote="${k}" aria-label="Retirer la photo : ${v}"><svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" fill="none" stroke-width="1.5"/></svg></button>` : `<label style="position:absolute;inset:0;cursor:pointer;display:grid;place-content:center;justify-items:center;gap:8px;padding:10px"><input type="file" accept="image/*" data-photo="${k}" class="vh"><svg viewBox="0 0 40 50" width="40" height="50" aria-hidden="true"><path d="M2 12V2h10M28 2h10v10M38 38v10H28M12 48H2V38M20 19v12M14 25h12" fill="none" stroke="var(--laiton)" stroke-width="1.4"/></svg><span>${v}</span></label>`}</div>`).join('')}</div>${b.photos.filter(Boolean).length ? '' : '<div class="demo-bloc"><p>Rien sous la main ? Essayez avec les photos d’exemple.</p><button type="button" class="lien" data-modeles>Remplir les photos</button></div>'}</div>`,
    ok: () => (b.photos.filter(Boolean).length >= 3 ? '' : 'Ajoutez au moins trois photos.') },
  { nom: 'Le prix', titre: 'Combien pour s’en séparer ?', dit: 'Vous fixez le prix. La commission comprend l’expertise, le coursier assuré et la garde du paiement.',
    html: () => `<div class="pile"><div class="champ" style="max-width:300px"><label for="prix">Votre prix, en euros</label><input type="number" id="prix" data-k="prix" inputmode="numeric" min="${TARIF.valeurMin}" step="1" value="${esc(b.prix)}" style="font:400 1.8rem/1 var(--titre);min-height:64px"></div><div class="decompte" id="dc"></div>
<div class="reglages"><label class="coche"><span>J’accepte les offres<small>À partir de ${Math.round(TARIF.offreMin * 100)} % de votre prix. En dessous, vous ne les verrez pas.</small></span><input type="checkbox" id="negociable" ${b.negociable ? 'checked' : ''}></label><label class="coche"><span>Vente voilée<small>La maison et les photos restent cachées. Un membre doit lever le voile, et vous savez lequel.</small></span><input type="checkbox" id="voilee" ${b.voilee ? 'checked' : ''}></label></div></div>`,
    branche: decompte,
    ok: () => (Number(b.prix) >= TARIF.valeurMin ? '' : `Le cabinet accueille les pièces à partir de ${euros(TARIF.valeurMin)}.`) },
  { nom: 'Relecture', titre: 'Prête à quitter la maison ?', dit: 'Le bureau relit le dossier sous deux jours. La pièce, elle, ne bouge pas tant qu’elle n’est pas vendue.',
    html: () => { const m = manquePourSoumettre({ ...b, photos: b.photos.filter(Boolean) }), c = commission(b.prix);
      return `<div class="pile">${m.length ? `<div class="note"><b>Il manque encore</b>${m.join(', ')}.</div>` : ''}<dl class="recap">${[['Tiroir', TIROIRS[b.categorie]?.nom, 0], ['Pièce', `${esc(b.maison)}, ${esc(b.titre)}<br>${[b.matiere, b.couleur, b.annee, b.mesures].filter(Boolean).map(esc).join(', ')}`, 1], ['État', `${ETATS[b.etat]?.nom || ''}. ${esc(b.defauts)}`, 1], ['Dossier', `${b.docs.length} élément${b.docs.length > 1 ? 's' : ''}, indice ${indiceProvenance(b.categorie, b.docs).indice} sur 100`, 2], ['Photos', `${b.photos.filter(Boolean).length} sur ${vues().length}`, 3], ['Prix', `${euros(b.prix)}, dont ${euros(c.net)} pour vous<br>${b.negociable ? 'Offres acceptées' : 'Prix ferme'}${b.voilee ? ', vente voilée' : ''}`, 4]].map(([a, t, n]) => `<div><dt>${a}</dt><dd>${t || ''}</dd><button type="button" class="lien" data-vers="${n}" aria-label="Modifier : ${a}">Modifier</button></div>`).join('')}</dl>${vigilance(b) ? '<div class="note"><b>Plus de 10 000 €</b>La loi demande un contrôle d’identité renforcé pour cette pièce. Le bureau vous enverra le lien du prestataire.</div>' : ''}</div>`; },
    ok: () => { const m = manquePourSoumettre({ ...b, photos: b.photos.filter(Boolean) }); return m.length ? `Il manque : ${m.join(', ').toLowerCase()}.` : ''; } },
];

function decompte() {
  const c = commission(b.prix), p = Number(b.prix) || 0, part = p ? Math.round((c.commission / p) * 1000) / 10 : TARIF.commission * 100;
  $('#dc').innerHTML = `<dl><div><dt>Votre prix</dt><dd>${euros(p)}</dd></div><div><dt>Commission, ${String(part).replace('.', ',')} %</dt><dd>${c.commission ? '−\u202f' : ''}${euros(c.commission)}</dd></div><div class="net"><dt>Vous toucherez</dt><dd>${euros(c.net)}</dd></div></dl><p class="aide" style="margin-top:10px">${Math.round(TARIF.commission * 100)} %, avec un minimum de ${euros(TARIF.minimum)} et un maximum de ${euros(TARIF.plafond)}.</p>`;
}

export function vueDeposer(z) {
  b = lis();
  const affiche = (n = b.etape, focus = true) => {
    b.etape = Math.max(0, Math.min(ETAPES.length - 1, n)); note();
    const e = ETAPES[b.etape], der = b.etape === ETAPES.length - 1;
    z.innerHTML = `<div class="depot"><ol class="etapes" aria-hidden="true">${ETAPES.map((_, i) => `<li class="${i < b.etape ? 'fait' : i === b.etape ? 'ici' : ''}"></li>`).join('')}</ol><p class="doux">${e.nom}, étape ${b.etape + 1} sur ${ETAPES.length}</p><h1>${e.titre}</h1><p class="chapeau">${e.dit}</p><form novalidate>${e.html()}<p class="erreur" role="alert" style="margin-top:16px"></p><div class="d-pied">${b.etape ? '<button type="button" class="bouton fin" data-vers="retour">Revenir</button>' : '<button type="button" class="lien" data-jette>Repartir de zéro</button>'}<button class="bouton">${der ? 'Confier au bureau' : 'Continuer'}</button></div></form></div>`;
    e.branche?.();
    if (focus) { scrollTo(0, 0); z.focus({ preventScroll: true }); }
  };
  affiche(b.etape, false);
  z.oninput = (e) => {
    const t = e.target;
    if (t.dataset.k) b[t.dataset.k] = t.dataset.k === 'prix' ? Math.round(+t.value) || '' : t.value;
    if (t.name === 'categorie' && b.categorie !== t.value) { b.categorie = t.value; b.docs = []; b.fichiers = {}; b.photos = []; }
    if (t.name === 'etat') b.etat = t.value;
    if (t.id === 'negociable' || t.id === 'voilee') b[t.id] = t.checked;
    if (t.id === 'prix') decompte();
    $('.erreur', z).textContent = ''; note();
  };
  z.addEventListener('change', async (e) => {
    const k = e.target.dataset.photo; if (k === undefined || !e.target.files[0]) return;
    try { b.photos[k] = await photo(e.target.files[0]); affiche(b.etape, false); } catch (x) { dit(x.message); }
  });
  z.onclick = (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.vers) affiche(t.dataset.vers === 'retour' ? b.etape - 1 : +t.dataset.vers);
    if (t.dataset.ote) { b.photos[t.dataset.ote] = null; affiche(b.etape, false); }
    if ('jette' in t.dataset) { b = vide(); affiche(0); dit('Brouillon effacé.'); }
    if ('modeles' in t.dataset) { const m = MODELES[b.categorie] || 'sac'; b.photos = [m, `${m}-1`, `${m}-2`, `${m}-3`]; affiche(b.etape, false); }
  };
  z.onsubmit = (e) => {
    e.preventDefault();
    const ko = ETAPES[b.etape].ok();
    if (ko) { $('.erreur', z).textContent = ko; $('.erreur', z).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    if (b.etape < ETAPES.length - 1) return affiche(b.etape + 1);
    const m = etat().moi, { etape, coffre, ...p } = b;
    const neuve = { ...p, photos: b.photos.filter(Boolean), prix: Number(b.prix), vendeur: { numero: m.numero, ville: m.ville, depuis: m.depuis, ventes: etat().ventes.filter((v) => v.role === 'vendeur' && v.etape === 5).length }, statut: 'expertise', soumis: new Date().toISOString() };
    etat().pieces.unshift(neuve);
    if (!garde()) { etat().pieces.shift(); garde(); $('.erreur', z).textContent = 'Ce navigateur n’a plus de place pour ces photos. Retirez-en une ou deux et recommencez.'; return; }
    if (coffre) { const i = etat().coffre.findIndex((c) => c.id === coffre); if (i >= 0) etat().coffre.splice(i, 1); garde(); }
    try { localStorage.removeItem(CLE); } catch { /* rien */ }
    b = null; location.hash = `#piece-${neuve.id}`; dit('Votre pièce est confiée au bureau.');
  };
}
