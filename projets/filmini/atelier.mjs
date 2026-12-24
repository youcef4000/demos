// L'atelier : il envoie les demandes au fournisseur, suit leur avancée, range les fichiers, contrôle le produit
// et rend les crédits quand le résultat n'est pas à la hauteur. Tout est dans la base : on peut le redémarrer à tout moment.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { typeDe } from './fal.mjs';
import { MODELES, sortie } from './modeles.mjs';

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

export class Atelier {
  constructor({ base, fal, regard, dossier, crediter, prevenir = () => {}, maintenant = Date.now, extraire = instants, parallele = 12 }) {
    Object.assign(this, { $: base, fal, regard, dossier, crediter, prevenir, maintenant, extraire, parallele }); this.pris = new Set(); this.panne = '';
  }
  #maj(id, x) { const k = Object.keys(x); this.$.faire(`UPDATE creations SET ${k.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, ...k.map((c) => x[c]), id); }
  // Rendre les crédits : une seule fois par création, la base le garantit.
  rendre(c, message, plus = {}) { this.$.ensemble(() => { if (!this.$.un('SELECT rendu FROM creations WHERE id = ?', c.id)?.rendu) { this.crediter(c.compte, c.credits, 'rendu', c.id); this.#maj(c.id, { rendu: 1, message, ...plus }); } else this.#maj(c.id, { message, ...plus }); }); }
  #echec(c, message) { this.rendre(c, message, { statut: 'echec', fini_le: this.maintenant() }); }

  // Un tour : fait avancer tout ce qui est prêt. Le serveur l'appelle chaque seconde.
  async tour() {
    const t = this.maintenant(), l = this.$.tous("SELECT * FROM creations WHERE statut IN ('attente', 'envoye', 'controle') AND apres <= ? ORDER BY cree_le LIMIT 60", t).filter((c) => !this.pris.has(c.id)).slice(0, Math.max(0, this.parallele - this.pris.size));
    await Promise.all(l.map(async (c) => { this.pris.add(c.id); try { await this.#avancer(c); } catch (e) { this.#souci(c, e); } finally { this.pris.delete(c.id); } }));
    return l.length;
  }
  #souci(c, e) {
    const t = this.maintenant(), n = c.pannes + 1;
    if (e.compte) { if (!this.panne) this.prevenir('La génération est arrêtée', `fal.ai refuse les demandes : ${e.message}\nVérifie la clé et le solde sur fal.ai. Les demandes attendent, puis les crédits sont rendus au bout de 20 minutes.`); this.panne = e.message; }
    else console.error('atelier', c.id, e.message);
    if (e.definitif) return this.#echec(c, /safety|content|policy|moderation|nsfw/i.test(e.message) ? 'Le modèle a refusé cette demande. Change la photo ou les mots, tes crédits sont rendus.' : 'Le modèle n’a pas pu faire cette demande. Tes crédits sont rendus.');
    if (e.compte ? t - c.cree_le > 20 * MIN : n > 6) return this.#echec(c, 'Le service de génération ne répond pas. Tes crédits sont rendus, réessaie un peu plus tard.');
    this.#maj(c.id, { pannes: n, apres: t + (e.compte ? MIN : Math.min(MIN, 2000 * 2 ** n)) });
  }
  async photo(id) { const p = this.$.un('SELECT * FROM photos WHERE id = ?', id); return p ? { b: await readFile(join(this.dossier, `${p.id}.${p.type}`)), type: p.type } : null; }

  async #avancer(c) {
    const m = MODELES[c.type][c.niveau], r = JSON.parse(c.reglages), t = this.maintenant();
    if (c.statut === 'attente') {
      const photos = []; for (const id of r.photos.slice(0, m.photos)) { const p = await this.photo(id); if (p) photos.push(enUri(p.b, p.type)); }
      if (!photos.length) return this.#echec(c, 'La photo du produit a été effacée. Tes crédits sont rendus.');
      const d = { prompt: c.prompt, format: c.format, duree: c.duree, son: r.son, photos }, s = await this.fal.deposer(m.id, m.entree(d)); this.panne = '';
      return this.#maj(c.id, { statut: 'envoye', suivi: s.suivi, reponse: s.reponse, envoye_le: t, modele: m.id, pannes: 0, cout: c.cout + m.cout(d), apres: t + (c.type === 'image' ? 2500 : 8000) });
    }
    if (c.statut === 'envoye') {
      const n = await this.fal.nouvelles(c.suivi);
      if (n.erreur) { const e = new Error(String(n.erreur)); e.definitif = true; throw e; }
      if (!n.fini) { if (t - c.envoye_le > 40 * MIN) return this.#echec(c, 'La génération a pris trop de temps. Tes crédits sont rendus.'); return this.#maj(c.id, { apres: t + (c.type === 'image' ? 1800 : 5000) }); }
      const url = sortie(c.type, await this.fal.resultat(c.reponse)); if (!url) { const e = new Error('résultat vide'); e.definitif = true; throw e; }
      const b = await this.fal.telecharger(url), type = typeDe(b); if (!type || (c.type === 'video') !== ['mp4', 'webm'].includes(type)) { const e = new Error('fichier inattendu'); e.definitif = true; throw e; }
      const nom = `${c.id}-${c.essai}.${type}`; await writeFile(join(this.dossier, nom), b);
      return this.#maj(c.id, { statut: 'controle', fichier: nom, pannes: 0, apres: 0 });
    }
    return this.#controle(c, r);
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
      if (c.type === 'image' && c.essai === 0) return this.#maj(c.id, { statut: 'attente', essai: 1, avis: fin.avis, prompt: `${c.prompt}\nA previous attempt was rejected: ${avis.visage ? 'a person was visible, show none.' : 'the product did not match the reference photo. Copy it exactly, label included.'}`, apres: 0 });
      if (avis.visage) return this.rendre(c, 'Quelqu’un apparaissait dans le résultat. On ne le montre pas, et tes crédits sont rendus.', { ...fin, statut: 'echec', fichier: null, apercu: null });
      return this.rendre(c, 'Le produit n’est pas assez ressemblant. Tes crédits sont rendus, tu peux garder le résultat.', fin);
    }
    this.#maj(c.id, fin);
  }
}
