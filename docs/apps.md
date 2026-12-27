# Two apps, one sign-in

`apps/web` is the site and owns sign-in. `apps/dashboard` is a second app under `/dashboard` on the same address. A visitor signs in once, on web, and signing out in either app ends both.

## How they fit together

- Web forwards `/dashboard` and everything under it to `DASHBOARD_ORIGIN`. The rules are in `apps/web/vite.config.ts`: `routeRules` for a build, `devProxy` for `pnpm dev`, which also carries hot reload. Web reads the variable when it is built, so build it again after a change. Without it, web has no rule and shows no link.
- Keep the last slash in the target of the first rule. Without it `/dashboard/` redirects to itself without end.
- The dashboard sets `base` in its `vite.config.ts`, and Start gives it to the router. Write its routes and `<Link to>` without `/dashboard`. Where code needs the address of the app itself, use `import.meta.env.BASE_URL`. Web, `packages/core/src/request/url-patterns.ts` and `src/lib/return-address.ts` of the dashboard still write `/dashboard` out, and `Dockerfile` and `tooling/check-image.sh` ask for it: change them with `base`.
- Open it through web. Its own port is only the target of the forwarding.

## What both apps must share

| Setting                                                   | Why                                                          |
| --------------------------------------------------------- | ------------------------------------------------------------ |
| `VITE_APP_TITLE`                                          | the name on the landing page and in the sidebar              |
| `APP_URL`                                                 | the public address, and the prefix of the keys in Redis      |
| `SESSION_SECRET`, `REDIS_URL`                             | both open the same session                                   |
| `FASTAPI_AUTH_URL`, `KEYCLOAK_*`                          | both know the provider of the session                        |
| `cookieName` in `packages/auth/src/instance.server.ts`    | both read the same cookie                                    |
| `urlPatterns` from `@workspace/core/request/url-patterns` | each app builds links to the other in the visitor's language |

### Who refreshes a session

A provider may take each refresh token once, so two apps that refresh at the same moment would sign the visitor out.

- **One server:** only web refreshes. Set `WEB_ORIGIN` for the dashboard, the address where it reaches web: `http://localhost:3000`, or `http://web:3000` between containers. The dashboard sends the visitor's cookie to `GET /api/session` there and passes the new cookie on. Use loopback, a private network or https, because the cookie travels there. Run one process of web.
- **Several servers, Vercel included:** set `REDIS_URL` in both. It wins over `WEB_ORIGIN`.

Without either, the dashboard answers every request with 500 and says so in its log. Without Redis, a copied cookie still works after sign-out until the provider refuses its token.

## Run both

```bash
cp apps/web/.env.local apps/dashboard/.env.local
echo "WEB_ORIGIN=http://localhost:3000" >> apps/dashboard/.env.local
pnpm dev
```

`pnpm dev` starts web on 3000 and the dashboard on 3001. Open `http://localhost:3000/dashboard`.

## Add a page to the dashboard

This is the part that is special to the dashboard. [Add a feature](add-a-feature.md) has all steps.

1. Protect its data with [a guard](auth.md#protect-data), in the feature's `functions.ts`.
2. Put its route under `routes/_authed/`. A guest goes to `/dashboard/login`, which has no page: it redirects to web's sign-in with the way back.
3. Build it with `Page` from `@workspace/ui/components/page` and `PageHeading` from `@workspace/core/components/page-heading`. Put groups in a `Frame` with a `Card` for each part.
4. Add it to the menu in `apps/dashboard/src/components/app-sidebar.tsx`. Show a page for one role only when `roles` has it, as Users does: that hides the link, and `requireRole` protects the data.

The dashboard does not load a page before the click (`defaultPreload: false`): after a session has ended, a preload would open the sign-in while someone is still typing. It does load the code of all pages once the first one is shown, so that a lost connection leads to our own message and not to a broken page.

Link to the other app with `ButtonLink` and `href={localizeHref("/")}`. It loads another app, so the router's `Link` cannot open it. `ButtonLink` stays a link for a screen reader; `Button` with `render` calls it a button.

## Shared packages

Both apps import shared server code, error handling and browser error reporting from `@workspace/core` and session handling from `@workspace/auth`. The dashboard serves its own `/dashboard/api/health` and `/dashboard/api/browser-errors` (counted under `dashboard-browser-errors`).
