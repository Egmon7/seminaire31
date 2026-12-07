# ---- 1. Dépendances complètes (pour construire + migrations) ----
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- 2. Construction ----
FROM deps AS build
COPY . .
# Valeur factice : seulement pour que la construction passe, jamais utilisée en production.
ENV DATABASE_URL=postgres://build:build@localhost:5432/build
RUN npm run build

# ---- 3. Image des migrations (lancée à la demande, puis supprimée) ----
FROM deps AS migrate
COPY drizzle.config.js ./
COPY drizzle ./drizzle
COPY src/lib/server/db ./src/lib/server/db
COPY scripts ./scripts
USER node
CMD ["npx", "drizzle-kit", "migrate"]

# ---- 4. Dépendances de production seulement ----
FROM node:24-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- 5. Image finale (petite, sans outils de développement) ----
FROM node:24-alpine AS app
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
CMD ["node", "build"]
