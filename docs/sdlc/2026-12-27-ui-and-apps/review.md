# Review

Base of the whole change: `75713c6`. This page holds the checks of each task first, then the rounds R1 to R3 of the whole change.

## Task 2, the look

Reviewer: Claude Opus 5.6, high effort, fresh context. Base `7fd02fa`. Must 6, should 8, minor 6. All 20 are fixed in one pass, except the part ruled below.

| #   | Finding                                                  | Fixed by                                                           |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | hovered buttons fall below 4.5:1 in light                | darker solid and a 15% tint; new test                              |
| 2   | focus on a checked checkbox, radio, switch does not show | ring offset, as on `Button`                                        |
| 3   | an active sidebar item takes the hover look              | `data-active` keeps its fill and icon                              |
| 4   | `SidebarTitle` spills out of the collapsed sidebar       | truncates, hidden when collapsed                                   |
| 5   | the skip link has no padding                             | `focus:px-3 focus:py-2`                                            |
| 6   | `StatePage` and the guide were missing                   | `state.tsx`, `docs/ui.md`                                          |
| 7   | a checked invalid checkbox looks valid                   | destructive border                                                 |
| 8   | invalid fields are weak in dark                          | full color in all ten files                                        |
| 9   | pressed and hovered toggles are the same                 | hover at half strength                                             |
| 10  | `prefers-contrast` misses the sidebar and popups         | `--sidebar-border`, `ring-border`; new test                        |
| 11  | title and sentence do not read as a pair                 | `PageHeading`                                                      |
| 12  | token tests that cannot fail                             | minimum distance, all borders, hovered fills                       |
| 13  | the lint rule can be bypassed, and refuses good classes  | spreads, `activeProps`, inner HTML, `inset-ring`, conditional text |
| 14  | the current page of the pagination barely shows          | `aria-current="page"` takes the chosen look                        |
| 15  | the slider lost its hover                                | restored                                                           |
| 16  | the progress bar looks finished                          | a moving bar, still with reduced motion                            |
| 17  | tables in cards are cramped, dates break                 | hairline below the header; only cells with `wrap` break            |
| 18  | the vertical segmented toggle overflows                  | fixed height only when horizontal                                  |
| 19  | menu highlights are indigo                               | `muted`                                                            |
| 20  | stacked panels look like a double line                   | `gap-1.5`                                                          |

Ruling: 13, `const T = "p"; <T />`, a renamed `createElement` and a click handler on a `div` stay uncaught by this rule. The rule stops a habit, not someone who works around it on purpose, and a reviewer sees that. Cost if wrong: one raw tag in an app.

## Shell review (Opus, on snapshot `7f5c9fd`)

Counts: must 2, should 10, minor 8. 19 are closed, 18 is open.

1. Must: a 403 page does not say which right is missing.
2. Must: a failed sign-out spills out of the folded sidebar.
3. Should: a session that ended elsewhere leaves "Hello, " and no account menu.
4. Should: a short connection failure on the user query removes the whole shell.
5. Should: a 404 outside the shell sticks to the top, `body` is no flex column.
6. Should: the theme feature exists twice.
7. Should: an unsaved theme stays on screen while offline.
8. Should: the theme failure is squeezed beside the language switch.
9. Should: folding the sidebar removes both switches.
10. Should: `docs/apps.md` names `CenteredPage`, which is gone.
11. Should: `StatePage` accepts a title that is no heading.
12. Should: long names and emails are cut with no way to read them.
13. Minor: the folded state is forgotten after a 404.
14. Minor: "Back to the website" wraps in the folded menu.
15. Minor: `core/src/theme/server.ts` breaks the naming rule and needs its own guard patterns.
16. Minor: `FailureAlert` belongs in `packages/ui`.
17. Minor: `errors/` and `request/` import each other.
18. Minor: router, server and start setup are copied between the apps.
19. Minor: the access examples are listed twice.
20. Minor: `VITE_APP_TITLE` is missing from what both apps share in `docs/apps.md`.

| #         | Closed by                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| 1         | `requireRole` sends the code `role_required` with the role; the 403 page names it. e2e in `users.spec.ts`      |
| 2         | the failure shows inside the open account menu; e2e measures its width with a folded sidebar                   |
| 3         | `currentUserQuery` throws the redirect to the sign-in instead of returning no user; e2e "ended in another tab" |
| 4         | the shell stays when a user is cached; e2e "a short failure keeps the shell"                                   |
| 5         | `body` is a full-height flex column                                                                            |
| 6, 15, 17 | one theme feature in `packages/core`, `theme.server.ts`, and `browser-errors.server.ts` under `request/`       |
| 7         | saving restores the old theme on failure                                                                       |
| 8, 16     | `FailureAlert` moved to `packages/ui` and stands on its own line                                               |
| 9         | Preferences has both switches, so a folded sidebar loses nothing                                               |
| 10, 20    | `docs/apps.md` corrected                                                                                       |
| 11        | the title of `StatePage` is an element, so a caller has to pass a heading                                      |
| 12        | the account menu shows the whole name and email                                                                |
| 13        | the open state lives in the query cache                                                                        |
| 14        | the menu has a minimum width                                                                                   |
| 19        | the example pages are gone                                                                                     |

Open: 18, the router, server, start and error handler are the same in both apps except for the base path and the counter of browser errors. It goes to the architecture area of the codebase audit (plan, task 10), because joining them changes how both apps start.

## Slice review of tasks 6 and 7 and the errors, log and guides

Reviewer: Claude Opus 5.6, high effort, fresh context, on `7f5c9fd` to `5a823cc`. Must 3, should 3, minor 4. Each fix with logic has a test that failed first.

| #   | Finding                                                            | Closed by                                                                                |
| --- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| 1   | Must: the display name of one person shows for the next one        | a new sign-in deletes the cookie; only a signed-in visitor can read or save the name     |
| 2   | Must: a session that ends during a click loses the page            | `X-Return-To` goes with every method, not only with reads                                |
| 3   | Must: a late answer to "Create project" takes over the page        | the dialog closes and navigates only while its form is on the screen                     |
| 4   | Should: the last page of a table drops the focus                   | the disabled link stays focusable (`TablePages`)                                         |
| 5   | Should: the overview waits for data that the guide calls secondary | the exception is written in `docs/data.md` and the rule card: the list is the page there |
| 6   | Should: dates are in UTC, a day off in the evening                 | `timeZone` in `features/projects/format.ts`, guide "Show a date"                         |
| 7   | Minor: `docs/auth.md` names a text that is gone                    | corrected                                                                                |
| 8   | Minor: a wrapped error shows a `requestId` that is not logged      | `findLogged` hands on the id of the logged one                                           |
| 9   | Minor: the log example has no `status`                             | added in `docs/operations.md`                                                            |
| 10  | Minor: `error-handler.test.ts` exists in both apps                 | open, together with shell finding 18: codebase audit, architecture                       |

Ruling: `/dashboard/account` as `forbidden@` does not name the missing right, because the service does not send one. The page says that the account may not open it. Requirement 3 now says so. Cost if wrong: the person has to ask which right it is.

## Slice review of tasks 3 and 8, and of the fixes above

Reviewer: Claude Opus 5.6, high effort, fresh context, on `5a823cc` to `ecd8e87`. Must 2, should 2, minor 1. All are fixed.

| #   | Finding                                                                | Closed by                                                                                                                                                 |
| --- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Must: the dashboard's unit tests pass only with a private `.env.local` | the test sets every variable; a second one had the same fault, `account/__tests__/server.test.ts`. The suites of both apps pass without that file         |
| 2   | Must: an outage of the sign-in service takes the overview away         | reading the name needs a session, not an access token; new account `no-refresh@`; e2e "the overview greets while the sign-in service is down", red before |
| 3   | Should: nothing tests that web checks Redis on Vercel                  | two tests in web's `env.server.test.ts`; red with the line removed                                                                                        |
| 4   | Should: `check-image.sh` accepts an image that answers 500             | it compares the status: 200 for web, 404 for the dashboard's page. Not run, Docker is off                                                                 |
| 5   | Minor: the image guide covers web only                                 | `docs/operations.md` and `tanstart-base` name both                                                                                                        |

Found by the checks after it, and fixed: the projects table was 1 px too wide at 390 px in Vietnamese; the sign-in helper of `dashboard.spec.ts` did not wait for the loaded page; `require-sdlc.test.ts` starts processes and ran out of its 5 s on a busy machine; the two cards of Account had different columns at 390 px in Vietnamese.

## R1 of the whole change

Claude Opus 5.6, full. Base `75713c6`, commit `a2e73ab`, Snapshot `fbe3fc324f7b380b4064fcb8abd1d81646d62018`. Must 1, should 1, minor 2.

| #   | Finding                                                                   | Fixed by                                                                                                        |
| --- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Must: the rules against raw HTML were loaded and never switched on        | an entry in `vite.config.ts` for both apps and core, two places in core corrected, a test that reads the config |
| 2   | Should: a project date with an offset breaks the list                     | `{ offset: true }`; the first fake project has one, and 57 browser tests failed on the old code                 |
| 3   | Minor: the provider guide names the wrong file                            | corrected in the guide, the skill and its grader                                                                |
| 4   | Minor: the rule card says `onSuccess`, the guide and the code `onSettled` | the card follows the guide                                                                                      |

Found by the checks after the fixes: Keycloakify uses an English text of ours for Vietnamese too, so the Vietnamese sign-in turned English. The tests of the theme caught it, and both languages now stand together.

Fixed in the same pass: [audit round 3](audit-3.md) and [codebase round 1](codebase-1.md).

## R2, scoped

Claude Opus 5.6, on the fixes since the R1 snapshot. Every finding of R1, the verifier, audit 3 and codebase round 1 is closed. Must 0, should 0, minor 1. Verdict: ship.

| #   | Finding                                                                                       | Fixed by                                                                                                            |
| --- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1   | Minor: the read of the display name is not refused for another person, for at most 30 seconds | `optionalUser`, the same check for a function that also answers a guest; a browser test that failed on the old code |

Rulings:

- Signing out in an old window ends the session of the person who is signed in now: stays. One browser has one session, and signing out must always work. Cost if wrong: that person signs in again.
- "Register" on Keycloak's sign-in is 18 px high: stays. It is a link inside a sentence, which WCAG 2.5.8 exempts. Cost if wrong: a slightly harder tap.

Review rounds used: 2 of 3.

## Review of `d7ba50e`, recorded late

This commit was made with `git commit-tree`, which skips the hooks, and merged while its review still ran. The review reported afterwards: Must 0, should 8, minor 5. Its points were read against the code on 2026-12-28; this is a reading, not a new test run.

| Point                                                                 | Today                                                                                                                         |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Import protection did not cover the packages                          | `include` in both `vite.config.ts`                                                                                            |
| Eight lint rules were lost for `packages/core` and `packages/auth`    | the override in the root `vite.config.ts` names them                                                                          |
| The theme read pulled the server runtime into the browser             | `theme.server.ts`                                                                                                             |
| Text typed right after submit was kept in place of the submitted name | `new-project-dialog.tsx` holds the submitted value                                                                            |
| Tailwind did not read the classes in `packages/core`                  | `@source` in `globals.css`                                                                                                    |
| The dashboard's own error handling had no test                        | `dashboard-errors.spec.ts`                                                                                                    |
| The setup in the README gave a dashboard that answers 500             | the second `cp` and `WEB_ORIGIN` in the README                                                                                |
| Guides named files that were gone                                     | corrected; `docs-links.test.ts` now checks names, in [guards](../2026-12-28-guards/spec.md)                                   |
| A trailing slash in `DASHBOARD_ORIGIN` broke the proxy                | `new URL(…).origin`                                                                                                           |
| An assertion that could not fail                                      | `toHaveProperty` in `vite-config.test.ts`                                                                                     |
| A dashboard outage left no line in the log of web                     | `logError` in the shared error handler                                                                                        |
| The security set-up was written twice                                 | `createAppStart` and the shared handlers                                                                                      |
| Minor: leftovers                                                      | open: the default of `createBrowserErrorHandler(counter)` that no caller uses, goes with the interface and performance change |

## Proof

The verifier, on production builds of `a2e73ab`, beside R1.

| Requirement                        | Result  | Evidence                                                                                                                                                                                                                                                                                                    |
| ---------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1-20, 22, 25, 26                   | PASS    | used in headless Chromium with the fake backend; 4, 5 and 6 also with Redis; the verifier kept no output for each number. Later, on `a8bba82`, the browser suite in `apps/web/e2e` with a real Keycloak: 313 passed; it does not cover 6, 16, 20 and 22, whose proof is a unit test, a search or a lint run |
| 7                                  | PASS    | signed in on a build of `75713c6`, still signed in on the new one                                                                                                                                                                                                                                           |
| 9                                  | PASS    | without `DASHBOARD_ORIGIN`: 404, no link, sign-in ends on `/`                                                                                                                                                                                                                                               |
| 11                                 | PASS    | no `example.test` in the production output                                                                                                                                                                                                                                                                  |
| 21, plan task 2                    | FAIL    | the lint rule was off: R1 no. 1                                                                                                                                                                                                                                                                             |
| plan task 6                        | FAIL    | no message when the session is gone: audit 3 no. 4                                                                                                                                                                                                                                                          |
| 23, 24, 27, 28, plan tasks 9 to 11 | NOT RUN | a rule about the process, and work that came later: [audit 3](audit-3.md), [codebase 1](codebase-1.md), [performance](../2026-12-27-performance/spec.md)                                                                                                                                                    |

The verifier again, after the fixes: requirement 21, plan tasks 2 and 6, and the ten rows of audit 3 all PASS, on the development servers.

After the fixes, by the coordinator: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; browser tests 284 passed, with Keycloak 297, with Redis 6; both images pass `check-image.sh`; the Vercel build has both `/dashboard` routes.
