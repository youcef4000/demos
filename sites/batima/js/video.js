/* Regarder une vidéo avant de l'envoyer : sa taille, sa durée, son volume, et huit images pour la pellicule. Tout se passe dans le navigateur. */
const attendre = (v, n, ms = 9000) => new Promise((ok, non) => { const t = setTimeout(() => non(new Error('lent')), ms); v.addEventListener(n, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); non(new Error('format')); }, { once: true }); });
export function dessiner(source, l, h, max = 480, q = 0.72) { const k = Math.min(1, max / l), c = document.createElement('canvas'); c.width = Math.round(l * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(source, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); }

export async function analyser(fichier, { n = 8, image, dureeConnue } = {}) {
  const v = document.createElement('video'), u = URL.createObjectURL(fichier); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  try {
    await attendre(v, 'loadedmetadata');
    let d = v.duration; if (!isFinite(d)) { v.currentTime = 1e7; await attendre(v, 'timeupdate').catch(() => {}); d = isFinite(v.duration) ? v.duration : dureeConnue || v.currentTime; }
    const r = { duree: Math.round(d * 10) / 10, l: v.videoWidth, h: v.videoHeight, vignettes: [], son: null }; if (!r.l) throw new Error('format');
    for (let i = 0; i < n; i++) { v.currentTime = d * (i + .5) / n; await attendre(v, 'seeked'); const x = dessiner(v, r.l, r.h, 320, .62); r.vignettes.push(x); if (i === Math.floor(n / 2)) r.poster = dessiner(v, r.l, r.h, 960, .78); image?.(x, i, n); }
    if (fichier.size < 13e7 && d < 900) r.son = await volume(fichier);
    return r;
  } catch (e) { throw new Error(e.message === 'format' ? 'Ton navigateur n’arrive pas à lire ce format. Enregistre la vidéo en MP4 (sur iPhone : Réglages, Appareil photo, Formats, « Le plus compatible »).' : 'La vidéo met trop de temps à s’ouvrir. Essaie un fichier plus léger.'); } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); }
}
/* volume moyen des passages où l'on parle, en décibels ; null si on ne sait pas, 0 s'il n'y a pas de son */
async function volume(f) {
  try { const a = await new OfflineAudioContext(1, 8000, 8000).decodeAudioData(await f.arrayBuffer()), x = a.getChannelData(0), p = Math.max(1, Math.round(a.sampleRate * .4)), l = []; for (let i = 0; i + p < x.length; i += p) { let s = 0; for (let j = i; j < i + p; j++) s += x[j] * x[j]; l.push(s / p); } const fort = l.sort((m, o) => o - m).slice(0, Math.max(1, Math.ceil(l.length * .5))), m = fort.reduce((s, y) => s + y, 0) / fort.length; return m < 1e-8 ? 0 : 10 * Math.log10(m); } catch { return null; }
}
/* une image choisie sur l'appareil, ramenée à 1280 de large et coupée en 16:9 */
export async function imageCouverture(f) { const b = await createImageBitmap(f), r = Math.min(b.width / 16, b.height / 9), l = r * 16, h = r * 9, c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.getContext('2d').drawImage(b, (b.width - l) / 2, (b.height - h) / 2, l, h, 0, 0, 1280, 720); return c.toDataURL('image/jpeg', .84); }
export async function portrait(f) { const b = await createImageBitmap(f), t = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d').drawImage(b, (b.width - t) / 2, (b.height - t) / 2, t, t, 0, 0, 320, 320); return c.toDataURL('image/jpeg', .84); }
/* .srt vers .vtt : les virgules des secondes deviennent des points */
export const enVtt = (t) => { t = t.replace(/^\uFEFF/, '').replace(/\r/g, ''); return t.startsWith('WEBVTT') ? t : `WEBVTT\n\n${t.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2')}`; };
