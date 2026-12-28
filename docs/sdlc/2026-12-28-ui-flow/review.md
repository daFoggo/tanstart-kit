# Review: one path for interface work

Base: `7b38027`. Lane L. Budget: R1 with the verifier, at most two scoped rounds.
Snapshots: R1 `5b12f5b480b0ba5dcff12e5cfdc81db7a56edaff`, R2 `e62500ec92d0c18ab92293d9ab8f67b0c0758117`.

## Proof

The verifier ran 2, 4, 9, 11, 12 and 13 on snapshot `5b12f5b`, on Node 26. The other rows are by the author. What the fixes after it changed ran again on `e62500e`.

| Req. | Result | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | PASS   | `vp test run --dir tooling skills`: names, slash marks and length hold; the skill has 698 words by the count of the test, the limit is under 700                                                                                                                                                                                                                                                                                                |
| 2    | PASS   | the plugin's `prompt` hook on earlier requests of the owner: four about the interface gave `ui-flow`, two others nothing. Three more with "landing", "button" and "theme" gave nothing; after the fix the hook gives `ui-flow` for the last two, and `skills.test.ts` holds all three. `suggest` names it for each folder with components or pages. An edit of a page, of the Keycloak template and of `button.tsx` was held once with its text |
| 3    | PASS   | the first paragraph of [the skill](../../../.agents/skills/ui-flow/SKILL.md) says what a small change is                                                                                                                                                                                                                                                                                                                                        |
| 4    | PASS   | real `git commit` runs in a clone: refused without a record, with lane S, without `## Screens` or `Look chosen:`, with a short row; accepted with a full row, for a rename and for a revert                                                                                                                                                                                                                                                     |
| 5    | PASS   | `REVIEW.md` lists the skill and `docs/ui.md` sends to it; `wc -w docs/ui.md`: 2020 words before, 1789 after                                                                                                                                                                                                                                                                                                                                     |
| 6    | PASS   | step 1 of `docs/ui.md` lists the states, with those of a write                                                                                                                                                                                                                                                                                                                                                                                  |
| 7    | PASS   | the plugin's `prompt` hook on the owner's request of 2026-12-28 gave `reflect`; `skills.test.ts` holds it                                                                                                                                                                                                                                                                                                                                       |
| 8    | PASS   | the section Compare of the skill and [judge.md](../../../.agents/skills/ui-flow/judge.md); it was used in the trial of 13                                                                                                                                                                                                                                                                                                                       |
| 9    | PASS   | the verifier counted the replies again against the key: Sonnet 5.6 10 of 10, Opus 5.6 9 of 10, with the first and with the final prompt; [the pairs](proof/judge-pairs.jpg)                                                                                                                                                                                                                                                                     |
| 10   | PASS   | [design-system.md](../../product/design-system.md); `docs-links.test.ts` checks its links and paths                                                                                                                                                                                                                                                                                                                                             |
| 11   | PASS   | the same clone: each mistake refused, an honest record accepted; `check-sdlc.ts range HEAD~6` refuses the committed record of the large text, which `lessons.md` names                                                                                                                                                                                                                                                                          |
| 12   | PASS   | the plugin's hook with two files: one `check` event, result `ok`                                                                                                                                                                                                                                                                                                                                                                                |
| 13   | PASS   | [trial.md](trial.md) and [the versions](proof/trial-versions.jpg); `git status` shows nothing under `apps/` or `packages/`                                                                                                                                                                                                                                                                                                                      |

Not proved: the cost and the floor of the trial were measured by its author only. The loading state was not seen. One provider was used for the judges and the versions.

## Broken once

Each guard was taken out in a copy, and its tests ran.

| Test                                   | Taken out                                                                             | Red    |
| -------------------------------------- | ------------------------------------------------------------------------------------- | ------ |
| `tooling/__tests__/check-sdlc.test.ts` | the rule for a new page                                                               | 11     |
| the same                               | the line `Look chosen:`                                                               | 5      |
| the same                               | the placeholders of that line are refused                                             | 2      |
| the same                               | five filled cells                                                                     | 1      |
| the same                               | rename detection                                                                      | 1      |
| the same                               | the section `## Broken once`                                                          | 3      |
| the same                               | the count compared with the commit before                                             | 2      |
| the same                               | the full path of the test file                                                        | 1      |
| the same                               | a PASS that shows nothing                                                             | 2      |
| the same                               | the commit named in the proof                                                         | 1      |
| the same                               | a letter in its id                                                                    | 1      |
| the same                               | a spec that is still unproven                                                         | 1      |
| the same                               | what differs from the request; the same line empty in bold                            | 1; 1   |
| the same                               | records dated after the rule are always read                                          | 2      |
| the same                               | the excuse of a revert                                                                | 2      |
| the same                               | `git cat-file`, with `git show` in its place                                          | 1      |
| `tooling/__tests__/skills.test.ts`     | a slash put before `better-ui`                                                        | 1      |
| the same                               | words added up to 700                                                                 | 1      |
| the same                               | the pattern for the interface; for lessons                                            | 13; 2  |
| the same                               | the exception for "codebase design"                                                   | 1      |
| the same                               | the exception for "page size"                                                         | 2      |
| the same                               | the provider of `ui-new`                                                              | 1      |
| the same                               | the glob of the pages                                                                 | 1      |
| `tooling/__tests__/docs-links.test.ts` | a dead link in the skill; in `docs/sdlc/README.md`; a dead path in `design-system.md` | 1 each |

## R1, full: must 0, should 3, minor 2

| Finding                                                                  | Result                                                                                                                                  |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Should 1: a row for one test file covered another of the same name       | Fixed: the row holds the full path. The test failed first                                                                               |
| Should 2: the check asks for a row per file, the words said per test     | Fixed: `lessons.md` says what the check does; `docs/sdlc/README.md` asks for a row per guard and says that the check sees only the file |
| Should 3: "add a page", "interface" and a button did not bring the skill | Fixed: in the pattern, with six more sentences in the test, all of which failed first                                                   |
| Minor 4: an open fact hides behind an accepted one on its line           | Fixed in the words: one line for each fact                                                                                              |
| Minor 5: a date without dashes counted as a commit                       | Fixed: the id needs a letter. The test failed first                                                                                     |

The verifier: no FAIL, three gaps. The words "button", "theme" and "landing", a `Look chosen:` line copied with its placeholders, and an empty bold line "Different from…": fixed, each test failed first.

## R2, scoped: must 0, should 0, minor 2. Verdict: ship

All eight points are addressed.

| Finding                                                                                        | Result                                                                                 |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Minor 9: a refusal does not say why, for a path without backticks and for an id of digits only | Fixed: both messages say it                                                            |
| Minor 10: "Create a settings page" does not bring the skill, "make the page load faster" does  | Fixed: in the pattern, with two sentences in each list of the test, which failed first |

Ruling: "TypeScript interface" still brings the skill. The word is needed for "the interface of the projects list", and requirement 2 accepts such matches. Cost: one skill read for nothing.

No third round: the last fixes are two messages and a pattern, held by tests.

## Checks on the final tree

| Command                                                               | Result                                                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `pnpm check`                                                          | no warning, no error                                                                        |
| `pnpm knip`                                                           | passed                                                                                      |
| `pnpm test`, run in parts side by side                                | 784 passed: tooling 326, web 29, dashboard 42, auth 124, core 158, ui 54, Keycloak theme 51 |
| `CI=1 playwright test --retries=0`, in a copy, before the fixes of R1 | 296 passed. No file under `apps/` or `packages/` changed                                    |

Not done here: `copy-not-checked` has no guard. The proposal is a test in `apps/keycloak-theme` that fails when the English of a translated text changes.
