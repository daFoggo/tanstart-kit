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
| `FASTAPI_AUTH_URL`, `KEYCLOAK_*`                          | an app without the provider of a session asks to sign in     |
| `cookieName` in `packages/auth/src/instance.server.ts`    | both read the same cookie                                    |
| `urlPatterns` from `@workspace/core/request/url-patterns` | each app builds links to the other in the visitor's language |

### Who refreshes a session

A provider may take each refresh token once, so two apps that refresh at the same moment would sign the visitor out.

- **One server:** only web refreshes. Set `WEB_ORIGIN` for the dashboard, the address where it reaches web: `http://localhost:3000`, or `http://web:3000` between containers. The dashboard sends the visitor's cookie to `GET /api/session` there and passes the new cookie on. Use loopback, a private network or https, because the cookie travels there. Run one process of web.
- **Several servers, Vercel included:** set `REDIS_URL` in both. It wins over `WEB_ORIGIN`.

With a sign-in provider and neither of them, the dashboard answers every request with 500 and says so in its log. [Without a provider](auth.md#without-a-provider) it needs neither. Without Redis, a copied cookie still works after sign-out until the provider refuses its token.

## Run both

```bash
cp apps/web/.env.local apps/dashboard/.env.local # after you set up sign-in there
echo "WEB_ORIGIN=http://localhost:3000" >> apps/dashboard/.env.local
pnpm dev
```

`pnpm dev` starts web on 3000 and the dashboard on 3001. Open `http://localhost:3000/dashboard`.

## Add a page to the dashboard

This is the part that is special to the dashboard. [Add a feature](add-a-feature.md) has all steps.

1. Protect its data with [a guard](auth.md#protect-data), in the feature's `functions.ts`.
2. [Protect the page](auth.md#protect-a-page) under `routes/_authed/`. A guest goes to `/dashboard/login`, which has no page: it redirects to web's sign-in with the way back.
3. Build it with `Page` from `@workspace/ui/components/page` and `PageHeading` from `@workspace/core/components/page-heading`. Put groups in a `Frame` with a `Card` for each part.
4. Add it to the menu in `apps/dashboard/src/lib/menu.ts`. Give a page for one role its `role`, as Users has: that hides the link, and `requireRole` protects the data.

The dashboard does not load a page before the click (`defaultPreload: false`): after a session has ended, a preload would open the sign-in while someone is still typing. It does load the code of the pages in this person's menu once the first one is shown, so that a lost connection leads to our own message and not to a broken page. A page that is not in the menu, such as a heavy editor, loads its code on the click.

Link to the other app with `ButtonLink` and `href={localizeHref("/")}`. It loads another app, so the router's `Link` cannot open it. `ButtonLink` stays a link for a screen reader; `Button` with `render` calls it a button.

## Add an app

Copy `apps/dashboard` to `apps/<name>` and serve it under `/<name>`: use the same word for both, because the `Dockerfile` looks for the health check of an app under the name of its folder. Take out the pages you do not need, as in [Remove the examples](add-a-feature.md#remove-the-examples), but only in the copy. Then run `pnpm install`.

In the copy, change:

| Place                                    | When you forget it                                                                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name` and the port in `package.json`    | two apps have one name, or want one port in `pnpm dev`                                                                                                                          |
| `base` in `vite.config.ts`               | the app answers under `/dashboard`, so its forwarded pages are missing                                                                                                          |
| `src/lib/return-address.ts` and its test | a damaged way back ends in the dashboard after the sign-in, and no test says so: the copied `src/lib/__tests__/return-address.test.ts` expects `/dashboard` too, so change both |
| `src/routes/api/browser-errors.ts`       | its errors use up the limit of the dashboard's                                                                                                                                  |

Outside the copy, add the new app to:

| Place                                                           | When you forget it                                                                                                                                                                                                                        |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/vite.config.ts`                                       | web answers 404: it needs a variable for the origin, a `devProxy` rule and two `routeRules`                                                                                                                                               |
| `apps/web/.env.example` and `Dockerfile`                        | nobody knows the variable, or the image of web is built without it and answers 404: it needs an `ARG`                                                                                                                                     |
| `packages/core/src/request/url-patterns.ts`                     | `/<name>/vi` goes to the English page: put the app before the empty base, which matches every address                                                                                                                                     |
| the settings that [both apps share](#what-both-apps-must-share) | without a secret, or both `WEB_ORIGIN` and `REDIS_URL`, it answers 500; without the provider it asks a signed-in visitor to sign in again; another `SESSION_SECRET` sends a signed-in visitor round in a circle without a line in the log |
| a link in web or in the dashboard                               | nobody finds it                                                                                                                                                                                                                           |
| `apps/web/playwright.config.ts` and its ports                   | no browser test opens it                                                                                                                                                                                                                  |
| `tooling/check-image.sh` and `.github/workflows/ci.yml`         | nothing builds its image. The step that counts forwarding routes sees only the dashboard, and stays green when the new rules are wrong: give it the new origin and a count of its own                                                     |
| [its Vercel project](operations.md#two-projects)                | it is not deployed                                                                                                                                                                                                                        |

`pnpm test` stops at three more places:

- `packages/core/src/request/__tests__/url-patterns.test.ts` counts the apps and lists their addresses.
- `tooling/__tests__/messages.test.ts` refuses a text that stands in two apps: move it to `packages/core/messages`. Only `error_home` and `error_bad_url_text` stay in each app, and there every app needs its own words.
- `tooling/__tests__/server-functions.test.ts` lists each server function without a guard, by a name that may exist once. Rename one that you copied, such as `getSidebarOpen`, and add the new name with its reason; or move it to a shared package.

Lint, `pnpm knip`, the tests and the review rules find a new folder in `apps/` by themselves. Keycloak needs nothing, because sign-in stays on web.

## Shared packages

Both apps import shared server code, error handling and browser error reporting from `@workspace/core` and session handling from `@workspace/auth`. The dashboard serves its own `/dashboard/api/health` and `/dashboard/api/browser-errors` (counted under `dashboard-browser-errors`).
