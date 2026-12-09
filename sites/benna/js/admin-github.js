export const DEPOT = 'youcef4000/demos';
export const RACINE = 'sites/benna/';
export const CONTENU = RACINE + 'js/data/contenu.js';
export const BRANCHE = 'main';

const enBase64 = (fichier) => new Promise((resolve, reject) => {
  const lecteur = new FileReader();
  lecteur.onload = () => resolve(lecteur.result.split(',')[1]);
  lecteur.onerror = () => reject(new Error('Lecture du média impossible.'));
  lecteur.readAsDataURL(fichier);
});

export function lireContenu(source) {
  const json = source.trim().replace(/^export default\s+/, '').replace(/;$/, '');
  return JSON.parse(json);
}

export const ecrireContenu = (contenu) => `export default ${JSON.stringify(contenu, null, 2)};\n`;

export function github(jeton) {
  const prefixe = '/repos/' + DEPOT;
  async function requete(chemin, method = 'GET', corps) {
    const reponse = await fetch('https://api.github.com' + chemin, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: 'Bearer ' + jeton,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(corps ? { 'Content-Type': 'application/json' } : {}),
      },
      redirect: 'error',
      cache: 'no-store',
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (!reponse.ok) {
      const texte = {
        401: 'GitHub a refusé le jeton. Vérifiez sa validité.',
        403: 'GitHub a refusé cette action. Vérifiez les droits d’écriture du jeton sur le dépôt demos.',
        404: 'GitHub ne donne pas accès à cette ressource.',
        409: 'Une autre publication a modifié le dépôt. Rechargez la dernière version.',
        422: 'GitHub a refusé la mise à jour. La branche a peut-être reçu une nouvelle publication.',
        429: 'GitHub limite temporairement les demandes. Réessayez dans quelques minutes.',
      }[reponse.status];
      const erreur = new Error(texte || `L’API GitHub a répondu ${reponse.status}.`);
      erreur.status = reponse.status;
      throw erreur;
    }
    return reponse.json();
  }

  const repo = (route, ...args) => requete(prefixe + route, ...args);
  const reference = async () => (await repo(`/git/ref/heads/${BRANCHE}`)).object.sha;

  return {
    async ouvrir() {
      const [profil, depot] = await Promise.all([requete('/user'), repo('')]);
      if (!depot.permissions?.push) throw new Error('Ce compte doit disposer d’un accès en écriture au dépôt demos.');
      const base = await reference();
      const fichier = await repo(`/contents/${CONTENU}?ref=${base}`);
      const source = new TextDecoder().decode(Uint8Array.from(atob(fichier.content), (octet) => octet.charCodeAt(0)));
      return { login: profil.login, base, contenu: lireContenu(source) };
    },
    async publier({ base, textes, medias, supprimes, message, statut }) {
      if (await reference() !== base) {
        throw new Error('Une version plus récente existe sur GitHub. Exportez votre brouillon avant de recharger.');
      }
      const parent = await repo('/git/commits/' + base);
      const arbre = Object.entries(textes).map(([path, content]) => ({ path, content, mode: '100644', type: 'blob' }));
      let n = 0;
      for (const [path, fichier] of medias) {
        statut(`Envoi des médias (${++n}/${medias.size})…`);
        const content = await enBase64(fichier);
        const blob = await repo('/git/blobs', 'POST', { content, encoding: 'base64' });
        arbre.push({ path: RACINE + path, sha: blob.sha, mode: '100644', type: 'blob' });
      }
      for (const path of supprimes) arbre.push({ path: RACINE + path, sha: null, type: 'blob', mode: '100644' });
      statut('Création de la publication…');
      const tree = await repo('/git/trees', 'POST', { base_tree: parent.tree.sha, tree: arbre });
      const commit = await repo('/git/commits', 'POST', { message, tree: tree.sha, parents: [base] });
      const refs = { sha: commit.sha, force: false };
      try {
        await repo(`/git/refs/heads/${BRANCHE}`, 'PATCH', refs);
      } catch (erreur) {
        // L’API peut avoir appliqué la mise à jour avant une interruption réseau.
        if (await reference().catch(() => '') !== commit.sha) throw erreur;
      }
      const synchro = await repo('/git/refs/heads/demo', 'PATCH', refs).then(() => true, () => false);
      return { sha: commit.sha, synchro };
    },
  };
}
