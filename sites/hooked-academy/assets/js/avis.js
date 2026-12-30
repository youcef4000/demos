// Section « Avis » des landings (/ et /ia/) : messages vocaux et captures de messages (data/avis.js).
// Un vocal : lecture, avance dans la forme d'onde, vitesse ×1 / ×1,5 / ×2, texte à lire s'il existe. Un seul son à la fois.
// Une capture : elle s'agrandit au clic. Rien n'est téléchargé avant qu'on appuie sur lecture (preload="none").
import { t, lang, fmtNum } from './i18n.js';
import './i18n/funnel.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const PLAY = '<svg class="av-i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.7-6.8c.6-.4.6-1.3 0-1.7L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/></svg>';
const PAUSE = '<svg class="av-i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>';
const COURSE = { creative: 'fn.f.crea', ia: 'fn.f.ia', both: 'fn.f.full', dev: 'fn.f.dev' };
const RATES = [1, 1.5, 2];

const textOf = (a) => (a.texte && typeof a.texte === 'object' ? a.texte[lang] || a.texte.fr || '' : a.texte || '');
const who = (a) => `<div class="av-who"><i aria-hidden="true">${esc((a.nom || '?').trim()[0].toUpperCase())}</i><p><b>${esc(a.nom)}</b><small>${[a.ville, COURSE[a.formation] && t(COURSE[a.formation])].filter(Boolean).map(esc).join(' · ')}</small></p></div>`;

function voice(a, root) {
  const txt = textOf(a);
  const bars = (a.pics?.length ? a.pics : Array(48).fill(40)).map((h) => `<i style="height:${Math.max(8, Math.min(100, h))}%"></i>`).join('');
  return `<li class="av-c av-a">
    ${who(a)}
    <div class="av-p" dir="ltr">
      <button class="av-b" type="button" aria-label="${esc(t('fn.av.play', { name: a.nom }))}">${PLAY}${PAUSE}</button>
      <div class="av-w"><div class="av-bars" aria-hidden="true">${bars}</div><div class="av-bars av-bars--on" aria-hidden="true">${bars}</div>
        <input type="range" min="0" max="${a.dur}" step="0.1" value="0" aria-label="${esc(t('fn.av.pos'))}" aria-valuetext="0:00"></div>
      <span class="av-t">${mmss(a.dur)}</span>
      <button class="av-s" type="button" aria-label="${esc(t('fn.av.speed'))} ×1">×1</button>
      <audio preload="none" src="${esc(root + a.src)}"></audio>
    </div>
    ${txt ? `<details class="av-x"><summary>${esc(t('fn.av.text'))}</summary><p>${esc(txt)}</p></details>` : ''}
  </li>`;
}

const shot = (a, i, root) => `<li class="av-c av-m">
    <button class="av-z" type="button" data-i="${i}" aria-label="${esc(t('fn.av.zoom', { name: a.nom }))}"><img src="${esc(root + a.src)}" width="${a.w}" height="${a.h}" alt="${esc(textOf(a))}" loading="lazy" decoding="async"></button>
    ${who(a)}
  </li>`;

/** box : où mettre les avis ; list : data/avis.js ; first : formation de la page ; root : chemin vers la racine du site. */
export function mountAvis(box, { list, first, root = '' }) {
  const mine = (a) => (a.formation === first ? 0 : 1);
  const all = [...list].sort((a, b) => mine(a) - mine(b));
  const audios = all.filter((a) => a.type === 'audio');
  const images = all.filter((a) => a.type === 'image');
  box.innerHTML = `${audios.length ? `<ul class="av-g" data-n="${Math.min(3, audios.length)}">${audios.map((a) => voice(a, root)).join('')}</ul>` : ''}
    ${images.length ? `<ul class="av-r" tabindex="0">${images.map((a, i) => shot(a, i, root)).join('')}</ul>` : ''}`;

  let current = null; // le vocal en cours : un autre qui démarre l'arrête
  box.querySelectorAll('.av-a').forEach((card, i) => {
    const a = audios[i];
    const au = card.querySelector('audio');
    const b = card.querySelector('.av-b');
    const pos = card.querySelector('input');
    const time = card.querySelector('.av-t');
    const speed = card.querySelector('.av-s');
    const wave = card.querySelector('.av-w');
    let raf = 0;
    const draw = () => {
      const s = au.currentTime;
      pos.value = s;
      pos.setAttribute('aria-valuetext', mmss(s));
      wave.style.setProperty('--p', String(Math.min(1, s / a.dur)));
      time.textContent = mmss(s > 0 ? s : a.dur);
    };
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    const state = (on) => {
      card.classList.toggle('is-on', on);
      b.setAttribute('aria-label', on ? t('fn.av.pause') : t('fn.av.play', { name: a.nom }));
      cancelAnimationFrame(raf);
      if (on) loop();
      else draw();
    };
    b.addEventListener('click', () => {
      if (!au.paused) return au.pause();
      if (current && current !== au) current.pause();
      // la vidéo de présentation et l'extrait de leçon se taisent aussi
      document.querySelectorAll('video').forEach((v) => !v.muted && v.pause());
      current = au;
      au.play().catch(() => state(false));
    });
    au.addEventListener('play', () => state(true));
    au.addEventListener('pause', () => state(false));
    au.addEventListener('ended', () => {
      au.currentTime = 0;
      state(false);
    });
    pos.addEventListener('input', () => {
      au.currentTime = Number(pos.value);
      draw();
    });
    speed.addEventListener('click', () => {
      const r = RATES[(RATES.indexOf(au.playbackRate) + 1) % RATES.length];
      au.playbackRate = r;
      speed.textContent = `×${fmtNum(r)}`;
      speed.setAttribute('aria-label', `${t('fn.av.speed')} ×${fmtNum(r)}`);
    });
  });

  if (!images.length) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'av-d';
  dlg.innerHTML = `<img alt=""><button type="button" aria-label="${esc(t('fn.av.close'))}">×</button>`;
  document.body.append(dlg);
  dlg.addEventListener('click', (e) => e.target.tagName !== 'IMG' && dlg.close());
  box.querySelectorAll('.av-z').forEach((z) =>
    z.addEventListener('click', () => {
      const a = images[Number(z.dataset.i)];
      const img = dlg.querySelector('img');
      Object.assign(img, { src: root + a.src, width: a.w, height: a.h, alt: textOf(a) });
      dlg.setAttribute('aria-label', z.getAttribute('aria-label'));
      dlg.showModal();
    }),
  );
}
