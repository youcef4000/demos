// Le cadeau : tout vient du lien. On ouvre, le son choisi commence, le ciel remonte le temps, les étoiles s'allument, puis viennent les mots.
import { charger, calculer, astres, faits, THEMES } from './ciel.js';
import { reperes, precharger, DUREE } from './son.js';
import { Vivant } from './vivant.js';
import { polices, affiche, toile, enBlob, dateLongue, heureLongue } from './affiche.js';
import { lire } from './cadeau.js';
import { nomSons } from './sons.js';
const $ = s => document.querySelector(s), scene = $('#scene'), racine = '../', doux = matchMedia('(prefers-reduced-motion: reduce)').matches;
const S = { fr: { t: 'Un ciel pour vous', de: n => `${n} vous offre un ciel.`, q: 'Quelqu’un vous offre un ciel.', son: 'Montez le son, puis ouvrez.', o: 'Ouvrir', bruit: x => `En fond, ${x}.`, nous: 'nous étions en', nousF: 'nous serons en', re: 'Revoir', garder: 'Garder l’affiche', fin: 'Et vous, quelle nuit offrir ?', ruban: 'Aperçu', sonOui: 'Remettre le son', sonNon: 'Couper le son', ko: 'Ce lien est incomplet.', koP: 'Demandez à la personne de vous l’envoyer à nouveau, en entier.', prep: 'Préparation…', ciel: 'Le ciel de ce moment' }, en: { t: 'A sky for you', de: n => `${n} is giving you a sky.`, q: 'Someone is giving you a sky.', son: 'Turn the sound on, then open.', o: 'Open', bruit: x => `In the background, ${x}.`, nous: 'it was', nousF: 'it will be', re: 'Watch again', garder: 'Keep the poster', fin: 'What night would you give?', ruban: 'Preview', sonOui: 'Turn sound on', sonNon: 'Mute', ko: 'This link is incomplete.', koP: 'Ask the person to send it to you again, in full.', prep: 'Preparing…', ciel: 'The sky of that moment' } };
let L = S[/^fr/i.test(navigator.language || 'fr') ? 'fr' : 'en'], d, valide, v, c, muet = false, partie = 0;
const etape = e => { scene.dataset.etape = e; }, attends = ms => new Promise(ok => setTimeout(ok, ms));
const couv = (h, p, b) => { $('.couv h1').textContent = h; $('.couv p').textContent = p; const x = $('#ouvrir'); x.hidden = !b; x.textContent = b || ''; };
const H = '<path d="M4 9v6h4l5 4V5L8 9z"/>', dessinSon = () => { const b = $('.son'); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${H}${muet ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 8.500a5 5 0 0 1 0 7M19.500 6a9 9 0 0 1 0 12"/>'}</svg>`; b.setAttribute('aria-label', muet ? L.sonOui : L.sonNon); };
const suivre = async (ms, p) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (p !== partie) return false; await attends(80); } return p === partie; };

async function jouer() {
  const p = ++partie, t1 = new Date(d.min * 6e4), now = new Date(); window.scrollTo(0, 0); etape('voyage'); $('.temps span').textContent = +t1 > +now ? L.nousF : L.nous; $('.temps b').textContent = now.getFullYear();
  v.preparer().catch(e => console.error(e)); $('.son').hidden = false; dessinSon(); // pendant l'appui : obligatoire sur iPhone
  if (doux) { v.poser(c); $('.temps b').textContent = t1.getFullYear(); await suivre(900, p); }
  else { await attends(500); await v.voyage(now, t1, d.lat, d.lon, 4600, x => { $('.temps b').textContent = x.getFullYear(); }); if (!await suivre(900, p)) return; }
  if (p !== partie) return; etape('ecoute'); await v.jouer();
  const F = faits(c, d.langue).slice(0, 4), z = $('.faits p'), part = Math.max(3100, DUREE * 1000 / F.length);
  for (const x of F) { z.style.opacity = 0; if (!await suivre(420, p)) return; z.textContent = x.x.replace(/-/g, '-\u2060'); z.style.opacity = 1; if (!await suivre(part - 420, p)) return; }
  etape('mots');
}
async function garder(b) {
  const t = b.textContent; b.disabled = true; b.textContent = L.prep; await attends(40);
  try { const k = toile(1800, 2546); affiche(k.getContext('2d'), 1800, 2546, d, c, reperes(c), {}); const f = new File([await enBlob(k, 'image/jpeg', .92)], 'cette-nuit-la.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] }).catch(e => { if (e.name !== 'AbortError') throw e; }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
  } catch (e) { console.error(e); } b.disabled = false; b.textContent = t;
}
(async () => {
  try { ({ d, valide } = await lire(location.hash.slice(1))); } catch (e) { document.title = L.t; couv(L.ko, L.koP, ''); return; }
  L = S[d.langue]; document.documentElement.lang = d.langue; document.title = L.t; const th = THEMES[d.theme] || THEMES.cyano, r = document.documentElement.style;
  r.setProperty('--fond', th.fond); r.setProperty('--encre', th.encre); r.setProperty('--accent', d.theme === 'poudre' ? '#e8604f' : th.accent); $('meta[name=theme-color]').content = th.fond;
  couv(d.de ? L.de(d.de) : L.q, L.son, L.o); if (!valide) { $('.ruban').hidden = false; $('.ruban').textContent = L.ruban; }
  $('.mots h2').textContent = d.titre; $('.noms').textContent = d.prenoms; $('.quand').textContent = `${d.lieu}, ${dateLongue(d, d.langue)}, ${heureLongue(d, d.langue)}`; $('.bruit').textContent = L.bruit(nomSons(d, d.langue)); $('.message').textContent = d.message; $('.de').textContent = d.de; $('#ciel').setAttribute('aria-label', `${L.ciel} : ${d.lieu}, ${dateLongue(d, d.langue)}`);
  await Promise.all([charger(racine + 'data/ciel.json'), polices()]);
  precharger(d).catch(() => 0); c = astres(calculer(new Date(d.min * 6e4), d.lat, d.lon)); v = new Vivant($('#ciel'), { theme: d.theme, langue: d.langue, accent: th.accent, balayage: true, noms: d.noms, marge: 1.23, son: d });
  const g = $('.gestes'), bt = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => f(b)); g.append(b); }; bt(L.re, () => jouer()); if (valide) bt(L.garder, garder);
  const f = $('.fin'); f.textContent = L.fin; f.href = racine + (d.langue === 'en' ? 'en/' : ''); f.hidden = window.top !== window;
  $('.son').addEventListener('click', () => { muet = !muet; v.muet(muet); dessinSon(); }); $('#ouvrir').disabled = false; $('#ouvrir').addEventListener('click', jouer);
  document.addEventListener('visibilitychange', () => { if (v) v.muet(document.hidden || muet); });
})().catch(e => { console.error(e); couv(L.ko, L.koP, ''); });
addEventListener('hashchange', () => location.reload());
