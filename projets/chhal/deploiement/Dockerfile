# Image de Chhal : Node et pdftotext (pour lire les relevés publiés en PDF). Construite depuis la racine (voir installer.sh).
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends poppler-utils && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY sites/chhal ./sites/chhal
COPY projets/chhal ./projets/chhal
ENV NODE_ENV=production PORT=8798 HOTE=0.0.0.0 PROXY=1 CHHAL_DONNEES=/donnees
RUN mkdir -p /donnees && chown node:node /donnees
USER node
VOLUME /donnees
EXPOSE 8798
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s CMD node -e "fetch('http://127.0.0.1:8798/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "--disable-warning=ExperimentalWarning", "projets/chhal/serveur.mjs"]
