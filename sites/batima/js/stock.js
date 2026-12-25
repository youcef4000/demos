/* Démonstration : les cours et les vidéos envoyés restent dans ce navigateur (IndexedDB). Rien ne part sur internet. */
let base;
const ouvrir = () => base ||= new Promise((ok, non) => { const r = indexedDB.open('batima', 1); r.onupgradeneeded = () => { r.result.createObjectStore('cours', { keyPath: 'id' }); r.result.createObjectStore('fichiers'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { base = null; non(new Error('Ce navigateur ne permet pas de garder une vidéo ici (navigation privée ?).')); }; });
const faire = async (t, mode, f) => { const d = await ouvrir(); return new Promise((ok, non) => { const x = d.transaction(t, mode), r = f(x.objectStore(t)); x.oncomplete = () => ok(r?.result); x.onerror = x.onabort = () => non(x.error?.name === 'QuotaExceededError' ? new Error('Plus de place dans ce navigateur. Essaie une vidéo plus légère.') : x.error); }); };
export const lireTout = (t) => faire(t, 'readonly', (s) => s.getAll()).catch(() => []);
export const lire = (t, k) => faire(t, 'readonly', (s) => s.get(k));
export const ecrire = (t, v, k) => faire(t, 'readwrite', (s) => s.put(v, k));
export const effacer = (t, k) => faire(t, 'readwrite', (s) => s.delete(k));
export const vider = () => Promise.all(['cours', 'fichiers'].map((t) => faire(t, 'readwrite', (s) => s.clear())));
