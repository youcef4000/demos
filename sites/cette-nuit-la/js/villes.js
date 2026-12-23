// Recherche de ville (GeoNames), dans la page : aucune saisie n'est envoyée ailleurs.
import { lang, racine } from './commun.js';
let V = null, ch = null; const norme = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’-]/g, ' ');
export function chargerVilles() {
  return ch || (ch = fetch(racine + 'data/villes.txt').then(r => r.text()).then(t => {
    const l = t.split('\n'), tz = l[0].split('|'); V = [];
    for (let i = 1; i < l.length; i++) { const [n, cc, la, lo, z, fr] = l[i].split('|'); if (!cc) continue; const nom = lang === 'fr' && fr ? fr : n; V.push({ nom, pays: cc, lat: +la, lon: +lo, fuseau: tz[z], k: norme(nom), k2: norme(n) + '|' + norme(fr || '') }); }
    return V;
  }));
}
let R = null; const pays = cc => { try { R = R || new Intl.DisplayNames([lang], { type: 'region' }); return R.of(cc); } catch (e) { return cc; } };
export function chercher(q, n = 7) {
  const s = norme(q.trim()); if (!V || s.length < 2) return []; const a = [], b = [];
  for (const v of V) { if (v.k.startsWith(s)) a.push(v); else if (b.length < n && (v.k2.startsWith(s) || v.k2.includes('|' + s) || v.k.includes(' ' + s))) b.push(v); if (a.length >= n * 3) break; }
  a.sort((x, y) => (y.k === s) - (x.k === s)); return a.concat(b).slice(0, n);
}
export const FR_DEFAUT = { nom: 'Paris', pays: 'FR', lat: 48.85, lon: 2.35, fuseau: 'Europe/Paris' };
export const EN_DEFAUT = { nom: 'London', pays: 'GB', lat: 51.51, lon: -.13, fuseau: 'Europe/London' };
export function champVille(input, choisi) {
  const boite = document.createElement('ul'); boite.className = 'villes'; boite.id = input.id + '-l'; boite.setAttribute('role', 'listbox'); boite.hidden = true; input.parentNode.append(boite);
  Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': boite.id, autocomplete: 'off', spellcheck: 'false' }).forEach(([k, v]) => input.setAttribute(k, v));
  let r = [], i = -1;
  const ferme = () => { boite.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); i = -1; };
  const prend = v => { input.value = v.nom; input.dataset.ok = '1'; ferme(); choisi(v); };
  const montre = () => {
    r = chercher(input.value); boite.innerHTML = ''; if (!r.length) { if (V && input.value.trim().length > 2) { const li = document.createElement('li'); li.className = 'vide'; li.textContent = lang === 'en' ? 'Not found. Try the nearest larger town.' : 'Introuvable. Essayez la ville voisine, le ciel sera le même.'; boite.append(li); boite.hidden = false; } else ferme(); return; }
    r.forEach((v, n) => { const li = document.createElement('li'); li.id = boite.id + n; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', n === i); const b = document.createElement('b'); b.textContent = v.nom; const s = document.createElement('span'); s.textContent = pays(v.pays); li.append(b, s); li.addEventListener('pointerdown', e => { e.preventDefault(); prend(v); }); boite.append(li); });
    boite.hidden = false; input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('focus', () => { chargerVilles(); input.select(); });
  input.addEventListener('input', () => { delete input.dataset.ok; i = -1; chargerVilles().then(montre); });
  input.addEventListener('keydown', e => {
    if (boite.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); i = (i + (e.key === 'ArrowDown' ? 1 : r.length - 1) + (i < 0 && e.key === 'ArrowUp' ? 1 : 0)) % r.length; [...boite.children].forEach((l, n) => l.setAttribute('aria-selected', n === i)); input.setAttribute('aria-activedescendant', boite.id + i); }
    else if (e.key === 'Enter') { e.preventDefault(); if (r.length) prend(r[Math.max(0, i)]); } else if (e.key === 'Escape') ferme();
  });
  input.addEventListener('blur', () => { if (!boite.hidden && r.length && !input.dataset.ok && input.value.trim().length > 1) prend(r[0]); else ferme(); });
}
