// Vos livres : le lien reçu après l'achat ouvre une entrée de coffre.json, qui donne la clé de chaque livre acheté.
// Tout se passe dans le navigateur : le code n'est envoyé nulle part et disparaît de la barre d'adresse.
const enc = new TextEncoder(), dec = new TextDecoder(), b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), $ = i => document.getElementById(i);
const aes = async (k, d) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['decrypt']), d.slice(12));
const lire = async f => { const r = await fetch('../data/' + f); if (!r.ok) throw Error(f); return r; }, NOMS = JSON.parse($('noms').textContent), CASE = 'kitabor-acces';
const dire = (titre, texte, secours) => { $('titre').textContent = titre; $('etat').textContent = texte; $('secours').hidden = !secours; };

const url = new URL(location.href), recu = (url.searchParams.get('c') || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
if (url.searchParams.has('c')) { url.searchParams.delete('c'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
let codes = []; try { codes = JSON.parse(localStorage.getItem(CASE)) || []; } catch { /* stockage refusé ou abîmé */ }
if (recu && !codes.includes(recu)) codes.push(recu);

async function acces(code, coffre) {
  const k = await crypto.subtle.digest('SHA-256', enc.encode(code));
  for (const e of coffre) { try { return JSON.parse(dec.decode(await aes(k, b64(e)))).cles; } catch { /* pas cette offre */ } }
  return null;
}
function ligne(slug) {
  const li = document.createElement('li');
  li.innerHTML = `<img class="couv" src="../img/couv-${slug}-p.webp" alt="" width="520" height="738"><div><h2></h2><p class="boutons"><a class="btn" target="_blank" rel="noopener">Lire maintenant</a><a class="btn vide">Télécharger le PDF</a></p><a class="epub">Version pour liseuse (EPUB)</a></div>`;
  li.querySelector('h2').textContent = NOMS[slug]; $('liste').append(li); return li;
}
async function remplir(li, slug, cle) {
  const k = b64(cle), un = async (e, type) => URL.createObjectURL(new Blob([await aes(k, new Uint8Array(await (await lire(`${slug}.${e}.bin`)).arrayBuffer()))], { type }));
  const [pdf, epub] = await Promise.all([un('pdf', 'application/pdf'), un('epub', 'application/epub+zip')]), [a, b] = li.querySelectorAll('.btn'), c = li.querySelector('.epub'), nom = `kitabor-${slug}`;   // sans accent ni apostrophe : certains navigateurs perdent le nom sinon
  a.href = pdf; b.href = pdf; b.download = nom + '.pdf'; c.href = epub; c.download = nom + '.epub';
}
try {
  if (!codes.length) dire('Vos livres', 'Ouvrez le lien que vous avez reçu après votre achat : vos livres s’afficheront ici. Vous l’avez perdu ? Écrivez-nous.', true);
  else {
    const coffre = await (await lire('coffre.json')).json(), bons = [], cles = {};
    for (const c of codes) { const r = await acces(c, coffre); if (r) { bons.push(c); Object.assign(cles, r); } }
    try { localStorage.setItem(CASE, JSON.stringify(bons)); } catch { /* le lien reçu suffira la prochaine fois */ }
    const liste = Object.keys(NOMS).filter(s => cles[s]);
    if (!liste.length) dire('Ce lien ne marche pas', 'Il manque peut-être un morceau. Rouvrez-le depuis le message reçu après votre achat, ou écrivez-nous.', true);
    else {
      dire(liste.length > 1 ? 'Vos livres' : 'Votre livre', 'Préparation de vos fichiers.', false); const lis = liste.map(s => ligne(s));
      await Promise.all(liste.map((s, i) => remplir(lis[i], s, cles[s]))); $('etat').textContent = recu && !bons.includes(recu) ? 'Le dernier lien ouvert ne marche pas, mais vos livres déjà achetés sont là.' : liste.length > 1 ? 'Merci pour votre achat. Ils sont à vous.' : 'Merci pour votre achat. Il est à vous.'; $('aide').hidden = false; document.documentElement.dataset.pret = '';
    }
  }
} catch (e) { $('liste').replaceChildren(); dire('Vos livres n’ont pas pu s’ouvrir', 'Vérifiez votre connexion puis rechargez la page. Si cela continue, écrivez-nous.', true); console.info(e.message); }
