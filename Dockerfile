# syntax=docker/dockerfile:1

# Install and build run on the build machine's own platform, even for an arm64
# image: the output is plain JavaScript, so it is built once, without emulation,
# and only the final stages below are per platform.
FROM --platform=$BUILDPLATFORM node:24-slim AS base
WORKDIR /app

# Dependencies, installed once and shared by the stages below.
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

# Development: `docker compose up` mounts the source over /app and reloads on change.
FROM deps AS development
ENV NODE_ENV=development
COPY . .
RUN npx nuxt prepare
EXPOSE 3000
CMD ["npx", "nuxt", "dev", "--host", "0.0.0.0", "--port", "3000"]

FROM deps AS build
COPY . .
RUN npm run build

# The database scripts, bundled into standalone files.
FROM deps AS tools-build
COPY . .
RUN npm run build:tools

# Migrate: creates the database if needed and applies the migrations, then exits.
# Accounts: `node tools/createUser.mjs [--admin]`.
FROM node:24-slim AS migrate
ENV NODE_ENV=production
WORKDIR /app
COPY --from=tools-build --chown=node:node /app/dist/tools ./tools
COPY --from=tools-build --chown=node:node /app/server/db/migrations ./server/db/migrations
USER node
CMD ["sh", "-c", "node tools/createDb.mjs && node tools/migrate.mjs"]

# Production: only the built server, run by the unprivileged `node` user.
FROM node:24-slim AS production
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
