# Review

Base: `ffa96a2`. Snapshots: R1 `e56a13e`, R2 `769eae0`. Budget: R1 by two readers, at most two scoped reviews; two rounds used. Built by Gemini Neon in a worktree of its own; the tests, the lint rule and the guides by Claude, who joined the two.

Look chosen: the drawer of shadcn, unchanged in its sizes and colors. The dialog was the only other version.

## Before R1

The tests that Claude wrote without seeing the drawer found one fault: the focus went to the panel and not into the field, because the Drawer of Base UI differs there from its Dialog. It now does the same as the Dialog: the field for a mouse or a key, the panel for a finger, so that no keyboard jumps up.

## R1, full

Claude Opus 5.6: must 0, should 2, minor 2. Gemini Neon: must 1, should 1, minor 1.

| #   | Finding                                                                 | By     | Fix                                    |
| --- | ----------------------------------------------------------------------- | ------ | -------------------------------------- |
| 1   | Must. On a phone Tab goes against the order in which the buttons stand  | Gemini | both buttons in one row, on both sizes |
| 2   | Should. No test for a long form, nor for a press outside while it sends | Gemini | both tested                            |
| 3   | Should. No test for opening again before the drawer is gone             | Claude | tested                                 |
| 4   | Should. `ui-flow` lost a reason to make room for a link                 | Claude | it is back                             |
| 5   | Minor. A `ref` from outside would replace the inner one                 | Gemini | the type refuses it                    |
| 6   | Minor. The keyboard of a phone covers the buttons                       | Claude | the footer moves up with it            |
| 7   | Minor. Back on Android throws the text away                             | Claude | it keeps it                            |

## R2, scoped

Claude Opus 5.6. All seven closed. Must 0, should 0, minor 0. Verdict: ship. It saw one run in which the page had no styles because a test server answered 502 for them, and 48 good runs after it. Changed after R2: one sentence in `docs/ui.md` that repeated half of the rule now links to it.

## Broken once

| Test                                        | Taken out or put in                                                                                                                                     | What turned red                                                                                                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/drawer.spec.ts`               | run on the old dialog; then on the drawer without its form key, without the stop while it sends, without the scrolling part and without the first focus | 4 of 6 on the dialog; 8 of 12 on the broken drawer. The tests for the order of the buttons and for the keyboard were red before findings 1 and 6 were fixed |
| `tooling/__tests__/lint-boundaries.test.ts` | the rule before the drawer was joined                                                                                                                   | `pnpm check` refused `new-project-dialog.tsx`                                                                                                               |

## Proof

Made on snapshot `769eae0`.

| Requirement                                 | Result  | Evidence                                                                                                                |
| ------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1. One drawer, two places                   | PASS    | `apps/web/e2e/drawer.spec.ts`; `apps/web/e2e/access.spec.ts` for a window of 320 x 256 px                               |
| 2. The form behaves as before               | PASS    | `apps/web/e2e/new-project.spec.ts`, unchanged                                                                           |
| 3. and 4. Closing and the text              | PASS    | `apps/web/e2e/drawer.spec.ts`, with real touch events                                                                   |
| 5. Keyboard and size of the text            | PASS    | `apps/web/e2e/drawer.spec.ts`, with a keyboard that is simulated through the visual viewport                            |
| 6. Focus                                    | PASS    | `apps/web/e2e/drawer.spec.ts`                                                                                           |
| 7. Rule for the next agent                  | PASS    | `tooling/__tests__/lint-boundaries.test.ts`, `tooling/__tests__/docs-links.test.ts`, `tooling/__tests__/skills.test.ts` |
| Look                                        | PASS    | pictures at 1280 and 390 px, light and dark, and the x-ray of `apps/web/e2e/state-boxes.spec.ts`                        |
| Size                                        | PASS    | the file with the form and the drawer is 14.2 kB with gzip: `gzip -c` on the build. Not compared with the dialog        |
| All checks                                  | PASS    | `pnpm check`, `pnpm knip`, `pnpm test` exit 0; `pnpm test:e2e`: 334 passed                                              |
| A real phone: its keyboard, Back on Android | NOT RUN | no phone here                                                                                                           |
