# Démos mises hors ligne

Les dossiers ici ne sont pas publiés : GitHub Pages ne publie que `sites/`. Attention, le dépôt est public :
le code reste lisible sur GitHub. Pour remettre une démo en ligne :

```bash
git mv hors-ligne/<slug> sites/<slug>
git commit -m "Démo <slug> : remise en ligne" && git push origin main
```

- `melissa-atelier` : site et espace atelier bloqués à la demande, en attente de validation.
- `septain` : première version de la plateforme de livres (kits de sept jours), remplacée par Kitabor le 24/12/2026 car trop compliquée à
  comprendre. L'ancienne adresse `/septain/` renvoie vers `/kitabor/`. Atelier dans `septain/atelier/`, mode d'emploi dans `septain/LISEZ-MOI.md`.
