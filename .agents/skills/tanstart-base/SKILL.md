---
name: tanstart-base
description: How this TanStack Start monorepo is built - where code goes, features, server functions, loaders and queries, URL filters, sign-in and permissions, backend calls, tests. Use before adding or changing anything in apps or packages, including a new page, form, list, API call, sign-in provider or a bug fix there, even when the request does not mention conventions. Also use to answer where code belongs in this repo.
---

# Work in this base

This is TanStack Start, not Next.js. Loaders also run in the browser, server functions are public endpoints, and there are no server components in use here.

Find your task, read that section, then load the TanStack skill if you need the API itself: `pnpm exec intent load <id>`. When it disagrees with our docs or lint, the repo wins.

| Task | How we do it | Read | TanStack skill |
| --- | --- | --- | --- |
| Decide where code goes | feature folder; routes combine features; a feature never imports another | [structure](../../../docs/project-structure.md) | |
| Change something shared | `pnpm graph impact <file>` lists every file that depends on it | [reach](../../../docs/project-structure.md#see-what-a-change-reaches) | |
| Add a feature or page | `schemas` → `server` → `functions` → `queries` → `components` → route; copy the guide's example, which passes lint | [steps](../../../docs/add-a-feature.md) | `@tanstack/start-client-core#start-core/server-functions` |
| Load page data | await `context.queryClient.query(options)` in the loader, read with `useSuspenseQuery` | [load a page](../../../docs/data.md#load-a-page) | `@tanstack/react-router#compositions/router-query` |
| Load slower, less important data | start the query without awaiting, read with `useQuery` | [secondary data](../../../docs/data.md#load-secondary-data) | |
| Filter, sort or page a list | URL search params, `loaderDeps`, `stripSearchParams`; defaults from `schema.parse({})` | [filters](../../../docs/data.md#keep-filters-in-the-url) | `@tanstack/router-core#router-core/search-params` |
| Save something | mutation options that return `invalidateQueries` | [write](../../../docs/data.md#write) | |
| Build a form | `useAppForm` with the server function's schema; the mutation owns pending and failure | [forms](../../../docs/forms.md#build-a-form) | |
| Confirm an action | `toast.add` for success only; failures stay next to the form | [toast](../../../docs/forms.md#confirm-with-a-toast) | |
| Show a table | Table 9, state from the URL, sorted and paged by the backend | [tables](../../../docs/tables.md), which also says how to install it | |
| Show what the backend rejects | `fieldErrors(error, { field: { code: message } })` from `onSubmitAsync` | [rejected fields](../../../docs/forms.md#show-what-the-backend-rejects) | |
| Handle not found, redirect, failure | let `api()` throw: an `ApiError` with `status` and `code`, or the 404 page | [errors](../../../docs/data.md#errors) | `@tanstack/router-core#router-core/not-found-and-errors` |
| Require a signed-in user | a guard on the function, `requireSession` when it calls the backend; `routes/_authed/` for the page | [protect data](../../../docs/auth.md#protect-data) | |
| Require a role | `requireRole("admin")` on the function; the backend checks too | [role](../../../docs/auth.md#require-a-role) | |
| Load a script, style or image from elsewhere | change the policy in `packages/core/src/request/middleware.ts` | [policy](../../../docs/operations.md#content-security-policy) | |
| Call the backend | `api(session, path, schema)`, or `null` without a user, in the feature's `server.ts` | [backend](../../../docs/auth.md#call-the-backend) | |
| Keep something in Redis | a method on `redis` in `packages/core/src/redis.server.ts`, with a lifetime and a fallback; skill `redis-core` | [Redis](../../../docs/redis.md) | |
| Add a sign-in provider | a file in `packages/auth/src/providers/`, listed in `packages/auth/src/instance.server.ts` | [provider](../../../docs/auth.md#add-a-provider) | |
| Add a server route | a `.ts` file in `routes/`; protect the handler itself | [routes](../../../docs/project-structure.md#routes) | `@tanstack/start-client-core#start-core/server-routes` |
| Build, change or review what users see | skill `ui-flow`: its stages, and what each hands over | [user interface](../../../docs/ui.md) | |
| Add a shared component | stock shadcn into `packages/ui/src/components`, never edited; your own in `packages/ui/src/custom` | [shared component](../../../docs/ui.md#add-or-change-a-shared-component) | |
| Show text | a message in both `messages/*.json` of the app, or of `packages/core` when both apps show it; then `m.key()`; server functions return codes | [text](../../../docs/language-and-search.md#write-text) | |
| Link or redirect across languages | routes without `/vi`; `localizeHref` outside the router; `location.publicHref` to return | [links](../../../docs/language-and-search.md#link-to-a-page) | |
| Make a page public | `publicPage()` in `head`, its path in the sitemap | [search](../../../docs/language-and-search.md#let-search-engines-find-a-page) | |
| Style for dark mode, change colors | tokens or `dark:`; dark tokens stay in `@variant dark` | [theme](../../../docs/language-and-search.md#theme) | |
| Build or run the Docker image | `docker build -t web .`, then `bash tooling/check-image.sh web`; `… dashboard dashboard` for the second app | [image](../../../docs/operations.md#docker-image) | |
| Add, change or speed up a Keycloak page | a file in `pages/`; `loadPage` gets its code before the render, so no `lazy` or `Suspense` there | [Keycloak's pages](../../../docs/auth.md#keep-keycloaks-pages-fast) | |
| Test | failing test first; fake backend for e2e | [testing](../../../docs/testing.md) | |

## Rules lint cannot check

Read [the rule card](../../../.claude/rules/features.md). Reviews fail on these most.

## Before you finish

1. After adding a route, run `pnpm dev` or a build: it regenerates `routeTree.gen.ts`, which you never edit.
2. `pnpm check && pnpm knip && pnpm test`
3. The e2e files that open what you changed. The whole suite runs in CI.
4. Use the `verify-web` skill to open what you changed, and add a row to its feature map for a new feature.
