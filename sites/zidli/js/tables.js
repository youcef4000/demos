// Les tables, écrites une seule fois : le navigateur (démonstration) et le serveur (SQLite) s'en servent tous les deux.
// t : texte · n : nombre entier · j : objet
export const TABLES = {
  boutiques: { champs: { id: 't', compte: 't', slug: 't', nom: 't', metier: 't', pays: 't', langue: 't', fuseau: 't', theme: 'j', regles: 'j', infos: 'j', plus_fin: 'n', cree_le: 'n' }, uniques: [['slug']], index: [['compte']] },
  // code : ce que le client montre au comptoir ; invite : ce qu'il donne à ses amis ; jeton : le lien secret de sa carte
  clients: { champs: { id: 't', boutique: 't', prenom: 't', tel: 't', anniv: 't', accord: 'n', accord_le: 'n', code: 't', invite: 't', jeton: 't', origine: 't', parrain: 't', envoi: 't', points: 'n', passages: 'n', total: 'n', premier_le: 'n', dernier_le: 'n', cree_le: 'n', efface_le: 'n' }, uniques: [['boutique', 'tel'], ['boutique', 'code'], ['invite'], ['jeton']], index: [['boutique', 'dernier_le'], ['parrain']] },
  passages: { champs: { id: 't', boutique: 't', client: 't', montant: 'n', points: 'n', calme: 'n', nouveau: 'n', qui: 't', cle: 't', avant: 'j', le: 'n', annule_le: 'n' }, uniques: [['boutique', 'cle']], index: [['boutique', 'le'], ['client', 'le']] },
  // sorte : bienvenue (ami ou voisin), retour, palier, merci, reveil, anniversaire, geste
  cadeaux: { champs: { id: 't', boutique: 't', client: 't', sorte: 't', texte: 't', des_le: 'n', expire: 'n', utilise_le: 'n', cree_le: 'n' }, index: [['client'], ['boutique', 'utilise_le']] },
  voisinages: { champs: { id: 't', a: 't', b: 't', statut: 't', cree_le: 'n' }, uniques: [['a', 'b']], index: [['b']] },
  // un cadeau du voisin proposé sur une carte : « de » envoie son client chez « vers »
  envois: { champs: { id: 't', de: 't', vers: 't', client: 't', jeton: 't', cree_le: 'n', expire: 'n', arrive: 't', venu_le: 'n' }, uniques: [['jeton']], index: [['client'], ['de', 'vers'], ['vers', 'venu_le']] },
  messages: { champs: { id: 't', boutique: 't', client: 't', sorte: 't', cree_le: 'n', revenu_le: 'n' }, index: [['boutique', 'cree_le'], ['client', 'cree_le']] },
  equipe: { champs: { id: 't', boutique: 't', prenom: 't', jeton: 't', cree_le: 'n' }, uniques: [['jeton']], index: [['boutique']] },
};
