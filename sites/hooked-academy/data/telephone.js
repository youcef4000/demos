// Numéro WhatsApp d'une inscription : un mobile algérien réel, sinon l'inscription ne part pas.
// Même règle dans server/plateforme.js (mobileDZ) : le serveur refuse aussi un numéro faux (400 « phone »).
//
//   un mobile valide                → ses 10 chiffres, avec le 0 (« +213 5… » devient « 05… »)
//   mobileDZ('050 00000')           → ''   (trop court)
//   mobileDZ('0550 00 00 00')       → ''   (un seul chiffre répété)
//   mobileDZ('0612345678')          → ''   (une suite 1-2-3-4…)
//
// Accepté : 05, 06 ou 07 puis 8 chiffres (10 chiffres), ou la même chose précédée de +213, 00213 ou 213.
// Refusé : six chiffres identiques à la suite, deux chiffres différents au plus, ou une suite de six chiffres qui
// montent ou descendent, dans les 8 chiffres après 05, 06 ou 07.

export function mobileDZ(s) {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('213')) d = d.slice(3);
  if (d.length === 9) d = `0${d}`;
  if (!/^0[567]\d{8}$/.test(d)) return '';
  const n = d.slice(2);
  if (/(\d)\1{5}/.test(n)) return '';
  if (new Set(n).size <= 2) return '';
  for (let i = 0; i + 6 <= n.length; i++) {
    const r = n.slice(i, i + 6);
    if ('0123456789'.includes(r) || '9876543210'.includes(r)) return '';
  }
  return d;
}
