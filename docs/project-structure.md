# Project structure

The app is split by feature. Routes stay thin: they load data and combine features.

```text
apps/web/src/
  routes/        URLs, loaders, search params
  features/      one folder per business feature
  components/    shared inside the app
  lib/           shared code: auth, session, backend client
  router.tsx     router and a QueryClient per request
  start.ts       middleware for every request
  env.ts         validated public variables (VITE_*)
  env.server.ts  validated secrets
packages/ui/     components shared between apps
packages/auth/   sessions and sign-in providers
```

Imports go one way:

```text
routes  ->  features  ->  components, lib  ->  packages/*
```

`lib/` holds shared code; name its server-only files `<name>.server.ts`. A feature never imports another feature. When a page needs two, combine them in the route. Use relative imports inside a feature and `@/` outside it.

## Files in a feature

Create only the files the feature needs.

| File           | Contains                                                              |
| -------------- | --------------------------------------------------------------------- |
| `schemas.ts`   | zod schemas and types, safe on both sides                             |
| `server.ts`    | database, API and cookie access; never reaches the browser            |
| `functions.ts` | server functions: validate input, check permissions, call `server.ts` |
| `queries.ts`   | query and mutation options, cache invalidation                        |
| `components/`  | UI of the feature                                                     |
| `__tests__/`   | unit tests, named `<file>.test.ts`                                    |

## Add a feature

1. Copy the shape of `features/preferences`.
2. Write the schema, then the server file, the functions and the queries.
3. Add a route. Await the main data in the loader with `context.queryClient.query(options)` and read it with `useSuspenseQuery(options)`.
4. For secondary data, start the query without awaiting it, add `.catch(() => {})`, and read it inside `<Suspense>`.
5. Run `pnpm check`.

Folders inside a feature go two levels deep at most, such as `components/form/`. A file that only one route uses can sit next to it with a `-` prefix.

Check permissions inside every server function. Anyone can call it directly, and `beforeLoad` only controls what the user sees.

Throw `notFound()` or `redirect()` from a server function instead of returning `null`.

Give search params a zod schema in `validateSearch`. Add `stripSearchParams` when it has defaults; otherwise every visit redirects to a URL that spells them out.

Keep `createCsrfMiddleware` in `src/start.ts`. Start only installs it by itself when that file does not exist.

A `.ts` file in `routes/` is a server route, such as `auth/callback.ts`, and can import server code. Routes with a component are `.tsx`.

## Sign-in and the backend

The browser never sees a token. It holds an encrypted `httpOnly` cookie, and server functions call the backend with the token inside.

- **Protect a server function:** add `.middleware([requireSession])` from `@/lib/session`. The handler gets `context.session`.
- **Call the backend:** `api(session, "/users/me", schema)` from `@/lib/api.server`, in the feature's `server.ts`. It adds the token, times out, validates the answer and throws `ApiError`. A 401 ends the session.
- **Protect a page:** put its route under `routes/_authed/`. This only sends guests to `/login`.
- **Know the user in the UI:** `currentUserQuery` in `features/auth/queries.ts`.

`features/account` shows all four. Its `profileSchema` is an example: match it to what your `GET /users/me` returns.

`pnpm --filter web dev:api` starts a fake backend. Any email signs in with the password `password`, and these behave differently:

| Email                  | Behavior                                                                      |
| ---------------------- | ----------------------------------------------------------------------------- |
| `short@example.test`   | the access token is about to expire, so each request refreshes it             |
| `revoked@example.test` | the same, and the backend refuses the refresh                                 |
| `growing@example.test` | the same as `short@`, and each refresh returns a token 3000 characters longer |
| `blocked@example.test` | the API refuses the access token                                              |

Providers are listed in `src/lib/auth.server.ts`. Each is on when its variables are set, and several can be on at once. To add one, write a file in `packages/auth/src/providers/` that returns a `PasswordProvider` or a `RedirectProvider`, then list it. Give each app its own `cookieName`. Sessions store the provider ids, so renaming one signs its users out.

Throw `AuthRejected` from a provider only when the answer is a final no. Any other error counts as an outage, which keeps the session.

**Keycloak on more than one server instance, Vercel included:** when the realm has _Revoke Refresh Token_ on, set _Refresh Token Max Reuse_ to 5. With 0, two instances that refresh at the same moment sign the user out.

## What enforces this

CI runs `pnpm check` on the whole repo. The commit hook runs the same checks on staged files and fixes what it can. The rules are in `vite.config.ts`; the import rules are in `lint-boundaries.ts`.

| Standard                                                                                                                  | Enforced by                                                              |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Import direction, file roles, no `.lazy.tsx`, `zod/mini`                                                                  | `no-restricted-imports`                                                  |
| Server code stays out of the browser                                                                                      | Start's import protection in `apps/web/vite.config.ts` (fails the build) |
| Route files export only `Route`                                                                                           | `no-restricted-exports`                                                  |
| TanStack Router and Query practices                                                                                       | their official ESLint plugins                                            |
| Rules of React and React Compiler                                                                                         | oxlint's `react` rules                                                   |
| No deprecated API from any library                                                                                        | `typescript/no-deprecated`                                               |
| Comments give a reason the code cannot show: `// why: …`, or `// shortcut: <limit>, <when to upgrade>`                    | `comments/why-only` in `lint-comments.ts`                                |
| No React effects in the app; a lint waiver needs a reason and must still be needed                                        | `no-restricted-imports`, `comments/why-only`, unused-directive reporting |
| No timers in the app: wait for the event, promise or query state                                                          | `no-restricted-globals`, `no-restricted-imports`                         |
| No `any`, `as` (except `as const`) or `!`: validate with a schema or narrow the type                                      | `typescript` rules                                                       |
| Only `console.error` in shipped code                                                                                      | `no-console`                                                             |
| No barrel files, no import cycles, kebab-case names, tests in `__tests__/`, env only through `env.ts` and `env.server.ts` | `oxc`, `import`, `unicorn`, `vitest` and `node` rules                    |

Reviewers still check three things: permissions in server functions, `stripSearchParams`, and whether a `why:` excuses a problem the change could fix.

When the same mistake happens twice, stop it with the first of these that can: a type, a lint rule whose message names the fix, a test, then a line in the docs. Show that the new check fails on the real mistake.

## Decided against

- **TanStack Redact** (2026-12-24, version 0.5.0): six of eight open bugs we tried still happened. Before you look again, check that issues 81, 115, 119, 150 and 153 in `TanStack/redact` are closed.

## Remove the example

Delete `features/preferences`, `routes/preferences.tsx` and `e2e/preferences.spec.ts`. `features/account` and `routes/_authed/account.tsx` are an example too, but the e2e tests for sign-in open that page.
