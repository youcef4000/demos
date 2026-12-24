// Kitabor : prix, commande, étagère en 3D. Sans JavaScript, le site reste lisible et les images fixes restent en place.
const $$ = (s, e = document) => [...e.querySelectorAll(s)], nb = t => t.replace(/ /g, '\u00a0');
const racine = new URL('..', import.meta.url).href;

// Dinars en Algérie, euros ailleurs, et le choix du visiteur est gardé. Un lien Stripe vide = commande sur WhatsApp.
const B = JSON.parse(document.getElementById('boutique').textContent);
let m = new URLSearchParams(location.search).get('m'); try { m = m || localStorage.getItem('kitabor-marche'); } catch { /* stockage refusé */ }
if (!B.prix[m]) { let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* fuseau inconnu */ } m = z === 'Africa/Algiers' ? 'dz' : 'eu'; }
function poser() {
  $$('[data-prix]').forEach(e => { e.textContent = nb(B.prix[m][e.dataset.prix]); });
  $$('[data-marche]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.marche === m)));
  $$('[data-acheter]').forEach(a => {
    const o = a.dataset.acheter, tout = o === 'tout', quoi = tout ? 'tous les livres Kitabor' : `le livre « ${B.noms[o]} »`;
    a.href = (m === 'eu' && B.stripe[o]) || `https://wa.me/${B.whatsapp}?text=${encodeURIComponent(`Bonjour, je souhaite acheter ${quoi} (${B.prix[m][tout ? 'tout' : 'livre']}). ${m === 'dz' ? 'Je paie par BaridiMob ou CCP.' : 'Je paie par carte.'}`)}`;
  });
  const carte = m === 'eu' && Object.values(B.stripe).every(Boolean);
  $$('[data-aide]').forEach(e => { e.textContent = m === 'dz' ? 'Vous commandez sur WhatsApp et vous payez par BaridiMob ou CCP. Votre livre arrive après votre reçu.' : carte ? 'Paiement par carte. Votre livre s’ouvre juste après.' : 'Vous commandez sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis votre livre.'; });
  $$('[data-etape]').forEach(e => { e.textContent = m === 'dz' ? 'Le bouton ouvre WhatsApp avec votre message déjà écrit. Vous payez par BaridiMob ou CCP et vous envoyez le reçu.' : carte ? 'Le bouton ouvre une page de paiement sécurisée. Vous payez par carte.' : 'Le bouton ouvre WhatsApp avec votre message déjà écrit. Nous vous répondons avec le lien de paiement par carte.'; });
  $$('[data-reponse]').forEach(e => { e.textContent = m === 'dz' ? 'Bonjour, voici le compte pour BaridiMob ou CCP.' : 'Bonjour, voici le lien pour payer par carte.'; e.hidden = carte; });
}
$$('[data-marche]').forEach(b => b.addEventListener('click', () => { m = b.dataset.marche; try { localStorage.setItem('kitabor-marche', m); } catch { /* stockage refusé */ } poser(); }));
poser();

// Les modèles à copier de l'extrait
$$('.prompt').forEach(p => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'copier'; b.textContent = 'Copier'; p.append(b);
  b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(p.querySelector('blockquote').textContent.replace(/\u00a0/g, ' ')); b.textContent = 'Copié'; } catch { b.textContent = 'Sélectionnez le texte'; } setTimeout(() => { b.textContent = 'Copier'; }, 2200); });
});

// Téléphone : le bouton d'achat reste sous le pouce une fois le haut de page passé
const barre = document.querySelector('.barre'), haut = document.querySelector('.fiche'), bas = document.querySelector('.pied');
if (barre) { const vus = new Set([haut]); const o = new IntersectionObserver(l => { l.forEach(e => vus[e.isIntersecting ? 'add' : 'delete'](e.target)); barre.hidden = vus.size > 0; }); o.observe(haut); o.observe(bas); }

// La 3D arrive après la page, jamais à sa place : pas de WebGL, économie de données ou mouvements réduits = images fixes
const etagere = document.getElementById('etagere'), objet = document.getElementById('objet'), cible = etagere || objet;
const permis = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return false; try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } };
async function animer() {
  if (!cible || !permis()) return;
  try {
    const s = await import('./scene.js');
    if (etagere) { const livres = $$('.grille a').map(a => ({ slug: a.getAttribute('href').split('/').at(-2), url: a.href })); await s.etagere(etagere, livres, { base: racine, ouvrir: l => { location.href = l.url; } }); }
    else await s.vedette(objet, { slug: objet.dataset.slug, titre: B.noms[objet.dataset.slug] }, { base: racine });
    requestAnimationFrame(() => requestAnimationFrame(() => cible.classList.add('vit')));
  } catch (e) { cible.querySelector('canvas')?.remove(); console.info('Livres en image fixe :', e.message); }
}
const plusTard = window.requestIdleCallback || (f => setTimeout(f, 200));
if (document.readyState === 'complete') plusTard(animer); else addEventListener('load', () => plusTard(animer));
