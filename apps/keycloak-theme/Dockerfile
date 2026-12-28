# syntax=docker/dockerfile:1
# Build from the repository root: docker build -f apps/keycloak-theme/Dockerfile .
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS theme
ENV CI=1
RUN apk add --no-cache maven openjdk21-jdk && npm install -g corepack@0.37.0 && corepack enable
WORKDIR /repo
COPY . .
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter keycloak-theme...
RUN --mount=type=cache,target=/root/.m2 pnpm --filter keycloak-theme build:jar

FROM quay.io/keycloak/keycloak:26.8.4
COPY --from=theme /repo/apps/keycloak-theme/dist_keycloak/tanstart-theme.jar /opt/keycloak/providers/
