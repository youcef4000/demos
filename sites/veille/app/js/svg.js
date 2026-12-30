// Dessins : la lune de chaque abonnement, sa tuile, l'orbite des 30 prochains jours.
// La lune se remplit à mesure que le prélèvement approche : pleine lune = jour du prélèvement.

import { esc, initiales, teinte, argent } from './outils.js';
import { service } from './catalogue.js';

/** Chemin de la partie éclairée d'une lune croissante (phase 0 → nouvelle lune, 1 → pleine lune). */
export function cheminLune(phase, cx, cy, r) {
  const f = Math.min(1, Math.max(0, phase));
  if (f >= 0.995) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`;
  const rx = Math.abs(1 - 2 * f) * r;
  return `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${f < 0.5 ? 0 : 1} ${cx} ${cy - r}Z`;
}

export function lune(phase, { taille = 22, classe = '' } = {}) {
  const pleine = phase >= 0.995;
  return `<svg class="lune ${classe} ${pleine ? 'est-pleine' : ''}" viewBox="0 0 24 24" width="${taille}" height="${taille}" aria-hidden="true">
    <circle class="lune-ombre" cx="12" cy="12" r="10"/>
    <path class="lune-clair" d="${cheminLune(phase, 12, 12, 10)}"/>
  </svg>`;
}

export function couleur(a) {
  return service(a.service)?.couleur || a.couleur || teinte(a.nom);
}

/** Tuile d'un abonnement : lettres sur sa couleur, avec la lune en pastille. */
export function tuile(a, { taille = 'm', phase = null } = {}) {
  const s = service(a.service);
  const mono = s?.mono ?? initiales(a.nom);
  const contenu = s?.icone && !mono
    ? `<svg class="tuile-ico" aria-hidden="true"><use href="#${s.icone}"/></svg>`
    : `<span class="tuile-mono" data-l="${Math.min(3, [...mono].length)}">${esc(mono)}</span>`;
  const badge = phase != null ? `<span class="tuile-lune">${lune(phase, { taille: taille === 'l' ? 26 : 18 })}</span>` : '';
  return `<span class="tuile tuile-${taille}" style="--c:${couleur(a)}" aria-hidden="true">${contenu}${badge}</span>`;
}

/**
 * L'orbite : les 30 prochains jours en cercle, aujourd'hui en haut.
 * Chaque prélèvement est un astre posé sur son jour ; sa taille suit le montant.
 */
export function orbite(evenements, { jours = 30, paie = null, devise = 'EUR' } = {}) {
  const W = 340, C = W / 2, R = 128;
  const angle = (j) => (-90 + (j / jours) * 360) * (Math.PI / 180);
  const pos = (j, r) => [C + r * Math.cos(angle(j)), C + r * Math.sin(angle(j))];

  // Graduations : un trait par jour, plus marqué chaque semaine
  let graduations = '';
  for (let j = 0; j < jours; j++) {
    const semaine = j % 7 === 0;
    const [x1, y1] = pos(j, R + 10);
    const [x2, y2] = pos(j, R + (semaine ? 17 : 13));
    graduations += `<line class="${semaine ? 'grad grad-s' : 'grad'}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  let reperes = '';
  for (const j of [7, 14, 21].filter((x) => paie == null || Math.abs(x - paie) > 2)) {
    const [x, y] = pos(j, R + 29);
    reperes += `<text class="repere" x="${x.toFixed(1)}" y="${(y + 3.5).toFixed(1)}" text-anchor="middle">J+${j}</text>`;
  }

  let marquePaie = '';
  if (paie != null && paie >= 0 && paie < jours) {
    const [x, y] = pos(paie, R);
    const [lx, ly] = pos(paie, R + 37);
    marquePaie = `<g class="paie"><rect x="${(x - 5).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="10" height="10" rx="2.5" transform="rotate(45 ${x.toFixed(1)} ${y.toFixed(1)})"/>
      <text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle">paie</text></g>`;
  }

  // Astres : on évite qu'ils se chevauchent en les rangeant sur des orbites intérieures
  const places = [];
  let astres = '';
  evenements.forEach((e, k) => {
    let r = Math.max(12, Math.min(22, 8 + Math.sqrt(e.montant || 4) * 2.1));
    // Plusieurs le même jour : l'orbite intérieure, puis juste à côté ; jamais sur le montant du centre
    const libre = (j, ray) => { const [px, py] = pos(j, ray); return !places.some((p) => Math.hypot(p.x - px, p.y - py) < p.r + r + 2); };
    const essais = [[0, 0], [0, 36], [1.9, 0], [-1.9, 0], [2.4, 36], [-2.4, 36], [3.7, 0], [-3.7, 0]];
    let place = essais.find(([dj, dr]) => libre(e.jours + dj, R - dr));
    if (!place) { r = 11; place = essais.find(([dj, dr]) => libre(e.jours + dj, R - dr)) || [0, 0]; }
    const [x, y] = pos(e.jours + place[0], R - place[1]);
    places.push({ x, y, r });
    const a = e.abo;
    const s = service(a.service);
    const mono = s?.mono || initiales(a.nom);
    const urgent = e.jours <= 3;
    const essai = e.type === 'fin-essai';
    const label = `${a.nom}, ${essai ? "fin de l'essai" : 'prélèvement'} ${e.jours === 0 ? "aujourd'hui" : `dans ${e.jours} jour${e.jours > 1 ? 's' : ''}`}${e.montant != null ? `, ${argent(e.montant, a.devise)}` : ''}`;
    astres += `<g class="astre${urgent ? ' est-proche' : ''}${essai ? ' est-essai' : ''}" style="--c:${couleur(a)};--i:${k};--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px" data-act="fiche" data-id="${a.id}" role="button" tabindex="0" aria-label="${esc(label)}">
      ${urgent ? `<circle class="astre-halo" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r + 5).toFixed(1)}"/>` : ''}
      <circle class="astre-corps" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/>
      ${s?.icone && !s.mono
        ? `<use href="#${s.icone}" x="${(x - 8).toFixed(1)}" y="${(y - 8).toFixed(1)}" width="16" height="16" class="astre-ico"/>`
        : `<text class="astre-mono" x="${x.toFixed(1)}" y="${(y + (r > 15 ? 4.2 : 3.6)).toFixed(1)}" text-anchor="middle" style="font-size:${Math.max(9, Math.min(13, r * (mono.length > 2 ? 0.52 : 0.68))).toFixed(1)}px">${esc(mono)}</text>`}
    </g>`;
  });

  const [tx, ty] = pos(0, R);
  const circ = 2 * Math.PI * R;
  return `<svg class="orbite" viewBox="0 0 ${W} ${W}" role="group" aria-label="Les ${jours} prochains jours">
    <defs>
      <radialGradient id="g-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--halo-1)"/><stop offset="70%" stop-color="var(--halo-2)"/><stop offset="100%" stop-color="transparent"/>
      </radialGradient>
    </defs>
    <circle class="orbite-halo" cx="${C}" cy="${C}" r="${R - 6}" fill="url(#g-halo)"/>
    <circle class="orbite-interieure" cx="${C}" cy="${C}" r="${R - 38}"/>
    <circle class="orbite-interieure o2" cx="${C}" cy="${C}" r="${R - 72}"/>
    <circle class="orbite-piste" cx="${C}" cy="${C}" r="${R}" style="--circ:${circ.toFixed(1)}"/>
    ${graduations}${reperes}${marquePaie}
    <g class="aujourdhui"><circle cx="${tx}" cy="${ty}" r="6"/><circle class="aujourdhui-c" cx="${tx}" cy="${ty}" r="2.6"/></g>
    ${astres}
  </svg>`;
}

/** Le logo (marque seule) : l'anneau du cycle, le point juste avant qu'il se referme, la lune presque pleine. */
export const LOGO = `<svg class="logo" viewBox="0 0 64 64" aria-hidden="true"><use href="#logo"/></svg>`;
