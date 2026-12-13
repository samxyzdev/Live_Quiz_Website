# syntax=docker/dockerfile:1
FROM oven/bun:1.3.14 AS workspace
USER root
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/backend/package.json ./apps/backend/
COPY apps/frontend/package.json ./apps/frontend/
COPY apps/websocket/package.json ./apps/websocket/
COPY packages/database/package.json ./packages/database/
COPY packages/eslint-config/package.json ./packages/eslint-config/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/ui/package.json ./packages/ui/
COPY packages/zod/package.json ./packages/zod/

# React Router and Vite run under Node. Bun resolves the workspace lockfile.
FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY --from=workspace /usr/local/bin/bun /usr/local/bin/bun
COPY --from=workspace /app/ ./
RUN --mount=type=cache,target=/root/.bun/install/cache,sharing=locked bun install --frozen-lockfile --ignore-scripts
COPY packages/zod/ ./packages/zod/
COPY apps/frontend/ ./apps/frontend/
RUN QUIZ_STATIC_BUILD=1 bun run --cwd apps/frontend build && test -s apps/frontend/build/client/index.html

FROM workspace AS app
RUN --mount=type=cache,target=/root/.bun/install/cache,sharing=locked bun install --frozen-lockfile --production --ignore-scripts --filter backend
COPY packages/database/ ./packages/database/
COPY packages/zod/ ./packages/zod/
COPY apps/websocket/ ./apps/websocket/
COPY apps/backend/ ./apps/backend/
COPY --from=frontend /app/apps/frontend/build/client/ ./public/
COPY docker/start.sh ./docker/start.sh
ENV QUIZ_STATIC_DIR=/app/public SERVER_PORT=3000
USER bun
EXPOSE 3000
CMD ["sh", "docker/start.sh"]
