/* Filmer dans le navigateur : la caméra, ou l'écran avec la voix. */
import { $, ic, fenetre, dire } from '../js/ui.js';
import { chrono } from '../js/regles.js';
const TYPE = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t));
export const peutFilmer = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export const peutEcran = () => !!(navigator.mediaDevices?.getDisplayMedia && window.MediaRecorder);

export async function filmer(quoi) {
  let flux; try {
    if (quoi === 'ecran') { flux = await navigator.mediaDevices.getDisplayMedia({ video: { height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: true }); const m = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null); if (m) { flux.getAudioTracks().forEach((t) => { t.stop(); flux.removeTrack(t); }); flux.addTrack(m.getAudioTracks()[0]); } else dire('Sans micro : on enregistre l’écran seul.'); }
    else flux = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }, audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) { if (e.name !== 'AbortError') dire(e.name === 'NotAllowedError' ? 'Autorise la caméra et le micro pour filmer ici.' : 'Aucune caméra trouvée sur cet appareil.'); return null; }
  let ctx, boucle, rec, t0, horloge;
  const r = await fenetre(`<h2>${quoi === 'ecran' ? 'Ton écran et ta voix' : 'Face caméra'}</h2><div class="plateau"><video autoplay muted playsinline></video><b class="rebours" hidden></b><span class="chrono" hidden></span></div><div class="niveau" role="img" aria-label="Volume du micro"><i></i></div><p data-aide>${quoi === 'ecran' ? 'Parle normalement, la barre doit bouger.' : 'Pose le téléphone à l’horizontale, la lumière devant toi. La barre doit bouger quand tu parles.'}</p><p class="actions"><button class="btn c" type="button" data-go>Enregistrer</button></p>`, (d, fin) => {
    const v = $('video', d); v.srcObject = flux; const son = flux.getAudioTracks()[0];
    if (son) { ctx = new AudioContext(); const an = ctx.createAnalyser(), x = new Float32Array(1024); an.fftSize = 1024; ctx.createMediaStreamSource(new MediaStream([son])).connect(an); const b = $('.niveau i', d); boucle = setInterval(() => { an.getFloatTimeDomainData(x); const m = Math.sqrt(x.reduce((s, y) => s + y * y, 0) / 1024); b.style.width = `${Math.min(100, Math.max(2, (20 * Math.log10(m + 1e-6) + 60) * 1.8))}%`; }, 90); } else $('.niveau', d).hidden = true;
    const go = $('[data-go]', d), morceaux = [];
    const arreter = () => rec?.state === 'recording' && rec.stop(); flux.getVideoTracks()[0].addEventListener('ended', arreter);
    go.onclick = async () => {
      if (rec) return arreter(); go.disabled = true; const rb = $('.rebours', d); rb.hidden = false; for (const n of [3, 2, 1]) { rb.textContent = n; await new Promise((ok) => setTimeout(ok, 800)); if (!d.open) return; } rb.hidden = true;
      rec = new MediaRecorder(flux, { mimeType: TYPE(), videoBitsPerSecond: 3e6 }); rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data); rec.onstop = () => { const duree = (Date.now() - t0) / 1000, type = rec.mimeType.split(';')[0]; fin({ fichier: new File(morceaux, `${quoi === 'ecran' ? 'Mon écran' : 'Ma prise'}.${type.includes('mp4') ? 'mp4' : 'webm'}`, { type }), duree }); }; rec.start(1000); t0 = Date.now();
      go.disabled = false; go.innerHTML = `${ic('pause')}Arrêter et garder`; const c = $('.chrono', d); c.hidden = false; horloge = setInterval(() => { c.textContent = chrono((Date.now() - t0) / 1000); }, 250); $('[data-aide]', d).textContent = 'Ça tourne. Tu pourras refaire la prise si elle ne te plaît pas.';
    };
  });
  clearInterval(boucle); clearInterval(horloge); if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); } flux.getTracks().forEach((t) => t.stop()); ctx?.close(); return r;
}
