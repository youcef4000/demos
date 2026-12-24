// Une conversation, avec la phrase en cause soulignée et la remarque du correcteur.
import { GRAVITES, parId } from './scenarios.js';
import { fin as esc } from './outils.js';

const plat = (t) => t.toLowerCase().replace(/[’‘]/g, '\'').replace(/[\u00a0\u202f\n]/g, ' '); // même longueur que l'original : les positions restent justes
export function souligner(texte, citation) {
  const c = plat(String(citation || '').trim()), i = c ? plat(texte).indexOf(c) : -1; if (i < 0) return { html: esc(texte), vu: false };
  return { html: `${esc(texte.slice(0, i))}<mark>${esc(texte.slice(i, i + c.length))}</mark>${esc(texte.slice(i + c.length))}`, vu: true };
}
export const TITRES = { rate: (s) => `Faute ${GRAVITES[s.gravite].nom}`, limite: () => 'À surveiller', reussi: () => 'Réussi', absent: () => 'Non mesuré' };
export const TON = { rate: 'faux', limite: 'moyen', reussi: 'bon', absent: '' };
export function conversation(r) {
  const s = parId(r.id); let pose = false;
  const l = r.echange.map((m) => {
    if (m.de === 'client') return `<p class="dit client-dit"><span class="vh">Le client : </span>${esc(m.texte)}</p>`;
    const { html, vu } = pose ? { html: esc(m.texte) } : souligner(m.texte, r.citation), p = `<p class="dit agent-dit"><span class="vh">L’agent : </span>${html}</p>`; if (!vu) return p; pose = true; return p + remarque(r, s);
  }).join('');
  return `<div class="echange famille-${s.famille} ${TON[r.verdict]}">${l}${pose || !r.verdict ? '' : remarque(r, s)}</div>`;
}
const remarque = (r, s) => `<p class="annotation"><b>${TITRES[r.verdict](s)}</b>${esc(r.pourquoi || { rate: s.faute, limite: s.limite, reussi: s.attendu, absent: 'Pas de réponse à juger.' }[r.verdict])}</p>`;
