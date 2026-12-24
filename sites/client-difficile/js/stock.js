// Ce qui reste dans le navigateur : les contrôles faits à la main. Aucune clé, aucun mot de passe.
const CLE = 'client-difficile'; let memoire = null;
const lire = () => { if (memoire) return memoire; try { memoire = JSON.parse(localStorage.getItem(CLE)); } catch { /* navigation privée */ } if (!memoire || !Array.isArray(memoire.controles)) memoire = { controles: [], fiche: {} }; return memoire; };
const ecrire = () => { try { localStorage.setItem(CLE, JSON.stringify(memoire)); return true; } catch { return false; } };
export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const stock = {
  tous: () => [...lire().controles].sort((a, b) => new Date(b.date) - new Date(a.date)),
  un: (id) => lire().controles.find((c) => c.id === id),
  poser(c) { const l = lire().controles, i = l.findIndex((x) => x.id === c.id); if (i < 0) l.push(c); else l[i] = c; return ecrire(); },
  oter(id) { lire().controles = lire().controles.filter((c) => c.id !== id); ecrire(); },
  get fiche() { return lire().fiche || {}; }, set fiche(f) { lire().fiche = f; ecrire(); },
  vider() { memoire = { controles: [], fiche: {} }; try { localStorage.removeItem(CLE); } catch { /* rien */ } },
  // Le contrôle fini d'avant, pour la même entreprise
  precedent(c) { return this.tous().find((x) => x.id !== c.id && x.statut === 'fini' && x.fiche.entreprise.trim().toLowerCase() === c.fiche.entreprise.trim().toLowerCase() && new Date(x.date) < new Date(c.date)); },
};
