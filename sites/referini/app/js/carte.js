// La carte Référini voyage dans un lien (après le « # », jamais envoyée au serveur) :
// elle se transmet par WhatsApp, et chaque personne peut y ajouter sa recommandation.
import { metier, estLibre } from './metiers.js';
import { wilaya } from './wilayas.js';
import { normaliserTel } from './moteur.js';

const POINTS = ['travaille', 'propre', 'ponctuel', 'honnete', 'prix'];
const texte = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max) : '');

export function encoder(p) {
  const j = { n: p.nom, m: p.metiers, w: p.wilaya, c: p.commune || undefined, t: p.tel || undefined, x: p.experience || undefined, d: p.deplacement ? 1 : undefined, r: p.refs?.length ? p.refs.map((r) => [r.nom, r.points.map((k) => POINTS.indexOf(k))]) : undefined };
  let b = '';
  for (const o of new TextEncoder().encode(JSON.stringify(j))) b += String.fromCharCode(o);
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Le lien vient de n'importe qui : tout est vérifié et borné avant d'être montré.
export function decoder(code) {
  try {
    if (typeof code !== 'string' || code.length > 4000) return null;
    const j = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    const nom = texte(j.n, 40);
    const metiers = (Array.isArray(j.m) ? j.m : []).map((m) => texte(m, 40)).filter((m) => metier(m) || (estLibre(m) && m.length > 8)).slice(0, 3);
    if (!nom || !metiers.length) return null;
    const refs = (Array.isArray(j.r) ? j.r : []).slice(0, 5)
      .map((r) => ({ nom: texte(r?.[0], 24), points: [...new Set(Array.isArray(r?.[1]) ? r[1] : [])].map((i) => POINTS[i]).filter(Boolean) }))
      .filter((r) => r.nom);
    return {
      nom, metiers, wilaya: wilaya(j.w) ? Number(j.w) : 16, commune: texte(j.c, 40), tel: normaliserTel(j.t) || '',
      experience: Number.isInteger(j.x) ? Math.min(60, Math.max(0, j.x)) : 0, deplacement: j.d === 1, refs,
    };
  } catch { return null; }
}
export const lienCarte = (p) => `${location.origin}${location.pathname}#carte=${encoder(p)}`;

// Fichier .vcf exporté par le téléphone (vCard 2.1 à 4.0) → [{ nom, tel }]
export function lireVcf(contenu) {
  const lignes = String(contenu).replace(/=\r?\n(?=[^\r\n]*)/g, (m) => (/ENCODING=QUOTED-PRINTABLE/i.test(contenu) ? '' : m)).replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const sortie = []; let c = null;
  const valeur = (l) => {
    const i = l.indexOf(':'), tete = l.slice(0, i); let v = l.slice(i + 1);
    if (/QUOTED-PRINTABLE/i.test(tete)) {
      try { v = decodeURIComponent(v.replace(/%/g, '%25').replace(/=([0-9A-F]{2})/gi, '%$1')); } catch { /* encodage inconnu : texte brut */ }
    }
    return v.replace(/\\([,;\\])/g, '$1').trim();
  };
  for (const l of lignes) {
    if (/^BEGIN:VCARD/i.test(l)) c = { nom: '', tels: [] };
    else if (!c) continue;
    else if (/^(item\d+\.)?FN[;:]/i.test(l)) c.nom = valeur(l);
    else if (/^(item\d+\.)?N[;:]/i.test(l) && !c.nom) c.nom = valeur(l).split(';').slice(0, 2).reverse().join(' ').trim();
    else if (/^(item\d+\.)?TEL[;:]/i.test(l)) c.tels.push(valeur(l).replace(/^tel:/i, ''));
    else if (/^END:VCARD/i.test(l)) {
      for (const brut of c.tels) { const tel = normaliserTel(brut); if (tel) sortie.push({ nom: texte(c.nom, 40) || tel, tel }); }
      c = null;
    }
  }
  return sortie;
}
