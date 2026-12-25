// L'application du commerçant : cinq onglets autour du comptoir.
import { DEMO, appeler, demo, CLE } from './api.js';
import { attirer } from './app/attirer.js';
import { caisse } from './app/caisse.js';
import { clients } from './app/clients.js';
import { S, t } from './app/commun.js';
import { bienvenue, connexion, nouveauMagasin, ouvrirExemple } from './app/entree.js';
import { magasin } from './app/magasin.js';
import { resultats } from './app/resultats.js';
import { ico } from './icones.js';
import { deviner, langue, parler } from './langues.js';
import { MARQUE } from './offres.js';
import { $, $$, bulle, html, lienMessage } from './outils.js';
import { embleme, habiller } from './theme.js';

const zone = $('#app'), q = new URLSearchParams(location.search);
const ONGLETS = { caisse: ['cash-register', caisse], clients: ['users-three', clients], attirer: ['lightning', attirer], resultats: ['chart-bar', resultats], magasin: ['storefront', magasin] };
const ESSAI = q.has('essai'), VUS = { patron: Object.keys(ONGLETS), responsable: ['caisse', 'clients', 'resultats'], vendeur: ['caisse'] }, mesOnglets = () => VUS[S.role] || VUS.vendeur;
// de quoi rouvrir le comptoir sans réseau : l'enseigne et la règle de la carte, rien sur les clients
const DERNIER = 'zidli-dernier', retenirMagasin = () => { if (!DEMO) try { localStorage.setItem(DERNIER, JSON.stringify({ boutique: S.boutique, equipier: S.equipier, role: S.role })); } catch { /* plein ou privé */ } };

function cadre() {
  const b = S.boutique, l = mesOnglets(), seul = l.length < 2; retenirMagasin(); habiller(document.documentElement, b.theme); document.title = `${b.nom} · Zidli`; $('meta[name=theme-color]').content = b.theme.c1;
  zone.innerHTML = `<div class="appli${seul ? ' seul' : ''}"><nav aria-label="Zidli"><a class="marque" href="../"><img src="../img/mot-clair.svg" alt="Zidli"></a>${seul ? '' : l.map((k) => `<button type="button" data-onglet="${k}">${ico(ONGLETS[k][0])}<span>${t(`n.${k}`)}</span></button>`).join('')}</nav>
    <div class="ecran"><header class="enseigne">${embleme(b)}<b>${html(b.nom)}</b>${S.equipier ? `<span class="qui">${t('eq.bonjour', { prenom: html(S.equipier) })}</span>` : ''}</header><div class="banne"></div>
    ${DEMO && !ESSAI ? `<p class="bandeau"><span>${t(S.exemple ? 'demo.bandeau' : 'demo.essai')}</span>${S.exemple ? `<button type="button" class="lien" id="mien">${t('demo.mien')}</button>` : `<a class="lien" target="_blank" rel="noopener" href="${html(lienMessage('whatsapp', MARQUE.whatsapp, t('aide.bonjour', { nom: b.nom })))}">${t('demo.demander')}</a>`}</p>` : ''}
    <main id="vue" tabindex="-1"></main></div></div>`;
  for (const x of $$('[data-onglet]', zone)) x.onclick = () => S.aller(x.dataset.onglet); $('#mien')?.addEventListener('click', () => nouveauMagasin());
}
let tour = 0;
async function montrer(vers = '') {
  const moi = ++tour, v = $('#vue'); if (!v) return; for (const x of $$('[data-onglet]', zone)) x.setAttribute('aria-current', x.dataset.onglet === S.onglet ? 'page' : 'false');
  // l'écran se prépare à part, puis prend la place de l'ancien : rien ne clignote
  const n = document.createElement('div'); n.className = `vue-${S.onglet}`;
  try { await ONGLETS[S.onglet][1](n, vers); } catch (e) { console.error(e); if (moi !== tour) return; if (e.code === 'entrer' && !DEMO) return demarrer(); n.innerHTML = `<div class="rien"><h2>${t(`refus.${e.code === 'reseau' ? 'reseau' : 'serveur'}`)}</h2><button class="bouton" type="button">${t('reessayer')}</button></div>`; $('button', n).onclick = () => montrer(); }
  if (moi !== tour) return; v.replaceChildren(n); if (vers) document.getElementById(`g-${vers}`)?.scrollIntoView({ block: 'start' });
}
S.aller = (o, vers = '') => { if (!mesOnglets().includes(o)) return; S.onglet = o; scrollTo(0, 0); montrer(vers); if (!ESSAI) history.replaceState(null, '', `#${o}`); };
S.redessiner = async (tout = false) => { if (document.querySelector('dialog[open]')) return; try { if (!S.equipier && S.boutique) { S.boutiques = (await appeler('boutiques')).boutiques; S.boutique = S.boutiques.find((b) => b.id === S.boutique.id) || S.boutiques[0]; } } catch { /* l'écran dira l'erreur */ } if (!S.boutique) return demarrer(); const h = scrollY; if (tout || !$('.appli')) cadre(); await montrer(); scrollTo(0, h); };
S.choisir = async (id) => { try { localStorage.setItem('zidli-magasin', id); } catch { /* rien */ } S.boutique = S.boutiques.find((b) => b.id === id); cadre(); S.aller('caisse'); };
S.vider = async () => { try { for (const k of [CLE, DERNIER, 'zidli-attente', 'zidli-exemple', 'zidli-cartes', 'zidli-magasin']) localStorage.removeItem(k); } catch { /* rien */ } location.replace('./'); };
S.ouvrir = async (id = '') => {
  S.boutiques = (await appeler('boutiques')).boutiques; let garde = id; if (!garde) try { garde = localStorage.getItem('zidli-magasin') || ''; } catch { /* rien */ }
  S.boutique = S.boutiques.find((b) => b.id === garde) || S.boutiques[0]; if (!S.boutique) return false; if (id) try { localStorage.setItem('zidli-magasin', id); } catch { /* rien */ }
  const o = location.hash.slice(1); S.onglet = ONGLETS[o] ? o : 'caisse'; cadre(); scrollTo({ top: 0, behavior: 'instant' }); await montrer(); if (q.has('merci')) { bulle(t('b.plus.merci')); history.replaceState(null, '', './#magasin'); setTimeout(() => S.redessiner(true), 6000); } return true;
};
async function demarrer() {
  try {
    const e = location.hash.match(/^#equipe\/([\w-]{16,60})$/); if (e && !DEMO) { localStorage.setItem('zidli-equipe', e[1]); history.replaceState(null, '', './'); }
    if (DEMO) {
      try { S.exemple = localStorage.getItem('zidli-exemple') === '1'; } catch { /* rien */ } const nom = q.get('nom');
      if (nom) { const c = (k) => (/^[0-9a-f]{6}$/i.test((q.get(k) || '').replace('#', '')) ? `#${q.get(k).replace('#', '').toLowerCase()}` : undefined); return await ouvrirExemple({ nom: nom.slice(0, 40), metier: q.get('metier') || 'cafe', pays: q.get('pays') || undefined, langue: langue(), theme: c('c1') ? { c1: c('c1'), c2: c('c2') || '#ffffff', motif: q.get('motif') || undefined, police: q.get('police') || undefined } : undefined }); }
      if (q.get('voisin')) return nouveauMagasin(); if (q.has('exemple') || ESSAI) { if (!(await S.ouvrir())) await ouvrirExemple({ discret: ESSAI }); return; }
      if (!(await S.ouvrir())) bienvenue(zone); return;
    }
    let equipe = ''; try { equipe = localStorage.getItem('zidli-equipe') || ''; } catch { /* rien */ }
    if (equipe) try { const r = await appeler('caisse'); S.equipier = r.equipier; S.role = r.role; S.boutique = r.boutique; S.onglet = 'caisse'; cadre(); return await montrer(); } catch (x) { if (x.code === 'reseau') throw x; localStorage.removeItem('zidli-equipe'); S.equipier = ''; S.role = 'patron'; }
    if (!(await S.ouvrir())) nouveauMagasin();
  } catch (x) { if (x.code === 'entrer') return connexion(zone, demarrer); if (x.code === 'reseau' && !S.boutique) try { const g = JSON.parse(localStorage.getItem(DERNIER)); if (g?.boutique) { Object.assign(S, g, { hors: true, onglet: 'caisse' }); cadre(); return await montrer(); } } catch { /* rien de gardé */ } console.error(x); zone.innerHTML = `<div class="perdu"><h1>${t(`refus.${x.code === 'reseau' ? 'reseau' : 'serveur'}`)}</h1><button class="bouton" type="button">${t('reessayer')}</button></div>`; $('button', zone).onclick = demarrer; }
}
// l'autre écran a bougé (la carte à côté, un autre onglet)
addEventListener('zidli-change', () => { if (S.boutique && !document.querySelector('dialog[open]') && !$('.entree') && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) S.redessiner(); });
addEventListener('hashchange', () => { const o = location.hash.slice(1); if (ONGLETS[o] && S.boutique && o !== S.onglet) S.aller(o); });
// le réseau revient : on repart de zéro, et ce qui attendait part
const revenu = () => { if (S.hors && !document.querySelector('dialog[open]')) { S.hors = false; S.boutique = null; demarrer(); } }; addEventListener('online', revenu); addEventListener('offline', () => { if (!DEMO && S.boutique && S.onglet === 'caisse') S.redessiner(); }); setInterval(() => S.hors && navigator.onLine && revenu(), 3e4);
if (DEMO) demo(); parler(deviner()); demarrer();
if ('serviceWorker' in navigator && !ESSAI && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
