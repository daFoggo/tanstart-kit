# Review

Base: `918df54`. Snapshots: R1 `94a0dd7`, R2 `6095adf`, R3 `63c0d58`. Budget: R1 and at most two scoped reviews; all three used.

## Audit of the pictures, before R1

Claude found 4 things and Gemini Neon 9. Five were fixed, see "What was measured first" in the spec. The rest are rulings:

- Ruling: the first card of the preferences has 16 px inside and the rows below 12 px. The larger one holds a form, the others one line each; both are sizes of the stock components. Cost if wrong: 4 px on one page.
- Ruling: the first row of the account is 4 px higher than the others. It holds a button of 32 px, the others text. Cost if wrong: none that a test would see.
- Ruling: menu items touch and the page buttons stand 2 px apart. Stock spacing; the backgrounds never show at the same time. Cost if wrong: a gap in the shared component.
- Ruling: the buttons in a field of 40 px are 24 px. That is the smallest size that WCAG 2.2 asks for, and the field itself opens with a click beside them. Cost if wrong: one size in `input-group.tsx`.

## R1, full, by two readers

Claude Opus 5.6: must 2, should 0, minor 1. Gemini Neon: must 3, should 1, minor 1. The verifier, who saw neither, failed four requirements for the same reasons. Together:

| #   | Finding                                                                                                                    | By               | Fix                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------- | ---------------- | ---------------------------------------------- |
| 1   | Must. The measurement of icons skips each button that is named by `sr-only` text, the menu button of every page among them | all three        | it reads what is drawn, not `innerText`        |
| 2   | Must. A moved test file with the same limit is refused                                                                     | Claude, verifier | the limits of removed files count for new ones |
| 3   | Must. A blank quotation passes, and so do "a" and "."                                                                      | Gemini, verifier | a quotation has two words                      |
| 4   | Must. A repeated line of a checklist is not seen, and link texts count                                                     | Gemini, verifier | both, the second half after R2                 |
| 5   | Should. The spec quotes an example that its own rule refuses                                                               | Gemini           | text in quotes is no citation                  |
| 6   | Minor. A full stop after the last number makes good evidence fail                                                          | Claude           | a number ends in a digit                       |
| 7   | Minor. A limit on its own line, with `1e+3` or with a comment is not seen                                                  | Gemini           | it is                                          |

## R2, scoped

Claude Opus 5.6. Must 0, should 1, minor 2.

| #   | Finding                                                      | Fix                                    |
| --- | ------------------------------------------------------------ | -------------------------------------- |
| 4   | Should. "See [a page](a.md)" in two guides is still reported | words inside a link do not count       |
| 8   | Minor. A quotation such as "--- \|" passes                   | the two words hold a letter or a digit |
| 9   | Minor. A removed file excuses a changed limit elsewhere      | it excuses only a new file             |

## R3, scoped

Claude Opus 5.6. Must 0, should 1, minor 0. Findings 4, 8 and 9 closed.

| #   | Finding                                                                               | Fix                                                                                                                  |
| --- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 10  | Should. The new case for "--- \|" cannot fail, because its document has no such marks | the document has them. With the rule of before R3 put back the test is red. One line of a test, read by nobody again |

## Broken once

| Test                                   | Taken out or put in                                                                                                                                                                                                                                                                                                                                              | What turned red                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `apps/web/e2e/state-boxes.spec.ts`     | the two original faults: search button 2.2 px, "Next" 7 px; then one fault for each measurement: page buttons that overlap by 6 px, menu buttons 4 px outside, the trigger 4 px off in its corner, "All projects" and the sort buttons 11 px off their text, chevrons 4 px and the icon of the menu button 8 px off the middle; limit 1.5, healthy 1, broken 2.2 | the measurement that the fault is for, on both sizes where the control shows |
| `apps/web/e2e/layout-shift.spec.ts`    | `Page` shows a block of 40 px 150 ms after its script runs                                                                                                                                                                                                                                                                                                       | both tests, 0.0021 to 0.047                                                  |
| `tooling/__tests__/check-sdlc.test.ts` | written before the code: the old cases of requirements 5 and 6, then the findings 2, 3, 6 to 9                                                                                                                                                                                                                                                                   | the test that names the case                                                 |
| `tooling/__tests__/docs-links.test.ts` | "Measure radii, contrast and widths." a second time in `docs/ui.md`; then finding 4                                                                                                                                                                                                                                                                              | the two new tests                                                            |

## Proof

Made on snapshot `63c0d58`; after it only one line of a test (finding 10), this record and the lessons changed. Requirements 1 to 7 and 9 were tried by the verifier in a copy of the tree on `94a0dd7`; the four that failed were run again after their fix.

| Requirement                                                          | Result  | Evidence                                                                                                                                     |
| -------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. X-ray                                                             | PASS    | `apps/web/e2e/state-boxes.spec.ts` writes 11 pictures for a desktop and 12 for a phone; the verifier also pasted the sheet into another page |
| 2. Six measurements                                                  | PASS    | `playwright test state-boxes`: 2 passed; with an uneven menu button 2 failed, on 13 screens                                                  |
| 3. Faults gone                                                       | PASS    | measured by the verifier in `packages/ui`: search button 10.2 to 8.2 px, "Next" 27 to 20 px, chevrons 4 to 0 px, footer 36 to 48 px          |
| 4. Skill and guides                                                  | PASS    | `tooling/__tests__/skills.test.ts`, `tooling/__tests__/docs-links.test.ts`                                                                   |
| 5. Limits                                                            | PASS    | `tooling/__tests__/check-sdlc.test.ts`, and commits in a copy of the repository                                                              |
| 6. Quotations                                                        | PASS    | `tooling/__tests__/check-sdlc.test.ts`; this record passes `node tooling/check-sdlc.ts message` with the start of the rule moved back a day  |
| 7. Repeated sentences                                                | PASS    | `tooling/__tests__/docs-links.test.ts`                                                                                                       |
| 8. T3 rule                                                           | PASS    | 20 sessions, five for each condition, in `trial.md`: all as wanted. The verifier could not start sessions                                    |
| 9. No fixed wait                                                     | PASS    | `tooling/__tests__/e2e-clock.test.ts`, `apps/web/e2e/layout-shift.spec.ts`                                                                   |
| All checks                                                           | PASS    | `pnpm check`, `pnpm knip`, `pnpm test` exit 0; `pnpm test:e2e`: 312 passed                                                                   |
| A real autofill, a real T3 server with a main session of Antigravity | NOT RUN | the background of autofill was forced through the developer tools; only the owner opens such a thread                                        |
