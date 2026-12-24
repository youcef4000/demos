# Image de Zidli : Node seul, aucune dépendance à installer. Construite depuis la racine (voir installer.sh).
FROM node:24-bookworm-slim
WORKDIR /app
COPY sites/zidli ./sites/zidli
COPY projets/zidli ./projets/zidli
ENV NODE_ENV=production PORT=8797 HOTE=0.0.0.0 PROXY=1 ZIDLI_DONNEES=/donnees
RUN mkdir -p /donnees && chown node:node /donnees
USER node
VOLUME /donnees
EXPOSE 8797
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:8797/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "projets/zidli/serveur.mjs"]
