// Tout ce que la personne note reste dans son téléphone. Rien ne part ailleurs sans qu'elle le demande.
const CLE = 'chhal';
export const VIDE = () => ({ v: 1, langue: null, w: null, foyer: { adultes: 2, enfants: 2 }, revenu: 0, jourPaie: 25, charges: [], depenses: [], projets: [], kridi: [], gains: [], miens: [], promos: [], alertes: [], chezMoi: [], sans: [], repas: ['matin', 'midi', 'soir'], somme: 2000, duree: 5, plan: null, coche: [], caddie: { budget: 2000, l: [] }, carburant: null, ventes: null, appareil: null, partage: false, commerce: '' });
const listes = ['charges', 'depenses', 'projets', 'kridi', 'gains', 'miens', 'promos', 'alertes', 'chezMoi', 'sans', 'repas', 'coche'], nombre = (x, d = 0) => (Number.isFinite(Number(x)) ? Number(x) : d);
// Une sauvegarde abîmée ou bricolée ne doit jamais empêcher l'application de s'ouvrir.
export function nettoyer(x) {
  const e = VIDE(); if (!x || typeof x !== 'object') return e; for (const k of Object.keys(e)) if (x[k] !== undefined && x[k] !== null) e[k] = x[k];
  for (const k of listes) if (!Array.isArray(e[k])) e[k] = VIDE()[k]; const montants = (l) => l.filter((o) => o && typeof o === 'object' && Number.isFinite(o.montant) && o.montant >= 0);
  e.depenses = montants(e.depenses).filter((d) => Number.isFinite(d.t)).map((d) => ({ ...d, note: String(d.note ?? '').slice(0, 80) })); e.charges = montants(e.charges); e.kridi = montants(e.kridi); e.gains = montants(e.gains);
  e.projets = e.projets.filter((p) => p && Number(p.cible) > 0 && Number.isFinite(p.date)).map((p) => ({ ...p, mis: nombre(p.mis), cible: nombre(p.cible) })); e.miens = e.miens.filter((m) => m && typeof m.p === 'string' && m.prix > 0 && Number.isFinite(m.t)); e.promos = e.promos.filter((p) => p && Array.isArray(p.lignes)); e.alertes = e.alertes.filter((a) => a && a.max > 0);
  const f = e.foyer || {}; e.foyer = { adultes: Math.min(12, Math.max(1, nombre(f.adultes, 2))), enfants: Math.min(12, Math.max(0, nombre(f.enfants, 0))) }; e.jourPaie = Math.min(31, Math.max(1, nombre(e.jourPaie, 25))); e.revenu = Math.max(0, nombre(e.revenu)); if (!e.caddie || !Array.isArray(e.caddie.l)) e.caddie = VIDE().caddie; e.commerce = String(e.commerce || '').slice(0, 14); if (!['fr', 'ar'].includes(e.langue)) e.langue = null; return e;
}
let memoire = null;
export function lire() { if (memoire) return memoire; let x = null; try { x = JSON.parse(localStorage.getItem(CLE)); } catch { /* rien ou navigation privée */ } return (memoire = nettoyer(x)); }
export function garder() { try { localStorage.setItem(CLE, JSON.stringify(memoire)); return true; } catch { return false; } }
export function remplacer(x) { memoire = nettoyer(x); garder(); return memoire; }
export function effacer() { memoire = VIDE(); try { localStorage.removeItem(CLE); } catch { /* rien */ } return memoire; }
export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
