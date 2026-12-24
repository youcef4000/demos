// Pages de vente : la strophe d'ouverture, la semaine qui se remet en place, le prix et la commande.
import { tourner, calme } from './bandes.js';
const $$ = (s, e = document) => [...e.querySelectorAll(s)];

// Ouverture : toucher un vers met les sept bandes à la même tête
const strophe = document.querySelector('.strophe');
if (strophe) {
  const lis = $$('li', strophe), origine = lis.map(l => l.querySelector('button').dataset.a); let choisi = '', gel = 0;
  const montrer = (a, de = 0) => lis.forEach((l, i) => tourner(l, a || origine[i], Math.abs(i - de) * 38, i % 2 ? -1 : 1));
  const choisir = (a, de) => {
    choisi = a; gel = Date.now() + 1500; montrer(a, de);
    lis.forEach((l, i) => l.querySelector('button').setAttribute('aria-pressed', String(origine[i] === a)));
    $$('[data-choix]').forEach(d => { d.hidden = d.dataset.choix !== a; });
    const p = document.querySelector('.choix'); if (a) setTimeout(() => { if (p.getBoundingClientRect().bottom > innerHeight) p.scrollIntoView({ block: 'end' }); }, calme ? 0 : 620);   // on laisse voir l'animal, puis on montre le kit
  };
  lis.forEach((l, i) => l.querySelector('button').addEventListener('click', () => choisir(choisi === origine[i] ? '' : origine[i], i)));
  if (matchMedia('(hover:hover)').matches) {
    let t; lis.forEach((l, i) => l.addEventListener('mouseenter', () => { if (Date.now() < gel) return; clearTimeout(t); t = setTimeout(() => montrer(origine[i], i), 110); }));
    strophe.addEventListener('mouseleave', () => { clearTimeout(t); montrer(choisi); });
  }
}

// La semaine : une bande de plus à chaque pas du défilement
$$('.semaine .bandes').forEach(ol => {
  const lis = $$('li', ol), but = ol.dataset.animal, depart = lis.map(l => l.className.match(/a-(\w+)/)[1]);
  if (calme) return lis.forEach(l => tourner(l, but));
  let n = 0, prevu = false;
  const voir = () => {
    prevu = false; const r = ol.getBoundingClientRect(), h = innerHeight, p = (h * .86 - r.top) / (r.height * .62 + h * .3);
    const m = Math.max(0, Math.min(7, Math.floor(p * 8))); if (m === n) return;
    lis.forEach((l, i) => { if (i < m !== i < n) tourner(l, i < m ? but : depart[i], 0, i < m ? 1 : -1); }); n = m;
  };
  addEventListener('scroll', () => { if (!prevu) { prevu = true; requestAnimationFrame(voir); } }, { passive: true }); voir();
});

// Extrait de l'accueil : le bouton « Copier » fonctionne pour de vrai
document.addEventListener('click', async e => {
  const b = e.target.closest('.copier'); if (!b) return;
  try { await navigator.clipboard.writeText(b.previousElementSibling.textContent.replace(/\u00a0/g, ' ')); b.textContent = 'Copié'; } catch { b.textContent = 'Sélectionnez le texte'; }
  setTimeout(() => { b.textContent = 'Copier'; }, 2200);
});

// Prix et commande : dinars en Algérie, euros ailleurs. Un lien Stripe vide = commande sur WhatsApp.
const B = JSON.parse(document.getElementById('boutique')?.textContent || 'null');
if (B) {
  const nb = t => t.replace(/ /g, '\u00a0');
  let m = new URLSearchParams(location.search).get('m'); if (!B.prix[m]) { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {} m = z === 'Africa/Algiers' ? 'dz' : 'eu'; }
  const poser = () => {
    $$('[data-prix]').forEach(e => { e.textContent = nb(B.prix[m][e.dataset.prix]); });
    $$('[data-choix-marche]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.choixMarche === m)));
    $$('[data-commander]').forEach(a => {
      const o = a.dataset.commander, lien = m === 'eu' && B.stripe[o], quoi = o === 'trio' ? 'les trois kits Septain' : `le kit Septain « ${B.noms[o]} »`;
      a.href = lien || `https://wa.me/${B.whatsapp}?text=${encodeURIComponent(`Bonjour, je souhaite commander ${quoi} (${B.prix[m][o === 'trio' ? 'trio' : 'kit']}). ${m === 'dz' ? 'Paiement par BaridiMob ou CCP.' : 'Paiement par carte.'}`)}`;
    });
    const carte = m === 'eu' && Object.values(B.stripe).every(Boolean);
    $$('[data-paiement]').forEach(e => { e.textContent = m === 'dz' ? 'Paiement par BaridiMob ou CCP. Votre clé d’accès arrive sur WhatsApp dès réception du reçu.' : carte ? 'Paiement par carte. Votre kit s’ouvre tout de suite après.' : 'Commande sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis votre clé d’accès.'; });
  };
  $$('[data-choix-marche]').forEach(b => b.addEventListener('click', () => { m = b.dataset.choixMarche; poser(); })); poser();
}
