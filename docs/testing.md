# Testing

Write the failing test first for new logic and for every bug. Copy, configuration and styling need none.

## What to test where

| What                                         | Where                                | Run             |
| -------------------------------------------- | ------------------------------------ | --------------- |
| Schemas, parsing, calculations               | `__tests__/<file>.test.ts` beside it | `pnpm test`     |
| Session and provider logic                   | `__tests__/` in `packages/auth/src/` | `pnpm test`     |
| Pages, redirects, cookies, two users at once | `apps/web/e2e/`                      | `pnpm test:e2e` |
| The dashboard, through web's address         | `apps/web/e2e/dashboard.spec.ts`     | `pnpm test:e2e` |
| Lint rules, links in these guides            | `tooling/__tests__/`                 | `pnpm test`     |

E2E tests run against the production server on port 4173 and start their own fake backend on 4174 and the dashboard on 4183. Pass a name to run one file: `pnpm --filter web exec playwright test auth`. To run in two worktrees at once, give one of them other ports: `E2E_PORT=5173`; every other port follows from it, in `e2e/helpers/ports.ts`.

The e2e servers run a build of the dashboard that has pages for the tests, made with `apps/dashboard/e2e/vite.config.ts`: `/dashboard/probe`, `probe-form`, `probe-static` and `probe-admin`, in `apps/dashboard/e2e/pages/`, with their menu entries. A test of the base opens one of these, or a page that every app built on it keeps. The normal build has none of them, which `e2e/probe.spec.ts` checks. After you change a route of the dashboard, build once with that config: it rewrites `apps/dashboard/e2e/routeTree.gen.ts`, which is tracked because the types of the test pages come from it.

Open a page of the dashboard with `openAs(page, name, path)`: it waits until the page answers clicks. A test that needs a retry fails CI.

`setLargeText(page)` sets the text size of the browser to 32 px, as a person does in its settings. A size in CSS does not do the same: it leaves the widths of `md:` and the like as they are.

Wait for something visible, never for a fixed time. A page is ready for input when its submit button is enabled.

Three more servers only fail. Port 4176 runs a second build, made with `e2e/broken/vite.config.ts`, in which the cookie `fail=<place>` makes that place throw; `e2e/broken/fail-at.ts` lists the places. Its log is `apps/web/.output/broken/error.log`. The app itself has no such switch. Port 4177 runs the normal build without a valid `SESSION_SECRET`, and 4186 a dashboard like the first.

The tests run in Chromium. Only `e2e/leave-early.spec.ts` runs in WebKit, for a [fault that only WebKit has](operations.md#router-patch).

Ports 4178 and 4188 run web and the dashboard with `APP_URL` alone, as a project without sign-in does.

Playwright stops when one of these ports is taken, so that it never tests an old build. End the other process first.

## Before you push

A run of CI is slow, so it comes last. Commit, then try the commit as CI does:

```sh
pnpm rehearse            # what the job `checks` runs, and the e2e files you changed, three times each
pnpm rehearse dialog     # also every e2e file with such a name: name those that open what you changed
```

`tooling/rehearse.ts` runs the last commit, without what is not in it, in the Playwright image, with the Node of `.nvmrc` and without your `.env.local`; it needs Docker. The images, the whole browser suite and the files that need Keycloak or Redis stay for CI.

`tooling/check-push.ts` refuses a push:

- of code that was not rehearsed as it is pushed; guides and records may still change. When Docker cannot run: `REHEARSE_SKIP="<why>"`, 20 characters or more;
- after a red run, until a new commit has the line `CI-Cause: <what was wrong, and how you saw it here>`.

A test that fails only sometimes has a cause: find it, do not run CI again in the hope that it passes. Often it measured once while the page still moved. Wait for the end of the movement, or ask again until it holds:

```ts
await expect.poll(async () => (await menu.boundingBox())?.width).toBe(288) // not: expect((await menu.boundingBox())?.width).toBe(288) on a menu that still grows
```

`tooling/ci-scope.ts` leaves out what CI need not test: nothing runs again after a merge whose files a green pull request already had, and a change of Markdown files alone, on a commit that was green, skips the images and the browsers. The images are built only when the Dockerfile, the lockfile or another file that shapes them changes. Here the browser tests run with two workers; Chromium runs with `--font-render-hinting=none`, so that text is measured without the rounding of Linux.

Several branches that belong together: join them here, run their tests, then open one pull request. An agent that builds one part of a change runs the tests of that part and does not push.

## The fake backend

`pnpm --filter web dev:api` starts a fake backend. Any email signs in with the password `password`, and these behave differently:

| Email                      | Behavior                                                                      |
| -------------------------- | ----------------------------------------------------------------------------- |
| `short@example.test`       | the access token is about to expire, so each request refreshes it             |
| `revoked@example.test`     | the same, and the backend refuses the refresh                                 |
| `growing@example.test`     | the same as `short@`, and each refresh returns a token 3000 characters longer |
| `blocked@example.test`     | the backend refuses the access token                                          |
| `forbidden@example.test`   | the backend answers 403                                                       |
| `down@example.test`        | the backend answers 500                                                       |
| `gone@example.test`        | the backend answers 404                                                       |
| `no-list@example.test`     | the project list answers 503, everything else works                           |
| `no-projects@example.test` | has no project                                                                |
| `refused@example.test`     | the project list answers 403, everything else works                           |
| `no-refresh@example.test`  | the access token has expired and the refresh answers 503                      |
| `busy…@example.test`       | the backend answers 503 once for each account, then works                     |
| `admin@example.test`       | has the role `admin`                                                          |

It also serves 24 users for `/dashboard/users`, to `admin@` only, and 35 projects for `/dashboard/projects`. A new one is kept for the account that made it. A name that exists gets 409 with a `code`, and a name with a `/` gets a 422. The names `signed out`, `forbidden`, `broken` and `unavailable` get 401, 403, 500 and 503.

The test pages ask it for `/probe` and `/probe/items`: `/probe` behaves as `/users/me` does, and an item is refused as a project is.

A new feature adds its endpoints to `apps/web/scripts/fake-backend.ts`.

## Keycloak

The test realm accepts redirects to ports 3000 and 4173 only, so leave `E2E_PORT` unset for these tests.

`docker compose up -d --wait` starts a local one with [our theme](auth.md#its-pages) and a mailbox: user `lan`, password `password`. The first start builds the theme. `E2E_KEYCLOAK=1 pnpm test:e2e` includes its tests, and CI always does.

## Two servers with Redis

`docker compose up -d --wait` also starts a Redis. Leave `E2E_PORT` unset here too. `E2E_REDIS=1 pnpm --filter web test:e2e` runs only `e2e/redis.spec.ts`, against two servers on ports 4173 and 4175 and a Keycloak realm that takes each refresh token once. It is a run of its own, because it uses up the shared limit of browser errors.
