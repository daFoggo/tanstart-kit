# Plan: share sessions and limits between server instances

Spec: [spec.md](spec.md). Record: none. `superpowers` and `ponytail` are not installed, so plan and build are inline.

## Global constraints

- `REDIS_URL` is optional. Without it nothing changes.
- Lock 30 s, wait at most 25 s, Redis command at most 2 s, session 30 days, 60 browser errors a minute.

## Tasks

### 1. Sessions in a store

- Files: `packages/auth/src/types.ts` (`SessionStore`), `packages/auth/src/shared-sessions.server.ts` (new), `packages/auth/src/auth.server.ts`
- Interfaces: `createAuth({ store? })`; `load()` returns `Session | "unavailable" | null`
- Test, failing first: `packages/auth/src/__tests__/shared-sessions.server.test.ts` with a store in memory. One refresh for two instances, sign-out during a held refresh, a lost response, a lost lock, an outage, nothing readable in the store
- Standards: `docs/standards.md`

### 2. Redis in the app

- Files: `apps/web/src/env.server.ts`, `lib/redis.server.ts` (new), `lib/auth.server.ts`, `lib/session.ts`, `features/auth/server.ts`, `.env.example`
- Test, failing first: `env.server.test.ts`, `session.test.ts`; then a run that stops and starts a real Redis
- Standards: `.claude/rules/features.md`, `docs/standards.md`

### 3. The error limit

- Files: `apps/web/src/lib/browser-errors.server.ts`. It counts in the process first, so a flood reaches neither Redis nor the log
- Test, failing first: `browser-errors.server.test.ts`

### 4. End to end, CI and guides

- Files: `compose.yaml`, `apps/web/scripts/keycloak-realm-once.json`, `apps/web/playwright.config.ts`, `apps/web/e2e/redis.spec.ts`, `.github/workflows/ci.yml`, `docs/`, `docs/sdlc/debt.md`, the `verify-web` feature map
- Test: `E2E_REDIS=1 pnpm test:e2e`, and the main suite with `E2E_KEYCLOAK=1`

## Risks

- The Redis client may not reconnect after an outage or a frozen connection. Checked by the run in task 2.
- A page error in request middleware is not drawn by the router. So `load()` never throws for an outage.

## Review focus

- Who holds the lock after a pause longer than 30 s.
- Sign-out while a refresh runs, and sign-in over an old session.
