/* La démonstration : toute la plateforme tourne dans le navigateur, avec les mêmes fonctions que le serveur. */
import { EXEMPLES } from './exemples.js';
import { abo, recu, lecons, duree, slug, verifierCours, pretAEnvoyer, REGLES } from './regles.js';
import * as stock from './stock.js';

const RACINE = new URL('../', import.meta.url).href, CLE = 'batima-2';
const VIDE = { moi: null, progres: {}, notes: [], questions: [], favoris: [], avis: [], minutes: {}, exemple: false };
const media = (n, ext) => `${RACINE}videos/${n}.${ext}`;
let E = { ...VIDE }; try { E = { ...VIDE, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch {}
const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch {} };
const id = () => Math.random().toString(36).slice(2, 10);
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ilya = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return jour(d); };
const refus = (code, m) => Object.assign(new Error(m), { code });
const abonne = () => !!E.moi?.abo && E.moi.abo.fin > Date.now();
const connecte = () => { if (!E.moi) throw refus('entrer', 'Connecte-toi d’abord.'); return E.moi; };

const miens = () => stock.lireTout('cours');
const un = async (x) => EXEMPLES.find((c) => c.id === x || c.slug === x) || (await miens()).find((c) => c.id === x || c.slug === x);
const montrer = (c) => ({ ...structuredClone(c), image: c.exemple && c.image ? media(c.image, 'webp') : c.image, boucle: c.boucle ? media(`boucle-${c.boucle}`, 'mp4') : null, mien: !c.exemple, avis: E.avis.filter((a) => a.cours === c.id), formateur: c.exemple ? c.formateur : { slug: 'moi', nom: E.moi?.formateur?.nom || E.moi?.prenom || 'Toi', metier: E.moi?.formateur?.metier || '', bio: E.moi?.formateur?.bio || '', photo: E.moi?.formateur?.photo } });
const resume = (c) => { const m = montrer(c), l = lecons(c); delete m.sections; return { ...m, lecons: l.length, duree: duree(c), gratuit: l.find((x) => x.gratuit)?.id }; };

export const api = {
  mode: 'demo',
  async moi() { return E.moi ? { ...E.moi, abonne: abonne(), equipe: true, exemple: E.exemple } : null; },
  async entrer({ prenom, courriel }) { E.moi = { prenom: prenom.trim().slice(0, 40), courriel: courriel || '', depuis: Date.now(), abo: null, formateur: null }; garder(); return { ok: true }; },
  async sortir() { E.moi = null; garder(); },
  async profil(p) { Object.assign(connecte(), { prenom: p.prenom.trim().slice(0, 40) }); garder(); },
  async toutEffacer() { E = structuredClone(VIDE); localStorage.removeItem(CLE); await stock.vider().catch(() => {}); },
  async exporter() { return { ...E, cours: await miens() }; },

  /* apprendre */
  async catalogue() { return [...(await miens()).filter((c) => c.statut === 'publie'), ...EXEMPLES].map(resume); },
  async cours(x) { const c = await un(x); if (!c || (c.statut !== 'publie' && c.exemple)) throw refus('absent', 'Ce cours n’existe pas ou plus.'); return montrer(c); },
  async source(x, lid) {
    const c = await un(x), l = c && lecons(c).find((y) => y.id === lid); if (!l) throw refus('absent', 'Cette leçon n’existe pas.');
    if (!l.gratuit && !abonne() && c.exemple) throw refus('abonnement', 'Cette leçon est comprise dans l’abonnement.');
    if (c.exemple) return { url: media(l.video, 'mp4'), poster: media(l.video, 'webp'), soustitres: media(l.video, 'vtt') };
    const f = l.video && await stock.lire('fichiers', l.video); if (!f) throw refus('absent', 'La vidéo n’est plus dans ce navigateur.');
    return { url: URL.createObjectURL(f), poster: l.poster, soustitres: l.soustitres ? URL.createObjectURL(new Blob([l.soustitres], { type: 'text/vtt' })) : null };
  },
  async progres() { return structuredClone(E.progres); },
  async avancer(cid, lid, { position = 0, plus = 0, fini }) {
    const p = (E.progres[cid] ||= {}), l = (p[lid] ||= { position: 0, vu: 0 }); Object.assign(l, { position, vu: l.vu + plus, maj: Date.now() }); if (fini) l.fini ||= Date.now();
    if (plus) { const j = (E.minutes[jour()] ||= {}); j[`${cid}/${lid}`] = (j[`${cid}/${lid}`] || 0) + plus; } garder();
  },
  async semaine() { return Array.from({ length: 7 }, (_, i) => ({ jour: ilya(6 - i), secondes: Object.values(E.minutes[ilya(6 - i)] || {}).reduce((a, b) => a + b, 0) })); },
  async notes(cid) { return E.notes.filter((n) => !cid || n.cours === cid).sort((a, b) => cid ? a.t - b.t : b.le - a.le); },
  async noter(n) { connecte(); const x = { ...n, id: id(), le: Date.now() }; E.notes.push(x); garder(); return x; },
  async effacerNote(i) { E.notes = E.notes.filter((n) => n.id !== i); garder(); },
  async questions(cid) { return E.questions.filter((q) => !cid || q.cours === cid).sort((a, b) => a.t - b.t); },
  async demander(q) { const m = connecte(), x = { ...q, id: id(), le: Date.now(), de: m.prenom }; E.questions.push(x); garder(); return x; },
  async repondre(i, reponse) { const q = E.questions.find((x) => x.id === i); if (q) Object.assign(q, { reponse, reponduLe: Date.now() }); garder(); },
  async donnerAvis(cid, note, texte) { const m = connecte(); E.avis = E.avis.filter((a) => a.cours !== cid); E.avis.push({ cours: cid, note, texte, de: m.prenom, le: Date.now() }); garder(); },
  async favoris() { return [...E.favoris]; },
  async favori(cid) { E.favoris = E.favoris.includes(cid) ? E.favoris.filter((x) => x !== cid) : [...E.favoris, cid]; garder(); return E.favoris.includes(cid); },
  async abonner(i) { const a = abo(i), d = new Date(Math.max(Date.now(), E.moi?.abo?.fin || 0)); connecte(); d.setMonth(d.getMonth() + a.duree); E.moi.abo = { id: i, depuis: Date.now(), fin: +d }; garder(); return { ok: true }; },
  async rendre() { connecte().abo = null; garder(); },

  /* enseigner */
  async enseigner(p) { connecte().formateur = { ...E.moi.formateur, ...p, code: slug(p.nom || E.moi.prenom) }; garder(); return E.moi.formateur; },
  async mesCours() { const l = (await miens()).sort((a, b) => b.maj - a.maj); return [...l, ...(E.exemple ? ['portefeuille-en-cuir', 'roue-bloquee-batterie-faible'].map((x) => ({ ...EXEMPLES.find((c) => c.id === x), demo: true })) : [])].map((c) => ({ ...montrer(c), demo: c.demo })); },
  async monCours(x) { const c = await stock.lire('cours', x); if (!c) throw refus('absent', 'Ce cours n’existe pas.'); return structuredClone(c); },
  async creer({ titre, cat }) { connecte(); const c = { id: id(), titre, cat, slug: slug(titre), accroche: '', description: '', niveau: 'debutant', langue: 'dz', acquis: ['', '', ''], prerequis: [''], pourqui: '', image: null, statut: 'brouillon', maj: Date.now(), sections: [{ id: id(), titre: 'Pour commencer', lecons: [] }] }; await stock.ecrire('cours', c); return c; },
  async enregistrer(c) { c.maj = Date.now(); if (c.statut !== 'publie') c.slug = slug(c.titre) + (EXEMPLES.some((x) => x.slug === slug(c.titre)) ? `-${c.id.slice(0, 3)}` : ''); await stock.ecrire('cours', structuredClone(c)); return c; },
  async televerser(cid, lid, fichier, suivi) { const k = `${cid}-${lid}-${id()}`; navigator.storage?.persist?.().catch(() => {}); await stock.ecrire('fichiers', fichier, k); suivi?.(1); return { video: k, taille: fichier.size }; },
  async oterVideo(k) { if (k) await stock.effacer('fichiers', k).catch(() => {}); },
  async supprimer(x) { const c = await stock.lire('cours', x); for (const l of lecons(c)) if (l.video) await stock.effacer('fichiers', l.video); await stock.effacer('cours', x); },
  async envoyer(x) { const c = await stock.lire('cours', x); if (!pretAEnvoyer(c)) throw refus('incomplet', verifierCours(c).find((y) => y.bloque).texte); Object.assign(c, { statut: 'relecture', envoyeLe: Date.now(), retour: null }); await stock.ecrire('cours', c); return c; },
  async retirer(x) { const c = await stock.lire('cours', x); c.statut = 'brouillon'; await stock.ecrire('cours', c); return c; },
  async chiffres() {
    const m = (await miens()), j30 = Array.from({ length: 30 }, (_, i) => ilya(29 - i)), mois = jour().slice(0, 7);
    const tot = {}; let mienMois = 0, toutMois = 0; const jours = j30.map((j) => ({ jour: j, secondes: 0 }));
    for (const [j, l] of Object.entries(E.minutes)) for (const [k, s] of Object.entries(l)) { const c = m.find((x) => k.startsWith(`${x.id}/`)); if (j.startsWith(mois)) toutMois += s; if (!c) continue; if (j.startsWith(mois)) mienMois += s; tot[c.id] = (tot[c.id] || 0) + s; const r = jours.find((x) => x.jour === j); if (r) r.secondes += s; }
    const a = abo(E.moi?.abo?.id || 'an'); let gain = toutMois ? recu(a.da / a.duree).formateurs * mienMois / toutMois : 0, cours = m.filter((c) => c.statut === 'publie').map((c) => ({ id: c.id, titre: c.titre, cat: c.cat, secondes: tot[c.id] || 0, eleves: tot[c.id] ? 1 : 0, finis: 0 })), eleves = mienMois ? 1 : 0;
    if (E.exemple) { /* chiffres inventés, annoncés comme tels à l'écran */
      jours.forEach((x, i) => { x.secondes += Math.round((40 + i * 5 + 34 * Math.sin(i * .9) + ([5, 6].includes(new Date(x.jour).getDay()) ? 55 : 0)) * 60); });
      const s = jours.reduce((t, x) => t + x.secondes, 0); cours.push({ id: 'portefeuille-en-cuir', titre: 'Fabriquer un portefeuille en cuir', cat: 'artisanat', secondes: Math.round(s * .64), eleves: 118, finis: 41, exemple: true }, { id: 'roue-bloquee-batterie-faible', titre: 'Roue bloquée, batterie faible : fais-le toi-même', cat: 'mecanique', secondes: Math.round(s * .36), eleves: 73, finis: 30, exemple: true });
      eleves += 164; gain += 164 * recu(700).formateurs * .31;
    }
    return { exemple: E.exemple, jours, cours, eleves, secondes: jours.reduce((t, x) => t + x.secondes, 0), gain, versements: E.exemple ? [{ mois: 'novembre', da: 11840, etat: 'Versé le 10' }, { mois: 'octobre', da: 7260, etat: 'Versé le 10' }] : [] };
  },
  async mesQuestions() { const m = await miens(), q = E.questions.filter((x) => m.some((c) => c.id === x.cours)).map((x) => ({ ...x, titre: m.find((c) => c.id === x.cours).titre })); return [...q, ...(E.exemple ? E.questions.filter((x) => x.recue).map((x) => ({ ...x, titre: EXEMPLES.find((c) => c.id === x.cours).titre })) : [])].sort((a, b) => b.le - a.le); },

  /* équipe */
  async aRelire() { return (await miens()).filter((c) => c.statut === 'relecture').sort((a, b) => a.envoyeLe - b.envoyeLe).map(montrer); },
  async enLigne() { return this.catalogue(); },
  async decider(x, ok, retour) { const c = await stock.lire('cours', x); Object.assign(c, ok ? { statut: 'publie', publieLe: Date.now(), retour: null } : { statut: 'a_revoir', retour }); await stock.ecrire('cours', c); },
  async formateurs() { const m = await miens(); return [...(E.moi?.formateur ? [{ nom: E.moi.formateur.nom, metier: E.moi.formateur.metier, cours: m.filter((c) => c.statut === 'publie').length, attente: m.filter((c) => c.statut === 'relecture').length }] : []), ...EXEMPLES.map((c) => ({ nom: c.formateur.nom, metier: c.formateur.metier, cours: 1, attente: 0, exemple: true }))]; },
  async argent() { const a = E.moi?.abo && abo(E.moi.abo.id), r = a && recu(a.da); return { abonnes: a ? 1 : 0, encaisse: a?.da || 0, recu: r || recu(0), seuil: REGLES.seuilDa }; },

  /* remplir un compte d'exemple, pour visiter sans tout faire à la main */
  async remplir() {
    if (E.exemple) return; const t = Date.now(), h = 36e5;
    E.moi = { prenom: E.moi?.prenom || 'Samia', courriel: '', depuis: t - 40 * 24 * h, abo: { id: 'an', depuis: t - 40 * 24 * h, fin: t + 325 * 24 * h }, formateur: E.moi?.formateur || { nom: 'Atelier d’exemple', metier: 'Compte inventé pour la visite', bio: 'Ce profil sert à montrer l’espace formateur.', code: 'atelier-exemple' }, ...(E.moi?.abo ? { abo: E.moi.abo } : {}) }; E.exemple = true;
    const fini = (x, ls, der, pos) => { E.progres[x] = {}; ls.forEach((l, i) => { E.progres[x][l] = { position: 0, vu: 60, fini: t - (9 - i) * 20 * h, maj: t - (9 - i) * 20 * h }; }); if (der) E.progres[x][der] = { position: pos, vu: pos, maj: t - h * (x.startsWith('dess') ? 2 : 26) }; };
    fini('dessiner-dans-krita', ['dessin-1', 'dessin-2'], 'dessin-3', 38); fini('portefeuille-en-cuir', ['cuir-1'], 'cuir-2', 21); fini('le-marketing-simplement', ['marketing-1', 'marketing-2', 'marketing-3']);
    [9, 0, 14, 22, 6, 18, 11].forEach((m, i) => { if (m) E.minutes[ilya(6 - i)] = { ...(E.minutes[ilya(6 - i)] || {}), 'dessiner-dans-krita/dessin-1': m * 60 }; });
    E.favoris = [...new Set([...E.favoris, 'pain-au-levain-sans-petrir', 'premier-personnage-3d-blender'])];
    E.notes.push({ id: id(), cours: 'dessiner-dans-krita', lecon: 'dessin-1', t: 29, texte: 'Ctrl + Y pour passer en gris, encore Ctrl + Y pour revenir.', le: t - 50 * h }, { id: id(), cours: 'dessiner-dans-krita', lecon: 'dessin-3', t: 14, texte: 'Outil Transformation, clic droit, puis « Liquify ».', le: t - 2 * h }, { id: id(), cours: 'portefeuille-en-cuir', lecon: 'cuir-1', t: 22, texte: 'Acheter une règle en métal avant de commencer.', le: t - 30 * h });
    E.questions.push({ id: id(), cours: 'portefeuille-en-cuir', lecon: 'cuir-1', t: 31, texte: 'Un cuir de 2 mm, ça marche aussi pour les poches ?', de: 'Un élève d’exemple', le: t - 5 * h, recue: true }, { id: id(), cours: 'roue-bloquee-batterie-faible', lecon: 'meca-4', t: 18, texte: 'En dessous de combien de volts il faut changer la batterie ?', de: 'Un élève d’exemple', le: t - 27 * h, recue: true });
    garder();
  },
};
