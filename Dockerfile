# syntax=docker/dockerfile:1
FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS node

FROM node AS build
ENV CI=1
RUN corepack enable
WORKDIR /repo
# .gitignore must be in the context: Tailwind skips what it lists, else it reads its own output
COPY . .
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter web...
ARG VITE_APP_TITLE
RUN pnpm --filter web build

FROM node
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build /repo/apps/web/.output ./
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s CMD wget -qO /dev/null http://127.0.0.1:${PORT}/api/health
CMD ["node", "server/index.mjs"]
