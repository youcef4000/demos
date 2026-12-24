# Image de Client Difficile : Node seul, aucune dépendance à installer. Construite depuis la racine (voir installer.sh).
FROM node:24-bookworm-slim
WORKDIR /app
COPY sites/client-difficile ./sites/client-difficile
COPY projets/client-difficile ./projets/client-difficile
ENV NODE_ENV=production PORT=8796 HOTE=0.0.0.0 PROXY=1 CD_DONNEES=/donnees
RUN mkdir -p /donnees && chown node:node /donnees
USER node
VOLUME /donnees
EXPOSE 8796
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:8796/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "projets/client-difficile/serveur.mjs"]
