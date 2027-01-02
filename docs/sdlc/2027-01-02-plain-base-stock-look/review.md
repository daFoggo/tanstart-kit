# Stock look

Stage 4 of [the plan](../2027-01-02-plain-base/plan.md), requirements 1 to 4 of [the spec](../2027-01-02-plain-base/spec.md). Lane L, risky: `packages/core`, `apps/keycloak-theme`, the sign-in page. Built by Claude Opus 5.6.

Status: closed after R2

Base: `5776396`

Snapshot: `89d1840` (R1, two readers and a verifier; merge-base `ad1e844`)

Counts: R1 5 must, 7 should, 4 groups of minor

## Built

- `packages/ui/src/components` holds 28 files as `shadcn` writes them, and `hooks` and `lib` too. Lint and the formatter leave them alone. What nothing imports is gone, and with it seven packages.
- `packages/ui/src/custom` holds what shadcn lacks, put together from stock parts: page, state page, form, failure alert, nonce, toaster, sidebar.
- The theme is the neutral one of shadcn. [Four tokens differ](../../product/design-system.md#what-differs-from-shadcn), each because of WCAG.
- Landing, sign-in, the dashboard, its four examples and the pages of Keycloak follow the blocks of shadcn. The dashboard has a header with the menu button and a breadcrumb.
- A form that creates something opens in the stock `Dialog`. A press outside keeps the text; Escape and "Cancel" throw it away, as before.
- No English word is left on a Vietnamese page: `apps/web/e2e/own-language.spec.ts` reads names, titles and text, with the menu, the dialog and a toast open. It was seen failing on "breadcrumb", "Close" and "Close toast".
- New lint rule `markup/merge-variants`. Lint no longer refuses a raw `<a>` in an app, because the stock link that looks like a button is one.

## Screens

| Page                                             | Who opens it and why                   | Beside what                          | Differences kept, and why                                                                                        |
| ------------------------------------------------ | -------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/routes/index.tsx`                  | a visitor, to sign in                  | none: one title, one button          | the language and the theme at the top right                                                                      |
| `apps/web/src/routes/login.tsx`                  | a visitor with an account              | `login-01`                           | a link home below the card; a button that shows the password                                                     |
| `apps/dashboard/src/routes/_authed/index.tsx`    | a person who signed in, to go on       | `sidebar-07`, card of `dashboard-01` | no team switcher and no rail: there is one team; the header keeps 48 px when the sidebar folds, so nothing moves |
| `apps/dashboard/src/routes/_authed/projects.tsx` | the same person, to find a project     | the table of `dashboard-01`          | white head row, as in the table guide of shadcn                                                                  |
| `apps/keycloak-theme/src/login/template.tsx`     | a person who signs in through Keycloak | `login-01`                           | as the sign-in page                                                                                              |

## R1, and what was done

"Red first" means that the test was seen failing on the fault.

| #   | Finding                                                | Done                                                                                                                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | the chosen language looks like the other in dark       | the chosen one is `muted`, the other has no fill, as in the theme switch; web, dashboard, Keycloak. Red first, `theme.spec.ts`                                                                                                                                                                                           |
| 2   | controls cut off at 200% text                          | names of theme and language stand apart and wrap; "All projects" goes below its title and wraps; so does the link to the dashboard. `findTooWide` reports every control past a clipping parent. `ratio: 1` is back. Red first at 320 and 390 px                                                                          |
| 3   | a theme that was not saved says so in a third column   | `flex-wrap` on the row, in Preferences and the probe form. Red first, `layout.spec.ts`                                                                                                                                                                                                                                   |
| 4   | Escape twice; tooltips over names                      | a menu link has no tooltip while the sheet is the sidebar. Both red first, `layout.spec.ts`                                                                                                                                                                                                                              |
| 5   | the guide for `chart` does not work                    | the stock file stays; without `color` in its `config` it writes no `<style>`, so it needs no nonce. Followed from the text in a throwaway clone with `chart` and `input-otp`: check, knip, test and build pass, and in Chromium the policy blocks nothing, light and dark                                                |
| 6   | a button that waits looks as before                    | spinner on "Try again" and "Sign out"; no hand cursor with `aria-disabled`. Red first. The hover color stays, as on every submit button                                                                                                                                                                                  |
| 7   | the password field is dimmed before hydration          | true in the browser. The eye button is hidden until it works, instead of disabled. Red first, `no-script.spec.ts`                                                                                                                                                                                                        |
| 8   | weak focus on Keycloak                                 | measured: links, choices and the eye button draw the outline of the browser in `--ring`, 4.74 light and 3.78 dark, so they stay. "Remove" was weak, and so was every `outline` button in dark (1.48, `dark:border-input` wins): one rule in `globals.css` gives both the ring in all three apps. Red first for `outline` |
| 9   | the dialog test never read the text                    | it reopens and reads it. Back: focus on the opener after Escape and Cancel, Cancel then open at once, 16 px on a phone. All passed without a change                                                                                                                                                                      |
| 10  | the page bar pulses with reduced motion; is it there?  | it stands still now, red first. It shows: with data held, 1280 x 2 px at the top, hidden for 300 ms, opacity 1 when read after 550 ms. 2 px are easy to miss. `connection.spec.ts` keeps both                                                                                                                            |
| 11  | lint names parts that are gone; `<a href="/projects">` | the message says "or add it with shadcn"; new rule `markup/no-reload`, also for template strings                                                                                                                                                                                                                         |
| 12  | own-language leaves out pages                          | `/vi/` signed in and the tooltips of the folded sidebar; no English word found                                                                                                                                                                                                                                           |
| 13  | app title                                              | ellipsis, and room for the close button; looked at, also at 200%                                                                                                                                                                                                                                                         |
| 14  | toaster                                                | shows the button of an action; the guide says that only `success` has an icon, because a toast is for good news only                                                                                                                                                                                                     |
| 15  | what nothing imports                                   | the guide names `code-block` and `alert-dialog`, and why they stay                                                                                                                                                                                                                                                       |
| 16  | small things                                           | `projects_by` removed; `tokens.test.ts` also measures on popover; import path of `useNonce`; a nested page keeps its section in the breadcrumb, as a link; the open account menu shows the whole email                                                                                                                   |

Not tried in a browser, because nothing here uses them yet: a toast with an action, the breadcrumb of a nested page. The long email was not tried either.

Left as agreed: Back on Android, the Tab order of the stock footer, the border of a field.

Pictures after the fixes: preferences, overview, sidebar, account menu, landing and sign-in, light and dark, and at 320 px with 200% text in both languages. They showed two things that no test did: on a card in dark the two languages were still almost the same, and the wrapped link stood left.

## Removed tests, and why

| Test                                                                                         | Why                                                                                                                |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `apps/web/e2e/drawer.spec.ts`, `packages/ui/src/__tests__/drawer.test.ts`                    | the drawer is gone. What holds for a dialog too is in `apps/web/e2e/dialog.spec.ts`                                |
| `packages/ui/src/__tests__/dialogs.test.ts`                                                  | it read classes in our own dialogs. One rule in `globals.css` lets a tall dialog scroll; `dialog.spec.ts` tries it |
| "a corner runs parallel to the corner around it" in `access.spec.ts`                         | concentric corners were the old taste                                                                              |
| corners, text columns and table columns in `state-boxes.spec.ts`                             | the alignment of hidden boxes was the old taste. Overlap, leaving the window and centred icons stay                |
| the width of the tray in `landing.spec.ts`                                                   | there is no tray                                                                                                   |
| the surfaces, the card on its frame, the handle of a drawer, faint rings in `tokens.test.ts` | the old taste, or parts that are gone. Every pair of colors is still measured                                      |
| "an app opens a form in a drawer" in `lint-boundaries.test.ts`                               | the rule is gone                                                                                                   |

## Less than before

- On a phone the stock footer of a dialog shows the main button above "Cancel", and Tab reaches "Cancel" first.
- Back on Android leaves the page instead of closing the dialog: only the drawer listened to it.
- With large text in a window wider than 768 px, Ctrl+B does not open the sidebar; its button does.
- A focus ring is a solid border in `--ring` with a halo at half strength; the tests measure the border.
- The border of a stock field has 1.25:1.

## Proof

On the final tree, with `feat/optional-integrations` merged:

| Requirement                           | Check                                                                                                                                               | Result                                                                                               |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1 stock files                         | `shadcn add -y -o` with the 28 names, in a clone of the committed tree                                                                              | PASS: `git status` and `git diff` are empty                                                          |
| 2 theme                               | `tokens.test.ts`; the stock value of each of the four tokens put back                                                                               | PASS: each of them fails the test                                                                    |
| 3 old look gone, access kept          | `pnpm check`, `pnpm knip`, `pnpm test`                                                                                                              | PASS: each exits 0                                                                                   |
| 3                                     | the whole chromium suite                                                                                                                            | PASS: 373 passed, after the fixes of R1                                                              |
| 3                                     | the Keycloak specs, against an image with the new theme on port 8081 and a mailbox of its own, the two ports changed in the specs for this run only | PASS: 20 passed, after the fixes of R1 with a new image                                              |
| 3                                     | `E2E_REDIS=1` against the same image                                                                                                                | PASS: 6 passed, after the fixes of R1                                                                |
| 4 Vietnamese                          | `own-language.spec.ts` on a desktop and a phone                                                                                                     | PASS, and seen failing with three stock names put back                                               |
| the look                              | 130 pictures at 1440 and 390 px, light and dark, beside the blocks of shadcn                                                                        | looked at; the missing border of outline links and an alert in a border inside a card came out of it |
| WebKit, a real phone, a screen reader |                                                                                                                                                     | NOT RUN: not available here; CI runs the WebKit spec                                                 |

| Styles, before R1 | before              | after               |
| ----------------- | ------------------- | ------------------- |
| web               | 242160 (34879 gzip) | 121505 (18793 gzip) |
| dashboard         | 242598 (34983 gzip) | 122210 (18930 gzip) |
| theme of Keycloak | 251709 (36665 gzip) | 129313 (20370 gzip) |

Not explained: in the first run of the picture script the tab of a phone page crashed. 279 further visits to those pages, four at a time, did not repeat it.

## R2, scoped

Snapshot: 1ee2ae5. `sdlc:reviewer`: all twelve findings addressed. `must=0 should=0 minor=1`.

- Minor, fixed: `markup/no-reload` refused a link to a file; one with `download` passes now.
- Outside its scope, fixed: a skeleton pulsed with reduced motion.
- Outside its scope, not a fault: the text of "Create project" was estimated too wide for 320 px at 200% text. It fits; `dialog.spec.ts` measures it now.
