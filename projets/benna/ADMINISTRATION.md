# Administration de Benna

[Ouvrir l’espace admin](https://demos.bornzstudio.com/benna/admin.html)

## Donner un accès à l’équipe

1. Dans GitHub, ouvrez les [accès au dépôt demos](https://github.com/youcef4000/demos/settings/access) et invitez le compte de l’éditeur. Le compte doit disposer du droit d’écriture sur le dépôt. Sur ce dépôt personnel, l’accès accordé s’applique à l’ensemble du dépôt.
2. Le propriétaire peut créer un [jeton limité à demos](https://github.com/settings/personal-access-tokens/new) avec le droit `Contents: Read and write`. Les collaborateurs externes d’un dépôt personnel doivent utiliser un [jeton classique](https://github.com/settings/tokens/new?scopes=public_repo) avec le périmètre `public_repo`. GitHub indique que ce périmètre couvre les dépôts publics auxquels le compte a accès. Choisissez une durée de validité adaptée. [Documentation GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
3. Chaque personne saisit son jeton dans Benna. L’espace vérifie le droit d’écriture auprès de l’API GitHub. Le jeton reste dans la mémoire de la page pendant la session. Retirer le droit d’écriture sur GitHub retire la possibilité de publier.

## Modifier et publier

- **Recettes.** Créez ou ouvrez une fiche, complétez les titres, descriptions et étapes dans les trois langues, choisissez les unités et ajoutez les minuteurs. Chaque étape accepte une photo ou une vidéo, un conseil et un « bon repère » : ce qu’on doit voir quand l’étape est réussie. L’archivage retire la fiche du catalogue et de la recherche. Les anciens liens directs restent utilisables.
- **Photos et vidéos.** Importez des images JPEG, PNG ou WebP et des vidéos MP4 ou WebM jusqu’à 20 Mo par fichier. Une photo importée est convertie en WebP. Associez vos médias à une recette, à une étape ou à un geste. Un média peut être retiré de la bibliothèque après avoir retiré ses associations.
- **Nouvel ingrédient.** Il s’utilise tout de suite dans les recettes. Tant qu’il n’a pas de fiche dans `js/data/nutrition.js`, Benna n’affiche ni calories ni « aucun allergène » sur les recettes qui le contiennent.
- **Contenu éditorial.** Gérez les gestes filmés, les ingrédients et substitutions, les astuces, les fiches SOS, les parcours, les catégories et la sélection d’accueil.
- **Partenariats.** Changez le contact WhatsApp ou activez l’encart sponsorisé avec son texte trilingue et son lien. L’encart est clairement identifié sur l’accueil public.

Les modifications restent dans le brouillon de la session jusqu’au bouton **Publier les modifications**. Le commit GitHub contient le contenu, les médias et les aperçus de partage concernés. GitHub Pages publie le commit de `main`. L’espace synchronise aussi `demo` si la branche peut avancer sans écraser un autre commit. Le lien affiché après publication ouvre le commit et son historique.

Si une autre personne a publié entre-temps, le brouillon actuel reste visible et Benna bloque l’envoi. Exportez ses données si nécessaire, rechargez pour retrouver la dernière version, puis réappliquez les changements concernés. L’export est un fichier JSON qui contient les textes et les références de fichiers. Les médias non publiés restent dans la session. Les favoris, listes et fiches Pro des visiteurs restent sur leurs appareils.

L’outil des licences reste disponible à l’adresse [Liens d’activation](https://demos.bornzstudio.com/benna/licences.html).
