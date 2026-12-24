import { compose } from './musique.js';
self.onmessage = e => { try { const r = compose(e.data.p); self.postMessage({ id: e.data.id, g: r.g, d: r.d }, [r.g.buffer, r.d.buffer]); } catch (x) { self.postMessage({ id: e.data.id, erreur: String(x) }); } };
