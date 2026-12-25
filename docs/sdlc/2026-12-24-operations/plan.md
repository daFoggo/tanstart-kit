# Security and operations: implementation plan

Spec: [spec.md](spec.md), approved by the user on 2026-12-24. Record: none. Built inline, then `sdlc:verifier` and `sdlc:reviewer`.

**Goal:** a nonce-based CSP, one log line per server error, a health check, a 403 page, roles, and weekly dependency updates.

**Architecture:** two global middlewares in `src/start.ts` do the work: a request middleware sets the CSP and logs server routes, and a function middleware logs server functions and sets 403. A small `src/server.ts` logs loaders. Roles come from the providers in `packages/auth`.

**Tech stack:** what is installed. No new dependency.

## Global constraints

- The policy, header values and log fields are the ones in the spec, word for word.
- No token, cookie, request body or query string in a log line.
- `zod/mini`, pnpm only, tests in `__tests__/`, comments only as `why:`.

## Review focus

1. An old session cookie has no `roles`: it reads as an empty list and the user stays signed in (task 1).
2. A Keycloak access token that is not a JWT: sign-in works, with no roles (task 1).
3. The backend answers 403 during client navigation, not only on a direct load: the same page shows (task 3).
4. After a 403 or an outage the user can still leave the page and sign out (task 3).
5. A redirect response, whose headers cannot be changed, still passes the CSP middleware (task 4).

## Tasks

### 1. Roles in `packages/auth`

- Files: `src/types.ts`, `src/auth.server.ts`, `src/providers/{fastapi,keycloak}.server.ts`, `src/__tests__/{auth,fastapi,keycloak}.test.ts`
- Produces: `User.roles: string[]`; `realmRoles(accessToken: string): string[]` in the Keycloak provider
- Tests first: FastAPI `user_info` with and without `roles`; `realmRoles` for a token with `realm_access.roles`, without it, and for `"opaque"`; `load()` of a session saved without `roles` returns `[]`
- e2e: the Keycloak realm gives `lan` the realm role `admin`, checked in task 3

### 2. The log line

- Files: `apps/web/src/lib/log.server.ts`, its test, `apps/web/src/server.ts`
- Produces: `logError(kind: "function" | "loader" | "route", request: Request, error: unknown): void`
- Writes with `console.error(JSON.stringify({ time, kind, method, path, name, message, stack, cause }))`
- Tests first: one line for the same error logged twice; no query string or header in the line; nothing for a redirect, a not-found, a `Response` or rejected input; the message of an `ApiError` below 500 is only its status; `cause` is present for a network failure
- Rejected input: Start throws a plain `Error` whose message is the JSON list of issues. The test gets that error from Start's own validator, so an upgrade that changes it fails the test.

### 3. 403 and `requireRole`

- Files: `apps/web/src/lib/{forbidden,session,api.server}.ts`, `src/start.ts`, `src/components/default-error.tsx`, `scripts/fake-backend.ts`, `e2e/errors.spec.ts`
- Produces: `ForbiddenError`, `forbiddenAdapter`, `requireRole(role: string)`; `api()` throws `ForbiddenError` for a backend 403
- Tests first: `api` maps 403; `requireRole` lets the role through and refuses others; e2e: `forbidden@` sees the page after sign-in and on a direct load with status 403, the link leads home; `down@` sees **Try again**

### 4. CSP and headers

- Files: `src/start.ts`, `src/lib/security.ts`, `src/router.tsx`, `vite.config.ts`, `e2e/security.spec.ts`
- Tests first (e2e): the policy matches the spec and the nonce differs between two requests; no `securitypolicyviolation` on `/`, `/login`, `/preferences`, `/account`, `/missing`; an injected inline script does not run; a page, a script file and `/api/health` carry the three static headers and HSTS
- `pnpm dev`: check violations, hot reload of a component and of CSS by script, and the error overlay

### 5. Health, updates, audit

- Files: `src/routes/api/health.ts`, `.github/dependabot.yml`, `.github/workflows/ci.yml`
- e2e first: 200, `{"ok":true}`, `no-store`, with the fake backend not called
- Dependabot: `npm`, `github-actions`, `docker-compose` (the repo has no Dockerfile), weekly, minor and patch grouped, five open at most, and a one-day cooldown to match pnpm's release-age delay
- CI: `pnpm audit --prod` after the install

### 6. Documents

- `docs/auth.md` (roles, `requireRole`, 403), `docs/data.md` (errors), `docs/standards.md` or `README.md` (CSP rules for new scripts and styles, log, health)

## Checks

`pnpm check && pnpm knip && pnpm test`, `pnpm test:e2e`, once with Keycloak. Then a production build with `requireRole` on a scratch route, and the log of each error kind.

## Changed while building

- The CSP and error middlewares are in `src/lib/middleware.ts`, not `security.ts` and `start.ts`.
- The CSP middleware leaves TanStack redirects alone. Start fills in their address later, and a copy lost it.
- `getNonce` returns nothing outside a request. Start builds a router there to resolve a redirect, and reading the nonce threw.
- A visitor who leaves early writes no log line. The first e2e run logged two `AbortError` lines for this.
- E2E runs the built Node server instead of `vp preview`, which serves static files without our headers.
- In `pnpm dev`, `style-src` allows inline styles. Without that, Vite's error overlay had no style.
- The operations guide is a new file, `docs/operations.md`.
