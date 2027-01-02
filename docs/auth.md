# Sign-in

The browser never sees a token. It holds an encrypted `httpOnly` cookie with the session, or with only its id [when Redis is set](#several-server-instances). Server functions call the backend with the token inside. `sessionMiddleware` in `src/start.ts` opens the session once per request and refreshes the token when it is about to expire.

## Without a provider

Web and the dashboard build and start with `APP_URL` alone. Everyone is then a guest: a read gets no user, a guard refuses or leads to the sign-in, and the sign-in page says that sign-in is not set up. No session cookie is opened, also one from before, so no secret is needed.

A provider turns sign-in on: `FASTAPI_AUTH_URL`, or the three `KEYCLOAK_` variables. Then `SESSION_SECRET` is required, the dashboard needs [`WEB_ORIGIN` or `REDIS_URL`](apps.md#who-refreshes-a-session), and on Vercel the two apps need `REDIS_URL`. No secret has a default. A production server without a provider writes `No sign-in is set up` to its log: when a deployment that had sign-in shows that line, it lost a variable.

## Protect data

Give every server function that needs a user one of these guards from `@workspace/auth/session`, as in `.middleware([requireSession])`. The handler gets `context.session`.

| Guard              | Use it when the function                                                          | A guest gets | While the sign-in service is down |
| ------------------ | --------------------------------------------------------------------------------- | ------------ | --------------------------------- |
| `requireSession`   | calls the backend                                                                 | sign-in      | 503 once the token has run out    |
| `requireRole("…")` | calls the backend, for one role only                                              | sign-in      | the same                          |
| `requireUser`      | needs to know who is there, but never calls the backend                           | sign-in      | works                             |
| `optionalUser`     | also answers guests; it only refuses [another person](#two-people-in-one-browser) | the answer   | works                             |

A function that answers guests, without a guard or with `optionalUser`, says why in the line above it: `// open to guests: <reason>`. `tooling/__tests__/server-functions.test.ts` refuses one that does not.

A guard that is too strong takes a page away in an outage, and no type or test says so.

This is the only protection. Anyone can call a server function without opening the page, and `beforeLoad` only controls what the user sees. Being signed in is not permission either: when the input names a record, let the backend check that it belongs to this user.

## Require a role

The backend of this page, `GET /members`, answers `[{ id, name, roles }]`:

`apps/dashboard/src/features/members/schemas.ts`:

```ts
import { z } from "zod/mini"

export const membersSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    roles: z.array(z.string()),
  })
)
```

`apps/dashboard/src/features/members/server.ts`:

```ts
import { api } from "@workspace/core/request/api"

import { membersSchema } from "./schemas"

export const readMembers = (session: { accessToken: string }) =>
  api(session, "/members", membersSchema)
```

`apps/dashboard/src/features/members/functions.ts`:

```ts
import { createServerFn } from "@tanstack/react-start"
import { requireRole } from "@workspace/auth/session"

import { readMembers } from "./server"

export const getMembers = createServerFn({ method: "GET" })
  .middleware([requireRole("admin")])
  .handler(({ context }) => readMembers(context.session))
```

`apps/dashboard/src/features/members/queries.ts`:

```ts
import { queryOptions } from "@tanstack/react-query"

import { getMembers } from "./functions"

export const membersQuery = queryOptions({
  queryKey: ["members"],
  queryFn: () => getMembers(),
})
```

`apps/dashboard/src/features/members/components/members-page.tsx`:

```tsx
import { useSuspenseQuery } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Empty, EmptyHeader, EmptyTitle } from "@workspace/ui/components/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Page } from "@workspace/ui/custom/page"

import { RoleBadges } from "@/components/role-badges"
import { m } from "@/paraglide/messages"
import { membersQuery } from "../queries"

export function MembersPage() {
  const { data: members } = useSuspenseQuery(membersQuery)

  return (
    <Page>
      <PageHeading title={m.members_title()} />
      <div className="overflow-hidden rounded-lg border">
        {members.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{m.members_none()}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        )}
        {members.length > 0 && (
          <Table className="sm:table-fixed" aria-label={m.members_title()}>
            <TableHeader>
              <TableRow>
                <TableHead>{m.members_name()}</TableHead>
                <TableHead>{m.members_roles()}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map(({ id, name, roles }) => (
                <TableRow key={id}>
                  <TableCell className="wrap-anywhere whitespace-normal">
                    {name}
                  </TableCell>
                  <TableCell className="wrap-anywhere whitespace-normal">
                    <RoleBadges roles={roles} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </Page>
  )
}
```

`apps/dashboard/src/routes/_authed/members.tsx`:

```tsx
import { createFileRoute } from "@tanstack/react-router"

import { MembersPage } from "@/features/members/components/members-page"
import { membersQuery } from "@/features/members/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/members")({
  loader: async ({ context }) => {
    await context.queryClient.query(membersQuery)
  },
  head: () => ({ meta: [{ title: m.members_title() }] }),
  component: MembersPage,
})
```

`apps/dashboard/src/components/role-badges.tsx`:

```tsx
import { Badge } from "@workspace/ui/components/badge"

import { m } from "@/paraglide/messages"

export function RoleBadges({ roles }: { roles: string[] }) {
  if (roles.length === 0) {
    return <span className="text-muted-foreground">{m.no_roles()}</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {roles.map((role) => (
        <Badge key={role} variant="secondary">
          {role}
        </Badge>
      ))}
    </div>
  )
}
```

Add to `apps/dashboard/messages/en.json`:

```json
{
  "members_name": "Name",
  "members_none": "No members yet",
  "members_roles": "Roles",
  "members_title": "Members",
  "no_roles": "None"
}
```

Add to `apps/dashboard/messages/vi.json`:

```json
{
  "members_name": "Tên",
  "members_none": "Chưa có thành viên nào",
  "members_roles": "Vai trò",
  "members_title": "Thành viên",
  "no_roles": "Không có"
}
```

The `role` in the menu hides the link from everyone else. It protects nothing.

Change `apps/dashboard/src/lib/menu.ts`:

```diff
+import { IconUsers } from "@tabler/icons-react"
 import { linkOptions } from "@tanstack/react-router"
@@
+  {
+    link: linkOptions({ to: "/members" }),
+    title: m.members_title,
+    Icon: IconUsers,
+    role: "admin",
+  },
 ]

 export const menuFor = (roles: string[]) =>
```

`requireRole` from `@workspace/auth/session` includes `requireSession`. Another user gets the page **You do not have access**, with status 403.

`user.roles` holds what the provider reports: `roles` in the FastAPI `user_info`, or the realm roles in Keycloak. It is read at sign-in, so a role you take away stays until the user signs in again. The backend must therefore check the role too; its 403 shows the same page.

## Protect a page

Put its route under `routes/_authed/`. Guests go to `/login` and come back afterwards. Read the user with `currentUserQuery` from `features/auth/queries.ts`.

## Call the backend

In the feature's [`server.ts`](add-a-feature.md#write-the-data). `api` from `@workspace/core/request/api` adds the token, gives up after 10 seconds, and validates the answer. For a write, pass `{ method: "POST", json: data }`. For data that needs no user, pass `null` instead of the session, and no token is sent.

It throws an `ApiError`: 503 when the backend cannot be reached, 502 when the answer does not match the schema, and otherwise the backend's own status. A 401 ends the session, and a 404 on a `GET` shows the 404 page. When the session ends during a call from the browser, sign-in returns to the page in the address bar: `packages/core/src/request/server-fn-fetch.ts` sends its address in the header `X-Return-To`, and `safeReturnTo` checks it.

The error also has the `code` and the names of the rejected fields, from these two formats: `errors: [{ field }]`, and FastAPI's `detail: [{ loc }]`. When your backend uses another one, change `problemSchema` in `packages/core/src/request/api.server.ts`.

Sign-in and sign-out load a new page instead of navigating in the browser. That drops everything cached for the previous user. The dashboard also reads the user again each time its tab gets the focus, and drops the rest when another person has signed in meanwhile.

When a session ended by itself, sign-in says so. `signInAgain` adds `error=ended` to its address. A signed-in visitor who opens `/login` goes on to the page they came for.

With Keycloak, sign-out also passes its logout page: `signOut` ends our session, revokes the refresh token and returns that address, and the button opens it. The visitor sees a question there only when another app uses the same Keycloak session.

## Add a provider

Providers are listed in `packages/auth/src/instance.server.ts`. Each is on when its variables are set, and several can be on at once. To add one:

1. Write `packages/auth/src/providers/<name>.server.ts`. It returns a `PasswordProvider` or a `RedirectProvider`. A `RedirectProvider` gets the visitor's language and theme in `start`, and can have a logout page in `signOutUrl`.
2. Add its variables to `packages/auth/src/env.server.ts` and `apps/web/.env.example`.
3. List it in `providers` in `packages/auth/src/instance.server.ts`, on only when its variables are set. The list alone turns sign-in on: with one entry the app asks for `SESSION_SECRET`, and on Vercel for `REDIS_URL`. With an empty list [everyone is a guest](#without-a-provider). Each `src/env.server.ts` imports that file, so that a setting that stops it fails at the server entry and every request has its line in the log. Sessions store the id you give it, so renaming the id signs its users out.

With one password provider the button says **Sign in**. With more, each button has the `name` of its provider, so give each one a name that users know.

All apps of this repository share one sign-in. [Two apps](apps.md). A second, separate sign-in on the same host is not supported.

Throw `AuthRejected` from a provider only when the answer is a final no. Any other error counts as an outage, which keeps the session. The server process then answers from memory for 10 seconds, so that a slow service costs a visitor one wait: a session that could work again can fail for that long.

The FastAPI provider reads these statuses as a no: 400, 401 and 422, and at sign-in also 403. A 403 to a refresh counts as an outage, because a proxy that refuses for a while must not sign everybody out.

## Keycloak

When the realm has _Revoke Refresh Token_ on and more than one server instance runs, set `REDIS_URL`. Without it, two instances that refresh at the same moment sign the user out. A higher _Refresh Token Max Reuse_ does not prevent it reliably. [Two apps on one server](apps.md#who-refreshes-a-session) need no Redis.

### Its pages

`apps/keycloak-theme` is the theme `tanstart` for Keycloak's own pages: sign-in, registration, password reset, second factor, errors. [Keycloakify](https://docs.keycloakify.dev) turns it into a jar. It takes components and tokens from `packages/ui`, so a new color there reaches Keycloak with the next build of the theme.

| To change              | Edit in `apps/keycloak-theme/src/login`                                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the card around a page | `template.tsx`                                                                                                                                                                                                                                    |
| fields, buttons, lists | `classes.ts`; `index.css` one folder up holds what has no class of its own                                                                                                                                                                        |
| a Vietnamese text      | `i18n.vi.ts`, which comes from Keycloak's own translation (Apache License 2.0)                                                                                                                                                                    |
| the markup of a page   | write the page in `pages/`, after the one in `node_modules/keycloakify/src/login/pages`, with the page id as its file name: `info.tsx` replaces `info.ftl`. Keep pages with scripts, such as passkeys, as they are: a copy gets no upstream fixes |

Every page is laid out as our own sign-in. `pages.test.tsx` checks the way back, the buttons and the title on every page that Keycloakify has, new ones included:

- The way back to an earlier step is one link below the card, as on our own sign-in. `wayBack` in `template.tsx` decides it from the page.
- The next step is a button that names it, as wide as the fields. No "Click here", no "«".
- A page has one title, and what it explains stands before the field.
- What removes something has the destructive look: list the page in `REMOVING` in `KcPage.tsx`.

When a page of Keycloakify cannot be laid out like this by classes, write it in `pages/` as the table says. A test then fails until you add it to `REPLACED`, which compares what both send.

See every page without a Keycloak: `pnpm --filter keycloak-theme exec vite`, then `/?page=register.ftl&lang=vi`. See it in Keycloak: `docker compose up -d --wait --build keycloak`. Docker builds the jar, so your machine needs no Java or Maven.

`/auth/start` hands the visitor's language and theme to Keycloak. The page keeps the theme for its tab; a page opened from an email follows the device.

### Keep Keycloak's pages fast

Every step in Keycloak is a new page load, and it offers no other way. So each page must show at once. Two things do that for all pages, new ones included:

- **The code of a page is loaded before the first render**, by `loadPage` in `KcPage.tsx`. A new file in `pages/` gets this by itself, and the visitor downloads only the page they see. TanStack Router does the same for the routes of our apps; the theme has no router, so it does it by hand.
- **The browser keeps the files of the theme**, so only the first page downloads the shared ones. `start` does it by itself; `compose.yaml` turns it on for `start-dev`.

Do not go back to `lazy` and `Suspense`, which Keycloakify's own examples use: React shows suspended content at most once every [300 ms](https://react.dev/reference/react/Suspense), and until then the page is empty. In an app that already shows something they are fine; here nothing stands beside them. A page took 633 ms with them and takes 32 ms now, with the files in the cache; a first visit on a slow network went from 876 to 452 ms. [The other ways we measured](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-keycloak-guide/spec.md#approaches) gain little or cost more.

Lint refuses both in the theme. "Shows without a wait" in `pages.test.tsx` checks each page, and "the browser keeps the files of the theme" in `keycloak-pages.spec.ts` checks the cache. After a change to how pages load, [measure all of them again](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-keycloak-speed/proof/measure.txt) on a production build.

### In development

Mail goes to the mailbox at `http://localhost:8025`, so registration and password reset work. Keycloak reads the realm files only into an empty container: after you change one, run `docker compose rm -sf keycloak` and start it again.

### In production

Install the theme in one of two ways: run the image that `docker build -f apps/keycloak-theme/Dockerfile .` makes, or copy `tanstart-theme.jar` from its `/opt/keycloak/providers/` into the same folder of your server and run `kc.sh build`. Run it with `kc.sh start`, never with `start-dev`, which makes the browser load the theme again on each page. `start` keeps the theme in memory and lets the browser keep its files for 30 days; leave the options `spi-theme--…` alone. It needs Keycloak 26.8 or newer: older versions have no Vietnamese and ask a question at every sign-out. Then set in the realm:

- **Themes:** Login theme `tanstart`.
- **Localization:** on, with `en` and `vi`.
- **Client:** PKCE `S256`; _Valid redirect URIs_ exactly `https://<app>/auth/callback`; _Valid post logout redirect URIs_ exactly `https://<app>/login` and `https://<app>/vi/login`. **Add these before you deploy the app**, or Keycloak shows an error after sign-out.
- **Client scopes:** _Full scope allowed_ off, and assign the realm roles that the app reads, such as `admin`.
- **Login:** _Verify email_ on when registration is on, and an email server.
- **Security defenses:** brute force detection on.
- **Password policy:** at least 12 characters, not the username, not the email. The development realm allows 8.
- **Require SSL:** at least external requests.

### Add or remove Keycloak

**Add it:** set `KEYCLOAK_ISSUER`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET` and `SESSION_SECRET` in both apps, for the dashboard also [`WEB_ORIGIN` or `REDIS_URL`](apps.md#who-refreshes-a-session), and [prepare the realm](#in-production). `docker compose up -d --wait` starts one to try it.

**Remove it:**

1. Delete `apps/keycloak-theme`, `packages/auth/src/providers/keycloak.server.ts` with its test, `apps/web/e2e/keycloak.spec.ts`, `apps/web/e2e/keycloak-pages.spec.ts` and the two `apps/web/scripts/keycloak-realm*.json`.
2. Take its block out of `packages/auth/src/instance.server.ts`, and from `packages/auth/src/env.server.ts` the three variables and their check. Run `pnpm remove openid-client --filter @workspace/auth`.
3. Take out its lines: `apps/web/.env.example`; `apps/web/playwright.config.ts` (`keycloak`, `realm` and the ignored specs); `keycloak` and `mailpit` in `compose.yaml`; `E2E_KEYCLOAK` in `.github/workflows/ci.yml`; its folder and image in `.github/dependabot.yml`; the Keycloak test in `apps/web/e2e/redis.spec.ts`; its three entries in `.claude/sdlc.json`.
4. Delete the Keycloak cases of `env.server.test.ts` and `instance.server.test.ts` in `packages/auth/src/__tests__/`.
5. Delete this section and the rest of "Keycloak", then run `pnpm exec vp check --fix` and `pnpm test`. The tests name every link, path and name in the guides, `README.md`, the `tanstart-base` skill and [debt.md](sdlc/debt.md) that is gone: delete those passages. In [lessons.md](sdlc/lessons.md), write `guard: none` where the guard is gone.

The rules for the theme in `vite.config.ts`, `tooling/lint-boundaries.ts`, `knip.json` and `pnpm-workspace.yaml` then match nothing, and may go too. With the rules go their tests, in `tooling/__tests__/lint-boundaries.test.ts` and `tooling/__tests__/lint-markup.test.ts`.

## FastAPI sign-in

**Add it:** set `FASTAPI_AUTH_URL` to the address of the backend's sign-in routes, and `SESSION_SECRET`, in both apps, and for the dashboard [`WEB_ORIGIN` or `REDIS_URL`](apps.md#who-refreshes-a-session). `API_BASE_URL` is for the [calls with the token](#call-the-backend).

The backend sees every sign-in come from the app, never from the visitor. So slow down failed attempts there per account, not per address: one person would lock everybody out. Limit attempts by address in the proxy in front of the app, and do not pass `X-Forwarded-For` on unless your own proxy wrote it, because anyone can send one.

**Remove it:**

1. Delete `packages/auth/src/providers/fastapi.server.ts` with its test.
2. Take its block and the `requestIdHeader` import out of `packages/auth/src/instance.server.ts`, and its variable out of `packages/auth/src/env.server.ts`, `apps/web/.env.example` and `apps/web/playwright.config.ts`.
3. The tests of the settings use it as their provider: give them the three `KEYCLOAK_` variables, in `packages/auth/src/__tests__/` and in `src/__tests__/env.server.test.ts` of both apps, and empty them in the cases that want no provider. Delete the tests of the trailing slash and of both providers.
4. Delete this section. The browser tests sign in with its password form, so rewrite them for your provider. The form stays for another password provider.
5. Run `pnpm exec vp check --fix`, then `pnpm check` and `pnpm test`, and fix what they name.

## Several server instances

Set `REDIS_URL` when more than one instance runs, Vercel included. One server needs no Redis. [How to set one up](redis.md#in-production).

|                                   | Without `REDIS_URL`                        | With it                                   |
| --------------------------------- | ------------------------------------------ | ----------------------------------------- |
| The session is in                 | the cookie                                 | Redis, encrypted; the cookie holds its id |
| Parallel requests share a refresh | within one process                         | across all instances                      |
| Sign-out during a refresh         | the refresh can win                        | sign-out wins                             |
| A cookie copied before sign-out   | works until the provider refuses its token | stops working                             |

- A session in Redis lives as long as its refresh token, at most 30 days. Keycloak says how long that is; a FastAPI backend can say it with `refresh_expiration`, an ISO date like `expiration`.
- Without Redis the tokens travel in the cookie. An access token over about 4000 characters makes it larger than the 8 KB that many proxies allow for one header: set `REDIS_URL`, or raise that limit.
- Turning it on or off, or emptying Redis, signs everyone out once.
- While Redis is down, visitors with a session get the "service is unavailable" page on protected pages, public pages work, and nobody loses the session. Sign-out shows an error, because the session would live on.
- A server that dies between the provider's answer and the write to Redis loses that one refresh. If the provider takes each token once, that user signs in again.

## Two people in one browser

All windows of a browser share one cookie. When another person signs in from a second window, the first one still shows the page of the person before. So each call of a server function names the user on the screen (`data-user` in `_authed.tsx`, sent as `X-Shown-User`), and `requireUser` refuses a call for anyone else with an `ApiError` 409 before it reads or writes. A function that also answers without a user takes `optionalUser`, which checks the same. The browser then loads the page again, now for the person who is signed in. A layout that shows personal data needs the same `data-user`.

## Keep the CSRF check

Keep `createCsrfMiddleware` in `packages/core/src/request/start.ts`, which each app's `src/start.ts` uses through `createAppStart`. It takes the request middleware of the app, such as `sessionMiddleware` for sign-in. Start adds this check by itself only when an app has no `src/start.ts`. Without it, another site can post to our server functions with the visitor's cookie.

It checks server functions and every request that is not GET, HEAD or OPTIONS, server routes included, also one that nobody has written yet. A request from another site, or one without `Sec-Fetch-Site`, `Origin` and `Referer`, gets 403 `Forbidden`. A webhook sends none of them. Give it its exception in the `filter` in `packages/core/src/request/start.ts`, for its one path, and let that route check the signature of the sender. A server route that writes also needs a line in `tooling/__tests__/server-functions.test.ts` that says why it needs no signed-in user.
