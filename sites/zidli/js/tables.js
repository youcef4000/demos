// Les tables, écrites une seule fois : le navigateur (démonstration) et le serveur (SQLite) s'en servent tous les deux.
// t : texte · n : nombre entier · j : objet
// Ce que les magasins créés avant une nouveauté n'ont pas encore dans leurs règles : on le complète à la lecture, sans rien réécrire.
// paliers : les autres cadeaux du menu · demande : ce qu'on demande au client (numero, prenom, rien) · servi : « qui vous a servi ? » · taux et valeur : cagnotte en %, prix de revient du cadeau
export const REGLES = { paliers: [], demande: 'numero', servi: false, auto: { actif: true, de: 10, a: 19 }, taux: 5, valeur: 0 };
export const completer = (table, o) => { if (table === 'boutiques' && o?.regles) for (const [k, v] of Object.entries(REGLES)) if (o.regles[k] === undefined) o.regles[k] = structuredClone(v); return o; };
export const TABLES = {
  boutiques: { champs: { id: 't', compte: 't', slug: 't', nom: 't', metier: 't', pays: 't', langue: 't', fuseau: 't', theme: 'j', regles: 'j', infos: 'j', plus_fin: 'n', cree_le: 'n', annonce: 'j', etapes: 'j' }, uniques: [['slug']], index: [['compte']] },
  // annonce : le mot du magasin affiché sur toutes les cartes ; etapes : ce que le commerçant a déjà fait (affiche posée, puce écrite)
  // code : ce que le client montre au comptoir ; invite : ce qu'il donne à ses amis ; jeton : le lien secret de sa carte ; source : l'endroit où il a pris sa carte ; servi : la personne qui l'a servi ; vu_le : première ouverture
  clients: { champs: { id: 't', boutique: 't', prenom: 't', tel: 't', anniv: 't', accord: 'n', accord_le: 'n', code: 't', invite: 't', jeton: 't', origine: 't', parrain: 't', envoi: 't', points: 'n', passages: 'n', total: 'n', premier_le: 'n', dernier_le: 'n', cree_le: 'n', efface_le: 'n', source: 't', servi: 't', vu_le: 'n' }, uniques: [['boutique', 'tel'], ['boutique', 'code'], ['invite'], ['jeton']], index: [['boutique', 'dernier_le'], ['parrain']] },
  passages: { champs: { id: 't', boutique: 't', client: 't', montant: 'n', points: 'n', calme: 'n', nouveau: 'n', qui: 't', cle: 't', avant: 'j', le: 'n', annule_le: 'n' }, uniques: [['boutique', 'cle']], index: [['boutique', 'le'], ['client', 'le']] },
  // sorte : bienvenue (ami ou voisin), retour, palier, merci, reveil, anniversaire, geste, cagnotte ; cout : les points (ou la somme) donnés en échange
  cadeaux: { champs: { id: 't', boutique: 't', client: 't', sorte: 't', texte: 't', des_le: 'n', expire: 'n', utilise_le: 'n', cree_le: 'n', cout: 'n' }, index: [['client'], ['boutique', 'utilise_le']] },
  voisinages: { champs: { id: 't', a: 't', b: 't', statut: 't', cree_le: 'n' }, uniques: [['a', 'b']], index: [['b']] },
  // un cadeau du voisin proposé sur une carte : « de » envoie son client chez « vers »
  envois: { champs: { id: 't', de: 't', vers: 't', client: 't', jeton: 't', cree_le: 'n', expire: 'n', arrive: 't', venu_le: 'n' }, uniques: [['jeton']], index: [['client'], ['de', 'vers'], ['vers', 'venu_le']] },
  messages: { champs: { id: 't', boutique: 't', client: 't', sorte: 't', cree_le: 'n', revenu_le: 'n', canal: 't' }, index: [['boutique', 'cree_le'], ['client', 'cree_le']] },
  // role : vendeur (le comptoir) ou responsable (le comptoir, les clients et les chiffres)
  equipe: { champs: { id: 't', boutique: 't', prenom: 't', jeton: 't', cree_le: 'n', role: 't' }, uniques: [['jeton']], index: [['boutique']] },
  // un solde changé à la main : toujours un motif et un nom
  ajustements: { champs: { id: 't', boutique: 't', client: 't', points: 'n', motif: 't', qui: 't', le: 'n' }, index: [['client', 'le'], ['boutique', 'le']] },
  // où prévenir un client qui l'a accepté : son navigateur (web), sa carte dans Apple Wallet (apple) ou Google Wallet (google)
  abonnes: { champs: { id: 't', boutique: 't', client: 't', canal: 't', adresse: 't', cles: 'j', cree_le: 'n' }, uniques: [['client', 'canal', 'adresse']], index: [['boutique'], ['client'], ['adresse']] },
};
