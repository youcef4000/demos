import { charger, instant, calculer, astres, dessiner, faits, THEMES, rgba } from './ciel.js';
import { Vivant } from './vivant.js';
import { polices, couronne, dateLongue } from './affiche.js';
import { reperes, debloquer } from './son.js';
import { normaliser, nomSon } from './sons.js';
import { choixSon } from './choixson.js';
import { champVille, FR_DEFAUT, EN_DEFAUT, chargerVilles } from './villes.js';
import { $, $$, lang, racine, doux, memoire, consentement, saison, mesure, iso, dateVide } from './commun.js';
/* global gsap, ScrollTrigger */
const en = lang === 'en'; $('.saison').textContent = saison(); consentement();
let ville = en ? EN_DEFAUT : FR_DEFAUT; const fDate = $('#date'), fLieu = $('#lieu'), leg = $('.legende'), bEc = $('.ecoute');
const auj = new Date(); fDate.max = iso(new Date(+auj + 3e10)); fDate.min = '1900-01-01'; dateVide(fDate);
const icone = j => j ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2h4v12H3zM9 2h4v12H9z"/></svg>' : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13l11-6.5z"/></svg>';
let v, choix, dernier = new Date(); const garde = memoire.lis('d') || {}; let reglage = normaliser(garde.sonChoisi ? garde : null);
const legende = (c, date) => { const f = faits(c, lang).filter(x => x.k !== 'jour'), nuits = f.find(x => x.k === 'nuits'); leg.textContent = [date ? `${ville.nom}, ${dateLongue({ date }, lang)}.` : (en ? `Tonight over ${ville.nom}.` : `Ce soir au-dessus de ${ville.nom}.`), nuits && nuits.n > 2 ? nuits.x : '', f[0].x].filter(Boolean).join(' ').replace(/-/g, '-\u2060'); };
const bouton = () => { const j = v && v.joue; bEc.innerHTML = icone(j) + (j ? (en ? 'Stop' : 'Arrêter') : (en ? 'Hear ' : 'Écouter ') + (reglage.son2 ? (en ? 'the mix' : 'le mélange') : nomSon(reglage.son, lang))); bEc.setAttribute('aria-pressed', j); };
Promise.all([charger(racine + 'data/ciel.json'), polices()]).then(() => {
  v = new Vivant($('.disque canvas'), { langue: lang, son: reglage }); const t = instant(iso(auj), '22:30', ville.fuseau); v.aller(t, ville.lat, ville.lon); dernier = t; legende(v.ciel); bouton(); recit();
  const bascule = async () => { if (v.joue) v.arreter(); else { await v.jouer(); mesure('ViewContent', { content_name: 'ecoute' }); } bouton(); choix.peindre(); };
  const lancer = async () => { await v.jouer(); bouton(); }, suite = document.createElement('a'); suite.className = 'btn'; suite.href = racine + 'creer/' + (en ? '?lang=en' : ''); suite.textContent = en ? 'Make a gift with this sound' : 'Créer un cadeau avec ce son';
  choix = choixSon($('.sons .choix-son'), { lang, amb: v.amb, lire: () => reglage, ecrire: r => { reglage = r; memoire.ecris('d', { ...(memoire.lis('d') || {}), ...r, sonChoisi: 1 }); }, jouer: lancer, arreter: () => { v.arreter(); bouton(); }, apres: suite });
  $('.sons').addEventListener('click', () => { debloquer(); bouton(); }); bEc.addEventListener('click', bascule); $('.disque canvas').addEventListener('click', bascule);
  const maj = async () => { if (!/^\d{4}-/.test(fDate.value) || +fDate.value.slice(0, 4) < 1900) return; const jo = v.joue, t1 = instant(fDate.value, '22:00', ville.fuseau); if (+t1 === +dernier) return; const t0 = dernier; dernier = t1; await v.voyage(t0, t1, ville.lat, ville.lon, 1900, x => { leg.textContent = new Intl.DateTimeFormat(en ? 'en-GB' : 'fr-FR', { month: 'long', year: 'numeric' }).format(x); }); legende(v.ciel, fDate.value); if (jo) await v.jouer(); bouton(); };
  fDate.addEventListener('change', maj); champVille(fLieu, x => { ville = x; dernier = new Date(+dernier + 1); if (fDate.value) maj(); else { v.aller(instant(iso(auj), '22:30', ville.fuseau), ville.lat, ville.lon); legende(v.ciel); } });
}).catch(e => { leg.textContent = en ? 'The sky could not load. Check your connection and reload.' : 'Le ciel n’a pas pu se charger. Vérifiez la connexion et rechargez la page.'; console.error(e); });
fLieu.addEventListener('focus', chargerVilles, { once: true });
$('.demande').addEventListener('submit', e => {
  e.preventDefault(); const b = memoire.lis('d') || {}; if (fDate.value) b.date = fDate.value; Object.assign(b, { lieu: ville.nom, pays: ville.pays, lat: ville.lat, lon: ville.lon, fuseau: ville.fuseau, langue: lang });
  memoire.ecris('d', b); location.href = racine + 'creer/' + (en ? '?lang=en' : '');
});

// Le cadeau, raconté au défilement : c'est le vrai moteur qui tourne dans le téléphone.
function recit() {
  const sec = $('.defile'), cv = $('.tel canvas'), g = cv.getContext('2d'), T0 = $('.tel .t0'), T1 = $('.tel .t1'), T2 = $('.tel .t2'), T3 = $('.tel .t3'), an = $('.tel .t1 b'), li = $$('.temps li'), th = THEMES.cyano, lat = 45.75, lon = 4.85;
  const t1 = instant('2019-06-14', '23:10', 'Europe/Paris'), now = new Date(), c1 = astres(calculer(t1, lat, lon)), pa = reperes(c1); let der = -1; T2.textContent = faits(c1, lang)[0].x;
  const boite = () => { const b = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); cv.width = b.width * k; cv.height = b.height * k; der = -1; };
  const rampe = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  const dessine = p => {
    if (Math.abs(p - der) < .0008) return; der = p; const W = cv.width, H = cv.height, cx = W / 2, cy = H * .4, r = W * .385; g.clearRect(0, 0, W, H);
    const vo = rampe(p, .2, .5), ba = rampe(p, .5, .78), ap = rampe(p, .12, .26), e = 1 - Math.pow(1 - vo, 2.2);
    if (ap > 0) {
      const c = vo < 1 ? calculer(new Date(+t1 - (1 - e) * 1.6 * 86164e3), lat, lon, true) : c1; dessiner(g, c, { cx, cy, r, th, lignes: 1, balayage: vo < 1 ? 0 : ba, apparition: ap }); g.globalAlpha = ap;
      couronne(g, cx, cy, r, th, vo < 1 ? null : { traits: pa.traits.filter(n => n.a <= ba + .001) }, lang, { sansCardinaux: false }); g.globalAlpha = 1;
      if (ba > 0 && ba < 1) { const a = -ba * 6.2832; g.strokeStyle = '#ff6a3d'; g.lineWidth = r * .012; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * 1.03, cy - Math.cos(a) * r * 1.03); g.stroke(); for (const n of pa.traits) { const d = ba - n.a; if (d < 0 || d > .06) continue; g.strokeStyle = rgba('#ff6a3d', 1 - d / .06); g.beginPath(); g.arc(cx + n.x * r, cy + n.y * r, r * (.02 + d * 1.6), 0, 6.2832); g.stroke(); } }
    }
    T0.style.opacity = 1 - rampe(p, .1, .16); T1.style.opacity = Math.min(rampe(p, .2, .24), 1 - rampe(p, .54, .6)); an.textContent = new Date(+now + (+t1 - +now) * e).getFullYear(); T2.style.opacity = Math.min(rampe(p, .6, .65), 1 - rampe(p, .72, .77)); T3.style.opacity = rampe(p, .77, .84);
    const i = p < .17 ? 0 : p < .5 ? 1 : p < .79 ? 2 : 3; li.forEach((l, n) => { l.style.opacity = n === i ? 1 : 0; });
  };
  boite(); addEventListener('resize', () => { const d = der; boite(); dessine(Math.max(0, d)); });
  if (doux || !window.gsap) { sec.classList.add('fige'); T0.style.opacity = 0; dessine(1); li.forEach(l => { l.style.opacity = 1; }); return; }
  gsap.registerPlugin(ScrollTrigger); dessine(0); const o = { p: 0 };
  gsap.to(o, { p: 1, ease: 'none', onUpdate: () => dessine(o.p), scrollTrigger: { trigger: '.scene', start: 'top top', end: '+=260%', pin: true, scrub: .6, anticipatePin: 1 } });
}
let passe = false, sons = false; const fixe = $('.fixe'), montrer = () => fixe.classList.toggle('la', passe && !sons); // le choix du son a son propre bouton
 new IntersectionObserver(e => { passe = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; montrer(); }).observe($('.demande'));
new IntersectionObserver(e => { sons = e[0].isIntersecting; montrer(); }, { rootMargin: '-45% 0px -45% 0px' }).observe($('.sons'));
$$('.mur a[data-o]').forEach(a => a.addEventListener('click', () => { memoire.ecris('o', a.dataset.o); }));
