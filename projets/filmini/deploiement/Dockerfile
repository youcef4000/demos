# Image de Filmini : Node et ffmpeg, aucune dépendance à installer. Construite depuis la racine (voir installer.sh).
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY sites/filmini ./sites/filmini
COPY projets/filmini ./projets/filmini
ENV NODE_ENV=production PORT=8795 HOTE=0.0.0.0 PROXY=1 FILMINI_DONNEES=/donnees
RUN mkdir -p /donnees && chown node:node /donnees
USER node
VOLUME /donnees
EXPOSE 8795
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:8795/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "projets/filmini/serveur.mjs"]
