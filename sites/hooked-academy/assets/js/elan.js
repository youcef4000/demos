// L'élan de l'espace étudiant : ce qui fait revenir l'élève chaque jour et enchaîner les leçons (branché par app.js).
// - Bloc « Aujourd'hui » de l'accueil : objectif du jour, semaine et série de jours, l'exercice et la révision (la leçon
//   est la grande carte à côté). « Mon rythme », replié : l'objectif (1, 2 ou 3 leçons), la date d'arrivée, le rappel.
// - Révision du jour : 5 cartes tirées des quiz des leçons terminées, d'abord celles finies il y a 1, 3, 7, 14 ou 30
//   jours (répétition espacée) ; +20 XP la première fois de la journée.
// - Fin de leçon : XP gagnés, objectif et série, puis la leçon suivante (lancée après 6 s, annulable) ou l'exercice.
// - Rappel quotidien : un événement d'agenda (.ics) qui revient chaque jour à l'heure choisie.
// - Passage de niveau : une célébration.
// Sur cet appareil seulement (localStorage) : l'objectif, l'heure du rappel, le journal des exercices et révisions.
// La progression (leçons, XP, jours, badges) reste celle du serveur (store.js).
import { t, isRTL, fmtNum, fmtDate } from './i18n.js';
import './i18n/elan.js';
import { icon } from './icons.js';
import * as S from './store.js';
import { allLessons } from '../../data/cours.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n) => fmtNum(n);
const K = { goal: 'hooked-academy:goal', log: 'hooked-academy:journal', rem: 'hooked-academy:rappel' };
const LS = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
export const REVIEW_XP = 20;

/* Objectif du jour et journal ---------------------------------------------------------------------------- */

export const goal = () => {
  const g = Number(LS.get(K.goal, 2));
  return [1, 2, 3].includes(g) ? g : 2;
};
const today = () => S.iso();
const journal = () => {
  const j = LS.get(K.log, {});
  return j && typeof j === 'object' ? j : {};
};
/** Note une action du jour : 'ex' (exercice terminé) ou 'rev' (révision faite). */
export function note(kind) {
  const j = journal();
  const d = today();
  j[d] = { ...(j[d] || {}), [kind]: (j[d]?.[kind] || 0) + 1 };
  for (const k of Object.keys(j).sort().slice(0, -90)) delete j[k];
  LS.set(K.log, j);
}
const didToday = (kind) => (journal()[today()]?.[kind] || 0) > 0;
/** Nombre de jours où la révision a été faite (badge « Mémoire »). */
export const reviewDays = () => Object.values(journal()).filter((x) => x?.rev).length;
/** Leçons terminées aujourd'hui (date de fin enregistrée dans la progression). */
export function lessonsToday(st) {
  const d = today();
  return Object.values(st.progress.lessons || {}).filter((r) => r?.done && r.at && S.iso(new Date(r.at)) === d).length;
}

/* Révision du jour : les quiz des leçons terminées ------------------------------------------------------- */

// Mélange stable pour la journée (le même paquet si l'élève revient plus tard)
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
export function reviewDeck(st, max = 5) {
  const L = st.progress.lessons || {};
  const now = Date.now();
  const done = allLessons().filter((l) => L[l.id]?.done && (l.quiz || []).length);
  const age = (l) => Math.floor((now - Date.parse(L[l.id].at || 0)) / 864e5);
  const seed = today();
  const order = (a) => [...a].sort((x, y) => hash(seed + x.id) - hash(seed + y.id));
  const due = done.filter((l) => [1, 3, 7, 14, 30].includes(age(l)));
  const rest = done.filter((l) => !due.includes(l));
  return [...order(due), ...order(rest)].slice(0, max).map((l) => {
    const q = l.quiz[hash(seed + l.id) % l.quiz.length];
    return { lesson: l, q: q.q, a: q.a[q.ok], why: q.why || '' };
  });
}

/* Bloc « Aujourd'hui » de l'accueil ----------------------------------------------------------------------- */

function ringSVG(p, size = 76) {
  const sw = 8;
  const r = 50 - sw / 2 - 1;
  const c = 2 * Math.PI * r;
  return `<svg class="el-ring" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="${r}" stroke-width="${sw}"/><circle class="fg" cx="50" cy="50" r="${r}" stroke-width="${sw}" stroke-dasharray="${c.toFixed(1)}" style="--off:${(c * (1 - Math.min(1, p))).toFixed(1)};--full:${c.toFixed(1)}"/></svg>`;
}

/**
 * HTML du bloc. ctx : { track: nom de la formation en cours, left: leçons restantes de cette formation,
 * lastDone: id de la dernière leçon terminée (pour l'exercice) }. open : « Mon rythme » déplié.
 */
export function todayCard(st, ctx, { open = false } = {}) {
  const g = goal();
  const n = lessonsToday(st);
  const streak = S.streak(st.progress.days);
  const active = (st.progress.days || []).includes(today());
  const deck = reviewDeck(st);
  // Premier jour : rien à réviser ni à exercer, l'élève choisit seulement son rythme
  const fresh = !Object.values(st.progress.lessons || {}).some((r) => r?.done);
  const exDone = didToday('ex');
  const revDone = didToday('rev');
  const streakLine = active ? t('el.streak.ok', { n: streak }) : streak > 1 ? t('el.streak.risk', { n: streak }) : streak === 1 ? t('el.streak.one') : t('el.streak.zero');
  // Les sept derniers jours : une flamme par jour où une leçon a été faite
  const set = new Set(st.progress.days || []);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const on = set.has(S.iso(d));
    return `<span title="${esc(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }))}"><i class="${on ? 'on' : ''}${i === 6 ? ' today' : ''}">${on ? icon('fire', { size: 14 }) : ''}</i>${esc(fmtDate(d, { weekday: 'narrow' }))}</span>`;
  }).join('');
  // Date d'arrivée au rythme de l'objectif (les jours comptent à partir de demain si l'objectif du jour est atteint)
  let finish = '';
  if (ctx.left > 0 && ctx.track) {
    const days = Math.ceil(Math.max(0, ctx.left - Math.max(0, g - n)) / g);
    const end = new Date();
    end.setDate(end.getDate() + days);
    finish = `<p class="el-finish">${icon('route', { size: 15 })}<span>${esc(t('el.finish', { track: ctx.track, date: fmtDate(end, { day: 'numeric', month: 'long' }) }))}</span></p>`;
  }
  const item = (on, ic, title, sub, attrs) =>
    `<li><${attrs.href ? 'a' : 'button type="button"'} class="el-do${on ? ' is-on' : ''}" ${attrs.href ? `href="${attrs.href}"` : ''} ${attrs.data || ''} ${attrs.disabled ? 'disabled' : ''}>
      <span class="el-do-ic" aria-hidden="true">${icon(on ? 'check' : ic, { size: 18, stroke: on ? 2.6 : 2 })}</span>
      <span class="el-do-t"><b>${esc(title)}</b><small>${esc(on ? t('el.do.done') : sub)}</small></span>
      ${on || attrs.disabled ? '' : `<span class="el-do-go" aria-hidden="true">${icon('arrow', { size: 16, cls: 'i-dir' })}</span>`}
    </${attrs.href ? 'a' : 'button'}></li>`;
  return `<section class="card el-today${fresh ? ' is-new' : ''}" aria-labelledby="el-today-h">
    <div class="el-goal">
      <div class="el-ring-w">${ringSVG(n / g)}<b>${num(Math.min(n, 99))}<small>/${num(g)}</small></b></div>
      <div>
        <h2 class="el-goal-t" id="el-today-h"><span>${esc(t('el.today.k'))}</span> ${esc(n >= g ? t('el.goal.done') : t('el.goal.left', { n: g - n }))}</h2>
        <p class="el-streak">${esc(streakLine)}</p>
      </div>
    </div>
    ${
      fresh
        ? ''
        : `<div class="week" aria-hidden="true">${week}</div>
    <ul class="el-dos">
      ${item(exDone, 'pen', t('el.do.ex'), t('el.do.ex.x', { xp: num(S.TODO_XP) }), { href: ctx.lastDone ? `#/lecon/${ctx.lastDone}` : '', data: ctx.lastDone ? 'data-tab-go="ex"' : '', disabled: !ctx.lastDone })}
      ${item(revDone, 'repeat', t('el.do.rev'), deck.length ? t('el.do.rev.x', { n: deck.length }) : t('el.do.rev.none'), { data: 'data-review', disabled: !deck.length })}
    </ul>`
    }
    <details class="el-rem"${open || fresh ? ' open' : ''}>
      <summary>${icon('settings', { size: 16 })}<span>${esc(t('el.rhythm'))}</span><small>${esc(t('el.goal.opt', { n: g }))}</small></summary>
      <div class="el-rem-b">
        <div class="el-pick" role="group" aria-label="${esc(t('el.goal.pick'))}">
          ${[1, 2, 3].map((x) => `<button type="button" data-goal="${x}" aria-pressed="${x === g}" title="${esc(t('el.goal.opt', { n: x }))}">${esc(t('el.goal.short', { n: x }))}</button>`).join('')}
        </div>
        ${finish}
        <p>${esc(t('el.rem.x'))}</p>
        <div class="el-rem-r">
          <label><span class="sr-only">${esc(t('el.rem.time'))}</span><input class="in" type="time" id="el-rem-t" value="${esc(LS.get(K.rem, '20:00'))}" step="900"></label>
          <button class="b b--s" type="button" id="el-rem-go">${icon('bell', { size: 15 })} ${esc(t('el.rem.go'))}</button>
        </div>
      </div>
    </details>
  </section>`;
}

/** Branche le bloc : objectif, révision, exercice, rappel. on : { rerender, review, toast }. */
export function bindToday(box, on) {
  if (!box) return;
  box.querySelectorAll('[data-goal]').forEach((b) =>
    b.addEventListener('click', () => {
      LS.set(K.goal, Number(b.dataset.goal));
      on.rerender();
    }),
  );
  box.querySelector('[data-review]')?.addEventListener('click', () => on.review());
  box.querySelector('[data-tab-go]')?.addEventListener('click', (e) => wantTab(e.currentTarget.dataset.tabGo));
  box.querySelector('#el-rem-go')?.addEventListener('click', () => {
    const v = box.querySelector('#el-rem-t').value || '20:00';
    LS.set(K.rem, v);
    reminder(v);
    on.toast(`${icon('bell', { size: 18 })} ${esc(t('el.rem.ok'))}`);
  });
  // L'anneau se remplit à l'arrivée
  const fg = box.querySelector('.el-ring .fg');
  if (fg) requestAnimationFrame(() => requestAnimationFrame(() => fg.classList.add('is-in')));
}

/* Onglet à ouvrir dans la prochaine leçon affichée (l'exercice depuis l'accueil) --------------------------- */

const TAB = 'hooked-academy:onglet';
export function wantTab(k) {
  try {
    sessionStorage.setItem(TAB, k);
  } catch {}
}
export function takeTab() {
  try {
    const k = sessionStorage.getItem(TAB);
    sessionStorage.removeItem(TAB);
    return k;
  } catch {
    return null;
  }
}

/* Fenêtres (révision, fin de leçon, niveau) ---------------------------------------------------------------- */

function modal(html, { label, onClose } = {}) {
  const prev = document.activeElement;
  const el = document.createElement('div');
  el.className = 'el-modal';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  if (label) el.setAttribute('aria-label', label);
  el.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
  el.innerHTML = `<div class="el-sheet">${html}</div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('el-lock');
  requestAnimationFrame(() => el.classList.add('is-on'));
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    document.removeEventListener('keydown', key);
    el.classList.remove('is-on');
    document.documentElement.classList.remove('el-lock');
    setTimeout(() => el.remove(), reduce() ? 0 : 260);
    onClose?.();
    if (prev && document.contains(prev)) prev.focus?.({ preventScroll: true });
  };
  const key = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = [...el.querySelectorAll('button, a[href], input')].filter((x) => !x.disabled && x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) (e.preventDefault(), f[f.length - 1].focus());
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) (e.preventDefault(), f[0].focus());
    }
  };
  document.addEventListener('keydown', key);
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('[data-close]')) close();
  });
  return { el, close };
}

/** Révision du jour. on : { onXP(n), next: leçon à continuer (ou null) }. */
export function openReview(st, on = {}) {
  const deck = reviewDeck(st);
  if (!deck.length) return;
  const first = !didToday('rev');
  let i = 0;
  let known = 0;
  const queue = [...deck];
  const again = new Set();
  const m = modal('', { label: t('el.rv.k') });
  const draw = () => {
    if (i >= queue.length) return end();
    const c = queue[i];
    m.el.querySelector('.el-sheet').innerHTML = `
      <header class="el-sh"><p class="card-k">${icon('repeat', { size: 14 })} ${esc(t('el.rv.k'))}</p><span class="el-count">${num(Math.min(i + 1, deck.length))}/${num(deck.length)}</span><button class="el-x" type="button" data-close aria-label="${esc(t('el.close'))}">${icon('x', { size: 18 })}</button></header>
      <div class="el-bar" aria-hidden="true"><i style="width:${((i / queue.length) * 100).toFixed(0)}%"></i></div>
      <div class="el-card">
        <small>${esc(c.lesson.title)}</small>
        <h3 tabindex="-1">${esc(c.q)}</h3>
        <button class="b el-show" type="button">${icon('eye', { size: 16 })} ${esc(t('el.rv.show'))}</button>
        <div class="el-ans" hidden><b>${esc(c.a)}</b>${c.why ? `<p>${esc(c.why)}</p>` : ''}</div>
      </div>
      <div class="el-acts" hidden>
        <button class="b" type="button" data-again>${icon('repeat', { size: 16 })} ${esc(t('el.rv.again'))}</button>
        <button class="b b--or" type="button" data-know>${icon('check', { size: 16, stroke: 2.6 })} ${esc(t('el.rv.know'))}</button>
      </div>`;
    const sh = m.el.querySelector('.el-sheet');
    sh.querySelector('h3').focus({ preventScroll: true });
    sh.querySelector('.el-show').addEventListener('click', (e) => {
      e.currentTarget.hidden = true;
      sh.querySelector('.el-ans').hidden = false;
      sh.querySelector('.el-acts').hidden = false;
      sh.querySelector('[data-know]').focus();
    });
    sh.querySelector('[data-know]').addEventListener('click', () => {
      if (!again.has(c)) known++;
      i++;
      draw();
    });
    sh.querySelector('[data-again]').addEventListener('click', () => {
      // revient une fois, à la fin du paquet
      if (!again.has(c)) {
        again.add(c);
        queue.push(c);
      }
      i++;
      draw();
    });
  };
  const end = () => {
    note('rev');
    if (first) on.onXP?.(REVIEW_XP);
    m.el.querySelector('.el-sheet').innerHTML = `
      <header class="el-sh"><p class="card-k">${icon('repeat', { size: 14 })} ${esc(t('el.rv.k'))}</p><button class="el-x" type="button" data-close aria-label="${esc(t('el.close'))}">${icon('x', { size: 18 })}</button></header>
      <div class="el-done">
        <span class="el-big">${icon('brain', { size: 34 })}</span>
        <h3 tabindex="-1">${esc(t('el.rv.end.t'))}</h3>
        <p>${esc(t('el.rv.end.x', { k: num(known), n: num(deck.length) }))}</p>
        ${first ? `<p class="el-xp">${esc(t('el.rv.xp', { xp: num(REVIEW_XP) }))}</p>` : ''}
      </div>
      <div class="el-acts">
        <button class="b" type="button" data-close>${esc(t('el.rv.close'))}</button>
        ${on.next ? `<a class="b b--or" href="#/lecon/${esc(on.next.id)}" data-close>${icon('play', { size: 16 })} ${esc(t('el.rv.cont'))}</a>` : ''}
      </div>`;
    m.el.querySelector('h3').focus({ preventScroll: true });
    on.onEnd?.();
  };
  draw();
}

/**
 * Fin de leçon. o : { gained, st, next: leçon suivante accessible (ou null), nextTag, nextDur, hasEx: exercice à
 * faire, trackDone: formation terminée, onExercise(), onNext() }.
 */
export function lessonEnd(o) {
  const g = goal();
  const n = lessonsToday(o.st);
  const streak = S.streak(o.st.progress.days);
  const auto = !!o.next && !o.trackDone && !reduce();
  let left = 6;
  let timer = 0;
  const m = modal(
    `<header class="el-sh"><p class="card-k">${icon('check', { size: 14, stroke: 2.6 })} ${esc(t('el.end.t'))}</p><button class="el-x" type="button" data-close aria-label="${esc(t('el.close'))}">${icon('x', { size: 18 })}</button></header>
    <div class="el-done">
      <span class="el-big el-big--ok">${icon(o.trackDone ? 'trophy' : 'check', { size: 34, stroke: 2.6 })}</span>
      <h3 tabindex="-1">${esc(o.trackDone ? o.trackTitle : t('el.end.t'))}</h3>
      ${o.gained ? `<p class="el-xp"><bdi dir="ltr">+${num(o.gained)} XP</bdi></p>` : ''}
      ${o.levelUp ? `<p class="el-lvup">${icon('trophy', { size: 16 })}<span>${esc(t('el.lv.inline', { name: o.levelUp }))}</span></p>${reduce() ? '' : '<i class="el-conf" aria-hidden="true">' + Array.from({ length: 18 }, (_, k) => `<b style="--k:${k}"></b>`).join('') + '</i>'}` : ''}
      <div class="el-chips">
        <span class="el-chip${n >= g ? ' is-on' : ''}">${icon('target', { size: 14 })} ${esc(n >= g ? t('el.goal.done') : t('el.end.goal', { n: num(n), g: num(g) }))}</span>
        ${streak ? `<span class="el-chip is-fire">${icon('fire', { size: 14 })} ${esc(t('el.streak.ok', { n: streak }))}</span>` : ''}
      </div>
    </div>
    ${
      o.next && !o.trackDone
        ? `<a class="el-next" href="#/lecon/${esc(o.next.id)}" data-next>
        <span class="el-next-k">${esc(t('el.end.next'))}${auto ? ` · <span class="el-cd" aria-live="off">${esc(t('el.end.in', { s: left }))}</span>` : ''}</span>
        <b>${esc(o.next.title)}</b><small>${esc(`${o.nextTag} · ${o.nextDur}`)}</small>
        <span class="el-next-go" aria-hidden="true">${icon('play', { size: 18 })}</span>
        ${auto ? '<i class="el-next-bar" aria-hidden="true"></i>' : ''}
      </a>`
        : ''
    }
    <div class="el-acts">
      ${o.trackDone ? `<a class="b b--or" href="#/profil" data-close>${icon('trophy', { size: 16 })} ${esc(t('el.end.cert'))}</a>` : ''}
      ${o.hasEx ? `<button class="b" type="button" data-ex>${icon('pen', { size: 16 })} ${esc(t('el.end.ex'))} <small><bdi dir="ltr">+${num(S.TODO_XP)} XP</bdi></small></button>` : ''}
      <button class="b" type="button" data-close>${esc(t('el.end.stay'))}</button>
    </div>`,
    { label: t('el.end.t'), onClose: () => clearInterval(timer) },
  );
  const sh = m.el.querySelector('.el-sheet');
  sh.querySelector('h3').focus({ preventScroll: true });
  sh.querySelector('[data-ex]')?.addEventListener('click', () => {
    m.close();
    o.onExercise?.();
  });
  sh.querySelector('[data-next]')?.addEventListener('click', () => m.close());
  if (auto) {
    const cd = sh.querySelector('.el-cd');
    const bar = sh.querySelector('.el-next-bar');
    requestAnimationFrame(() => bar?.classList.add('is-run'));
    // La moindre interaction dans la fenêtre arrête le compte à rebours
    const stopAuto = () => {
      clearInterval(timer);
      cd?.remove();
      bar?.remove();
    };
    sh.addEventListener('pointerdown', (e) => !e.target.closest('[data-next]') && stopAuto(), { once: true });
    sh.addEventListener('keydown', stopAuto, { once: true });
    timer = setInterval(() => {
      left--;
      if (cd) cd.textContent = t('el.end.in', { s: left });
      if (left <= 0) {
        clearInterval(timer);
        m.close();
        o.onNext?.();
      }
    }, 1000);
  }
  return m;
}

/** Passage de niveau : une fenêtre de célébration. */
export function levelUp(name) {
  const m = modal(
    `<div class="el-done el-lv">
      <span class="el-big el-big--lv">${icon('trophy', { size: 38 })}</span>
      <p class="card-k">${icon('bolt', { size: 14 })} ${esc(t('el.lv.k'))}</p>
      <h3 tabindex="-1">${esc(name)}</h3>
      <p>${esc(t('el.lv.x', { name }))}</p>
      ${reduce() ? '' : '<i class="el-conf" aria-hidden="true">' + Array.from({ length: 18 }, (_, k) => `<b style="--k:${k}"></b>`).join('') + '</i>'}
    </div>
    <div class="el-acts"><button class="b b--or" type="button" data-close>${esc(t('el.lv.ok'))}</button></div>`,
    { label: t('el.lv.k') },
  );
  m.el.querySelector('h3').focus({ preventScroll: true });
}

/* Rappel quotidien : fichier d'agenda --------------------------------------------------------------------- */

function reminder(hhmm) {
  const [h, mi] = hhmm.split(':').map((x) => Number(x) || 0);
  const pad = (x) => String(x).padStart(2, '0');
  const d = new Date();
  d.setHours(h, mi, 0, 0);
  if (d < new Date()) d.setDate(d.getDate() + 1);
  const local = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(h)}${pad(mi)}00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const url = new URL('./#/', location.href).href;
  const txt = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hooked Academy//Rappel//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:rappel-${stamp}@hooked-academy.tech`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    `SUMMARY:${txt(t('el.ics.title'))}`,
    `DESCRIPTION:${txt(`${t('el.ics.desc')} ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${txt(t('el.ics.title'))}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'hooked-academy-rappel.ics';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}
