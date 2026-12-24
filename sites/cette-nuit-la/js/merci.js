// Livraison : la clé remise par Stripe ouvre le coffre, puis chaque fichier est fabriqué sur l'appareil.
import { charger, instant, calculer, astres } from './ciel.js';
import { reperes, fichierSon } from './son.js';
import { nomSons, maj } from './sons.js';
import { polices, affiche, toile, enBlob, enPDF, carteExterieur, carteInterieur } from './affiche.js';
import { encoder, decoder, signer, ouvrirCoffre } from './cadeau.js';
import { $, lang, racine, memoire, REGLAGES, mesure, consentement, prix, appIntegree } from './commun.js';
import { T, poserTextes } from './textes.js';

// La clé et le ciel arrivent dans l'adresse : on les lit, puis on les efface avant tout autre script.
const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), recue = h.get('k') || q.get('k'), session = q.get('session_id') || h.get('session_id'), ciel64 = h.get('d');
history.replaceState(null, '', location.pathname); document.title = T.titreMerci; poserTextes(); $('.marque').href = T.retour;
const main = $('main'), el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; return e; };
const toast = x => { const t = el('p', 'toast', x); t.setAttribute('role', 'status'); document.body.append(t); setTimeout(() => t.remove(), 4200); };
const seul = (titre, texte, bouton, href) => { const s = el('section', 'seul'), a = el('a', 'btn', bouton); a.href = href; s.append(el('h1', '', titre), el('p', 'recit', texte), a); main.replaceChildren(s); };

(async () => {
  const coffre = racine + 'data/coffre.json', c = recue ? await ouvrirCoffre(coffre, recue) : null; let droit = c, cle = recue; const gardee = memoire.lis('k');
  if (gardee && gardee !== recue) { const g = await ouvrirCoffre(coffre, gardee); if (g && (!droit || (droit.offre === 'affiche' && g.offre === 'complet'))) { droit = g; cle = gardee; } }
  if (!droit) { consentement(); return seul(T.sansH, T.sansP, T.sansB, racine + 'creer/'); }
  memoire.ecris('k', cle);
  if (c && /^cs_/.test(session || '')) { const vus = memoire.lis('achats') || []; if (!vus.includes(session)) { memoire.ecris('achats', [...vus, session].slice(-20)); mesure('Purchase', { currency: 'EUR', value: REGLAGES.offres[c.offre].prix, content_name: 'cette-nuit-la-' + c.offre }, session); } }
  consentement();
  let d = memoire.lis('d'); if (ciel64) try { d = decoder(ciel64); memoire.ecris('d', { ...d, fuseau: (memoire.lis('d') || {}).fuseau }); } catch (e) { console.error(e); }
  if (!d || !d.date || d.lat == null) return seul(T.refaireH, T.refaireP, T.refaireB, racine + 'creer/');
  await Promise.all([charger(racine + 'data/ciel.json'), polices()]);
  const t = d.min ? new Date(d.min * 6e4) : instant(d.date, d.heure, d.fuseau || 'Europe/Paris'); d.min = Math.round(+t / 6e4); const ciel = astres(calculer(t, d.lat, d.lon)), pa = reperes(ciel), complet = droit.offre === 'complet';
  const base = location.origin + new URL(racine, location.href).pathname, lien = complet ? base + 'c/#' + await signer(d, droit.signature) : '', acces = `${base}merci/#k=${cle}&d=${encoder(d)}`;
  const nom = (d.langue === 'en' ? 'that-night' : 'cette-nuit-la') + '-' + d.date, rendu = (W, H) => { const k = toile(W, H); affiche(k.getContext('2d'), W, H, d, ciel, pa); return k; };

  // Page
  const z = el('div', 'livre'), g = el('div'), cadre = el('div', 'cadre'), apercu = rendu(900, 1273); apercu.setAttribute('role', 'img'); apercu.setAttribute('aria-label', `${d.titre} ${d.prenoms || ''}`); cadre.append(apercu);
  g.append(el('h1', '', T.mH), el('p', 'recit', T.mSous)); if (appIntegree) { const n = el('div', 'note'); n.append(el('p', '', T.integre)); g.append(n); }
  const paquet = el('div', 'paquet'); g.append(paquet); z.append(cadre, g); main.replaceChildren(z);
  const coarse = matchMedia('(pointer:coarse)').matches;
  const remettre = async (f, b) => { // téléphone : feuille de partage (Photos, Fichiers) ; ordinateur : téléchargement
    if (coarse && f.type.startsWith('image/') && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const u = URL.createObjectURL(f); if (appIntegree && f.type.startsWith('image/')) { const p = el('div', 'photo'), i = el('img'), x = el('button', 'btn', T.fermer); i.src = u; i.alt = d.titre; x.type = 'button'; const l = el('div'); l.append(el('p', '', T.imprimer), x); x.addEventListener('click', () => p.remove()); p.append(l, i); document.body.append(p); return; }
    const a = el('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 12e4);
  };
  const piece = (titre, note, nomF, type, fabrique) => {
    const r = el('div', 'piece'), x = el('div'), b = el('button', 'btn', T.faire); b.type = 'button'; b.setAttribute('aria-label', `${T.faire} : ${titre}`); x.append(el('b', '', titre), el('small', '', note)); r.append(x, b); paquet.append(r); let f = null;
    b.addEventListener('click', async () => { if (f) return remettre(f, b); b.disabled = true; b.textContent = T.prep; await new Promise(ok => setTimeout(ok, 60)); try { f = new File([await fabrique(x => { b.textContent = `${Math.round(x * 100)} %`; })], nomF, { type }); b.disabled = false; b.textContent = T.pret; if (!(coarse && type.startsWith('image/'))) await remettre(f, b); } catch (e) { console.error(e); b.disabled = false; b.textContent = T.faire; toast(T.echec); } });
  };
  const ecrire = async (x, ok) => { try { await navigator.clipboard.writeText(x); toast(ok); } catch (e) { const i = el('textarea'); i.value = x; document.body.append(i); i.select(); document.execCommand('copy'); i.remove(); toast(ok); } };
  const petit = (t, fn, or) => { const b = el('button', 'btn' + (or ? ' or' : ''), t); b.type = 'button'; b.addEventListener('click', fn); return b; };
  if (complet) {
    paquet.append(el('h2', '', T.mCad)); const r = el('div', 'piece'), x = el('div'), l = el('div', 'trois'), ouvre = el('a', 'btn', T.ouvrir); x.append(el('b', '', T.lien), el('small', '', T.lienn)); ouvre.href = lien; ouvre.target = '_blank'; ouvre.rel = 'noopener';
    l.append(petit(T.envoyer, async () => { if (navigator.share) { try { await navigator.share({ text: T.partage, url: lien }); return; } catch (e) { if (e.name === 'AbortError') return; } } location.href = 'https://wa.me/?text=' + encodeURIComponent(T.partage + ' ' + lien); }, true), petit(T.copier, () => ecrire(lien, T.copie)), ouvre); r.append(x, l); r.id = 'lien'; r.dataset.lien = lien; paquet.append(r);
    piece(T.carte, T.carten, nom + '-carte.pdf', 'application/pdf', async () => { const a = toile(3508, 2480), b = toile(3508, 2480); carteExterieur(a.getContext('2d'), 3508, 2480, d, ciel, pa); carteInterieur(b.getContext('2d'), 3508, 2480, d, lien); return enPDF([{ toile: a, mm: [297, 210] }, { toile: b, mm: [297, 210] }]); });
    piece(T.son, T.sonn(maj(nomSons(d, lang))), nom + '-son.mp3', 'audio/mpeg', suivi => fichierSon(d, suivi));
  }
  paquet.append(el('h2', '', T.mAff)); const A = mm => async () => enPDF([{ toile: rendu(3400, 4809), mm }]);
  piece(T.a4, T.a4n, nom + '-A4.pdf', 'application/pdf', A([210, 297])); piece(T.a3, T.a3n, nom + '-A3.pdf', 'application/pdf', A([297, 420]));
  piece(T.p30, T.p30n, nom + '-30x40.jpg', 'image/jpeg', () => enBlob(rendu(3543, 4724), 'image/jpeg', .93)); piece(T.fond, T.fondn, nom + '-fond.jpg', 'image/jpeg', () => enBlob(rendu(1290, 2796), 'image/jpeg', .94));
  const m = el('a', 'lien', T.modifier); m.href = racine + 'creer/'; paquet.append(m);
  if (!complet && droit.suite) { const n = el('section', 'note bleue'), a = el('a', 'btn', `${T.suiteB} ${prix(REGLAGES.offres.complet.prix - REGLAGES.offres.affiche.prix)}`); a.href = droit.suite + '?locale=' + lang; n.append(el('h2', '', T.suiteH), el('p', '', T.suiteP), a); g.append(n); }
  const s = el('section', 'note'); s.append(el('h2', '', T.secours), el('p', '', `${T.secoursP} ${T.recu}`), petit(T.secoursB, () => ecrire(acces, T.copie))); g.append(s);
})().catch(e => { console.error(e); seul(T.sansH, T.echec, T.sansB, racine + 'creer/'); });
