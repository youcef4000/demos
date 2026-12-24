// Le choix du son, à l'accueil et dans l'éditeur : un appui écoute, « + » mélange avec un deuxième son.
import { SONS, FAMILLES, MELANGES, normaliser, nomSon, lieuSon, maj } from './sons.js';
import { SILHOUETTES } from './silhouettes.js';
const X = { fr: { ecouter: 'Écouter', arreter: 'Arrêter', plus: 'Mélanger avec', moins: 'Retirer du mélange', dose: 'Dosage du mélange', prets: 'Mélanges tout prêts', ko: 'Ce son n’a pas pu se charger. Vérifiez la connexion, puis réessayez.' }, en: { ecouter: 'Play', arreter: 'Stop', plus: 'Mix with', moins: 'Remove from the mix', dose: 'Mix balance', prets: 'Ready-made mixes', ko: 'This sound could not load. Check your connection, then try again.' } };
const el = (n, c, t) => { const e = document.createElement(n); if (c) e.className = c; if (t != null) e.textContent = t; if (n === 'button') e.type = 'button'; return e; };
// La forme dessinée est le vrai volume de l'enregistrement, du début à la fin.
const onde = k => { const s = SILHOUETTES[k], p = [...s].map((c, i) => { const h = 2 + c * 2; return `M${i * 4 + 1.5} ${12 - h / 2}v${h}`; }).join(''), g = `<svg viewBox="0 0 ${s.length * 4} 24" preserveAspectRatio="none" aria-hidden="true"><path d="${p}"/></svg>`; return g + g; };
const I = '<svg viewBox="0 0 16 16" aria-hidden="true"><path class="j" d="M4 1.500v13l10-6.500z"/><path class="a" d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>';

// o : { lang, amb, lire(), ecrire(reglage), jouer(), arreter(), apres }. Les onglets ne servent que là où la place manque (voir site.css).
export function choixSon(zone, o) {
  const L = X[o.lang === 'en' ? 'en' : 'fr'], n = o.lang === 'en' ? 1 : 0, amb = o.amb, rang = new Map(), nom = k => nomSon(k, o.lang); let suivi = 0;
  const poser = async r => { const x = normaliser(r); o.ecrire(x); amb.regler(x); dire(); peindre(); if (!amb.joue) await o.jouer(); peindre(); };
  const melanges = el('div', 'melanges'); melanges.setAttribute('role', 'group'); melanges.setAttribute('aria-label', L.prets);
  const boutons = MELANGES.map(m => { const b = el('button', '', m[n]); b.addEventListener('click', () => { const r = normaliser(o.lire()); if (amb.joue && r.son === m[2] && r.son2 === m[3]) { o.arreter(); peindre(); } else poser({ son: m[2], son2: m[3], dose: m[4] }); }); melanges.append(b); return [b, m]; });
  const familles = el('div', 'familles'), onglets = el('div', 'onglets'), blocs = {};
  const ouvrir = g => { for (const k in blocs) { blocs[k].b.classList.toggle('ouverte', k === g); blocs[k].t.setAttribute('aria-pressed', k === g); } };
  for (const g in FAMILLES) {
    const b = el('section', 'famille'), ul = el('ul'); b.append(el('h3', '', FAMILLES[g][n]), ul); familles.append(b);
    for (const s of SONS.filter(x => x.g === g)) {
      const li = el('li'), e = el('button', 'ec'), p = el('button', 'pl'), i = el('i'), w = el('span', 'onde'); i.innerHTML = I; p.append(el('i')); w.innerHTML = onde(s.k); e.append(i, el('b', '', maj(nom(s.k))), w); li.append(e, p); ul.append(li); rang.set(s.k, { li, e, p });
      e.addEventListener('click', () => { const r = normaliser(o.lire()); if (r.son === s.k && !r.son2) { if (amb.joue) { o.arreter(); peindre(); } else poser(r); } else poser({ son: s.k }); });
      p.addEventListener('click', () => { const r = normaliser(o.lire()); if (r.son2 && (r.son === s.k || r.son2 === s.k)) poser({ son: r.son === s.k ? r.son2 : r.son }); else if (r.son !== s.k) poser({ son: r.son, son2: s.k, dose: 50 }); });
    }
    const t = el('button', '', FAMILLES[g][n]); t.addEventListener('click', () => ouvrir(g)); onglets.append(t); blocs[g] = { b, t };
  }
  const pied = el('div', 'pupitre'), source = el('p', 'source'), dosage = el('label', 'dosage'), g1 = el('span'), g2 = el('span'), c = el('input'); source.setAttribute('aria-live', 'polite');
  Object.assign(c, { type: 'range', min: 10, max: 90, step: 5 }); c.setAttribute('aria-label', L.dose); dosage.append(g1, c, g2);
  c.addEventListener('input', () => { const r = { ...normaliser(o.lire()), dose: +c.value }; o.ecrire(r); amb.regler(r); part(r); });
  const part = r => { c.style.setProperty('--v', (r.dose - 10) / 80); c.setAttribute('aria-valuetext', `${maj(nom(r.son))} ${100 - r.dose} %, ${r.son2 ? nom(r.son2) : ''} ${r.dose} %`); };
  pied.append(source, dosage); if (o.apres) pied.append(o.apres); zone.replaceChildren(melanges, onglets, familles, pied);
  const dire = () => { const r = normaliser(o.lire()); source.replaceChildren(...[r.son, r.son2].filter(Boolean).map(k => { const x = el('span'); x.append(el('b', '', maj(nom(k))), ' ' + lieuSon(k, o.lang)); return x; })); };
  const peindre = () => {
    const r = normaliser(o.lire()), joue = amb.joue; zone.classList.toggle('joue', joue);
    for (const [k, x] of rang) { const la = k === r.son || k === r.son2, seul = la && !r.son2; x.li.className = la ? 'la' : ''; x.e.setAttribute('aria-pressed', la); x.e.setAttribute('aria-label', `${joue && seul ? L.arreter : L.ecouter} : ${nom(k)}`); x.p.hidden = seul; x.p.firstChild.classList.toggle('x', la); x.p.setAttribute('aria-label', `${la ? L.moins : L.plus} : ${nom(k)}`); }
    for (const g in blocs) blocs[g].t.classList.toggle('la', SONS.some(s => s.g === g && (s.k === r.son || s.k === r.son2)));
    zone.classList.toggle('mixe', !!r.son2); for (const [b, m] of boutons) b.setAttribute('aria-pressed', r.son === m[2] && r.son2 === m[3]);
    dosage.hidden = !r.son2; if (r.son2) { g1.textContent = maj(nom(r.son)); g2.textContent = maj(nom(r.son2)); c.value = r.dose; part(r); }
    if (joue && !suivi) suivre();
  };
  const suivre = () => { suivi = requestAnimationFrame(suivre); for (const [k, x] of rang) { const p = amb.avance(k); x.li.classList.toggle('charge', amb.joue && p === -1); if (p >= 0) x.li.style.setProperty('--p', p); } if (!amb.joue) { cancelAnimationFrame(suivi); suivi = 0; peindre(); } };
  amb.echec = () => { source.textContent = L.ko; };
  const suivreSon = () => ouvrir(SONS.find(s => s.k === normaliser(o.lire()).son).g); dire(); peindre(); suivreSon();
  return { peindre: () => { dire(); peindre(); }, ouvrir: suivreSon };
}
