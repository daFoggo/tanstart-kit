# Spec: security and operations

Intent: [intent.md](intent.md). Status: approved 2026-12-24. Record: none
Lane: L. It touches sign-in and every response.

"Tried" below means a production build of a scratch copy on 2026-12-24.

## Requirements

**Security headers**

1. Every HTML page sends a `Content-Security-Policy` with a nonce that is new for each request: `default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'nonce-…'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'`.
2. No page of the app causes a CSP violation in the browser, in production or in `pnpm dev`.
3. An injected inline script does not run.
4. Every response, files included, sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Production also sends `Strict-Transport-Security: max-age=31536000`.

**Error log**

5. An error in a server function, a server route or a loader writes exactly one JSON line: time, kind, method, path without its query string, error name, message, stack and cause.
6. Redirects, not-found results and rejected input write nothing.
7. The line never contains request headers, cookies, bodies or the query string.

**Health**

8. `GET /api/health` answers 200 with `{"ok":true}` and `Cache-Control: no-store`. It does not call the backend.

**Permissions**

9. When the backend answers 403, the user sees a page that says they do not have access, with a link home. The status is 403 on a direct load. An outage still shows **Try again**.
10. `user.roles` holds the roles that the sign-in provider reports, and an empty list when it reports none. Sessions created before this change keep working.
11. `requireRole("admin")` on a server function refuses other users with the same 403 page. Guests still go to `/login`.

**Updates**

12. Dependabot opens weekly pull requests for npm, GitHub Actions and Docker. Minor and patch updates come grouped, with at most five open at once.

## Design

- **CSP:** a request middleware in `src/start.ts` creates the nonce and sets the header on a copy of the response, because the headers of a redirect cannot be changed. `router.tsx` passes the nonce to `createRouter({ ssr: { nonce } })`, which puts it on the scripts and styles that Start renders.
- **Other headers:** Nitro `routeRules` in `apps/web/vite.config.ts`. They also cover static files, which never reach our middleware.
- **Log:** one `logError` in `src/lib/`. Three places call it, because each sees errors that the others miss: the request middleware (server routes), a global function middleware (server functions) and a small `src/server.ts` (loaders). A `WeakSet` prevents a second line for the same error.
- **403:** a `ForbiddenError` with a serialization adapter in `createStart`, so that it is still recognized in the browser. `api()` throws it when the backend answers 403. `DefaultError` shows the 403 text for it.
- **Roles:** an optional `roles` in the FastAPI answer, `realm_access.roles` for Keycloak.
- **Health:** the server route `src/routes/api/health.ts`.

Tests come first: unit tests for the log line, the roles and `requireRole`; e2e for the CSP, the 403 page, the headers and the health check.

## Approaches considered

| Choice                    | Picked                                         | Instead of                                                  | Why                                                                                                                                              |
| ------------------------- | ---------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Script policy             | a nonce for each request                       | `'unsafe-inline'`, as in `next-foundry`                     | `'unsafe-inline'` also allows an injected script. The price: HTML cannot be cached and reused, which this app already forbids for personal pages |
| Who decides on permission | the backend, with roles here as a second check | a table of roles and permissions here, as in `next-foundry` | two tables drift apart, and only the backend knows who owns a record                                                                             |
| 403 result                | a typed error                                  | throwing a `Response`                                       | tried: a thrown `Response` breaks the page on a direct load                                                                                      |
| Loader errors             | a small `server.ts`                            | a Nitro error hook                                          | tried: the hook receives nothing, because Start handles these errors itself                                                                      |

## Areas of concern

- **Keycloak roles come from the access token.** Tried with Keycloak 26.4.7: `realm_access.roles` is only in the access token, not in the ID token or userinfo. We read it without checking its signature, because it comes straight from the token endpoint.
- **Roles are read at sign-in.** A role that is removed stays in the session until the next sign-in. The backend refuses it at once, so this affects only `requireRole` and what the page shows.
- **`strict-transport-security` cannot be undone quickly.** Browsers remember it for a year. It covers only the app's own host, and we do not add `includeSubDomains`.
- **Messages are logged as they are.** Our own errors carry no personal data, but the backend's text for a 4xx could. The log therefore writes only the status for an `ApiError` below 500.
- **Not covered by the log:** errors while React renders on the server.
- **In development,** Vite's error overlay may need a looser style policy. If so, only `pnpm dev` gets it.
- **Not tried on Vercel.** The build writes the headers into its output. The first deployment has to confirm them.

## Open questions carried forward

None.
