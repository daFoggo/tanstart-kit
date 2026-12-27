# Research: sign-in routes and a shared session for two apps

Date: 2026-12-27. Each statement is marked **[doc]** (link), **[measured]** or **[opinion]**.
Repo links point at the commits listed under [Sources](#sources).

## Recommendation

1. **`apps/web` owns sign-in**: `/login`, `/auth/start`, `/auth/callback`. The dashboard has no sign-in route. [opinion]
2. **Serve both apps on one host.** The dashboard lives under `/dashboard`. `web` forwards that path to it: a CDN rewrite on Vercel, a proxy in dev and in Node.js. [measured, except on Vercel itself]
3. **Keep the `__Host-` cookie.** No cookie domain, no list of allowed return hosts. Both apps get the same `APP_URL`. [measured]
4. **Sign-out is one shared server function.** It works from either app and ends both. [measured]
5. **`REDIS_URL` is required once two apps run.** Without it, parallel requests to both apps lost the session in 10 of 10 rounds. [measured]
6. **Move the session code to `packages/auth`** so that the apps import it and copy nothing. [measured: it builds, and no secret or server library reached the browser files]

The owner's guess, the public app, is right for this repo, with one nuance. Most products below put sign-in in the _product_ app, not in the marketing site. Here `web` is both: it already has `/account` and `/projects`.

Why not subdomains: production is `tanstart-kit.vercel.app`, and `vercel.app` is a public suffix. A browser refuses a cookie for all of `vercel.app`, so two Vercel projects there cannot share a session. Subdomains also weaken the cookie, see [below](#cookies-and-hosts).

## 1. What others do

### TanStack

- Protect pages with a pathless layout route and `beforeLoad`. "Layout Route Pattern (Recommended)". [doc: [overview][ts-over]]
- "A route guard is not a data authorization boundary." Each server function needs its own middleware. [doc: [server primitives][ts-prim]]
- The docs and the installed skill `start-core/auth-server-primitives` use a `__Host-` session cookie. The reason given is that it "defeats subdomain-takeover session fixation". [doc: [server primitives][ts-prim]]
- `SameSite=Lax` does not stop a POST from a sibling subdomain, so check the origin. [doc: [server primitives][ts-prim]]
- The examples `start-basic-auth` and `start-supabase-basic` have `login.tsx` and `_authed.tsx` in the same app. `start-workos` sends guests to a hosted page and has only `api/auth/callback`. [doc: [examples][ts-ex]]
- I found no guide about several Start apps that share a session. A search of the auth, middleware and URL-rewrite guides showed only `basepath` and subdomain-to-path rewrites. [doc: [URL rewrites][ts-rw]]

This repo already follows the first three points.

### Products and auth libraries

| Who         | Where sign-in lives                                                           | How apps share it                                                                                                                  |
| ----------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Supabase    | product app: `apps/studio/routes/_auth/sign-in.tsx`; `www` only links to it   | one host: `www` rewrites `/dashboard/*` to Studio [doc: [rewrites][sb-rw]]                                                         |
| cal.com     | product app: `apps/web/.../auth/login`                                        | optional `NEXTAUTH_COOKIE_DOMAIN`; return address checked against three known origins [doc: [cookies][cal-ck], [redirect][cal-re]] |
| dub         | product app: `app.dub.co/(auth-marketing)/login`                              | cookie `__Secure-…` with `Domain=.dub.co` [doc: [options.ts][dub]]                                                                 |
| midday      | product app: `apps/dashboard/.../login`; the website links to `app.midday.ai` | not needed [doc: [header][mid]]                                                                                                    |
| Clerk       | hosted, or on the "primary" domain; satellites send users there               | shared across subdomains; satellites need a paid plan in production [doc: [satellites][clerk]]                                     |
| WorkOS      | hosted page; the app has only the callback                                    | optional `WORKOS_COOKIE_DOMAIN` [doc: [README][workos]]                                                                            |
| Better Auth | in your app                                                                   | `crossSubDomainCookies`: "Only enable … if it's necessary" [doc: [cookies][ba]]                                                    |
| Auth.js     | in your app                                                                   | a proxy URL lets previews use the stable callback [doc: [deployment][authjs]]                                                      |
| Vercel      | its own dashboard is closed source, not checked                               | its microfrontends docs do not mention sign-in or cookies                                                                          |

**Supabase Studio is the closest match.** It runs on TanStack Start, sets Vite's `base` and the router `basepath` to `/dashboard`, and sits behind a rewrite of the public site. [doc: [vite.config.ts][sb-vite]] Nobody in this list runs a separate app only for sign-in. The hosted pages of Clerk and WorkOS are the nearest thing.

## 2. The options

|                                 | Sign-in in `web`             | Sign-in in the dashboard                            | A separate auth app                      |
| ------------------------------- | ---------------------------- | --------------------------------------------------- | ---------------------------------------- |
| Work                            | none, it exists              | move three routes, the form, the text and the tests | a third app, deployment and environment  |
| Pages of `web` that need a user | stay in one app              | depend on the dashboard being up                    | depend on a third app                    |
| Keycloak redirect URI           | unchanged                    | changes                                             | changes                                  |
| Good when                       | `web` has user pages, as now | `web` becomes a static marketing site               | many products or teams, or other domains |

All three share a session in the same way. The host layout matters more than the app that owns the page. [opinion]

### Cookies and hosts

|                         | One host, `/dashboard` (recommended)     | Subdomains                                      |
| ----------------------- | ---------------------------------------- | ----------------------------------------------- |
| Cookie                  | `__Host-`, no `Domain`                   | `__Secure-` with `Domain=example.com`           |
| Who receives it         | this host only                           | every subdomain, also a blog or a forgotten one |
| Who can set it          | this host only                           | every subdomain                                 |
| Works on `*.vercel.app` | yes                                      | no                                              |
| Return address          | a path; today's `safeReturnTo` is enough | needs a list of exact origins                   |
| CSRF check              | same origin                              | same site: Start's check must stay on           |
| XSS in one app          | reaches the other app: same origin       | reaches less, but the session is shared anyway  |
| Releases                | separate projects, one rewrite           | separate projects, no rewrite                   |

- `__Host-` cookies "must not have a Domain attribute", and a Domain "cannot be a public suffix". [doc: [MDN][mdn]] `vercel.app` is on the list. [doc: [PSL, line 16974][psl]]
- **Neighbours read it.** With `Domain=localtest.me`, `evil.localtest.me` received `__Secure-session`. [measured]
- **Neighbours replace it.** That host overwrote the cookie with an attacker's own valid one. The dashboard then showed the victim the user `attacker`. Encryption does not help, because the cookie is genuine. [measured]
- The same host could not set a `__Host-` cookie with a Domain. The browser dropped it. [measured]

### Other points

- **CSRF.** With `Sec-Fetch-Site: same-site` or `cross-site`, a server function answered 403. [measured, header set by hand] Older browsers do not send that header. Start then compares `Origin` with the request URL, which is the wrong host behind a proxy: a genuine request through `web` got 403. **Set `origin: env.APP_URL` in `createCsrfMiddleware` in the dashboard.** The option is [doc: [middleware][ts-mw]]; the 403 is [measured]; the fix itself was not run.
- **Refresh.** Both apps must use the same provider settings, because either one may refresh the token. That includes the same Keycloak client and secret. [opinion, follows from the code]
- **Keycloak.** Only `web`'s `/auth/callback` is registered. The dashboard needs no redirect URI. [measured]
- **Vercel.** Nitro turns the proxy rule into a CDN route. The build of `web` wrote `"dest":"https://dashboard-project.example/dashboard/$1"` before the filesystem step, and the dashboard's files landed in `static/dashboard/assets`. [measured]
- **Rewrite caching.** Vercel caches external rewrites by the upstream `Cache-Control`, by default for projects created since 2026-04-06. [doc: [rewrites][v-rw]] Our session responses send `private, no-store`. The dashboard's redirect for a guest sent no `Cache-Control` in the experiment, so add it there. [measured]
- **Vercel Microfrontends** would do the same routing and match previews by branch. Hobby and Pro include two projects; more cost $250 per project a month on Pro. [doc: [microfrontends][v-mf]] TanStack Start is not named there, and the Vite plugin is under `experimental`. Skip it for now. [opinion]
- **Previews.** `VERCEL_RELATED_PROJECTS` gives a deployment the URLs of its related projects, for up to three in one repository. [doc: [monorepos][v-mono]] `web` could read it at build time to pick the matching dashboard preview. Not tested. Keycloak sign-in on previews stays limited as the README says.

## 3. The experiment

I built a real second Start app in the worktree with `base: "/dashboard"`, and moved the session code into `packages/auth`. It ran as production builds with a separate Redis and a separate Keycloak. Chromium drove it through Playwright. The code was removed afterwards. The base was the uncommitted code of the main checkout.

The HTTPS cases used a small TLS proxy with a self-signed certificate. In case 2 it split by path, as Vercel's edge would. `*.localtest.me` resolved to 127.0.0.1.

| #   | Setup                                                                       | Result [measured]                                                         |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | `localhost:3100` and `localhost:3101`, Redis                                | shared; all checks below pass                                             |
| 2   | `https://web.localtest.me`, path `/dashboard`, Redis                        | shared with `__Host-session`; all checks below pass                       |
| 3   | `https://web.` and `https://app.localtest.me`, `Domain=localtest.me`, Redis | shared with `__Secure-session`; all checks below pass                     |
| 4   | the same two hosts, `__Host-` cookie                                        | **not shared**: after sign-in the user is back on `/login`                |
| 5   | two localhost ports, **no Redis**, refresh tokens that work once            | **10 of 10** parallel rounds lost a session; one request at a time worked |
| 6   | `one.vercel.app` sets a cookie with `Domain=vercel.app`                     | rejected; `two.vercel.app` received nothing                               |

Checks in cases 1 to 3:

```text
guest opens /dashboard/session     -> /login on web, with the return address
signs in                           -> back on /dashboard/session, /account answers 200
10 rounds of 6 parallel requests, 3 to each app, each needing a refresh -> 10 of 10 all 200
sign out on the dashboard          -> web and dashboard both redirect to /login
the old cookie, copied             -> refused
sign out on web                    -> dashboard redirects to /login
user without the role on /admin    -> "Error 403"; user "admin" sees the page
```

Case 2 also ran Keycloak with single-use refresh tokens, from `/vi/login` back to `/dashboard/session`, with 10 of 10 parallel rounds good.

Return addresses, tried in case 3 with an exact list of origins: `https://evil.test/`, `//evil.test`, `/\evil.test`, `https://app.localtest.me:3444@evil.test/`, `https://app.localtest.me.evil.test/` and `javascript:alert(1)` all ended on `/` of `web`. The listed dashboard address worked. [measured]

### What localhost hides

- **Cookies ignore ports.** RFC 6265 says "Cookies do not provide isolation by port". [doc: [section 8.5][rfc]] Case 1 passes while the same setup on two hosts, case 4, fails. Two ports prove nothing about production.
- **No prefix and no `Secure`** on `http://localhost`, so the rules of `__Host-` are not tested.
- **One host has its own trap.** The first run of case 1 failed. The Redis key prefix uses the host of `APP_URL`, and the apps had different ones. With one shared `APP_URL` this cannot happen.

### Dev servers

`vp dev` on both apps, opened only through `web`: sign-in and the way back worked. Hot reload of the dashboard did not connect until `server.hmr.clientPort` was set to the dashboard's own port. [measured]

## 4. What to build

### Routes

| Route                                     | App       | Proves                                                  |
| ----------------------------------------- | --------- | ------------------------------------------------------- |
| `/login`, `/auth/start`, `/auth/callback` | web       | they stay as they are                                   |
| `/dashboard`                              | dashboard | public page; shows guest or name; button to web         |
| `/dashboard/session`                      | dashboard | signed in: user, provider and roles, never a token      |
| `/dashboard/role`                         | dashboard | `requireRole("admin")`; others get 403                  |
| `/dashboard/permission`                   | dashboard | signed in, but the _backend_ answers 403                |
| `/dashboard/refused`                      | dashboard | the backend answers 401: session ends, back to `/login` |

The fake backend already has users for the last two: `forbidden@` and `blocked@`. `User` has roles only, so "permission" here means the answer of the backend. Do not add a permission list for the example. [opinion]

### Sending a guest to sign-in

In the dashboard's `_authed.tsx`:

```ts
const search = new URLSearchParams({ redirect: location.publicHref })
throw redirect({ href: `${appUrl}/login?${search}` })
```

- `publicHref` already contains `/dashboard`. [measured] `safeReturnTo` accepts it unchanged, and an outside address still becomes `/`.
- Use the full `APP_URL`. Someone who opens the dashboard's own `*.vercel.app` address then ends on the real host.
- **`web` must not add a language to `/dashboard`.** `login.tsx` passes the address through `localizeHref`, and `/vi/dashboard/session` is a 404. [measured] Leave paths under `/dashboard` alone there.
- Links between the apps are plain `<a>` tags, because they load another app. "Back to the web app" is `<a href="/">`. It rendered without the `/dashboard` prefix. [measured]

### Shared code

| Move to `packages/auth`                                            | Note                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `session.ts`: `sessionMiddleware`, `requireSession`, `requireRole` | redirect with `href` to `${APP_URL}/login`, not `to: "/login"`, because the dashboard has no such route |
| `functions.ts`: `getCurrentUser`, `signOut`                        | `createServerFn` works from a workspace package                                                         |
| the `auth` instance, its providers, Redis and their variables      | one place, so the two apps cannot differ                                                                |
| `ApiError` and its adapter                                         | the middleware throws it                                                                                |

- **Import the instance directly.** I did not try a factory such as `createGuards(auth)`. It would name `auth` outside `.server()`, so I expect it to pull server code towards the browser. [opinion]
- **Share the part of `web/src/server.ts` that sets the status too.** Without it the refused page showed "403" but was sent with status 500. [measured]
- `api.server.ts` and the log move as well once the dashboard calls the backend.
- `cookieName` stays `web` and the Redis prefix stays the same, so nobody is signed out by the change. [opinion]
- `docs/auth.md` says "Give each app its own `cookieName`". That line must go.
- The lint rules in the root `vite.config.ts` name `apps/web/src`. Extend them to `apps/*/src`, or the dashboard is not checked.

### Variables and ports

| Variable                                                        | web                                                   | dashboard           |
| --------------------------------------------------------------- | ----------------------------------------------------- | ------------------- |
| `APP_URL`                                                       | public origin                                         | **the same value**  |
| `SESSION_SECRET`, `REDIS_URL`, `FASTAPI_AUTH_URL`, `KEYCLOAK_*` | set                                                   | **the same values** |
| `API_BASE_URL`                                                  | set                                                   | the same            |
| `DASHBOARD_ORIGIN`                                              | where to forward `/dashboard`; read at **build** time | not needed          |

Dev ports: `web` 3000, dashboard 3001, fake backend 4100 as today. Open `http://localhost:3000/dashboard`. Port 3001 is only the target of the proxy.

In `web`: `routeRules` with `"/dashboard"` and `"/dashboard/**"` as `{ proxy: … }`. The exact targets matter, see [Second trial](#second-trial), which also replaces `clientPort`. In the dashboard: `base: "/dashboard"`, router `basepath: "/dashboard"`, and `server.hmr.clientPort: 3001`.

The dashboard should refuse to start on HTTPS without `REDIS_URL`. [opinion]

### If the product later needs subdomains

It needs its own domain. Add a `COOKIE_DOMAIN` variable (`__Secure-` prefix), a list of exact return origins, and a Redis prefix that both apps share. Case 3 shows that this works. Host nothing untrusted under that domain. Do not build it now. [opinion]

## Owner's steps

1. Create a Redis for production and set `REDIS_URL` **before** the dashboard is released.
2. Create a second Vercel project with Root Directory `apps/dashboard` and the shared variables.
3. Set `DASHBOARD_ORIGIN` in the `web` project, then deploy the dashboard before `web`.

## Not checked

- **Nothing ran on Vercel.** The rewrite was checked only in the build output. Open questions: whether Deployment Protection on the dashboard blocks the rewrite on previews, and whether `VERCEL_RELATED_PROJECTS` is there at build time.
- Only Chromium. Safari and Firefox were not tried.
- Case 5 used the fake backend, where a refresh token works once. Keycloak with reuse 5 was not tried without Redis.
- A real cross-subdomain `fetch` hides its status from the page, so the 403 for siblings comes from requests with the header set by hand.
- Whether sign-out also ends the single sign-on session in Keycloak. Today's code revokes the refresh token only.
- WorkOS and Keycloak doc sites could not be read in full. WorkOS facts come from its repo.

## Second trial

Date: 2026-12-27. The dashboard was rebuilt from web's code, with the guards in `packages/auth`, production builds, Redis, Keycloak and Chromium. All results are **[measured]** unless marked. The experiment is removed.

**Correction.** The two proxy rules in section 4 of the first trial were wrong. `/dashboard/` redirected to itself without end, because Nitro drops the last slash. `"/dashboard/**"` alone loops too. This works for `/dashboard`, `/dashboard/` and `/dashboard/vi`; the Vercel build writes the same targets:

```ts
"/dashboard": { proxy: `${origin}/dashboard/` }, // the last slash matters
"/dashboard/**": { proxy: `${origin}/dashboard/**` },
```

### 1. Language: works with two patterns, not with one

With only the `/dashboard` patterns, `/dashboard/vi/session` is a 404. The router removes `basepath` before it calls `rewrite`, so Paraglide sees `/vi/session`. Give **both apps** the same `urlPatterns`, and leave the router's `rewrite` as it is on web:

```js
const at = ":protocol://:domain(.*)::port?"
const under = (base) => ({
  pattern: `${at}${base}/:path(.*)?`,
  localized: [
    ["vi", `${at}${base}/vi/:path(.*)?`],
    ["en", `${at}${base}/:path(.*)?`],
  ],
})
urlPatterns: [under("/dashboard"), under("")]
```

- Page load, links, `<html lang>`, a server function and assets work under `/dashboard/vi`, with no browser error. `localizeHref("/login")` gives `/vi/login` in the dashboard, and web's `login` and `signInFailed` keep `/dashboard/vi/session`. **Neither needs a special case.**
- **The language switch must use `location.publicHref`** instead of `pathname + searchStr`. Otherwise it leaves the dashboard. The change also works on web.
- Keep the `at` prefix. The browser runs used patterns without it; there, `//` on web throws `Invalid URL` and 4 unit tests fail. With it, web's 110 unit tests pass, and 17 of 20 addresses compared give the same result. The other three start with or contain `//` and are now right.

### 2. `/dashboard/login`: works

```ts
beforeLoad: ({ search }) => {
  // search.redirect went through safeReturnTo
  const asked = search.redirect ?? "/dashboard/login"
  const back = /^\/dashboard(\/vi)?\/login(?=[?#]|$)/.test(asked)
    ? localizeHref("/dashboard")
    : asked
  const path = localizeHref(`/login?${new URLSearchParams({ redirect: back })}`)
  throw redirect({
    href: new URL(path, getUrlOrigin()).href,
    reloadDocument: true,
    headers: { "Cache-Control": "private, no-store" },
  })
}
```

- A guest reaches `/login` or `/vi/login` on a page load and through a link, and returns to `/dashboard/vi/session`. A wrong password and a refusal by Keycloak keep the language and the address.
- A session that ends (`blocked@`) in a loader, on a page load or through `useServerFn` goes to web's login and then to `/dashboard/vi/`. The guard sends no return address. **A server function called directly in a click handler does not follow the redirect**: the page stays and an error is thrown. Use `useServerFn` there.
- No automatic loop: web's login never redirects by itself. An address nested in itself needed 3 sign-ins, and 1 with the check above. Outside addresses became `/`.
- `createCsrfMiddleware({ origin: (value) => value === getUrlOrigin() })` works through web without `Sec-Fetch-Site`: web's origin passes, others get 403.

### 3. Hot reload: needs no change to the policy

- `clientPort` alone is blocked by `default-src 'self'`. The smallest policy that works is `connect-src 'self' ws://localhost:3001`, in the dashboard only, in development only.
- **Better: leave out `clientPort` and the policy change.** In web's `vite.config.ts`, for development: `server: { proxy: { "/dashboard": { target: origin, ws: true } } }`. The socket then uses web's port, and the page updated without a reload.
- Not checked: Vercel, other browsers, web's e2e suite with the new patterns.

## Sources

Commits: TanStack/router `f440836dd` (2026-12-26), supabase `98246072d` (2026-12-25), cal.com `f54cedca2` (2026-12-25), dub `583cebf4b` (2026-12-26), midday `51587319f` (2026-06-13), better-auth `7c1e9f9e6` (2026-12-23), authkit-tanstack-start `a695662f6` (2026-12-18), publicsuffix/list `fb7b2f6c1` (2026-12-23). Installed: react-start 1.170.3, nitro 3.0.261221-rc.

[ts-over]: https://github.com/TanStack/router/blob/f440836dd1b2a7e142c5458235070a7a371e05dc/docs/start/framework/react/guide/authentication-overview.md
[ts-prim]: https://github.com/TanStack/router/blob/f440836dd1b2a7e142c5458235070a7a371e05dc/docs/start/framework/react/guide/authentication-server-primitives.md
[ts-mw]: https://github.com/TanStack/router/blob/f440836dd1b2a7e142c5458235070a7a371e05dc/docs/start/framework/react/guide/middleware.md
[ts-rw]: https://github.com/TanStack/router/blob/f440836dd1b2a7e142c5458235070a7a371e05dc/docs/router/guide/url-rewrites.md
[ts-ex]: https://github.com/TanStack/router/tree/f440836dd1b2a7e142c5458235070a7a371e05dc/examples/react
[sb-rw]: https://github.com/supabase/supabase/blob/98246072d25f51d0f61ce7e229fab00fab4fb0c0/apps/www/lib/rewrites.js
[sb-vite]: https://github.com/supabase/supabase/blob/98246072d25f51d0f61ce7e229fab00fab4fb0c0/apps/studio/vite.config.ts
[cal-ck]: https://github.com/calcom/cal.com/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/packages/lib/default-cookies.ts
[cal-re]: https://github.com/calcom/cal.com/blob/f54cedca20f59de526c432f06d26e26ecd71b9ee/packages/lib/getSafeRedirectUrl.ts
[dub]: https://github.com/dubinc/dub/blob/583cebf4b435774dbf3bcd74c8eecf489a479820/apps/web/lib/auth/options.ts
[mid]: https://github.com/midday-ai/midday/blob/51587319f26a0ffaa9dfccab1920373cb65689b7/apps/website/src/components/header.tsx
[ba]: https://github.com/better-auth/better-auth/blob/7c1e9f9e669d0637004d2711d5866a10ab3d9916/docs/content/docs/concepts/cookies.mdx
[workos]: https://github.com/workos/authkit-tanstack-start/blob/a695662f6da1cb21a020a727f4bda7b902a6f8c7/README.md
[psl]: https://github.com/publicsuffix/list/blob/fb7b2f6c14cfb03225337305b59adbc9a0fadc1e/public_suffix_list.dat
[clerk]: https://clerk.com/docs/guides/dashboard/dns-domains/satellite-domains
[authjs]: https://authjs.dev/getting-started/deployment
[mdn]: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
[rfc]: https://www.rfc-editor.org/rfc/rfc6265#section-8.5
[v-rw]: https://vercel.com/docs/rewrites
[v-mf]: https://vercel.com/docs/microfrontends
[v-mono]: https://vercel.com/docs/monorepos
