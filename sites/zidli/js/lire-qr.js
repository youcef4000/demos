// Lire un QR avec la caméra. Le téléphone sait souvent le faire seul (BarcodeDetector) ; sinon jsQR, chargé à ce moment-là.
export async function lireQR(video, trouve) {
  const flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
  video.srcObject = flux; video.muted = true; video.setAttribute('playsinline', ''); await video.play(); let fini = false; const arreter = () => { fini = true; flux.getTracks().forEach((p) => p.stop()); video.srcObject = null; };
  let lire; try { if (!('BarcodeDetector' in globalThis) || !(await BarcodeDetector.getSupportedFormats()).includes('qr_code')) throw 0; const d = new BarcodeDetector({ formats: ['qr_code'] }); lire = async () => (await d.detect(video))[0]?.rawValue; } catch {
    const { default: jsQR } = await import('../lib/jsqr.js'), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    lire = async () => { const l = video.videoWidth, h = video.videoHeight; if (!l) return; const k = Math.min(1, 640 / Math.max(l, h)); c.width = l * k; c.height = h * k; x.drawImage(video, 0, 0, c.width, c.height); return jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data; };
  }
  (async function boucle() { while (!fini) { let v; try { v = await lire(); } catch { /* image pas prête */ } if (v && !fini) { if (trouve(v) !== false) return arreter(); } await new Promise((ok) => setTimeout(ok, 140)); } })();
  return arreter;
}
