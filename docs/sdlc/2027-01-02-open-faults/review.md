# Review: four open faults of the base

Base cf97c0f

Snapshot: ed9983b

Snapshot: 6d507e8 (after the fix pass)

Built by Claude Sonnet 5.6. R1 by `sdlc:reviewer` (Claude) and Gemini Neon. Verifier on Claude.

## Findings of R1

| #   | Level  | Finding                                                                                                                            | Outcome                                                                        |
| --- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | Must   | `status: 500` in the log was false for errors that are handled                                                                     | fixed: only `function` and `loader` get it; added to the spec as requirement 8 |
| 2   | Should | the list of writing routes used a regex that missed a spread, a computed key and an imported `server`, and hit a form or a comment | fixed: it reads the route's options with `parseSync`                           |
| 3   | Minor  | `skills.test.ts` still named the account page in Vietnamese                                                                        | fixed                                                                          |
| 4   | Minor  | the Keycloak theme did not read its `index.html` for classes                                                                       | fixed                                                                          |
| 5   | Minor  | Alt+click and other buttons were not left to the browser                                                                           | fixed                                                                          |
| 6   | Minor  | the text on `src/styles.css` stood under Fonts, away from the link to it                                                           | fixed: it moved, with the `cn` note                                            |

## Proof

| Requirement | Verifier | Evidence                                                                                                     |
| ----------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| S1          | PASS     | production builds, with and without JavaScript                                                               |
| S2          | PASS     | production builds, with and without JavaScript                                                               |
| S3          | PASS     | cross-site POST, PUT, PATCH and DELETE got 403 in both apps; the route list test failed on four added routes |
| S4          | PASS     | CSS 242160 (web), 242598 (dashboard) and 251709 (Keycloak theme) bytes                                       |
| S5          | PASS     | verifier's run on the first snapshot                                                                         |
| S6          | PASS     | verifier's run on the first snapshot                                                                         |
| S7          | PASS     | verifier's run on the first snapshot                                                                         |

The builder, after the fix pass: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `errors`, `dashboard-errors`, `no-script` and `log` e2e files, 38 passed. The verifier did not run again.

## Broken once

The new browser tests first ran on the unchanged source: 14 failed, 28 passed.

| Test                                                              | What was taken out                                                                    | What went red                                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `no-script.spec.ts`, missing page and dashboard missing page      | the fix (base)                                                                        | the title was `TanStack Start Starter`, not `Page not found`                                    |
| `no-script.spec.ts`, unavailable page                             | the fix (base)                                                                        | the title was `Account`, not `The service is unavailable`                                       |
| `no-script.spec.ts`, missing or broken page, and unavailable page | `match.status === "error"` in `start-handler.server.ts`                               | `TanStack Start Starter` for `Something went wrong`; `Account` for `The service is unavailable` |
| `no-script.spec.ts`, `/missing`                                   | `match._notFound` (the first version of the fix)                                      | the title was the app's                                                                         |
| `errors.spec.ts`, link instead of button                          | the fix (base)                                                                        | no link `Try again`                                                                             |
| `errors.spec.ts`, click with Ctrl                                 | the line that leaves a modified click to the browser                                  | both languages of "works again after another try"                                               |
| `errors.spec.ts`, click with Alt                                  | finding 5 not yet fixed                                                               | the click was not left to the browser, both languages                                           |
| `errors.spec.ts`, retry without a page load                       | `event.preventDefault()`                                                              | the mark on `window` was gone, both languages                                                   |
| `security.spec.ts`, write from another site                       | the fix (base)                                                                        | 404, not 403, in both apps                                                                      |
| `styles.spec.ts`                                                  | the fix (base)                                                                        | web's CSS held `.justify-items-start`                                                           |
| `server-functions.test.ts`, server routes that write              | a new route with a `POST` handler; `handlers` as a function; `handlers` with a spread | `apps/web/src/routes/api/x.ts` was not in the list                                              |
| `server-functions.test.ts`, which options may write               | the old regex                                                                         | 9 cases and the unwritten options                                                               |
| `log.server.test.ts`, status 500                                  | the fix (base)                                                                        | the line had no `status`                                                                        |
| `log.server.test.ts`, `route` and `console` without a status      | finding 1 not yet fixed                                                               | both were written as 500                                                                        |

## Measured

CSS after `vite build`, bytes raw and gzip at level 9, first snapshot:

| App            | Before         | After          |
| -------------- | -------------- | -------------- |
| web            | 243501 / 35108 | 242160 / 34777 |
| dashboard      | 243531 / 35117 | 242598 / 34874 |
| keycloak-theme | 252451 / 36735 | 251709 / 36532 |

`cn`, tried with the installed version: `cn("text-title", "text-muted-foreground")` gives `text-muted-foreground`, the other order gives `text-title`, and `cn("text-(length:--text-title)", "text-muted-foreground")` keeps both.
