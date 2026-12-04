# Image de production du jeu 3D Desert Oasis (virtual-os/game), avec la tablette PDA OS intégrée.
#
# Depuis la racine du dépôt : docker compose up -d --build (voir docker-compose.yml)
# Voir DEPLOIEMENT.md (racine du dépôt) pour l'installation sur un serveur Linux.

# ---- Étape 1 : construction du jeu ----
FROM node:24-alpine AS build
WORKDIR /app

# Dépendances d'abord : cette couche reste en cache tant que les package*.json ne changent pas.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Chemin du modèle 3D chargé par le jeu (facultatif, voir game/config.ts).
ARG VITE_MAP_PATH
ENV VITE_MAP_PATH=${VITE_MAP_PATH}

# Vérifie les types puis construit le jeu dans dist-game/.
RUN npm run game:build

# ---- Étape 2 : serveur web ----
# nginx sans droits root : le conteneur écoute sur le port 8080.
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist-game /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
