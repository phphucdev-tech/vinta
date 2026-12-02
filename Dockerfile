# syntax=docker/dockerfile:1.7
# VINTA web: Next.js standalone + SQLite, sized for a 1 vCPU / 1 GB VPS.

ARG NODE_IMAGE=node:24.12.0-alpine3.22

# ---- deps: full install (dev deps are needed to build) ------------------------------
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# Native modules (better-sqlite3, @node-rs/argon2) ship musl prebuilds; the toolchain is the fallback.
RUN apk add --no-cache python3 make g++ libc6-compat
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

# ---- build: Next standalone bundle + bundled seed/backup scripts --------------------
FROM ${NODE_IMAGE} AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build-time placeholders only: env is validated lazily, real values come from .env at runtime.
RUN AUTH_SECRET=build-time-placeholder-not-used-at-runtime-000 npm run build \
 && npm run build:scripts

# ---- runtime: only the standalone output ---------------------------------------------
FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_PATH=/app/data/vinta.db \
    UPLOAD_DIR=/app/data/uploads \
    BACKUP_DIR=/app/data/backups \
    NODE_OPTIONS=--max-old-space-size=384

RUN apk add --no-cache libc6-compat tini \
 && mkdir -p /app/data \
 && chown node:node /app/data

COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/dist-scripts ./dist-scripts

USER node
VOLUME ["/app/data"]
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.js"]
