# Research: two apps share a sign-in on one server, without Redis

Date: 2026-12-27. Each statement is **[measured]**, **[doc]** (link), **[code]** (read in the source) or **[opinion]**.

## Recommendation

**Only web refreshes. When a token is due, the dashboard asks web, and passes on the visitor's own cookie.**

1. The dashboard sends the `Cookie` header it received to `GET /api/session` on web, over an internal address, `WEB_ORIGIN`.
2. Web's session middleware refreshes as it does for any page. Requests that arrive together, or up to 10 seconds later, share one refresh in web's memory. That code exists today.
3. The dashboard copies web's `Set-Cookie` to its own answer and goes on with that session.

It kept the session in **every one of 100 rounds**, where the code of today loses it in 10 of 10. It needs about 55 lines, no new service, no new secret and no stored data, and it signs nobody out. [measured]

What it does not give, and Redis does: **a copied cookie does not die at sign-out** when the backend has no sign-out of its own. Web alone has this limit today. The owner has to accept it, see requirement 3.

On Vercel it is not enough. There the dashboard needs `REDIS_URL`.

## The options

| Option                                       | Parallel rounds kept [measured]                                                                  | Copied cookie after sign-out | Cost                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------- | --------------------------------------------------------------- |
| Today's code, two processes                  | 0 of 10 fake backend, 0 of 10 Keycloak                                                           | as web alone                 | none                                                            |
| **The dashboard asks web**                   | **50 of 50 fake backend, 40 of 40 Keycloak, 10 of 10 https**                                     | as web alone                 | about 55 lines, one variable                                    |
| A reuse window in our own backend            | 10 of 10, with 30 s added to the fake backend                                                    | as web alone                 | no code here, but every backend must have it                    |
| Keycloak, _Refresh Token Max Reuse_ 1, 5, 20 | 89 of 90, 90 of 90, 9 of 10                                                                      | not run                      | a setting; weaker theft detection; **not reliable**             |
| Keycloak, _Revoke Refresh Token_ off         | 10 of 10                                                                                         | not run                      | a setting, off by default [opinion]; a stolen token works again |
| Both apps in one process                     | 7 of 10 with Keycloak                                                                            | as web alone                 | web's scripts answer 404; needs a patch of Nitro's output       |
| A SQLite file behind `SessionStore`          | 10 of 10 fake backend, 10 of 10 Keycloak                                                         | refused                      | about 40 lines, a shared volume; signs everyone out once        |
| Redis from `compose.yaml`                    | 10 of 10 ([earlier trial](../2026-12-27-apps-and-errors/research-auth-apps.md#3-the-experiment)) | refused                      | no code; a service to run; signs everyone out once              |

- **Backend window.** A backend that answers the same new tokens to a repeated token for some seconds solves this for every client. Auth0 has it as "leeway": the same token may be used "within the time period to account for potential network concurrency issues" ([doc][auth0]). Whether our real FastAPI has one is unknown: only the fake is in this repo. Ask before relying on it.
- **Keycloak counts, it has no window.** `validateTokenReuse` in 26.4.7 refuses above the count, and _before that_ refuses any token issued before the last refresh once a newer one was used: "Stale token". ([code][kc]) The count does not switch that off, and Keycloak logged it twice in the runs that lost two rounds. [measured] So **`docs/auth.md` is wrong** where it says _Max Reuse_ 5 prevents the loss: it makes it rare.
- **One process.** Two Nitro builds overwrite each other's `globalThis.__nitro_main__`, so web looks for its files in the dashboard's folder. [measured, code] Each build also has its own copy of the refresh memory, so rounds are still lost. In development the apps are two processes anyway.
- **SQLite** is the next step if a copied cookie must die at sign-out and Redis is still unwanted. `node:sqlite` needs no flag since 22.13, but is "still experimental" ([doc][sqlite]).
- **Web refreshes in front of the forwarding** and hands over a fresh cookie: not run. It replaces two `routeRules` lines with our own proxy, and a CDN rewrite skips it. [opinion]
- **Say that the dashboard needs Redis** stays the right answer for several servers, and `REDIS_URL` still wins when it is set. For one server it adds a service that the owner does not want.

## Changes to the spec

**Requirement 3**, replace with:

> Signing out in either app removes the cookie of both. With `REDIS_URL` a copied cookie is refused at once. Without it, a copied cookie works as on web alone: until the provider refuses its token. Proved by: e2e in both directions without Redis; the copied cookie with `E2E_REDIS=1`.

**Requirement 4**, replace with:

> Ten rounds of parallel requests to both apps, each needing a refresh, keep the session, on one server without Redis and with `REDIS_URL`, also with a Keycloak that takes each refresh token once. Proved by: e2e without Redis, and with `E2E_REDIS=1`.

**Requirement 8**, replace with:

> The dashboard refuses to work without `WEB_ORIGIN` or `REDIS_URL`, also on localhost. On Vercel it needs `REDIS_URL`, and so does a web that was built with a dashboard. Web on one server keeps Redis optional. Proved by: unit tests.

"Refuses to start" is not what happens, today either: the process listens, and every request answers 500 with the reason in the log, `/api/health` too. [measured]

**Requirement 10**, replace with:

> The change signs nobody out: the cookie keeps its name and its content. Turning on `REDIS_URL` later does, once. Proved by: e2e that signs in on the build before it and loads the build after it, without Redis.

Measured once: a cookie from the old build opened `/account` and `/dashboard/session` on the new one.

Also change:

- **Design**, "One host": `REDIS_URL` is no longer required in both apps, but must be the same in both.
- **"Safe because"**: point to this page.
- **"Areas of concern"**: a Redis is an owner's step only for Vercel.
- **The plan**, stage 4 step 1: the check of requirement 8.
- **Guides**: `docs/apps.md` and `docs/auth.md` (the table, and the sentence on _Max Reuse_ 5).

## The code

| File                                                      | Lines                          |
| --------------------------------------------------------- | ------------------------------ |
| `packages/auth/src/auth.server.ts`                        | +45 −4                         |
| `packages/auth/src/env.server.ts`, `instance.server.ts`   | +1 each                        |
| `apps/web/src/routes/api/session.ts`                      | 5, new; the route tree follows |
| `apps/dashboard/src/env.server.ts`                        | +3 −2                          |
| Tests: `web-refresh.server.test.ts`, `env.server.test.ts` | 118 new, +15 −8                |

It is written against the uncommitted tree of the dashboard task. Lint and types pass on these files, 74 unit tests of `packages/auth` and 16 of the dashboard pass. [measured] Not in the table: web's own check for Vercel in requirement 8, `WEB_ORIGIN` in `.env.example` and in `playwright.config.ts`, and the e2e tests.

```diff
@@ -1,6 +1,8 @@
 import {
+  appendResponseHeader,
   getCookie,
   getRequest,
+  getRequestHeader,
   setCookie,
   setResponseHeader,
 } from "@tanstack/react-start/server"
@@ -24,6 +26,7 @@ type Options = {
   appUrl: string
   providers: Record<string, Provider>
   store?: SessionStore | undefined
+  webOrigin?: string | undefined
 }

 export type Session = {
@@ -40,19 +43,44 @@ type FlowCookie = Partial<{

 const REFRESH_MARGIN = 60_000
 const FLOW_TTL = 10 * 60
+const REFRESH_PATH = "/api/session"
+const WEB_TIMEOUT = 25_000

 const written = new WeakMap<Request, Map<string, string>>()
+function remember(name: string, value: string) {
+  const request = getRequest()
+  const values = written.get(request) ?? new Map<string, string>()
+  written.set(request, values.set(name, value))
+}
 const cookies = {
   read: (name: string) =>
     written.get(getRequest())?.get(name) ?? getCookie(name),
   write(name: string, value: string, options: Parameters<typeof setCookie>[2]) {
-    const request = getRequest()
-    const values = written.get(request) ?? new Map<string, string>()
-    written.set(request, values.set(name, value))
+    remember(name, value)
     setCookie(name, value, options)
   },
 }

+async function refreshOnWeb(webOrigin: string, cookieName: string) {
+  const response = await fetch(new URL(REFRESH_PATH, webOrigin), {
+    headers: { Cookie: getRequestHeader("cookie") ?? "" },
+    redirect: "error",
+    signal: AbortSignal.timeout(WEB_TIMEOUT),
+  })
+  let isChanged = false
+  for (const line of response.headers.getSetCookie()) {
+    const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? []
+    if (name === cookieName || name.startsWith(`${cookieName}.`)) {
+      isChanged = true
+      remember(name, decodeURIComponent(value))
+      appendResponseHeader("Set-Cookie", line)
+    }
+  }
+  if (!isChanged) {
+    throw new Error(`Web did not refresh the session: ${response.status}`)
+  }
+}
+
 export function createAuth(options: Options) {
   const secure = options.appUrl.startsWith("https:")
   const cookieName = (secure ? "__Host-" : "") + options.cookieName
@@ -67,9 +95,22 @@ export function createAuth(options: Options) {
     })
   }
   const openSession = () => openCookie<SessionCookie>(cookieName, SESSION_TTL)
+  const inCookie = cookieSessions(openSession)
+  const throughWeb = (webOrigin: string): typeof inCookie => ({
+    ...inCookie,
+    async refresh(provider, seen) {
+      const isWebItself = new URL(getRequest().url).pathname === REFRESH_PATH
+      if (isWebItself) return inCookie.refresh(provider, seen)
+      await refreshOnWeb(webOrigin, cookieName)
+      return inCookie.read()
+    },
+  })
+  const withoutStore = options.webOrigin
+    ? throughWeb(options.webOrigin)
+    : inCookie
   const sessions = options.store
     ? storedSessions(openSession, options.store, options.secret)
-    : cookieSessions(openSession)
+    : withoutStore
   const openFlow = () => openCookie<FlowCookie>(`${cookieName}-flow`, FLOW_TTL)

   function find(id: string | undefined): Provider | undefined {
```

```ts
// packages/auth/src/env.server.ts
WEB_ORIGIN: z.optional(httpUrl),

// packages/auth/src/instance.server.ts, in createAuth({ … })
webOrigin: env.WEB_ORIGIN,

// apps/dashboard/src/env.server.ts
if (!env.REDIS_URL && (!auth.WEB_ORIGIN || process.env.VERCEL)) {
  throw new Error("Set WEB_ORIGIN on one server, or REDIS_URL on several")
}

// apps/web/src/routes/api/session.ts
export const Route = createFileRoute("/api/session")({
  server: { handlers: { GET: () => new Response(null, { status: 204 }) } },
})
```

The unit tests cover: the new session is used and sent on, and a foreign cookie is not; a session that web ended is over; the session stays when web is down or answers without one; web never asks itself.

- **`WEB_ORIGIN`** is set for the dashboard only: `http://localhost:3000` in development, `http://web:3000` between containers. If web gets it by mistake, web asks itself once and answers. That path check prevents an endless loop.
- **Run one web process.** Two of them, or a cluster, lose the session again: 0 of 10 kept with a second web. [measured]

## Who could abuse it

| Who                                         | What stops them                                                                                                                           |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Anyone who calls `/api/session`             | It has no body and does nothing that a visit to any page of web does not do. Without a valid cookie it answers 204 and sets nothing.      |
| Another site that makes a browser call it   | `SameSite=Lax` keeps the cookie away from such requests. A link only refreshes the visitor's own session.                                 |
| Someone with a stolen cookie                | Nothing new: the same cookie works on every page of web today.                                                                            |
| Someone who listens on the internal network | The cookie is encrypted but can be replayed. Use loopback, a private container network or https, and do not publish the dashboard's port. |
| A wrong or hostile `WEB_ORIGIN`             | Only the operator sets it. A redirect is refused, so the cookie does not travel on. Only cookies with the session's name are copied.      |

No token appears in an address, a body or a log. The harness searched the pages it loaded for tokens and found none. [measured] The table is [opinion], from the code.

## The other cases

All [measured] on production builds, with tokens that need a refresh at each request.

| Case                                                             | Result                                                                                                                                 |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| One app wrote a new cookie, the other gets the old one           | At once: 200 on both. After 11 s: to `/login`                                                                                          |
| The same after 11 s, with Keycloak                               | The **current** cookie is refused too: Keycloak ends the session when a used token returns. The same on web alone, without a dashboard |
| Sign-out on web, or on the dashboard                             | No session cookie is left                                                                                                              |
| Copied cookie, Keycloak                                          | At once: refused on `/account`, but `/dashboard/session` still shows the user, because it asks no backend. After 11 s: refused         |
| Copied cookie, fake backend, token nearly expired                | At once: 200 on both. After 11 s: refused, because sign-out used its refresh token                                                     |
| Copied cookie, fake backend, 30 minutes left                     | **Still 200 after 11 s, on both apps.** Our FastAPI provider has no sign-out call                                                      |
| Web is down, token still valid                                   | The dashboard answers 200 on its own port. Visitors cannot reach it, because web forwards to it                                        |
| Web is down, token expired                                       | 503, the cookie stays, and 200 again when web is back                                                                                  |
| The dashboard is down                                            | Web works, `/dashboard` answers 502, and recovers                                                                                      |
| Start order                                                      | Free. The dashboard contacts web only when a token is due                                                                              |
| Session split over several cookies (3000 bytes more per refresh) | 1 round, kept                                                                                                                          |

Without Redis, whoever keeps a copied cookie can also go on refreshing it, for as long as the backend allows. [opinion, from the code] A sign-out address in the backend would close that for both apps, with a `signOut` in `fastapi.server.ts`.

If web restarts within 10 seconds after a refresh, a late request with the old cookie signs that visitor out. [opinion, from the code]

## Vercel

Nothing ran there.

- One instance serves several requests, and more start on demand. Nothing promises that all requests reach the same one ([doc][fluid]). That is the case of two web processes above, which lost 10 of 10.
- **So a dashboard on Vercel needs `REDIS_URL`.** The check uses `VERCEL`, which exists at build and at runtime, but only while the project exposes its system variables ([doc][vercel-env]).
- Web alone on Vercel, as deployed today, has the same weakness between its own instances. `docs/auth.md` already says so. This change does not touch it.
- Until there is a Redis, leave `DASHBOARD_ORIGIN` unset on Vercel. Web then works as it does now, without a link to the dashboard.

## How it was measured

- A copy of the dashboard task's working tree, as production builds: web on 4950, forwarding to the dashboard on 4951, fake backend on 4952. Node 26.15.1 on Windows.
- **A round:** 12 requests at the same moment with one cookie, 6 to `/account` and 6 to `/dashboard/session` through web, each with a token that is due. Then one request to each app with the cookie that is left. It is kept only if all 14 answer 200.
- The fake backend takes each token once. For the backend window only, a copy of it repeated its answer for 30 s.
- Keycloak 26.4.7 with _Revoke Refresh Token_ on, _Max Reuse_ 0 and tokens of 50 s. **It was a container of its own on port 4959, not the one on 8080**: Docker was not running, and `compose.yaml` gives that Keycloak no admin user to create a realm with. It was not used or changed.
- Rounds of the pick: 2 × 20 with each provider (the second time on the final code), 10 on the development servers, 10 with an https `APP_URL`. In those last 10, the 12 answers all carried the same new token under `__Host-web`.
- The https rounds used cookies made by hand and plain http between the processes. No TLS was involved.

## Not checked

- Vercel, Docker images of the two apps, and a reverse proxy in front.
- The real backend: whether it takes a token once, has a window, or can end a session.
- Web after stage 2 of the plan, when it uses the shared `auth` instance. Only the unit test covers a web that has `WEB_ORIGIN`.
- The repo's whole `pnpm check`, `knip` and e2e suite with this change.
- A slow provider. The dashboard waits 25 s for web; if web needs longer, the visitor gets the 503 page, or signs in again if the retry comes too late.
- Keycloak's guide on these two settings did not load, so the statements come from its source and from the runs.

[auth0]: https://auth0.com/docs/secure/tokens/refresh-tokens/configure-refresh-token-rotation
[kc]: https://raw.githubusercontent.com/keycloak/keycloak/26.4.7/services/src/main/java/org/keycloak/protocol/oidc/TokenManager.java
[sqlite]: https://nodejs.org/docs/latest-v22.x/api/sqlite.html
[fluid]: https://vercel.com/docs/fluid-compute
[vercel-env]: https://vercel.com/docs/environment-variables/system-environment-variables
