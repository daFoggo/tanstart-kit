# Spec: a second app, the dashboard, that shares the sign-in of web

Status: approved by delegation on 2026-12-27: the owner told the coordinator to follow the loop and go on with its own proposals. Source: conversation, 2026-12-27. Record: none. Base: the commit that holds the [shared store](../2026-12-27-shared-store/spec.md), the new UI and the [error handling](../2026-12-27-error-handling/spec.md), built in that order. The UI rebuild of 2026-12-27 was rejected by the owner. The new UI has centred pages without a header or a footer. The dashboard starts right after part A of the error handling and does not wait for the new UI on web.
Replaced in part by [one interface over two apps](../2026-12-27-ui-and-apps/spec.md): the pages, the shell, the order of work and requirements 1, 3, 4, 5, 7, 8 and 10.
Lane: L. A new app, sign-in code that moves, the build and CI. Review budget: R1, then up to two scoped rounds.
Evidence: [names](../2026-12-27-apps-and-errors/research-naming.md), [sign-in across apps](../2026-12-27-apps-and-errors/research-auth-apps.md).

## Intent

In the owner's words: a dashboard in the monorepo that needs no shell yet, but has example routes, "maybe just a title and info", for permissions and sign-in, "to prove the mechanisms of the project", with a button back to web, centred on the page. The sign-in routes belong in the right app; the owner guesses the landing app.

The outcome: a visitor signs in once, on web, and is signed in on both apps. Signing out on either ends both. Each example page says which rule it proves and what the visitor has.

## Requirements

1. `apps/dashboard`, package `dashboard`, serves everything under `/dashboard`. Opened through web on port 3000 in development, it works with hot reload. Proved by: e2e through web's address, and a run of `pnpm dev`.
2. A guest who opens `/dashboard/session` goes to web's `/login` and comes back to that page after signing in. From `/dashboard/vi/session` it is `/vi/login`, also after a refused sign-in. No outside address is ever a target. Proved by: e2e, with the hostile addresses of the research.
3. Signing out in either app ends the session in both, and a copied cookie is refused. Proved by: e2e in both directions with `E2E_REDIS=1`.
4. Ten rounds of parallel requests to both apps, each needing a refresh, keep the session, also with a Keycloak that takes each refresh token once. Proved by: e2e with `E2E_REDIS=1`.
5. The pages below answer as listed: with this status on a page load, and with the same page after a link, where Start always answers 200. Proved by: e2e for each row.

   | Route                   | Shows                                                      | Guest       | Signed in       | Without the right                        |
   | ----------------------- | ---------------------------------------------------------- | ----------- | --------------- | ---------------------------------------- |
   | `/dashboard`            | what this app proves, links to all examples, guest or name | 200         | 200             |                                          |
   | `/dashboard/session`    | user, provider, roles                                      | to `/login` | 200             |                                          |
   | `/dashboard/role`       | needs the role `admin`                                     | to `/login` | 200 as `admin@` | 403                                      |
   | `/dashboard/permission` | the backend decides                                        | to `/login` | 200             | 403 as `forbidden@`                      |
   | `/dashboard/refused`    | the backend refuses the token                              | to `/login` | 200             | as `blocked@`: session ends, to `/login` |

6. No page or response of the dashboard holds a token. Proved by: e2e that reads every body.
7. Each page is centred, built from `packages/ui`, in English (`/dashboard/…`) and Vietnamese (`/dashboard/vi/…`), works from 320 px and by keyboard, and has a language switch and a button back to web in the same language. It follows the theme chosen on web. Web links to the dashboard. Proved by: e2e for the links, language and theme, `verify-web` for the look.
8. Over https the dashboard refuses to start without `REDIS_URL`, and so does a web that was built with a dashboard: otherwise a visitor would be sent to sign in again and again. A web built without one keeps it optional. Proved by: unit tests.
9. Lint, unit tests, knip, e2e, Docker, CI, the risky paths in `.claude/sdlc.json` and the rule card cover `apps/dashboard` and the new package as they cover web. Proved by: a lint error placed in the dashboard fails `pnpm check`, a test that no risky path of today loses its mark, and the CI file.
10. The code change signs nobody out. Turning on `REDIS_URL` in production does, once, as `docs/auth.md` says. Proved by: e2e that signs in on the build before it and loads the build after it, both with Redis.
11. An error in a dashboard page reaches the log of the dashboard, under its own limit. Proved by: e2e.

## Design

- **One host.** Web forwards with Nitro's `routeRules` proxy, which becomes a rewrite on Vercel: `/dashboard` to `<origin>/dashboard/`, with the last slash, and `/dashboard/**` to `<origin>/dashboard/**`. Without that slash, or with the second rule alone, `/dashboard/` redirects to itself without end. Both apps have the same `APP_URL`, `SESSION_SECRET`, `REDIS_URL` and provider settings, the same cookie name `web` and the same Redis prefix. `docs/auth.md` and `docs/redis.md` say today that each app takes its own name: both lines change to "apps that share a sign-in share the name".
- **`DASHBOARD_ORIGIN` is read when web is built**, by `vite.config.ts`. It decides the forwarding rule and a constant that shows the link and turns on the check of requirement 8. The `Dockerfile` gets a build argument for it.
- **The dashboard** sets Vite `base` and the router `basepath` to `/dashboard`. In development web's Vite server forwards `/dashboard` to it with `ws: true`, so hot reload uses web's port and the security policy stays as it is. Its links to web are plain `<a>`, because they load another app.
- **Language stays in the URL**, as on web, with `/dashboard/…` and `/dashboard/vi/…`. No cookie. Both apps get the same two absolute `urlPatterns` of the research, first `/dashboard`, then the root. The router's `rewrite`, web's `login` and `signInFailed` need no special case. The language switch uses `location.publicHref`, on web too, or it would leave the dashboard.
- **`/dashboard/login`** is a route without a page. It redirects to web's `/login` or `/vi/login` with the return address and `private, no-store`. So the shared guards keep `redirect({ to: "/login" })`, the router adds the language in both apps, and nothing in `packages/auth` knows about languages. A return address that is this route itself becomes the start page of the dashboard.
- **A server function called from a click handler goes through `useServerFn`.** Called directly, it does not follow the redirect to sign-in: the page stays and an error is thrown.
- **Packages have one direction**: apps, then `packages/auth`, then a new `packages/core`.
  - `core`: `ApiError` with its adapter, the log and the request id, the security, error and CSRF middleware, the backend client, the browser error report, the Redis client, reading the theme, the error pages of the error handling task, and the part of `server.ts` that sets the status. Components get their text from the app.
  - `auth`: as today, plus the `auth` instance with its providers and variables, `sessionMiddleware`, `requireSession`, `requireRole`, `getCurrentUser` and `signOut`. The apps import the instance directly, not through a factory.
- **CSRF.** Both apps give `createCsrfMiddleware` the origin of `APP_URL`, because behind a proxy the request's own address is another host.
- **Own addresses of the dashboard:** `/dashboard/api/health` and `/dashboard/api/browser-errors`, which counts under its own name.
- **Docker.** One `Dockerfile` with the build argument `APP`, `web` by default, which also sets the health address. `tooling/check-image.sh` takes the app as its second argument. CI builds both.
- **Theme.** The dashboard reads web's `theme` cookie. The switch stays on web.
- **Ports.** Web 3000, dashboard 3001; e2e 4173 and 4183.
- **UI** is made with the loop of the error handling spec: `shadcn`, audit, improve, review.
- **Follows** `docs/project-structure.md`, `docs/ui.md`, `.claude/rules/features.md`, and `docs/auth.md` and `docs/redis.md` except for the two lines named above.

## Approaches considered

| Choice            | Picked                             | Instead of                 | Why                                                                                                |
| ----------------- | ---------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------- |
| Name              | `apps/web` stays, `apps/dashboard` | `www`                      | no written rule asks for it, and a rename touches 19 files and the Vercel project                  |
| Who owns sign-in  | web                                | the dashboard, a third app | it exists there, web has user pages, and Keycloak keeps its address                                |
| Hosts             | one host, a path                   | subdomains                 | browsers refuse a cookie for all of `vercel.app`, and a sibling host could replace a shared cookie |
| Routing on Vercel | a rewrite                          | Vercel Microfrontends      | TanStack Start is not named there and its Vite plugin is experimental                              |

## Safe because

- **The two apps share one session and one refresh.** Tried on 2026-12-27 with a real second app: production builds, Redis, Keycloak with single-use tokens, two localhost ports and one HTTPS host with paths. 10 of 10 parallel rounds kept the session. Without Redis 10 of 10 lost it.
- **Who could abuse it.** A page guard only steers. Every server function checks the session itself, and the backend decides last. A bug in one app that runs a visitor's script reaches the other, because both have one origin; the Content Security Policy stays on in both.
- **The language in the URL, the redirect route, the forwarding rules, the CSRF origin and hot reload through web's port work.** Tried on 2026-12-27 in a second scratch app, on production builds and, for hot reload, on the development servers ([Second trial](../2026-12-27-apps-and-errors/research-auth-apps.md#second-trial)). Only Chromium. Web's e2e suite with the new `urlPatterns` has not run: `unproven` until it does.
- **The rewrite on Vercel** is `unproven`; only the build output was read. A preview settles it.

## Areas of concern

- **Production needs three steps from the owner first**: a Redis, a second Vercel project with Root Directory `apps/dashboard`, and `DASHBOARD_ORIGIN` in web.
- **Until then web must work without the dashboard.** With no `DASHBOARD_ORIGIN`, web has no forwarding rule and shows no link.

## Out of scope

A sidebar or shell, a permission list in `User`, subdomains, the single sign-on session in Keycloak after sign-out.

## Changed after the fresh read

The design now follows the second trial: absolute `urlPatterns` in both apps, `publicHref` for the language switch, `useServerFn` in click handlers, a development proxy instead of `clientPort` and a changed policy, and the exact forwarding rules.

## Fresh read

Understood as: a second app under `/dashboard` on web's host. Both share one cookie, one session and one Redis, and web keeps the sign-in pages. Five small pages prove guest access, sign-in, a role, a 403 and a 401 of the backend. Shared code moves to packages.

Points: 16, used: 16. The largest: web has no language cookie, so the language is now in the URL; a web without Redis beside a dashboard would loop at sign-in; the two packages would have needed each other; hot reload would have hit the security policy; and moved security code would have lost its review rule.

Different from what the user asked: nothing. Added: Vietnamese and the theme on the dashboard, its own health address and error report, and checks that cover a second app.
