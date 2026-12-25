# Spec: sign-in and backend access

Status: approved by the user on 2026-12-24. Lane L (authentication).

## Intent

The base talks to a separate backend. It must fully support two real setups, in a monorepo where each app picks what it needs:

1. **FastAPI JWT**: the backend owns the users; the app posts email and password (`anno-bot-merge`).
2. **Keycloak**: the browser signs in on Keycloak's page (`project-wattprint`).

Success: a new app gets either or both by listing providers, and a new provider never touches the core.

## Approaches

|               | Approach                                                                     | Trade-off                                                                       |
| ------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **A, chosen** | `packages/auth`: small core, one file per provider, encrypted cookie session | No infrastructure. Several instances need a provider that tolerates token reuse |
| B             | Same, with sessions in Redis                                                 | Instant revocation and a shared refresh lock. Every deployment needs Redis      |
| C             | Better Auth or Auth.js                                                       | Brings its own user model or token handling; the backend already owns both      |

A moves to B by replacing the session storage inside the core. Providers and apps stay as they are.

## Design

```text
packages/auth/src/
  types.ts                 User, Tokens, PasswordProvider, RedirectProvider, AuthRejected
  auth.server.ts           createAuth: session, refresh, sign-in, callback, sign-out
  providers/
    fastapi.server.ts      kind "password"
    keycloak.server.ts     kind "redirect", openid-client

apps/web/src/
  env.server.ts            secrets and URLs, validated at startup
  start.ts                 CSRF middleware, then the session middleware
  lib/auth.server.ts       lists this app's providers and cookie name
  lib/api.server.ts        backend client
  lib/session.ts           session middleware, and requireSession for protected server functions
  routes/auth/start.ts, routes/auth/callback.ts, routes/login.tsx, routes/_authed.tsx
  features/auth/           sign-in form, sign-out, current user
  features/account/        sample protected feature, removable
```

- **Several providers at once.** The session stores the provider's id, so one login page can show the password form, the Keycloak button, or both. A provider is on when its environment variables are set; no provider at all makes every request fail with status 500, with the reason in the log (Start loads the configuration on the first request).
- **Session.** `iron-session`, as the Start docs show: `httpOnly`, `sameSite=lax`, `secure` and the `__Host-` prefix when `APP_URL` is https (http is accepted for localhost only), one cookie name per app. It holds the provider id, access token, refresh token, expiry and user. The ID token is verified, then dropped. `chunk: true` covers larger tokens.
- **Refresh.** Only in the request middleware, before the token expires (60 s margin). Requests in one process share a refresh for 10 s. A rejected refresh ends the session; an outage keeps it.
- **Protection.** `requireSession` on every protected server function. `_authed` only steers navigation. The backend decides permissions. A backend 401 ends the session.
- **Redirect sign-in.** State, nonce and PKCE in a 10-minute encrypted cookie. A plain link to `/auth/start` begins it. The callback address comes from `APP_URL`, never from the request's `Host`. The return address must be a path on this site.
- **Backend client.** `fetch` with a 10 s timeout, zod validation, and one `ApiError` for `{detail}`, `{detail, code}` and `application/problem+json`. It lives in the app because the base URL and error shape belong to the backend.
- **Never returned to the browser:** tokens.

## Evidence

Measured on 2026-12-24 with a production build, Chromium, Keycloak 26.4.7 and a fake backend that follows the FastAPI contract.

| Case                                                                     | Result                                         |
| ------------------------------------------------------------------------ | ---------------------------------------------- |
| Both providers in one app: sign in, SSR page, sign out                   | works                                          |
| Token names or server libraries in the client bundle; tokens in the HTML | none                                           |
| 6 parallel requests with an expiring token                               | 1 refresh, all succeed                         |
| Backend down during refresh / refresh rejected / backend 401             | kept / ended / ended                           |
| Cookie size, Keycloak                                                    | about 3.0 KB; adding the ID token exceeds 4 KB |
| Keycloak `refreshTokenMaxReuse: 0`, two instances refresh together       | **the user is signed out**                     |
| Keycloak `refreshTokenMaxReuse: 5`, same case                            | works                                          |

## Areas of concern

- **Keycloak on several instances (Vercel).** `project-wattprint` sets `refreshTokenMaxReuse: 0`, which breaks here. The realm must allow a few reuses. One long-running server is safe as it is, except when a response is lost and the browser retries after 10 s.
- **FastAPI cannot revoke.** The backend has no logout endpoint, so a stolen session cookie works until its refresh token expires (7 days). Only the backend can fix this.
- **FastAPI sign-in.** The backend has no rate limit and its messages reveal whether an email exists. The app shows one generic message; the limit belongs in the backend or gateway.
- **Navigation cost.** `beforeLoad` runs on every navigation (TanStack/router#3997), so `_authed` reads the user through Query, not a server call each time.

## Tests

- Unit: provider response mapping, refresh rules, return address check, error mapping.
- E2E with the fake backend: sign in, protected page, refresh, rejection, sign out.
- E2E with Keycloak from a compose file, locally and as a CI job.

## Not included

Roles in the UI, sign-up, password reset, device flow, service tokens, OpenAPI type generation, Redis. Add each when an app needs it.

## Sources

TanStack Start docs: Authentication, Authentication Server Primitives, Middleware. Examples: `start-basic-auth`, `start-workos`. Issues: TanStack/router#3997, TanStack/router#8627. `iron-session` 9 and `openid-client` 6 documentation.
