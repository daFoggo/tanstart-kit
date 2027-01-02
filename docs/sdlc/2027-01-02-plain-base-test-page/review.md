# Review: the base proves itself on pages for tests

Status: closed after R2

Stage 2 of [the plan](../2027-01-02-plain-base/plan.md), requirement 9 of [the spec](../2027-01-02-plain-base/spec.md). Built on `9df6af1`; review base `1fb0431`, after `fix/open-faults` was merged in. `Snapshot: c05a387` (R1).

Who did what: built and fixed by Claude Sonnet 5.6; merged by the main agent; R1 by `sdlc:reviewer` on Claude and on Gemini Neon. No verifier, because nobody uses test pages.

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

- The e2e config changes two files of `src` as it builds, as the broken builds do for their switches: `lib/menu.ts` gets the menu entries, and `styles.css` an `@source` for `e2e/`, without which the classes of the test pages come only from the examples. It stops the build when an anchor is gone.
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

| Test                                                         | Change                                                                                                                                                                                                                             |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| "a name typed before the page is ready is the one saved"     | reads the field after a reload; the greeting of the overview is left to `preferences.spec.ts`                                                                                                                                      |
| "the overview greets while the sign-in service is down"      | no "Try again" of the list of projects, which "the overview works without the projects" keeps; it then opens `probe` and expects "The service is unavailable" with the account menu, the case of a session without an access token |
| "a window of the previous person saves nothing for the next" | looks for the name with the search, which an unsorted list could not hide                                                                                                                                                          |
| "a session that the backend ended leaves the overview"       | the base test opens `probe`, as the overview of a base asks the backend for nothing; the overview case moved to `examples.spec.ts`                                                                                                 |
| "the pages of the menu open without a connection"            | opens `probe-static` from the loaded page, then `probe`, whose data was never read                                                                                                                                                 |
| "a refused sign-in keeps the language and the page"          | the heading of a test page is not translated, so it also reads `<html lang>`                                                                                                                                                       |
| Vietnamese forms on the test page                            | labels `Display name` and `Save` are not translated; the errors and notifications are                                                                                                                                              |
| "each page has its own title in the tab"                     | sign-in, `probe`, the overview in English and Vietnamese                                                                                                                                                                           |

### Left to the examples, in `apps/web/e2e/examples.spec.ts`

Moved as they were, to go with the samples in stage 5: "another try on the overview keeps the focus"; "a screen reader hears how many rows a search found"; "the dialog fits a short window and scrolls"; "the projects that came after another try get the focus"; the six tests of the projects on the overview; "/projects and /account end a session that the backend refuses"; the overview case of the ended session. `preferences`, `projects`, `new-project`, `users` and `drawer` did not change beyond the one line above.

### New, in `apps/web/e2e/probe.spec.ts`

- Only the e2e build holds the text `probe-page`; the normal build holds it in no script.
- A guest gets 307 from a test page.
- A page that needs a role answers 403 to others and names the role.
- A new item shows a taken name and a refused value at the field, a failure above the button, and then is listed.

## Findings

R1, full.

| #   | Level  | Finding                                                                       | Outcome                                                                                                                                                                                                                                                                                                                                    |
| --- | ------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Must   | `no-script.spec.ts` and `styles.spec.ts` of the merge opened an example page  | fixed: both open `probe`; `styles` looks for `.flex-wrap-reverse` of the sidebar                                                                                                                                                                                                                                                           |
| 2   | Must   | `load-in-parallel.ts` asked for the account page, whose 404 keeps the address | fixed: it asks for `probe` and wants 200                                                                                                                                                                                                                                                                                                   |
| 3   | Must   | classes of the test page existed only because the examples use them           | fixed: the e2e config adds `@source` for `e2e/`; the layout tests need the classes, so they stayed on the page                                                                                                                                                                                                                             |
| 4   | Must   | the dashboard's server command builds twice within 60 s                       | fixed: `timeout: 180_000`                                                                                                                                                                                                                                                                                                                  |
| 5   | Must   | "Remove the examples" in `add-a-feature.md` was no longer true                | fixed                                                                                                                                                                                                                                                                                                                                      |
| 6   | Check  | the normal and the broken build of the dashboard would run at once            | Ruling: they do not. Playwright 1.66.1 adds each web server as a plugin (`lib/runner/index.js:7332`), makes one task for each (`:6731`) and awaits the tasks in a loop (`:6509`), and a server's task ends when its URL answers. Cost if wrong: a switch or a test page in the normal build, which `probe.spec.ts` would report for a page |
| 7   | Should | the 503 of a session without an access token had no test                      | fixed, in "the overview greets while the sign-in service is down"                                                                                                                                                                                                                                                                          |
| 8   | Should | two `why:` comments named no outside fault                                    | fixed: deleted                                                                                                                                                                                                                                                                                                                             |
| 9   | Should | `hang` of the fake backend had no test                                        | fixed: removed                                                                                                                                                                                                                                                                                                                             |
| 10  | Minor  | the guest test asked two pages and not where the redirect leads               | fixed: all four, and `location`                                                                                                                                                                                                                                                                                                            |
| 11  | Minor  | `access` waited for a list item that is only the menu                         | fixed: the heading                                                                                                                                                                                                                                                                                                                         |
| 12  | Minor  | the dashboard's crash test reads the same heading in both languages           | fixed: it reads `html lang`                                                                                                                                                                                                                                                                                                                |

## Proof

On the tree of this pass, Windows 11, Node 26.15.1, `E2E_PORT=5400`.

| What                                              | Command                                                                                                                                                        | Result                                                              |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Checks                                            | `pnpm check`, `pnpm knip`, `pnpm test`                                                                                                                         | each exits 0                                                        |
| The whole chromium suite                          | `pnpm --filter web exec playwright test --project=chromium`                                                                                                    | 364 passed                                                          |
| The base without the examples                     | a throwaway copy, every spec but `projects`, `new-project`, `users`, `preferences`, `drawer`, `examples`, `redis`, `keycloak`, `keycloak-pages`, `leave-early` | 277 passed                                                          |
| The same copy, the mounted drawer                 | `playwright test --project=chromium drawer -g "mounted open"`                                                                                                  | 7 passed                                                            |
| The classes of the test page in that copy         | its CSS                                                                                                                                                        | holds `-ml-2.75` and `-mr-1.75`, which no file of `src` there names |
| The test of the normal build can fail (before R1) | the server output of the e2e build copied into the normal one                                                                                                  | failed and named the four files; passed again without it            |

The timeout of finding 4 was added after the suite and the copy ran. On the final tree the checks ran again, and `probe`, `no-script` and `styles` passed (9), which starts the servers with it.

What was edited in the copy: the folders `features/{account,preferences,projects,users}` and the routes `routes/_authed/{account,preferences,projects,users}.tsx` deleted; their four entries and icons taken out of `src/lib/menu.ts`; `src/routes/_authed/index.tsx` cut to a heading with the name of the account, without the display name and the projects. Nothing else. `pnpm check` and `knip` were not run in the copy: `components/table-pages.tsx` and `role-badges.tsx`, the messages of the examples and the display name in `packages/auth` stay behind there, and stage 5 moves them.

## R2, scoped

Snapshot: f08a499. `sdlc:reviewer`: all findings addressed, the ruling on the builds is right; one Minor, the steps for removing a single example, fixed in `docs/add-a-feature.md`. `must=0 should=0 minor=1`.

The Keycloak and Redis suites then ran against containers on this machine: both passed.

## Not proven

- `leave-early.spec.ts` (WebKit) did not run; it did not change.
- Linux: the specs that measure text and movement ran on Windows only.
- "the pages of the menu open without a connection" was not seen failing with the loading ahead switched off. The test beside it reads the requests and proves the loading ahead itself.
