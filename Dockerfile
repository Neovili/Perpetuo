# Perpetuo MVP: one container, one SQLite file on the /data volume.

# Production dependencies. better-sqlite3 may need compiling when no prebuilt binary
# matches the Node version and CPU, so this stage has the build tools.
FROM node:22-slim AS deps
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci --omit=dev -w @perpetuo/server

# Front-end build.
FROM deps AS build
RUN npm ci
COPY tsconfig.base.json ./
COPY content content
COPY web web
RUN npm run build -w @perpetuo/web

# Runtime: no compilers, no dev dependencies.
FROM node:22-slim
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DB_PATH=/data/perpetuo.db \
    STATIC_DIR=/app/web/dist
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY server/package.json server/
COPY --from=deps /app/node_modules node_modules
COPY content content
COPY server/src server/src
COPY scripts scripts
COPY --from=build /app/web/dist web/dist
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
CMD ["node", "--import", "tsx", "server/src/index.ts"]
