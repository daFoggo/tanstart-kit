# Operations

## Content Security Policy

`securityMiddleware` in `src/lib/middleware.ts` sends the policy with every page. The browser then runs only our own files and the inline scripts and styles that carry the nonce of this request. TanStack adds the nonce to what it renders.

- **Something from another host** (a script, an image, a font, an API that the browser calls): add the host to the matching directive in `securityMiddleware`. Without it the browser blocks the request and says so in its console.
- **An inline style on the server:** `style={{ … }}` in server-rendered HTML is blocked. Use a class. A style that React sets in the browser works.
- **A form that ends on another host:** `form-action 'self'` blocks it. Use a link, as the Keycloak sign-in does.

HTML must not be cached and served again, because its nonce is valid once. In `pnpm dev`, inline styles are allowed, so that Vite can style its error overlay. Test a new style against the production build.

The headers that never change are in `routeRules` in `apps/web/vite.config.ts`. They also cover static files.

## Error log

Each error in a server function, a loader or a server route is one JSON line on stderr:

```json
{
  "time": "…",
  "kind": "function",
  "method": "GET",
  "path": "/account",
  "name": "ApiError",
  "message": "…",
  "stack": "…",
  "cause": "…"
}
```

Redirects, not-found results, rejected input and visitors who leave early write nothing. The line never has the query string, headers or the request body. `logError` in `src/lib/log.server.ts` also gives the error a `status`, because Start prints every error without one a second time, unfiltered. An `ApiError` below 500 shows only its status, because the backend's text can hold personal data. Keep personal data out of your own error messages for the same reason.

Watch this log, not only HTTP status codes: when the browser calls a server function that fails, Start still answers 200 and puts the error in the body.

Not covered: an error while React renders on the server, and the two lines of `packages/auth` that start with `[auth]`, for a failed token refresh or a failed sign-out at the provider.

## Health check

`GET /api/health` answers `{"ok":true}` when the server runs. It does not call the backend, so an outage there does not restart this app.

## Updates

Dependabot opens pull requests every week, with minor and patch versions together. CI fails when a production dependency has a known vulnerability (`pnpm audit --prod`).
