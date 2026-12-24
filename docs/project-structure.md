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

Folders inside a feature go two levels deep at most, such as `components/form/`.

## Routes

- A route with a component is a `.tsx` file. It exports only `Route`.
- A `.ts` file in `routes/` is a server route, such as `auth/callback.ts`, and can import server code. Protect each handler itself: a page's `beforeLoad` does not cover it.
- A file that only one route uses can sit next to it with a `-` prefix.

## When to move code to a package

Move code to `packages/` when a second app needs it. Until then keep it in the app. Shared components are the exception: they start in `packages/ui`.
