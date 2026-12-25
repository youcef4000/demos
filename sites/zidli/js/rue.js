// La rue de la page d'accueil. Les deux points du logo y sont des gens : on les suit de porte en porte.
import { ico } from './icones.js';
import { METIERS, preparer } from './metiers.js';
import { mot } from './langues.js';
import { $, calme, html } from './outils.js';
import { embleme, POLICES, styleDe } from './theme.js';

export const facade = (b, c = '') => `<div class="facade ${c}" style="${styleDe(b.theme)}"><div class="panneau" style="font-family:${POLICES[b.theme.police].replaceAll('"', "'")};font-weight:${b.theme.police === 'ronde' ? 900 : 400}${b.theme.police === 'affiche' ? ';text-transform:uppercase' : ''}">${html(b.nom)}</div><div class="banne"></div><div class="mur"><span class="glace">${embleme(b)}</span><span class="porte"></span></div></div>`;
const VOISINS = { gauche: [['jouets', ['Le Petit Monde', 'العالم الصغير', 'Tin Robot Toys']], ['coiffure', ['Salon Rif', 'صالون الريف', 'Fade & Co.']]], droite: [['patisserie', ['Pâtisserie Zohra', 'حلويات زهرة', 'Corner Crumb']], ['epicerie', ['Chez Mourad', 'عند مراد', 'Green Basket']]] };
export const magasin = (metier, nom, langue) => ({ nom, metier, theme: preparer(metier, 'DZ', langue).theme });

export function rue(zone, { t, langue, noms }) {
  let toi, arreter = () => {};
  const place = (l) => l.map(([m, n]) => (m === toi.metier ? ['resto', ['Chez Lotfi', 'عند لطفي', 'Lucky Diner']] : [m, n])).map(([m, n]) => facade(magasin(m, mot(n, langue), langue))).join('');
  zone.innerHTML = '<div class="rangee"></div><div class="trottoir"><p class="legende-rue"></p></div>'; const rang = $('.rangee', zone), dit = $('.legende-rue', zone);
  const poser = (b) => { const meme = toi && toi.metier === b.metier; toi = b; if (meme) { $('.toi', rang).outerHTML = facade(b, 'toi'); badge(); } else { rang.innerHTML = place(VOISINS.gauche) + facade(b, 'toi') + place(VOISINS.droite); badge(); } };
  let n = 0; const badge = () => { const f = $('.toi', rang); f.insertAdjacentHTML('beforeend', `<span class="compteur${n ? '' : ' cache'}">${t('rue.clients', { n })}</span>`); };
  const compter = (x) => { n = x; const c = $('.compteur', rang); c.textContent = t('rue.clients', { n }); c.classList.toggle('cache', !n); if (!calme()) c.animate([{ scale: 1.25 }, { scale: 1 }], { duration: 300, easing: 'ease-out' }); };
  const porte = (f) => { const p = $('.porte', f).getBoundingClientRect(), z = zone.getBoundingClientRect(); return p.left - z.left + p.width / 2; }, attendre = (ms, s) => new Promise((ok, non) => { const m = setTimeout(ok, ms); s.addEventListener('abort', () => { clearTimeout(m); non(new Error('arret')); }, { once: true }); });
  const passant = (c, x) => { const e = document.createElement('i'); e.className = `passant ${c}`; e.dataset.x = x; e.style.transform = `translateX(${x}px)`; zone.append(e); return e; };
  const aller = (e, x, s, vite = 0.13) => { const de = Number(e.dataset.x), ms = Math.max(350, Math.abs(x - de) / vite), pas = Math.max(2, Math.round(ms / 170)); e.dataset.x = x; const a = e.animate(Array.from({ length: pas * 2 + 1 }, (_, i) => ({ transform: `translateX(${de + ((x - de) * i) / (pas * 2)}px) translateY(${i % 2 ? -7 : 0}px)` })), { duration: ms, fill: 'forwards' }); s.addEventListener('abort', () => a.cancel(), { once: true }); return a.finished; };
  const entrer = (e, s) => { const a = e.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.4 }], { duration: 260, fill: 'forwards' }); s.addEventListener('abort', () => a.cancel(), { once: true }); return a.finished.then(() => e.remove()); };
  const sortir = (c, x, s) => { const e = passant(c, x); const a = e.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1 }], { duration: 260 }); s.addEventListener('abort', () => a.cancel(), { once: true }); return a.finished.then(() => e); };
  async function histoire(s) {
    const L = zone.clientWidth, rtl = document.documentElement.dir === 'rtl', bord = (g) => (g !== rtl ? -40 : L + 40), dire = (k) => { dit.textContent = t(`rue.${k}`, noms()); };
    for (;;) {
      compter(0); const moi = () => porte($('.toi', rang)); dire(1); const a = passant('orange', bord(true)); await aller(a, moi(), s); await entrer(a, s); compter(1); await attendre(1500, s);
      const a2 = await sortir('orange', moi(), s); dire(2); await aller(a2, moi() + (rtl ? -1 : 1) * Math.min(150, L * 0.3), s); const b = passant('jaune', bord(false)); await aller(b, moi() + (rtl ? -1 : 1) * (Math.min(150, L * 0.3) + 34), s, 0.2); await attendre(900, s);
      dire(3); await Promise.all([aller(a2, moi() - 12, s), aller(b, moi() + 14, s, 0.12)]); await Promise.all([entrer(a2, s), entrer(b, s)]); compter(2); await attendre(1900, s);
      dire(4); const v = [...rang.children].filter((f) => !f.classList.contains('toi')).map(porte).filter((x) => x > 10 && x < L - 10).sort((x, y) => Math.abs(x - moi()) - Math.abs(y - moi()))[0] ?? bord(true), c = await sortir('violet', v, s); await aller(c, moi(), s); await entrer(c, s); compter(3); await attendre(3200, s);
    }
  }
  function lancer() { arreter(); for (const e of zone.querySelectorAll('.passant')) e.remove(); if (calme()) { n = 3; compter(3); dit.textContent = t('rue.3', noms()); const x = porte($('.toi', rang)); passant('orange', x - 16); passant('jaune', x + 16); return; } const c = new AbortController(); arreter = () => c.abort(); histoire(c.signal).catch((e) => { if (e.message !== 'arret' && e.name !== 'AbortError') console.error(e); }); }
  let vu = false; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting === vu) return; vu = e.isIntersecting; if (vu) lancer(); else arreter(); }); addEventListener('visibilitychange', () => { if (document.hidden) arreter(); else if (vu) lancer(); }); let l = innerWidth; addEventListener('resize', () => { if (innerWidth !== l) { l = innerWidth; if (vu) lancer(); } });
  return { poser, demarrer: () => o.observe(zone), fin: () => { arreter(); o.disconnect(); } };
}
