# Sign-in and backend access: implementation plan

Spec: [spec.md](spec.md). Approved by: the user, 2026-12-24 ("Duyệt, làm đi"; the plan follows without a second gate). Record: none. Built inline, then `sdlc:verifier` and `sdlc:reviewer`. Commits wait for the user.

**Goal:** an app signs users in through a FastAPI backend, Keycloak, or both, and calls the backend from server functions.

**Architecture:** `packages/auth` holds the session core and one file per provider. `apps/web` lists its providers, loads the session in a global request middleware, and protects server functions with `requireSession`.

**Tech stack:** TanStack Start 1.170, iron-session 9, openid-client 6, zod/mini, Vitest, Playwright, Keycloak 26.4.7.

## Global constraints

- Tokens never reach the browser: not in a server function result, the HTML, or the client bundle.
- Refresh margin 60 s, shared refresh 10 s, sign-in flow cookie 10 min, backend timeout 10 s.
- `APP_URL` must be https, except on localhost.
- One generic message for every rejected sign-in.
- pnpm only; `zod/mini`; tests in `__tests__/`.

## Tasks

### 1. `packages/auth`

- Files: `packages/auth/{package.json,tsconfig.json}`, `src/{types.ts,return-to.ts,auth.server.ts}`, `src/providers/{fastapi,keycloak}.server.ts`, `src/__tests__/*.test.ts`
- Interfaces produced:
  - `types`: `User { id, name, email: string | null }`, `Tokens { accessToken, refreshToken, expiresAt }`, `PasswordProvider`, `RedirectProvider`, `Provider` (each has `name`), `AuthRejected`
  - `return-to`: `safeReturnTo(value: string): string`, a path on this site or `/`
  - `server`: `createAuth({ cookieName, secret, appUrl, providers })` with `load()`, `options()`, `signIn(id, input)`, `start(id, returnTo)`, `finish(requestUrl)`, `signOut()`, `clear()`; `Session { provider, user, accessToken: string | null }`, where `null` means an outage stopped the refresh
  - `fastapi({ url })`, `keycloak({ issuer, clientId, clientSecret })`
- Tests, failing first:
  - `return-to`: keeps `/a?b=1#c`; turns `//evil.test`, `/\evil.test`, `/.//evil.test`, `https://evil.test`, `javascript:alert(1)` and an empty string into `/`
  - `fastapi`, against a local HTTP server: maps tokens and user; 401 and 422 throw `AuthRejected`; 500 and a malformed body throw something else
  - `auth`, with cookies in a `Map`: parallel loads refresh once; a rejected refresh clears the session; an outage keeps it, with `accessToken: null` once the token has expired; sign-out revokes the token that a refresh in the same request produced; `finish` without the flow cookie is rejected; an unknown provider id, including `constructor`, is rejected
- Standards: none bind this folder

### 2. `apps/web`

- Files: create `src/{env.server.ts,start.ts}`, `src/lib/{auth.server,api.server,session}.ts`, `src/features/auth/{schemas,server,functions,queries}.ts`, `src/features/auth/components/{login-page,password-form,user-bar}.tsx`, `src/features/account/{schemas,server,functions,queries}.ts`, `src/features/account/components/account-page.tsx`, `src/routes/{login,_authed,_authed/account}.tsx`, `src/routes/auth/{start,callback}.ts`; modify `package.json`, `tsconfig.json` (now also checks `e2e/` and `scripts/`), `.env.example`, `vite.config.ts` (root)
- Interfaces: consumes task 1; produces `requireSession` (context `session` with a string `accessToken`), `api(session, path, schema, init?)`, `ApiError { status }`, `currentUserQuery`
- Lint: `lib/session.ts` gets the `functions` role; `.ts` files in `routes/` are server routes and get the `server` role
- Tests, failing first: `env.server` (partial Keycloak config, no provider, http on a public host and a short secret all fail; the example file passes), `api` (each error shape, 5xx hides the detail, network failure 503, bad JSON or schema 502)
- Standards: `.claude/rules/features.md`

### 3. End to end

- Files: create `apps/web/scripts/fake-backend.ts`, `compose.yaml`, `apps/web/e2e/keycloak/realm.json`, `apps/web/e2e/{auth,keycloak}.spec.ts`, `apps/web/e2e/load-in-parallel.ts`; modify `playwright.config.ts`, `.github/workflows/ci.yml`, `package.json` scripts
- The Keycloak spec runs when `E2E_KEYCLOAK=1`. CI sets it inside the existing `check` job, because Vercel waits for that job only.
- Tests: guest is sent to `/login` and returns to the page asked for; wrong password shows the generic message; no token in any response body; refresh under parallel requests; a backend 401 ends the session; sign-out; a cross-site POST is refused; Keycloak sign-in, refresh, sign-out

### 4. Documentation

- Files: `docs/project-structure.md`, `README.md`, `.claude/sdlc.json` (`riskyPaths`), `.claude/rules/features.md`
- Covers: turning a provider on or off, adding one, the Keycloak realm setting, the variables Vercel needs before the next push

## Risks

- Without its variables the app starts, but every request fails with status 500. Vercel has none yet, so a push before they are set breaks production.
- Import protection must cover the new package. Checked by importing it from a component and expecting the build to fail.

## Review focus

- A request that refreshes and signs out at once revokes the new token (task 1 test).
- Sign-in as a second user never shows the first user's cached data (task 3 test).
- A link such as `/login?redirect=/.//evil.test` stays on this site (task 1 test).
- An expired token during an outage gives an error, not a sign-out (task 1 test).
- Keycloak is down when the user clicks its link: the login page returns with a message (checked by hand on the build; e2e covers the same path with an unknown provider).
