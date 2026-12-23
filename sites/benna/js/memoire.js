// Enregistrements de voix du cahier de famille, rangés dans la base de l'appareil (IndexedDB) : ils ne sont jamais envoyés.

const ouvrir = () =>
  new Promise((ok, ko) => {
    const d = indexedDB.open('benna-voix', 1);
    d.onupgradeneeded = () => d.result.createObjectStore('voix');
    d.onsuccess = () => ok(d.result);
    d.onerror = () => ko(d.error);
  });

async function faire(mode, geste) {
  const base = await ouvrir();
  try {
    return await new Promise((ok, ko) => {
      const tx = base.transaction('voix', mode);
      const demande = geste(tx.objectStore('voix'));
      tx.oncomplete = () => ok(demande.result);
      tx.onerror = tx.onabort = () => ko(tx.error);
    });
  } finally {
    base.close();
  }
}

export const rangerVoix = (id, son) => faire('readwrite', (s) => s.put(son, id));
export const lireVoix = (id) => faire('readonly', (s) => s.get(id));
export const effacerVoix = (id) => faire('readwrite', (s) => s.delete(id));
export const effacerToutesLesVoix = () => faire('readwrite', (s) => s.clear());
