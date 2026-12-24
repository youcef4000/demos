// Fabrication du fichier : chaque image est rendue, encodée par l'appareil (WebCodecs) et rangée dans un MP4 avec la musique.
import { compose, partition } from './musique.js';

let lib = null; const charge = async base => lib ||= await import(new URL('vendor/mediabunny.min.mjs', base).href);
export const possible = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';

// Musique du film, éventuellement remplacée par un son importé, avec une voix par-dessus (la musique baisse quand on parle).
export async function bande(film, { son = null, voix = null, volume = 1, volumeVoix = 1.15, brut = false } = {}) { // brut : « son » est déjà la musique du film, à la bonne longueur
  const fs = 48000, n = Math.floor(film.duree * fs); let g, d; if (son === 'aucun') { g = new Float32Array(n); d = new Float32Array(n); } else if (son) { const a = await remets(son, fs); g = boucle(a.g, n); d = boucle(a.d, n); if (Math.abs(a.g.length - n) > 2) fondu(g, d, fs); } else { const m = compose(partition(film)); g = m.g; d = m.d; }
  for (let i = 0; i < n; i++) { g[i] *= volume; d[i] *= volume; }
  if (voix) { const v = await remets(voix, fs), k = Math.min(n, v.g.length); let e = 0, pic = .02; for (let i = 0; i < k; i++) pic = Math.max(pic, Math.abs(v.g[i])); const gain = Math.min(6, .85 / pic) * volumeVoix; let duck = 1; for (let i = 0; i < n; i++) { const x = i < k ? v.g[i] * gain : 0; e = Math.max(Math.abs(x), e * .99985); const vise = e > .05 ? .30 : 1; duck += (vise - duck) * (vise < duck ? .0012 : .00006); g[i] = Math.tanh((g[i] * duck + x) * 1.02); d[i] = Math.tanh((d[i] * duck + x) * 1.02); } }
  const A = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: fs }); A.copyToChannel(g, 0); A.copyToChannel(d, 1); return A;
}
async function remets(b, fs) { if (b.sampleRate !== fs) { const o = new OfflineAudioContext(2, Math.ceil(b.duration * fs), fs), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); b = await o.startRendering(); } return { g: new Float32Array(b.getChannelData(0)), d: new Float32Array(b.getChannelData(b.numberOfChannels > 1 ? 1 : 0)) }; }
function boucle(a, n) { const o = new Float32Array(n); for (let i = 0; i < n; i += a.length) o.set(a.subarray(0, Math.min(a.length, n - i)), i); return o; }
function fondu(g, d, fs) { const n = g.length, k = Math.floor(.7 * fs); for (let i = 0; i < k; i++) { const v = i / k; g[n - 1 - i] *= v; d[n - 1 - i] *= v; } }

/* Rend un Blob prêt à publier. surAvance(0..1, image) ; signal pour annuler ; flou = sous-images pour les gestes rapides */
export async function exporte(tournage, sc, { base, w, h, ips = 30, flou = 4, audio, surAvance = () => {}, signal, qualite = 1 } = {}) {
  const M = await charge(base), film = await tournage.prepare(sc, w, h), N = Math.round(film.duree * ips); w = tournage.plateau.w; h = tournage.plateau.h; const debit = Math.round(w * h * ips * .115 * qualite);
  let codec = await M.getFirstEncodableVideoCodec(['avc'], { width: w, height: h, bitrate: debit }), format = 'mp4'; if (!codec) { codec = await M.getFirstEncodableVideoCodec(['hevc', 'vp9', 'av1', 'vp8'], { width: w, height: h, bitrate: debit }); if (!codec) throw new Error('codec'); if (codec !== 'hevc') format = 'webm'; }
  let ac = 'aac'; if (format === 'webm') ac = 'opus'; else if (!await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000 })) { globalThis[Symbol.for('@mediabunny/aac-encoder:workerUrl')] = new URL('vendor/mediabunny-aac-encoder.worker.js', base).href; const E = await import(new URL('vendor/mediabunny-aac-encoder.min.mjs', base).href); E.registerAacEncoder(); }
  const cible = new M.BufferTarget(), out = new M.Output({ format: format === 'mp4' ? new M.Mp4OutputFormat({ fastStart: 'in-memory' }) : new M.WebMOutputFormat(), target: cible }), V = new M.CanvasSource(tournage.toile, { codec, bitrate: debit, keyFrameInterval: 2, latencyMode: 'quality' }), S = new M.AudioBufferSource({ codec: ac, bitrate: 192000 });
  out.addVideoTrack(V, { frameRate: ips }); out.addAudioTrack(S); out.setMetadataTags({ title: sc.titre || 'Ça tourne', comment: 'Créé avec Ça tourne' }); await out.start();
  try { const son = S.add(audio).then(() => S.close()); let pause = performance.now(); for (let i = 0; i < N; i++) { if (signal?.aborted) throw new DOMException('Arrêté', 'AbortError'); tournage.dessine((i + .5) / ips, { flou }); await V.add(i / ips, 1 / ips); surAvance((i + 1) / N, i); if (performance.now() - pause > 60) { await respire(); pause = performance.now(); } } V.close(); await son; await out.finalize(); }
  catch (e) { try { await out.cancel(); } catch { } throw e; }
  return { blob: new Blob([cible.buffer], { type: format === 'mp4' ? 'video/mp4' : 'video/webm' }), format, codec, w, h, ips, images: N };
}
// Rend la main à la page sans subir le ralentissement des minuteries en arrière-plan.
const canal = new MessageChannel(); let attend = []; canal.port1.onmessage = () => attend.shift()?.(); const respire = () => new Promise(r => { attend.push(r); canal.port2.postMessage(0); });

// Secours sans WebCodecs : le film se joue une fois et le navigateur l'enregistre en direct.
export async function enregistre(tournage, sc, { w, h, audio, ctx, surAvance = () => {}, signal } = {}) {
  if (typeof MediaRecorder === 'undefined' || !tournage.toile.captureStream) throw new Error('enregistrement'); const film = await tournage.prepare(sc, w, h), type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), flux = tournage.toile.captureStream(30), dest = ctx.createMediaStreamDestination(), src = ctx.createBufferSource(); src.buffer = audio; src.connect(dest); dest.stream.getAudioTracks().forEach(t => flux.addTrack(t));
  const m = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 12e6, audioBitsPerSecond: 192000 }), bouts = []; m.ondataavailable = e => e.data.size && bouts.push(e.data); const fini = new Promise(r => m.onstop = r); tournage.dessine(0); m.start(500); const t0 = ctx.currentTime; src.start(); let i = 0;
  await new Promise((o, n) => { const f = () => { if (signal?.aborted) return n(new DOMException('Arrêté', 'AbortError')); const t = ctx.currentTime - t0; if (t >= film.duree) return o(); tournage.dessine(t); surAvance(t / film.duree, i++); requestAnimationFrame(f); }; f(); }).finally(() => { try { m.stop(); src.stop(); } catch { } }); await fini; const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm'; return { blob: new Blob(bouts, { type: type.split(';')[0] }), format: ext, codec: 'direct', w: tournage.plateau.w, h: tournage.plateau.h, ips: 30, images: i };
}
export const nomFichier = (nom, format, ext) => 'ca-tourne-' + ((nom || 'video').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video') + '-' + format.replace(':', 'x') + '.' + ext;
