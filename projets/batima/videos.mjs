// Les vidéos des formateurs : arriver par morceaux, être converties, puis être servies à ceux qui y ont droit.
import { spawn } from 'node:child_process';
import { createReadStream, createWriteStream, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { rename, stat, statfs } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

export const TAILLE_MAX = 4e9, MORCEAU = 8 * 1024 * 1024, DUREE_MAX = 3 * 3600;
const FORMATS = 'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm'; // jamais de liste de lecture : elle pourrait faire lire un autre fichier du serveur
const lancer = (cmd, args, limite) => new Promise((ok, non) => {
  const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }), l = []; let e = ''; const t = setTimeout(() => p.kill('SIGKILL'), limite);
  p.stdout.on('data', (x) => l.push(x)); p.stderr.on('data', (x) => { e = (e + x).slice(-6000); }); p.on('error', (x) => { clearTimeout(t); non(x); });
  p.on('close', (c) => { clearTimeout(t); c === 0 ? ok({ sortie: Buffer.concat(l).toString(), erreurs: e }) : non(new Error(`${cmd} s'est arrêté (${c}) : ${e.slice(-500)}`)); });
});
class Trop extends Error {}

export class Videos {
  constructor({ base, dossier, maintenant = () => Date.now(), prevenir = () => {} }) {
    Object.assign(this, { $: base, dossier, maintenant, prevenir, occupes: new Set(), enTrain: null }); mkdirSync(join(dossier, 'brut'), { recursive: true });
    base.faire("UPDATE videos SET statut = 'attente' WHERE statut = 'travail'"); // le serveur s'était arrêté au milieu
  }
  brut(id) { return join(this.dossier, 'brut', id); }
  fichier(id, suite = '.mp4') { return join(this.dossier, id + suite); }
  lire(id) { return this.$.un('SELECT * FROM videos WHERE id = ?', id); }
  recu(id) { try { return statSync(this.brut(id)).size; } catch { return 0; } }
  async place(taille) { const s = await statfs(this.dossier); return s.bavail * s.bsize > taille * 2 + 2e9; }

  // Le même fichier, renvoyé après une coupure, reprend où il en était.
  commencer({ auteur, cours, nom, taille }) {
    const t = this.maintenant(), v = this.$.un("SELECT id FROM videos WHERE auteur = ? AND cours = ? AND nom = ? AND taille = ? AND statut = 'envoi' ORDER BY cree_le DESC LIMIT 1", auteur, cours, nom, taille); if (v) return { video: v.id, recu: this.recu(v.id) };
    const id = randomBytes(12).toString('hex'); this.$.faire("INSERT INTO videos (id, auteur, cours, nom, taille, statut, cree_le, maj) VALUES (?, ?, ?, ?, ?, 'envoi', ?, ?)", id, auteur, cours, nom, taille, t, t); return { video: id, recu: 0 };
  }
  // → { recu, taille }. Un morceau qui n'est pas à sa place n'est pas écrit : le navigateur repart de `recu`.
  async ecrire(v, a, flux) {
    const recu = this.recu(v.id); if (v.statut !== 'envoi' || a !== recu || this.occupes.has(v.id)) { flux.resume(); return { recu, taille: v.taille, reprendre: true }; }
    this.occupes.add(v.id); let reste = Math.min(v.taille - recu, MORCEAU);
    const garde = new Transform({ transform(x, _, ok) { reste -= x.length; reste < 0 ? ok(new Trop()) : ok(null, x); } });
    try { await pipeline(flux, garde, createWriteStream(this.brut(v.id), { flags: 'a' })); } catch (e) { if (e instanceof Trop) { rmSync(this.brut(v.id), { force: true }); throw e; } } finally { this.occupes.delete(v.id); }
    const n = this.recu(v.id); this.$.faire('UPDATE videos SET maj = ? WHERE id = ?', this.maintenant(), v.id);
    if (n === v.taille) { this.$.faire("UPDATE videos SET statut = 'attente' WHERE id = ?", v.id); this.convertir(); } return { recu: n, taille: v.taille };
  }

  // Une vidéo à la fois : la conversion prend tout le processeur.
  convertir() { return (this.enTrain ||= (async () => { for (let v; (v = this.$.un("SELECT * FROM videos WHERE statut = 'attente' ORDER BY cree_le LIMIT 1"));) await this.#une(v); })().finally(() => { this.enTrain = null; })); }
  async #une(v) {
    const id = v.id, src = this.brut(id), tmp = this.fichier(id, '.tmp.mp4'), entree = ['-protocol_whitelist', 'file', '-format_whitelist', FORMATS]; this.$.faire("UPDATE videos SET statut = 'travail' WHERE id = ?", id);
    const rate = (m) => { this.$.faire("UPDATE videos SET statut = 'echec', erreur = ?, maj = ? WHERE id = ?", m, this.maintenant(), id); rmSync(src, { force: true }); this.prevenir(this.lire(id)); };
    try {
      let i; try { i = JSON.parse((await lancer('ffprobe', ['-v', 'error', ...entree, '-show_streams', '-of', 'json', src], 6e4)).sortie); } catch (e) { console.error(e.message); return rate('Ce fichier ne s’ouvre pas comme une vidéo. Enregistre-la en MP4 et renvoie-la.'); }
      const im = i.streams.find((x) => x.codec_type === 'video' && !x.disposition?.attached_pic), son = i.streams.some((x) => x.codec_type === 'audio'); if (!im) return rate('Il n’y a pas d’image dans ce fichier.');
      const tourne = Math.abs(im.side_data_list?.find((x) => x.rotation !== undefined)?.rotation || 0) % 180 === 90, [l, h] = tourne ? [im.height, im.width] : [im.width, im.height];
      if (Math.min(l, h) < 480) return rate(`Image trop petite (${l} × ${h}) : elle serait floue. Il faut au moins 480 lignes.`);
      const r = await lancer('ffmpeg', ['-y', '-nostdin', '-hide_banner', ...entree, '-i', src, '-t', String(DUREE_MAX), '-map', `0:${im.index}`, ...(son ? ['-map', '0:a:0', '-af', 'volumedetect,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000', '-c:a', 'aac', '-b:a', '96k', '-ac', '2'] : []),
        '-vf', "scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps='min(source_fps,30)',format=yuv420p", '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-maxrate', '2500k', '-bufsize', '5M', '-g', '60', '-map_metadata', '-1', '-movflags', '+faststart', tmp], 4 * 36e5);
      const duree = Number(JSON.parse((await lancer('ffprobe', ['-v', 'error', '-show_format', '-of', 'json', tmp], 6e4)).sortie).format.duration) || 0, vol = /mean_volume: (-?[\d.]+) dB/.exec(r.erreurs);
      if (duree < 3) { rmSync(tmp, { force: true }); return rate('Cette vidéo dure moins de trois secondes.'); }
      const vite = ['-y', '-nostdin', '-v', 'error'];
      await lancer('ffmpeg', [...vite, '-ss', String(duree * .4), '-i', tmp, '-frames:v', '1', '-vf', 'scale=960:-2', '-quality', '78', this.fichier(id, '.webp')], 6e4);
      await lancer('ffmpeg', [...vite, '-i', tmp, '-an', '-vf', `fps=${8 / duree},scale=240:135:force_original_aspect_ratio=increase,crop=240:135,tile=8x1`, '-frames:v', '1', '-quality', '60', this.fichier(id, '.film.webp')], 36e5);
      await lancer('ffmpeg', [...vite, '-ss', String(duree * .3), '-t', '7', '-i', tmp, '-an', '-vf', 'scale=640:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '30', '-movflags', '+faststart', this.fichier(id, '.boucle.mp4')], 12e4);
      await rename(tmp, this.fichier(id)); rmSync(src, { force: true });
      this.$.faire("UPDATE videos SET statut = 'pret', duree = ?, l = ?, h = ?, son = ?, maj = ? WHERE id = ?", Math.round(duree * 10) / 10, l, h, son ? (vol ? Number(vol[1]) : null) : 0, this.maintenant(), id); this.prevenir(this.lire(id));
    } catch (e) { console.error('conversion', id, e.message); rmSync(tmp, { force: true }); rate('La conversion a échoué. Renvoie la vidéo, si possible en MP4.'); }
  }
  effacer(id) { for (const f of [this.brut(id), ...['.mp4', '.webp', '.film.webp', '.boucle.mp4', '.tmp.mp4'].map((x) => this.fichier(id, x))]) rmSync(f, { force: true }); this.$.faire('DELETE FROM videos WHERE id = ?', id); }

  // Servir un fichier, entier ou par morceaux (les téléphones avancent dans la vidéo en demandant des morceaux).
  static async servir(req, res, f, type, cache) {
    const s = existsSync(f) && await stat(f).catch(() => null); if (!s) return false;
    res.setHeader('Content-Type', type); res.setHeader('Cache-Control', cache); res.setHeader('Accept-Ranges', 'bytes');
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0, z = s.size - 1;
    if (r && (r[1] || r[2])) { if (r[1]) { a = Number(r[1]); if (r[2]) z = Math.min(z, Number(r[2])); } else a = Math.max(0, s.size - Number(r[2])); if (a > z) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); res.end(); return true; } res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${z}/${s.size}`); }
    res.setHeader('Content-Length', z - a + 1); if (req.method === 'HEAD') { res.end(); return true; } const flux = createReadStream(f, { start: a, end: z }); flux.on('error', () => res.destroy()); res.on('close', () => flux.destroy()); flux.pipe(res); return true;
  }
}
