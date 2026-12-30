// Cartes de formation de l'accueil : trois cartes côte à côte (sur téléphone, on les fait glisser).
// Plus bas, banniere() : la bannière en haut de la page de chaque formation.
// La bannière montre la couverture puis quatre images de leçons, et la phrase « Tu vas apprendre à… » suit l'image.
// Chaque formation change d'image à sa façon, comme ce qu'elle enseigne :
//   Créative : une coupe de montage, l'image part en cinq bandes ;
//   IA : l'image se génère, des gros carrés jusqu'au net ;
//   Sites & Apps : l'image se construit bloc par bloc, comme une page.
// Un seul tour quand la carte est à l'écran, puis elle se repose sur la couverture ; la souris relance. Rien ne bouge
// en « mouvement réduit » ni en économie de données.
import { t, fmtNum } from './i18n.js';
import './i18n/cartes.js';
import { icon } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Images de leçons montrées après la couverture (assets/img/lecons/<id>.webp), dans l'ordre des phrases ct.dit.*. */
const BANNIERE = {
  creative: ['m2-l8', 'm5-l1', 'm9-l1', 'm10-l1'],
  ia: ['ia2-l2', 'ia4-l1', 'ia3-l5', 'ia8-l2'],
  dev: ['dv3-l2', 'dv4-l2', 'dv8-l1', 'dv6-l1'],
};
const phrases = (id) => t(`ct.dit.${id}`).split('|');
const mots = (s) => s.split(' ').map((m, i) => `<span style="--i:${i}">${esc(m)}</span>`).join(' ');

/** Le bouton du bas : { href, ext, img, ic, k (petite ligne), titre, go (icône de droite) } ; sans href, une simple ligne. */
function action(a) {
  const tag = a.href ? 'a' : 'div';
  return `<${tag} class="kf-ac${a.href ? '' : ' is-off'}"${a.href ? ` href="${esc(a.href)}"${a.ext ? ' target="_blank" rel="noopener"' : ''}` : ''}>
      <span class="kf-v" aria-hidden="true">${a.img ? `<img src="${esc(a.img)}" alt="" loading="lazy" decoding="async" data-fb>` : ''}${icon(a.ic, { size: 20, cls: a.ic === 'play' ? 'kf-lire' : '' })}</span>
      <span class="kf-t"><small>${esc(a.k)}</small><b>${esc(a.titre)}</b></span>
      ${a.href ? icon(a.go || 'arrow', { size: 20, cls: a.go ? 'kf-go' : 'kf-go i-dir' }) : ''}
    </${tag}>`;
}

/**
 * HTML d'une carte. o : { id, titre (nom complet), cover, pct (texte ou ''), ligne (texte à droite ou seul),
 * segs (part finie de chaque module, 0 à 1, ou null), fini, lock, act (voir action), plus: { href, texte } }.
 */
export function carte(o) {
  const p0 = phrases(o.id)[0];
  return `<section class="kf${o.lock ? ' is-lock' : ''}" data-track="${o.id}" data-kf="${o.id}" aria-labelledby="kf-${o.id}">
    <a class="kf-top" href="#/parcours/${o.id}">
      <span class="kf-bn" aria-hidden="true"><img src="${esc(o.cover)}" alt="" decoding="async" data-fb></span>
      <h3 id="kf-${o.id}" aria-label="${esc(o.titre)}"><small>${esc(t('ct.k'))}</small>${esc(t(`ct.nom.${o.id}`))}</h3>
    </a>
    <div class="kf-b">
      <p class="kf-pr"><span>${esc(t(o.fini ? 'ct.know' : 'ct.learn'))}</span> <b aria-hidden="true">${esc(p0)}</b><span class="sr-only">${esc(p0)}</span></p>
      <div class="kf-av">
        <p>${o.pct ? `<b>${esc(o.pct)}</b>` : ''}<span>${esc(o.ligne)}</span></p>
        ${o.segs ? `<div class="kf-sg" aria-hidden="true">${o.segs.map((x, i) => `<i style="--p:${x.toFixed(3)};--i:${i}"></i>`).join('')}</div>` : ''}
      </div>
      <div class="kf-az">${action(o.act)}${o.plus ? `<a class="kf-plus" href="${esc(o.plus.href)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 15 })} ${esc(o.plus.texte)}</a>` : ''}</div>
    </div>
  </section>`;
}

/**
 * Repère d'un module dans la liste : son numéro, dans un objet de sa formation.
 * Créative : un clap de cinéma ; IA : une image qui vient d'être générée ; Sites & Apps : une fenêtre de navigateur.
 */
const OBJET = {
  creative: '<g class="mk-clap"><path class="mk-p" d="M5 16.5 7 9.2 42.6 5l.9 7.3z"/><path class="mk-r" d="m13 8.5 4.6 6.6M22.4 7.4 27 14M31.8 6.3l4.6 6.6"/></g><rect class="mk-f" x="5" y="17" width="38" height="26" rx="5"/>',
  ia: '<path class="mk-f" d="M27 8H12a7 7 0 0 0-7 7v21a7 7 0 0 0 7 7h22a7 7 0 0 0 7-7V21"/><path class="mk-p mk-et" d="M36.5 3c.9 5.2 2.3 6.6 7.5 7.5-5.2.9-6.6 2.3-7.5 7.5-.9-5.2-2.3-6.6-7.5-7.5 5.2-.9 6.6-2.3 7.5-7.5z"/>',
  dev: '<rect class="mk-f" x="4" y="7" width="40" height="36" rx="6"/><path class="mk-p" d="M4 16v-3a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v3z"/><path class="mk-r" d="M10.5 11.5h.01M15.5 11.5h.01M20.5 11.5h.01"/>',
};
export const repere = (m) => `<span class="mk mk--${m.track}" aria-hidden="true"><svg viewBox="0 0 48 48">${OBJET[m.track] || OBJET.dev}</svg><b>${m.intro ? icon('play', { size: 15, cls: 'kf-lire' }) : fmtNum(m.n)}</b></span>`;

/** Le gros bouton rond de la bannière et le titre de la leçon ; sans href, une simple ligne. */
function lire(a) {
  const tag = a.href ? 'a' : 'div';
  return `<${tag} class="bnr-go${a.href ? '' : ' is-off'}"${a.href ? ` href="${esc(a.href)}"${a.ext ? ' target="_blank" rel="noopener"' : ''}` : ''}>
        <span class="bnr-pl" aria-hidden="true">${icon(a.go || a.ic, { size: 26, cls: a.ic === 'play' ? 'kf-lire' : '' })}</span>
        <span class="bnr-tx"><small>${esc(a.k)}</small><b>${esc(a.titre)}</b></span>
      </${tag}>`;
}

/**
 * Bannière de la page d'une formation, comme une vidéo en pause. o : celui de carte(), avec
 * srcset, barre ({ segs: [{ n (leçons du module), p (part finie, 0 à 1) }], at (où en est l'élève, 0 à 1, ou null) } ou null),
 * ou (sous la barre : { k, titre } ou null), plus ({ href, texte } : deuxième bouton, ou null).
 */
export function banniere(o) {
  const at = o.barre?.at;
  return `<div class="bnr-w"><header class="bnr" data-track="${o.id}"${at == null ? '' : ` style="--at:${(at * 100).toFixed(2)}%"`}>
      <div class="bnr-im" aria-hidden="true"><img src="${esc(o.cover)}" srcset="${esc(o.srcset)}" sizes="(min-width: 900px) 66vw, 100vw" alt="" decoding="async" fetchpriority="high"></div>
      <div class="bnr-ti"><h1 aria-label="${esc(o.titre)}"><small>${esc(t('ct.k'))}</small>${esc(t(`ct.nom.${o.id}`))}</h1><p>${esc(t(`ct.bn.${o.id}`))}</p></div>
      <div class="bnr-b">
        <div class="bnr-az">${lire(o.act)}${o.plus ? `<a class="b bnr-plus" href="${esc(o.plus.href)}">${esc(o.plus.texte)}</a>` : ''}</div>
        <p class="bnr-n">${esc(o.ligne)}</p>
        ${o.barre ? `<div class="bnr-tl" aria-hidden="true">${o.barre.segs.map((x, i) => `<i style="flex-grow:${x.n};--p:${x.p.toFixed(3)};--i:${i}"></i>`).join('')}${at == null ? '' : '<em></em>'}</div>` : ''}
        ${o.ou ? `<p class="bnr-ou"><span>${o.ou.k ? `<b>${esc(o.ou.k)}</b> ` : ''}${esc(o.ou.titre)}</span></p>` : ''}
      </div>
    </header></div>`;
}

/* Animation des bannières ---------------------------------------------------------------------------------- */

const COURBE = 'cubic-bezier(.7,0,.18,1)';
const finies = (a) => Promise.all(a.map((x) => x.finished)).catch(() => {});
const image = (src, css = '') => {
  const i = new Image();
  i.src = src;
  i.style.cssText = css;
  return i;
};
const bloc = (css, img) => {
  const d = document.createElement('div');
  d.style.cssText = css;
  d.append(img);
  return d;
};
function couche(bn) {
  const f = document.createElement('div');
  f.className = 'kf-fx';
  bn.append(f);
  return f;
}
/** Pose l'image sous l'effet et relance son lent mouvement. */
function poser(base, src) {
  base.src = src;
  base.style.animation = 'none';
  void base.offsetWidth;
  base.style.animation = '';
}

async function coupe(bn, base, A, B) {
  const f = couche(bn);
  const a = [];
  for (let i = 0; i < 5; i++) {
    const d = bloc(`left:${i * 20}%;top:0;width:20.3%;height:100%`, image(A, `left:${-i * 98.52}%;top:0;width:492.6%;height:100%`));
    f.append(d);
    a.push(d.animate([{ transform: 'none' }, { transform: `translateY(${i % 2 ? 101 : -101}%)` }], { duration: 760, delay: i * 65, easing: COURBE, fill: 'both' }));
  }
  poser(base, B);
  await finies(a);
  f.remove();
}

async function genere(bn, base, A, B) {
  const a = image(A);
  const b = image(B);
  await Promise.all([a.decode(), b.decode()]);
  const f = couche(bn);
  const c = document.createElement('canvas');
  const W = (c.width = 480);
  const H = (c.height = Math.max(1, Math.round((480 * bn.clientHeight) / (bn.clientWidth || 1))));
  f.append(c);
  const x = c.getContext('2d');
  const petit = document.createElement('canvas');
  const y = petit.getContext('2d');
  // [image, nombre de carrés par ligne] : l'ancienne se brouille, la nouvelle se précise
  const pas = [[a, 60], [a, 30], [a, 16], [a, 9], [b, 9], [b, 13], [b, 18], [b, 26], [b, 38], [b, 60], [b, 100], [b, 190]];
  for (let k = 0; k < pas.length; k++) {
    const [im, cols] = pas[k];
    if (k === 4) poser(base, B);
    const rows = Math.max(1, Math.round((cols * H) / W));
    const r = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    petit.width = cols;
    petit.height = rows;
    y.drawImage(im, (im.naturalWidth - W / r) / 2, (im.naturalHeight - H / r) / 2, W / r, H / r, 0, 0, cols, rows);
    x.imageSmoothingEnabled = false;
    x.drawImage(petit, 0, 0, cols, rows, 0, 0, W, H);
    // Quelques carrés lilas : le « bruit » d'une image en cours de génération
    x.fillStyle = `rgb(200 182 255 / ${0.16 * (1 - k / pas.length)})`;
    for (let i = 0; i < 26 - k * 2; i++) x.fillRect(Math.floor(Math.random() * cols) * (W / cols), Math.floor(Math.random() * rows) * (H / rows), W / cols, H / rows);
    await new Promise((ok) => setTimeout(ok, k < 4 ? 70 : 95));
  }
  await finies([f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' })]);
  f.remove();
}

// Les blocs d'une page : bandeau, grande zone, deux encadrés, trois cartes [x, y, largeur, hauteur] en %
const PAGE = [[0, 0, 100, 18], [0, 18, 62, 50], [62, 18, 38, 25], [62, 43, 38, 25], [0, 68, 34, 32], [34, 68, 33, 32], [67, 68, 33, 32]];
async function construit(bn, base, A, B) {
  const f = couche(bn);
  const a = PAGE.map(([x, y, w, h], i) => {
    const d = bloc(`left:${x}%;top:${y}%;width:${w + 0.3}%;height:${h + 0.4}%`, image(B, `left:${(-x / w) * 100}%;top:${(-y / h) * 100}%;width:${10000 / w}%;height:${10000 / h}%`));
    f.append(d);
    return d.animate(
      [
        { opacity: 0, transform: 'scale(.82)', boxShadow: '0 0 0 2px #5fd3b3', borderRadius: '14px' },
        { opacity: 1, transform: 'scale(.93)', boxShadow: '0 0 0 2px #5fd3b3', borderRadius: '10px', offset: 0.55 },
        { opacity: 1, transform: 'none', boxShadow: '0 0 0 0 #5fd3b3', borderRadius: '0px' },
      ],
      { duration: 900, delay: i * 95, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'both' },
    );
  });
  await finies(a);
  poser(base, B);
  await base.decode().catch(() => {});
  f.remove();
}

const EFFET = { creative: coupe, ia: genere, dev: construit };

/** Anime les cartes de `root`. Renvoie la fonction d'arrêt. */
export function animer(root) {
  if (!root) return () => {};
  const cartes = [...root.querySelectorAll('[data-kf]')];
  const off = new AbortController();
  // Lumière du bord qui suit la souris
  cartes.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { signal: off.signal });
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return () => off.abort();

  const jeu = cartes.map((c, n) => {
    const id = c.dataset.kf;
    const bn = c.querySelector('.kf-bn');
    const base = bn.querySelector('img');
    const b = c.querySelector('.kf-pr b');
    if (!base) return null;
    const imgs = [base.getAttribute('src'), ...BANNIERE[id].map((x) => `../assets/img/lecons/${x}.webp`)];
    const dit = phrases(id);
    const e = { bn, k: 0, vu: false, souris: false, occupe: false, tour: false, at: 0 };
    c.addEventListener('pointerenter', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      e.souris = true;
      e.at = Math.min(e.at, performance.now() + 140);
    }, { signal: off.signal });
    c.addEventListener('pointerleave', () => {
      e.souris = false;
      e.at = performance.now() + 3500 + n * 1200;
    }, { signal: off.signal });
    e.voir = (vu) => {
      if (vu && !e.vu) {
        e.tour = false;
        e.at = performance.now() + 2600 + n * 1900;
      }
      e.vu = vu;
    };
    e.suite = async (now) => {
      // Un tour complet, puis repos sur la couverture ; la souris relance
      if (e.occupe || !e.vu || now < e.at || (e.tour && !e.souris)) return;
      e.occupe = true;
      const A = imgs[e.k];
      const k = (e.k + 1) % imgs.length;
      try {
        await image(imgs[k]).decode();
        b.innerHTML = mots(dit[k] || dit[0]);
        await EFFET[id](bn, base, A, imgs[k]);
        e.k = k;
        if (!k) e.tour = true;
        e.at = performance.now() + (e.souris ? 1700 : 5700);
      } catch {
        // Image absente ou réseau coupé : la bannière reste comme elle est
        e.tour = true;
        e.at = performance.now() + 20000;
      }
      e.occupe = false;
    };
    return e;
  }).filter(Boolean);

  const io = new IntersectionObserver((es) => es.forEach((x) => jeu.find((e) => e.bn === x.target)?.voir(x.intersectionRatio > 0.55)), { threshold: [0, 0.55, 0.8] });
  jeu.forEach((e) => io.observe(e.bn));
  const arret = () => {
    clearInterval(h);
    io.disconnect();
    off.abort();
  };
  const h = setInterval(() => {
    if (!root.isConnected) return arret();
    if (!document.hidden) jeu.forEach((e) => e.suite(performance.now()));
  }, 120);
  return arret;
}
