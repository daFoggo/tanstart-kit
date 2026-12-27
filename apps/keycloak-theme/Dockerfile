# syntax=docker/dockerfile:1
# Build from the repository root: docker build -f apps/keycloak-theme/Dockerfile .
FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS theme
ENV CI=1
RUN apk add --no-cache maven openjdk21-jdk && corepack enable
WORKDIR /repo
COPY . .
RUN --mount=type=cache,target=/pnpm/store pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm/store --filter keycloak-theme...
RUN --mount=type=cache,target=/root/.m2 pnpm --filter keycloak-theme build:jar

FROM quay.io/keycloak/keycloak:26.8.4
COPY --from=theme /repo/apps/keycloak-theme/dist_keycloak/tanstart-theme.jar /opt/keycloak/providers/
