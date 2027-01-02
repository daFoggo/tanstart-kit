# Stock look

Stage 4 of [the plan](../2027-01-02-plain-base/plan.md), requirements 1 to 4 of [the spec](../2027-01-02-plain-base/spec.md). Lane L, risky: `packages/core`, `apps/keycloak-theme`, the sign-in page. Built by Claude Opus 5.6.

Status: waits for review

Base: `5776396`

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
- A focus ring is a solid border in `--ring` with a halo at half strength; the test measures the border.
- The border of a stock field has 1.25:1.

## Proof
