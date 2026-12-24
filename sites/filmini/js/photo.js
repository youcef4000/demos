// Prépare une photo : redressée, réduite à 2048 px, en JPEG. Rien ne part avant que la personne ne lance une création.
export async function reduire(fichier, cote = 2048, qualite = 0.9) {
  const b = await createImageBitmap(fichier, { imageOrientation: 'from-image' }).catch(() => null); if (!b) throw new Error('Cette photo ne s’ouvre pas. Essaie en JPG ou PNG.');
  const k = Math.min(1, cote / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); const grand = Math.min(b.width, b.height); b.close();
  return { blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', qualite)), petit: grand < 600 };
}
export const enDonnees = (blob) => new Promise((r, n) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = n; f.readAsDataURL(blob); });
// De l'accueil ou du carnet vers le studio : on garde l'idée et la photo le temps du trajet.
export const confier = (d) => { try { sessionStorage.setItem('filmini-depart', JSON.stringify(d)); } catch { try { sessionStorage.setItem('filmini-depart', JSON.stringify({ ...d, photo: null })); } catch { /* stockage fermé : le studio s'ouvre vide */ } } };
export const reprendre = () => { try { const d = JSON.parse(sessionStorage.getItem('filmini-depart')); sessionStorage.removeItem('filmini-depart'); return d; } catch { return null; } };
