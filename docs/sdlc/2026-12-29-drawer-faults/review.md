# Review: faults of the drawer that the first shop on the kit found

Status: closed. R1: no finding for the drawer; a scoped review read `openAs`: no finding. Base `309225e`, snapshot `639c032347`.

Look chosen: existing pattern, the drawer of `8358acb`; only the color of its handle changed.

## R1, full, snapshot `aeae0f71c5`

Must 0, minor 0. The one Should is about the test for pages that jump: [its record](../2026-12-29-shift-in-pixels/review.md).

## What was found in the kit

| #   | Fault                                  | In the kit                                                                                                                                                                                                                                         |
| --- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | starts at the right edge of a phone    | not on the screen: mounted by a click, a timer, a transition, `flushSync`, a lazy component and with the page, it was at the bottom from its first frame. The cause is there: the first render on a phone got the answer "wide". Fixed at the hook |
| 2   | no opening when mounted open           | yes, one place in all frames                                                                                                                                                                                                                       |
| 3   | a second Back closes it while it saves | not in "New project", which holds `open` itself; yes when `open` is taken out of it. Now the type refuses that                                                                                                                                     |
| 4   | the focus in the field for a finger    | yes                                                                                                                                                                                                                                                |
| 5   | jumps off the screen with less motion  | yes, from 652 to 846 px at once                                                                                                                                                                                                                    |
| 6   | the handle cannot be seen              | yes, 1.17:1 in light and 1.12:1 in dark                                                                                                                                                                                                            |

## Broken once

| Test                                       | Taken out or put in                                                   | What turned red                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/drawer.spec.ts`              | the old hook                                                          | "knows its window in its first render at 390 px": Wide                                            |
| `apps/web/e2e/drawer.spec.ts`              | the old `drawer.tsx`                                                  | both "slides in", "takes the focus itself", both "with less motion the drawer fades in its place" |
| `apps/web/e2e/drawer.spec.ts`              | `open` of `new-project-dialog.tsx`                                    | "cannot close a form that sends, not even the second time"                                        |
| `apps/web/e2e/drawer.spec.ts`              | `starting:opacity-0` of the overlay and of the panel with less motion | both "slides in", "fades in its place with less motion"                                           |
| `packages/ui/src/__tests__/drawer.test.ts` | the old type of `ResponsiveDrawer`                                    | `pnpm exec vp check`: both expectations                                                           |
| `packages/ui/src/__tests__/tokens.test.ts` | `after:bg-muted`                                                      | "the handle of a drawer shows on it", in both themes                                              |

"gives the focus to its field for a mouse" and "knows its window" at 1280 px were green on the old code too: they hold what must not change.

## Proof

Made by the builder on snapshot `639c032347`. The verifier passed all 10 requirements of both records on snapshot `aeae0f71c5`: 27 tests in the browser, 62 of `packages/ui`, and the `CloseWatcher` of Chromium itself, which held the form four times.

| Requirement                   | Result  | Evidence                                                                                                                                 |
| ----------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 2, 4, 5                    | PASS    | `apps/web/e2e/drawer.spec.ts` in Chromium on Windows and in the Linux image of Playwright                                                |
| 3                             | PASS    | `apps/web/e2e/drawer.spec.ts` with a `CloseWatcher` that the test replaces; `packages/ui/src/__tests__/drawer.test.ts` with `pnpm check` |
| 6                             | PASS    | `packages/ui/src/__tests__/tokens.test.ts`; pictures at 390 px in both themes were looked at                                             |
| All checks                    | PASS    | `pnpm check` 6 s, `pnpm knip` 4 s, `pnpm test` 49 s, exit 0; `E2E_PORT=5840 pnpm exec playwright test`: 346 passed, 81 s                 |
| A real phone                  | NOT RUN | no phone here                                                                                                                            |
| Tests with Keycloak and Redis | NOT RUN | CI runs them                                                                                                                             |

A swipe with less motion was tried by hand: the drawer follows the finger to 782 px and fades there.

## Seen beside it

For a moment while the dashboard starts, its menu button is there twice, with the old hook and with the new one, at 390 and 1280 px, in Chromium on Linux. `openAs` met that moment in 5 of 240 starts and failed. After R1, in a commit of its own, `apps/web/e2e/helpers/sign-in.ts` waits for one menu button that is enabled, as the first shop does: 240 of 240 starts passed there. Why the button is there twice is still open.
