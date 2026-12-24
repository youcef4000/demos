// L'atelier : il envoie les demandes au fournisseur, suit leur avancée, range les fichiers, contrôle le produit
// et rend les crédits quand le résultat n'est pas à la hauteur. Tout est dans la base : on peut le redémarrer à tout moment.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { compose } from '../../sites/filmini/js/recettes.js';
import { Panne, typeDe } from './fournisseur.mjs';

const MIN = 6e4, lancer = promisify(execFile);
export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', webm: 'video/webm' };
export const enUri = (b, type) => `data:${MIME[type]};base64,${b.toString('base64')}`;
const SEUIL = 5; // en dessous, le produit n'est pas assez ressemblant : crédits rendus

// Quatre instants de la vidéo, plus une image d'aperçu. Sans ffmpeg, la vidéo est livrée sans contrôle.
export async function instants(video, duree) {
  const d = await mkdtemp(join(tmpdir(), 'filmini-')), f = join(d, 'v.mp4');
  try {
    await writeFile(f, video); const l = [];
    for (const [i, p] of [0.2, 0.45, 0.7, 0.94].entries()) { const s = join(d, `${i}.jpg`); /* un instant manqué ne perd pas les autres */ await lancer('ffmpeg', ['-v', 'error', '-ss', (duree * p).toFixed(2), '-i', f, '-frames:v', '1', '-vf', "scale='min(768,iw)':-2", '-q:v', '4', '-y', s], { timeout: 40000 }).catch((e) => { if (e.code === 'ENOENT') throw e; }); l.push(await readFile(s).catch(() => null)); }
    return l.filter(Boolean);
  } finally { await rm(d, { recursive: true, force: true }); }
}

// Ce que certains modèles ne savent pas rendre : une image légère, une vidéo vraiment muette. Sans ffmpeg, le fichier est livré tel quel.
export async function finir(b, type, { muet = false } = {}) {
  const lourd = type === 'png' && b.length > 1.5e6; if (!lourd && !(muet && type === 'mp4')) return b;
  const d = await mkdtemp(join(tmpdir(), 'filmini-')), a = join(d, `a.${type}`), z = join(d, lourd ? 'z.jpg' : 'z.mp4');
  try { await writeFile(a, b); await lancer('ffmpeg', ['-v', 'error', '-i', a, ...(lourd ? ['-q:v', '2', '-pix_fmt', 'yuvj444p'] : ['-an', '-c', 'copy', '-movflags', '+faststart']), '-y', z], { timeout: 60000 }); return await readFile(z); } catch (e) { console.error('finition', e.message); return b; } finally { await rm(d, { recursive: true, force: true }); }
}

export class Atelier {
  // sources : les fournisseurs branchés, dans l'ordre de préférence ; veille : quels modèles pour quel niveau
  constructor({ base, sources, veille, regard, dossier, crediter, prevenir = () => {}, maintenant = Date.now, extraire = instants, parallele = 24 }) {
    Object.assign(this, { $: base, sources, veille, regard, dossier, crediter, prevenir, maintenant, extraire, parallele }); this.pris = new Set(); this.pauses = new Map(); this.absents = new Map(); this.signales = new Set();
  }
  get prets() { return Object.entries(this.sources).filter(([, s]) => s.pret).map(([k]) => k); }
  // Un message si plus aucun fournisseur n'accepte les demandes, '' tant qu'il en reste un.
  get panne() { const l = this.prets; return l.length && l.every((k) => this.pauses.has(k)) ? this.pauses.get(l[0]).message : ''; }
  etat() { return Object.entries(this.sources).map(([k, s]) => ({ nom: s.nom, pret: s.pret, panne: this.pauses.get(k)?.message || '' })); }
  // Par où passe cette création. Deux ratés de suite chez l'un, on essaie chez l'autre.
  #voie(c, banc) {
    const t = this.maintenant(), l = (banc ? [this.veille.voie(c.type, c.niveau, banc.id)] : this.veille.voies(c.type, c.niveau)).filter((v) => v && this.sources[v.chez]?.pret && !(this.absents.get(`${v.chez} ${v.id}`) > t) && c.duree <= (v.max ?? 99)); if (!l.length) return null;
    const libres = l.filter((v) => !(this.pauses.get(v.chez)?.fin > t)); return libres.length ? libres[Math.floor(c.pannes / 2) % libres.length] : { pause: Math.min(...l.map((v) => this.pauses.get(v.chez).fin)) };
  }
  #maj(id, x) { const k = Object.keys(x); this.$.faire(`UPDATE creations SET ${k.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, ...k.map((c) => x[c]), id); }
  // Rendre les crédits : une seule fois par création, la base le garantit.
  rendre(c, message, plus = {}) { this.$.ensemble(() => { if (!this.$.un('SELECT rendu FROM creations WHERE id = ?', c.id)?.rendu) { if (c.credits) this.crediter(c.compte, c.credits, 'rendu', c.id); this.#maj(c.id, { rendu: 1, message, ...plus }); } else this.#maj(c.id, { message, ...plus }); }); }
  #echec(c, message) { this.rendre(c, message, { statut: 'echec', fini_le: this.maintenant() }); }

  // Un tour : fait avancer tout ce qui est prêt. Le serveur l'appelle chaque seconde.
  async tour() {
    const t = this.maintenant(), l = this.$.tous("SELECT * FROM creations WHERE statut IN ('attente', 'envoye', 'controle') AND apres <= ? ORDER BY cree_le LIMIT 60", t).filter((c) => !this.pris.has(c.id)).slice(0, Math.max(0, this.parallele - this.pris.size));
    await Promise.all(l.map(async (c) => { this.pris.add(c.id); try { await this.#avancer(c); } catch (e) { this.#souci(c, e); } finally { this.pris.delete(c.id); } }));
    return l.length;
  }
  #souci(c, e) {
    const t = this.maintenant(), n = c.pannes + 1, chez = e.voie?.chez || c.chez, nom = this.sources[chez]?.nom || chez, banc = JSON.parse(c.reglages).banc, dire = (m) => this.#echec(c, banc ? e.message.slice(0, 300) : m);
    if (e.compte) {
      this.pauses.set(chez, { fin: t + MIN, message: e.message }); const reste = this.prets.some((k) => !this.pauses.has(k));
      if (!this.signales.has(chez)) { this.signales.add(chez); this.prevenir(reste ? `${nom} est en panne, le secours a pris le relais` : 'La génération est arrêtée', `${e.message}\nVérifie la clé et le solde chez ${nom}. ${reste ? 'Tes clients ne voient rien, mais le secours peut coûter plus cher.' : 'Les demandes attendent, puis les crédits sont rendus au bout de 20 minutes.'}`); }
    } else console.error('atelier', c.id, e.message);
    if (e.absent && e.voie && !banc) { const k = `${chez} ${e.voie.id}`; if (!this.absents.has(k)) this.prevenir('Un modèle ne répond plus', `${e.voie.id} n’est plus disponible chez ${nom}. Ouvre la page de gestion pour en choisir un autre.`); this.absents.set(k, t + 60 * MIN); return this.#maj(c.id, { apres: 0 }); }
    if (e.definitif || e.absent) return dire(/safety|content|policy|moderation|nsfw|flagged/i.test(e.message) ? 'Le modèle a refusé cette demande. Change la photo ou les mots, tes crédits sont rendus.' : 'Le modèle n’a pas pu faire cette demande. Tes crédits sont rendus.');
    if (e.compte || e.patience ? t - c.cree_le > 20 * MIN : n > 6) return dire('Le service de génération ne répond pas. Tes crédits sont rendus, réessaie un peu plus tard.');
    this.#maj(c.id, e.compte ? { apres: this.prets.length > 1 && c.statut === 'attente' ? 0 : t + MIN } : e.patience ? { apres: t + e.patience } : { pannes: n, apres: t + Math.min(MIN, 2000 * 2 ** n) });
  }
  async photo(id) { const p = this.$.un('SELECT * FROM photos WHERE id = ?', id); return p ? { b: await readFile(join(this.dossier, `${p.id}.${p.type}`)), type: p.type } : null; }

  async #avancer(c) {
    const r = JSON.parse(c.reglages), t = this.maintenant();
    if (c.statut === 'attente') {
      const v = this.#voie(c, r.banc); if (!v) return this.#echec(c, 'Ce niveau est indisponible pour le moment. Tes crédits sont rendus.');
      if (v.pause) return t - c.cree_le > 20 * MIN ? this.#echec(c, 'Le service de génération ne répond pas. Tes crédits sont rendus, réessaie un peu plus tard.') : this.#maj(c.id, { apres: v.pause });
      const photos = []; for (const id of r.photos.slice(0, v.photos)) { const p = await this.photo(id); if (p) photos.push(enUri(p.b, p.type)); }
      if (!photos.length) return this.#echec(c, 'La photo du produit a été effacée. Tes crédits sont rendus.');
      // chaque modèle a sa façon de nommer les photos : le prompt est écrit pour celui qui va le lire
      const d = { prompt: this.#prompt(c, r, v, photos.length), format: c.format, duree: c.duree, son: r.son, photos }, prevu = v.cout(d); let s;
      try { s = await this.sources[v.chez].envoyer(v, d, `${c.id}-${c.essai}-${v.id}`); } catch (e) { e.voie = v; throw e; } this.pauses.delete(v.chez); this.signales.delete(v.chez);
      const x = { modele: v.id, chez: v.chez, prompt: d.prompt, pannes: 0, envoye_le: t };
      if (s.fichier) return this.#ranger({ ...c, prevu: 0 }, r, s.fichier, s.cout || prevu, x);
      return this.#maj(c.id, { ...x, statut: 'envoye', suivi: s.suivi, reponse: s.reponse, cout: c.cout + prevu, prevu, apres: t + (c.type === 'image' ? 2500 : 8000) });
    }
    if (c.statut === 'envoye') {
      const s = this.sources[c.chez], n = await s.nouvelles(c.suivi);
      if (n.erreur) { if (c.chez === 'openrouter') this.#maj(c.id, { cout: c.cout - c.prevu + n.cout, prevu: 0 }); throw new Panne(n.erreur, { definitif: true }); } // un raté n'est pas facturé
      if (!n.fini) { if (t - c.envoye_le > 40 * MIN) return this.#echec(c, 'La génération a pris trop de temps. Tes crédits sont rendus.'); return this.#maj(c.id, { apres: t + (c.type === 'image' ? 1800 : 5000) }); }
      return this.#ranger(c, r, await s.prendre(n.reponse || c.reponse, c.type), n.cout || c.prevu);
    }
    return this.#controle(c, r);
  }
  #prompt(c, r, v, photos) {
    const p = compose(c.type, { ...r, recette: c.recette, format: c.format, duree: c.duree, photos, ref: v.ref }), a = c.essai && c.avis && JSON.parse(c.avis);
    return a ? `${p}\nA previous attempt was rejected: ${a.visage ? 'a person was visible, show none.' : 'the product did not match the reference photo. Copy it exactly, label included.'}` : p;
  }
  // Le coût noté devient celui de la facture dès qu'on le connaît.
  async #ranger(c, r, brut, cout, plus = {}) {
    let type = typeDe(brut); if (!type || (c.type === 'video') !== ['mp4', 'webm'].includes(type)) throw new Panne('Fichier inattendu.', { definitif: true });
    const b = await finir(brut, type, { muet: c.type === 'video' && r.son === 'muet' }); type = typeDe(b);
    const nom = `${c.id}-${c.essai}.${type}`; await writeFile(join(this.dossier, nom), b); this.#maj(c.id, { ...plus, statut: 'controle', fichier: nom, pannes: 0, apres: 0, cout: c.cout - c.prevu + cout, prevu: 0 });
  }
  async #controle(c, r) {
    const b = await readFile(join(this.dossier, c.fichier)), type = c.fichier.split('.').at(-1); let vues = [b], types = [type], avis = null, apercu = null;
    if (c.type === 'video') { vues = await this.extraire(b, c.duree).catch((e) => { console.error('instants', c.id, e.message); return []; }); types = vues.map(() => 'jpg'); if (vues.length) { apercu = `${c.id}-${c.essai}-vue.jpg`; await writeFile(join(this.dossier, apercu), vues.at(-1)); } }
    // un contrôle en panne ne bloque pas la livraison : la création est rendue « non contrôlée »
    const p = await this.photo(r.photos[0]).catch(() => null);
    if (p && vues.length) avis = await this.regard.controler(enUri(p.b, p.type), vues.map((v, i) => enUri(v, types[i])), { fiche: r.fiche, type: c.type }).catch((e) => { console.error('contrôle', c.id, e.message); return null; });
    const fin = { statut: 'fini', avis: avis && JSON.stringify(avis), apercu, fini_le: this.maintenant() };
    if (avis && (avis.visage || avis.fidele < SEUIL)) {
      // une image coûte peu : on la refait une fois sans rien demander, avec la remarque du contrôle
      if (c.type === 'image' && c.essai === 0 && !r.banc) return this.#maj(c.id, { statut: 'attente', essai: 1, avis: fin.avis, apres: 0 });
      if (avis.visage) return this.rendre(c, 'Quelqu’un apparaissait dans le résultat. On ne le montre pas, et tes crédits sont rendus.', { ...fin, statut: 'echec', fichier: null, apercu: null });
      return this.rendre(c, 'Le produit n’est pas assez ressemblant. Tes crédits sont rendus, tu peux garder le résultat.', fin);
    }
    this.#maj(c.id, fin);
  }
}
