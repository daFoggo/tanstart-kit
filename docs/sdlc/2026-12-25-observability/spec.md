# Trace every error, and ship

Status: approved 2026-12-25. The owner delegated the decisions ("check everything, settle it fully, then push to main").
Source: the infrastructure check of 2026-12-25.

## Intent

An error line in our log cannot be matched with the backend's log. Errors in the browser never reach a log. Errors while React renders, and the `[auth]` lines, are printed raw, outside the log format and its filter.

## Requirements

1. Each request gets an id made by the server. It is in the `X-Request-Id` response header, in every log line of that request, and in the `X-Request-Id` header of each call to the backend, sign-in with a password included. A value sent by the visitor is ignored. Proved by: e2e against the fake backend.
2. In production, an error that any code prints with `console.error` during a request becomes one JSON line with the same filter: render errors, failed token refresh, failed sign-out. An error is still written once. Proved by: unit tests, and a page that fails to render on a scratch copy.
3. An uncaught error, an unhandled rejection and an error caught by an error page in the browser become a log line of kind `browser`, with the page's path, without query string. An `ApiError` is left out: the server wrote it already. Proved by: e2e.
4. The address that receives them accepts only same-origin requests of at most 16 kB with the expected shape, and at most 60 a minute per server process. A page sends at most 5. Proved by: unit tests.
5. The public pages work on Vercel, and CI passes on `main`. Proved by: the live site.
6. `main` cannot be force-pushed or deleted, and a pull request needs a green CI. The owner can still push directly. Dependabot reports and fixes known vulnerabilities. Proved by: reading the settings back.

## Design

- `AsyncLocalStorage` in `lib/log.server.ts` holds the id and the request. `server.ts` opens it around each request, as Paraglide does for the language.
- `logConsole()` in the same file wraps `console.error`. It changes only calls that contain an `Error`.
- `src/client.tsx`, Start's documented client entry, adds the listeners and posts to the server route `api/browser-errors`.
- `fastapi()` takes an optional `headers` function, since `packages/auth` does not know the app.

## Alternatives

| Alternative                         | Why not                                                             |
| ----------------------------------- | ------------------------------------------------------------------- |
| Sentry or OpenTelemetry             | a service or several packages; the JSON lines feed either one later |
| Accept the visitor's `X-Request-Id` | a visitor could mix requests up in the log                          |
| Patch the router to pass `onError`  | one more patch to maintain, and it leaves the `[auth]` lines        |

## Areas of concern

- **Abuse:** anyone can post junk to the address, as a script can fake the same-origin headers. The limits bound the cost. The lines are marked `browser`, so never trust their content.
- **Personal data:** a browser message can quote text. The same filter as on the server applies, and messages are cut at 500 characters.
- **Vercel has no backend.** `API_BASE_URL` points to a reserved name that never resolves, so sign-in answers "unavailable" until a real address is set.
- **The request id may be replaced** by a proxy in front of the backend.
