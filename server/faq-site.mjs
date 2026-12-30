// Questions / réponses livrées avec le site : data/faq.json (publiques) et server/faq-pro.json (membres).
// L'équipe les modifie dans l'espace équipe (#/faq) : la liste en service vit dans la base (kv « faq »).
// À chaque démarrage, fusion() met cette liste à jour sans toucher au travail de l'équipe :
//   - question jamais livrée                         → ajoutée ;
//   - texte identique à une version livrée par le site → remplacé par la nouvelle version ;
//   - texte modifié par l'équipe                       → gardé tel quel ;
//   - question supprimée par l'équipe                  → pas remise.
// Versions livrées : empreintes de server/faq-anciennes.json (avant ce mécanisme), puis kv « faq:site » ({ id: empreinte }).

import { createHash } from 'node:crypto';

const L = ['fr', 'en', 'ar'];
const net = (s) => String(s ?? '').trim();
/** Empreinte d'une question : question et réponse (trois langues), mots-clés, leçon liée. Catégorie et public : à l'équipe. */
export const empreinte = (x) => createHash('sha256').update(JSON.stringify([L.map((l) => net(x?.q?.[l])), L.map((l) => net(x?.a?.[l])), net(x?.kw), net(x?.les)])).digest('hex').slice(0, 16);

/**
 * liste     : questions en service (kv « faq »)
 * site      : questions livrées avec le site, dans l'ordre
 * etat      : { id: empreinte de la dernière version installée }
 * anciennes : { id: [empreintes des versions livrées avant ce mécanisme] }
 * → { liste, etat, ajoutees, majs, gardees } (gardees : modifiées par l'équipe, laissées telles quelles)
 */
export function fusion(liste, site, etat = {}, anciennes = {}) {
  const la = new Map(liste.map((x) => [x.id, x]));
  const E = { ...etat };
  const ajoutees = [];
  const majs = [];
  const gardees = [];
  // Aucune question membres en service ni jamais installée : elles n'ont jamais été livrées sur ce serveur
  const pro = site.filter((x) => x.aud !== 'public');
  const jamaisPro = !pro.some((x) => la.has(x.id) || E[x.id]);
  const neuves = [];
  for (const s of site) {
    const e = empreinte(s);
    const cur = la.get(s.id);
    if (!cur) {
      const connue = E[s.id] || (anciennes[s.id] && !(jamaisPro && s.aud !== 'public'));
      if (connue) continue; // supprimée par l'équipe
      neuves.push(s);
      ajoutees.push(s.id);
      E[s.id] = e;
      continue;
    }
    const c = empreinte(cur);
    if (c === e) E[s.id] = e;
    else if (c === E[s.id] || (anciennes[s.id] || []).includes(c)) {
      la.set(s.id, { ...cur, cat: s.cat, kw: s.kw, les: s.les || '', q: s.q, a: s.a });
      majs.push(s.id);
      E[s.id] = e;
    } else gardees.push(s.id);
  }
  return { liste: [...liste.map((x) => la.get(x.id)), ...neuves], etat: E, ajoutees, majs, gardees };
}
