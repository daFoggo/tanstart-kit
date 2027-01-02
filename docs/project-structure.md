# Project structure

```text
apps/web/          the site, with the sign-in pages
apps/dashboard/    a second app under /dashboard, see apps.md
apps/keycloak-theme/  the look of Keycloak's sign-in pages, see auth.md
packages/          code shared between apps
  ui/              stock shadcn components, our own in custom/, theme and fonts
  auth/            sessions, sign-in providers and the guards of server functions
  core/            what every app needs, one folder for each subject
    errors/        the error the apps share, its pages, its report
    form/          the form hook, its fields and the texts of failures
    request/       the way in and out: middleware, log, backend client
    theme/         the theme, laid out like a feature
    components/    parts that need the router, with their texts as props
    redis.server.ts  the only client of Redis
    messages/      the texts that both apps show, beside src/
  typescript-config/  the base tsconfig
tooling/           our lint rules, the test of the guides, the checks of commits and the Docker image, the code graph
patches/           a fix to a dependency, applied by pnpm
docs/              the guides; docs/sdlc/ holds the record of each change
.agents/skills/    skills for coding agents; .claude/skills links to them
.claude/           rules, hooks and settings for coding agents
```

The kit has one more app, [its website](https://tanstart-kit.vercel.app) with the guides and the running examples. [A new project deletes it](start-a-project.md), and nothing above depends on it.

The other files at the root are there because a tool looks for them there. Put a new script or lint rule in `tooling/`, not at the root.

## The app

```text
apps/web/
  src/             the code, see below
  messages/        the text, one file for each language
  project.inlang/  settings of the translation tool
  public/          files served as they are
  scripts/         the fake backend and the Keycloak realm, for development and e2e
  e2e/             browser tests, one <topic>.spec.ts for each topic
    helpers/       code that several of them share
    broken/        a second build in which chosen places throw
```

The code is split by feature. Routes stay thin: they load data and combine features.

```text
apps/web/src/
  routes/          URLs, loaders, search params
  features/        one folder per business feature
  components/      shared inside the app
  lib/             shared inside the app: error page, SEO
  router.tsx       router and a QueryClient per request
  start.ts         middleware for every request
  server.ts        server entry
  client.tsx       browser entry
  styles.css       the stylesheet of this app
  connections.ts   keeps the connections of a proxy usable
  error-handler.ts failures that never reach the server entry
  env.ts           validated public variables (VITE_*)
  env.server.ts    what this app needs on the server
  routeTree.gen.ts, paraglide/  generated: never edit them
```

### Secrets

A secret is validated with `createEnv` once, where it is used: for sign-in in `packages/auth/src/env.server.ts`, for what every app needs in `packages/core/src/env.server.ts`, and for one app in its own `env.server.ts`. Add it to `apps/web/.env.example` too.

TanStack Start looks for `router.tsx`, `start.ts`, `server.ts` and `client.tsx` in `src/`. `styles.css` there is the app's stylesheet: it imports the shared theme and [names where Tailwind looks for classes](ui.md#where-a-decision-goes).

Unit tests sit in a `__tests__/` folder next to the file they test, in the app, the packages and `tooling/`.

Imports go one way:

```text
routes, router.tsx  ->  features  ->  components, lib  ->  packages/*
```

Packages go one way too: `packages/auth` may import `packages/core`, never the other way round. `packages/ui` never imports `packages/core`: it holds the look and no text.

The import path of a package is its folder path without `.server`: `@workspace/core/theme/queries` is `packages/core/src/theme/queries.ts`.

`lib/` holds shared code; name its server-only files `<name>.server.ts`. A feature never imports another feature. When a page needs two, combine them in the route. Use relative imports inside a feature and `@/` outside it.

## See what a change reaches

Before you change a file that others import, list everything that depends on it:

```bash
pnpm graph impact packages/auth/src/session.ts # direct, indirect and test files
```

- `impact` follows imports from file to file in `apps`, `packages` and `tooling`. It also lists files that use another export: read the direct ones and decide.
- `impact` does not see `routeTree.gen.ts`, which imports every route, so a route file shows no dependents. It also misses `typeof import()`, a test that only names the file in `vi.mock`, and a file that reads it through a glob.
- For the uses of one name, and for text such as a URL, a message key or a CSS class, use `git grep`.

The command runs [graphify](https://github.com/Graphify-Labs/graphify) on this machine and sends no code anywhere. It needs only [uv](https://docs.astral.sh/uv/getting-started/installation/), which downloads the rest on the first run. The graph is in `graphify-out/`, outside git, and is rebuilt when the code changed.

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
