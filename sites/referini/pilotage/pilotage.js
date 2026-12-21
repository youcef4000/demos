// Tableau de bord. Sans serveur : des chiffres d'exemple. Avec serveur : GET /api/stats et la clé d'administration.
import { API } from '../app/js/config.js';
import { nomMetier } from '../app/js/metiers.js';

const $ = (s) => document.querySelector(s);
const nb = (n) => new Intl.NumberFormat('fr-FR').format(n), pc = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : '–');
const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ETAPES = { inscrits: 'Inscrits', avec_contacts: 'Ont ajouté des contacts', ont_cherche: 'Ont cherché quelqu’un', ont_trouve: 'Ont trouvé un contact en commun', ont_appele: 'Ont appelé', ont_fait_travailler: 'Ont fait travailler', ont_refait_travailler: 'Ont refait travailler' };

function exemple() {
  const serie = [[38, 21, 9, 2], [52, 34, 15, 4], [61, 52, 22, 7], [58, 71, 31, 11], [74, 96, 40, 14], [93, 118, 53, 21], [88, 131, 61, 24], [107, 160, 70, 31], [121, 188, 88, 37], [116, 204, 97, 45], [139, 241, 112, 52], [152, 268, 131, 63]];
  return {
    recherches30j: 901, trouvees30j: 613, contactsMoyens: 84, cherchent: 412, demandes30j: 137,
    entonnoir: [['inscrits', 1099], ['avec_contacts', 806], ['ont_cherche', 521], ['ont_trouve', 374], ['ont_appele', 263], ['ont_fait_travailler', 148], ['ont_refait_travailler', 61]],
    semaines: serie.map(([inscriptions, recherches, appels, travaux], i) => ({ fin: new Date(Date.now() - (11 - i) * 7 * 864e5).toISOString().slice(0, 10), inscriptions, recherches, appels, travaux })),
    metiers: [['plombier', 118, 21, 44], ['electricien', 96, 26, 31], ['menage', 88, 47, 18], ['macon', 71, 52, 12], ['peintre', 58, 39, 9], ['climatisation', 55, 8, 29], ['gardeenfant', 49, 17, 16], ['serveur', 37, 41, 4], ['manoeuvre', 33, 74, 2], ['chauffeur', 24, 58, 1]].map(([metier, cherches, disponibles, sansReponse]) => ({ metier, cherches, disponibles, sansReponse })),
  };
}

// ── Bulle ──────────────────────────────────────────────────────────────────────────────
const bulle = $('#bulle');
function dire(texte, x, y) { bulle.textContent = texte; bulle.hidden = false; const r = bulle.getBoundingClientRect(); bulle.style.transform = `translate(${Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2))}px, ${y - r.height - 14 < 8 ? y + 18 : y - r.height - 14}px)`; }
const taire = () => { bulle.hidden = true; };
addEventListener('scroll', taire, { passive: true });

// ── Une courbe : trait de 2 px, un point au survol, valeurs au début et à la fin ────────
function courbe(pts, { L = 300, H = 120, max, x0, x1, bulleDe, marque = null, y = null }) {
  const m = max || Math.max(...pts) * 1.12, X = (i) => 4 + (i / (pts.length - 1)) * (L - 10), Y = (v) => H - 22 - (v / m) * (H - 38);
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const svg = `<svg class="trace" viewBox="0 0 ${L} ${H}" tabindex="0" role="img" aria-label="${e(`De ${bulleDe(0).replace('\n', ' ')} à ${bulleDe(pts.length - 1).replace('\n', ' ')}`)}">
    ${(y || []).map(([v, l]) => `<path d="M4 ${Y(v)}H${L - 6}" stroke="#d8e0ec"/><text x="${L - 6}" y="${Y(v) - 5}" text-anchor="end">${l}</text>`).join('')}
    <path d="M4 ${H - 22}H${L - 6}" stroke="#b9c5d8"/><path d="${d}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="4" y="${H - 6}">${x0}</text><text x="${L - 6}" y="${H - 6}" text-anchor="end">${x1}</text>
    <g class="viseur"${marque === null ? ' visibility="hidden"' : ''}><path stroke="#8494ae" d="M0 8V${H - 22}"/><circle r="5" fill="var(--s1)" stroke="#fff" stroke-width="2"/></g></svg>`;
  return { svg, poser(el) {
    const v = el.querySelector('.viseur'); let ici = marque ?? pts.length - 1;
    const aller = (i, parler = true) => { ici = Math.max(0, Math.min(pts.length - 1, i)); v.setAttribute('visibility', 'visible'); v.children[0].setAttribute('transform', `translate(${X(ici)} 0)`); v.children[1].setAttribute('transform', `translate(${X(ici)} ${Y(pts[ici])})`); if (parler) { const r = el.getBoundingClientRect(); dire(bulleDe(ici), r.left + (X(ici) / L) * r.width, r.top + (Y(pts[ici]) / H) * r.height); } };
    const partir = () => { taire(); if (marque === null) v.setAttribute('visibility', 'hidden'); else aller(marque, false); };
    if (marque !== null) aller(marque, false);
    el.addEventListener('pointermove', (ev) => { const r = el.getBoundingClientRect(); aller(Math.round((((ev.clientX - r.left) / r.width) * L - 4) / (L - 10) * (pts.length - 1))); });
    el.addEventListener('pointerleave', partir); el.addEventListener('blur', partir); el.addEventListener('focus', () => aller(ici));
    el.addEventListener('keydown', (ev) => { const pas = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (pas) { ev.preventDefault(); aller(ici + pas); } });
  } };
}
const tableau = (tetes, lignes) => `<table><thead><tr>${tetes.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${lignes.map((l) => `<tr>${l.map((x) => `<td>${e(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

function montrer(s) {
  const f = Object.fromEntries(s.entonnoir);
  $('#taux').textContent = pc(s.trouvees30j, s.recherches30j);
  $('#tuiles').innerHTML = [['Inscrits', nb(f.inscrits)], ['Cherchent du travail', nb(s.cherchent)], ['Contacts par personne', nb(s.contactsMoyens)], ['Demandes publiées, 30 jours', nb(s.demandes30j)], ['Refont travailler quelqu’un', pc(f.ont_refait_travailler, f.ont_fait_travailler)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const haut = Math.max(1, f.inscrits);
  $('#entonnoir').innerHTML = s.entonnoir.map(([k, n], i) => `<li><span>${ETAPES[k] || e(k)}</span><span><b>${nb(n)}</b>${i ? `<small>${pc(n, s.entonnoir[i - 1][1])}</small>` : ''}</span><span class="piste"><i style="inline-size:${(n / haut) * 100}%"></i></span></li>`).join('');

  const m = [...s.metiers].sort((a, b) => (b.cherches - b.disponibles) - (a.cherches - a.disponibles)), max = Math.max(1, ...m.flatMap((x) => [x.cherches, x.disponibles]));
  $('#metiers').innerHTML = m.length ? m.slice(0, 12).map((x) => `<li tabindex="0" data-b="${e(`${nomMetier(x.metier)}\n${x.cherches} ont cherché, ${x.disponibles} inscrits\n${x.sansReponse} recherches sans personne`)}"><span>${e(nomMetier(x.metier))}</span><span class="paire">${[['s1', x.cherches], ['s2', x.disponibles]].map(([c, n]) => `<span><i class="${c}" style="inline-size:${(n / max) * 86}%"></i>${n}</span>`).join('')}</span></li>`).join('') : '<li>Pas encore assez de monde pour détailler les métiers sans reconnaître quelqu’un.</li>';
  for (const li of document.querySelectorAll('#metiers [data-b]')) { const v = () => { const r = li.getBoundingClientRect(); dire(li.dataset.b, r.left + r.width / 2, r.top); }; li.addEventListener('pointerenter', v); li.addEventListener('focus', v); li.addEventListener('pointerleave', taire); li.addEventListener('blur', taire); }
  $('#t-metiers').innerHTML = tableau(['Métier', 'Ont cherché', 'Inscrits', 'Sans personne'], m.map((x) => [nomMetier(x.metier), x.cherches, x.disponibles, x.sansReponse]));

  const jour = (iso) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(iso));
  $('#semaines').innerHTML = '';
  for (const [k, titre] of [['recherches', 'Recherches'], ['appels', 'Appels'], ['travaux', 'Travaux confiés']]) {
    const pts = s.semaines.map((x) => x[k]), fig = document.createElement('figure');
    const c = courbe(pts.some(Boolean) ? pts : pts.map(() => 0), { max: Math.max(1, ...pts) * 1.12, x0: jour(s.semaines[0].fin), x1: jour(s.semaines.at(-1).fin), bulleDe: (i) => `7 jours jusqu’au ${jour(s.semaines[i].fin)}\n${nb(pts[i])}` });
    fig.innerHTML = `<figcaption>${titre}<b>${nb(pts.at(-1))}</b></figcaption>${c.svg}`; $('#semaines').append(fig); c.poser(fig.querySelector('svg'));
  }
  $('#t-semaines').innerHTML = tableau(['7 jours jusqu’au', 'Inscriptions', 'Recherches', 'Appels', 'Travaux'], s.semaines.map((x) => [jour(x.fin), x.inscriptions, x.recherches, x.appels, x.travaux]));
}

// ── Calcul de lancement ────────────────────────────────────────────────────────────────
const chance = (p, c, s) => 1 - Math.exp((-s * c * c) / p);
function calculer() {
  const f = $('#calcul'), [p, c, s] = ['p', 'c', 's'].map((k) => Number(f.elements[k].value));
  for (const l of f.querySelectorAll('label')) l.querySelector('output').textContent = nb(Number(l.querySelector('input').value));
  const il = Math.ceil((-Math.log(0.2) * p) / (c * c)), r = Math.round(chance(p, c, s) * 100);
  $('#reponse').innerHTML = `Avec ces valeurs, ${r} recherches sur 100 trouvent au moins une personne. Pour arriver à 80, il faut ${nb(il)} travailleur${il > 1 ? 's' : ''} inscrit${il > 1 ? 's' : ''} dans ce métier.`;
  const g = courbe(Array.from({ length: 61 }, (_, i) => chance(p, c, i) * 100), { L: Math.max(280, $('#courbe').clientWidth), H: 210, max: 108, x0: '0 travailleur', x1: '60 travailleurs', y: [[50, '50 %'], [100, '100 %']], marque: s, bulleDe: (i) => `${i} travailleur${i > 1 ? 's' : ''}\n${Math.round(chance(p, c, i) * 100)} % des recherches` });
  $('#courbe').innerHTML = g.svg; g.poser($('#courbe svg'));
}
$('#calcul').addEventListener('input', calculer);
let largeur = 0;
addEventListener('resize', () => { if (innerWidth !== largeur) { largeur = innerWidth; calculer(); } });
calculer();
montrer(exemple());

if (API) {
  const form = $('#cle'), dit = $('#origine'); form.hidden = false;
  const charger = async (cle) => {
    const r = await fetch(`${API}/stats`, { headers: { 'x-cle-admin': cle }, cache: 'no-store' });
    if (!r.ok) { dit.textContent = 'Clé refusée. Les chiffres ci-dessous sont des exemples.'; return; }
    const s = await r.json(); montrer(s); form.hidden = true; dit.textContent = `Vrais chiffres, relevés le ${new Date(s.le).toLocaleString('fr-FR')}.`;
  };
  form.addEventListener('submit', (ev) => { ev.preventDefault(); charger(new FormData(form).get('cle')).catch(() => { dit.textContent = 'Le serveur ne répond pas.'; }); });
}
