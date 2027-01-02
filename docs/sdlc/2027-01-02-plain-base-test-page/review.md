# Review: the base proves itself on pages for tests

Status: waits for review

Stage 2 of [the plan](../2027-01-02-plain-base/plan.md), requirement 9 of [the spec](../2027-01-02-plain-base/spec.md). Base `9df6af1`.

## What was built

- `apps/dashboard/vite.config.ts` exports `dashboardConfig(router?)` and its call as default.
- `apps/dashboard/e2e/`: a second build, `vite.config.ts`, that gives the router the routes of `src` plus `pages/`, its own `routeTree.gen.ts` (tracked: the types of the pages come from it), and the menu entries of the pages. `src/` did not change.
- Four pages, where the plan named one. Each stands for one role of an example page, so that a test keeps what it proves:

| Page                      | What it has                                                                                                                | Stands for           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| `/dashboard/probe`        | a read from the backend with a loader, a list with a search, sort and pages in the URL, a form with a write to the backend | account, projects    |
| `/dashboard/probe-form`   | a read and a write that need no access token, theme and language switches with their names                                 | preferences          |
| `/dashboard/probe-static` | a heading, no data: a page of the menu that can open without a connection                                                  | preferences, offline |
| `/dashboard/probe-admin`  | needs the role `admin`                                                                                                     | users                |

- The e2e config adds the menu entries by changing `src/lib/menu.ts` as it builds, as the broken builds do for their switches. It stops the build when its anchor is gone.
- The fake backend serves `GET /probe` (as `/users/me`) and `GET`/`POST /probe/items`.
- The Playwright server of the dashboard builds the normal build and then the e2e build, and runs the second. The broken dashboard build is based on the e2e one, and its switches patch the files of the pages.

A list of three rows per page: ten rows do not fit 1280 x 720, which `layout.spec.ts` asks of every page.

## Tests

### Moved to the pages for tests

- `access`: forced colors and focus; a pressed button keeps the focus; forced colors, light and dark (chosen and panels); corners run parallel. Menu button, Escape and reduced motion only open the overview and did not change.
- `auth`, `connection`, `dashboard-errors`, `errors`, `forms`, `leaks`, `log`, `security`, `shared-session`, `redis`, `keycloak`, `keycloak-pages`, `language`: every test that opened account, preferences, projects or users.
- `dashboard`: guest and sign-in, menu, skip link, phone sheet, sessions, second tab, other person, offline sign-out.
- `layout`, `layout-shift`, `state-boxes`: they visit the pages for tests, and the example pages that `helpers/example-pages.ts` still finds in `src/routes`.
- `drawer`: only the URL of the drawer that is mounted open, which the broken build now adds to `probe-form`.

### Changed in what they prove

| Test                                                         | Change                                                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| "a name typed before the page is ready is the one saved"     | reads the field after a reload; the greeting of the overview is left to `preferences.spec.ts`                                      |
| "the overview greets while the sign-in service is down"      | no longer waits for "Try again" of the list of projects; "the overview works without the projects" keeps it                        |
| "a window of the previous person saves nothing for the next" | looks for the name with the search, which an unsorted list could not hide                                                          |
| "a session that the backend ended leaves the overview"       | the base test opens `probe`, as the overview of a base asks the backend for nothing; the overview case moved to `examples.spec.ts` |
| "the pages of the menu open without a connection"            | opens `probe-static` from the loaded page, then `probe`, whose data was never read                                                 |
| "a refused sign-in keeps the language and the page"          | the heading of a test page is not translated, so it also reads `<html lang>`                                                       |
| Vietnamese forms on the test page                            | labels `Display name` and `Save` are not translated; the errors and notifications are                                              |
| "each page has its own title in the tab"                     | sign-in, `probe`, the overview in English and Vietnamese                                                                           |

### Left to the examples, in `apps/web/e2e/examples.spec.ts`

Moved as they were, to go with the samples in stage 5: "another try on the overview keeps the focus"; "a screen reader hears how many rows a search found"; "the dialog fits a short window and scrolls"; "the projects that came after another try get the focus"; the six tests of the projects on the overview; "/projects and /account end a session that the backend refuses"; the overview case of the ended session. `preferences`, `projects`, `new-project`, `users` and `drawer` did not change beyond the one line above.

### New, in `apps/web/e2e/probe.spec.ts`

- Only the e2e build holds the text `probe-page`; the normal build holds it in no script.
- A guest gets 307 from a test page.
- A page that needs a role answers 403 to others and names the role.
- A new item shows a taken name and a refused value at the field, a failure above the button, and then is listed.

## Proof

Run on Windows 11, Node 26.15.1, `E2E_PORT=5400`.

| What                                  | Command                                                                                                                                                        | Result                                                   |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Checks                                | `pnpm check`, `pnpm knip`, `pnpm test`                                                                                                                         | each exits 0                                             |
| The whole chromium suite              | `pnpm --filter web exec playwright test --project=chromium`                                                                                                    | 351 passed                                               |
| The base without the examples         | a throwaway copy, every spec but `projects`, `new-project`, `users`, `preferences`, `drawer`, `examples`, `redis`, `keycloak`, `keycloak-pages`, `leave-early` | 264 passed                                               |
| The same copy, the mounted drawer     | `playwright test --project=chromium drawer -g "mounted open"`                                                                                                  | 7 passed                                                 |
| The test of the normal build can fail | the server output of the e2e build copied into the normal one                                                                                                  | failed and named the four files; passed again without it |

The one full run was made before `probe.spec.ts` got its check that the normal build has scripts at all; that file ran again after it, 4 passed.

What was edited in the copy: the folders `features/{account,preferences,projects,users}` and the routes `routes/_authed/{account,preferences,projects,users}.tsx` deleted; their four entries and icons taken out of `src/lib/menu.ts`; `src/routes/_authed/index.tsx` cut to a heading with the name of the account, without the display name and the projects. Nothing else. `pnpm check` and `knip` were not run in the copy: `components/table-pages.tsx` and `role-badges.tsx`, the messages of the examples and the display name in `packages/auth` stay behind there, and stage 5 moves them.

## Not proven

- `redis.spec.ts`, `keycloak.spec.ts` and `keycloak-pages.spec.ts` changed their addresses and did not run: Docker is off.
- `leave-early.spec.ts` (WebKit) did not run; it did not change.
- Linux: the specs that measure text and movement ran on Windows only.
- The name `hang` of the fake backend: no test uses it.
- "the pages of the menu open without a connection" was not seen failing with the loading ahead switched off. The test beside it reads the requests and proves the loading ahead itself.
