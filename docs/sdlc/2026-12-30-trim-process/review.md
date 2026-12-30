# Review

Base: `15220ef`. Snapshot of R1: `6b5c80c`. R1: a fresh reviewer that the main agent arranged; must 0, should 5, minor 2. All seven are fixed in one pass. R2, scoped since `6b5c80c`: must 0, should 1, minor 1.

## R1

The report did not mark which two were minor.

| #   | Finding                                                        | Fix                                                                                                         |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1   | the prompt pattern misses real interface requests              | more verbs, plurals and fault words; a header of a request stays out; the sentences are in `skills.test.ts` |
| 2   | nothing refuses raw HTML in an app without `layout-only`       | `react/no-danger` for the apps and `packages/core`, not the Keycloak theme                                  |
| 3   | the images also depend on the environment and request code     | added to `ci-scope.ts`, a case each                                                                         |
| 4   | two guides still ban restyling and all but shadcn components   | both say the new rule                                                                                       |
| 5   | a token test was removed that the spec did not name            | restored                                                                                                    |
| 6   | the operations guide says the image checks run on every change | says when                                                                                                   |
| 7   | the process picture still compares three versions              | the line says the new order                                                                                 |

## R2

| #   | Finding                                                                               | Fix                                                                                                   |
| --- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | "fix the CORS header" and the like still load the UI skill; "cập nhật trang" does not | only a site header or page header counts, `cập nhật` is a verb; the sentences are in `skills.test.ts` |
| 8   | "implement the card payment API" loads it                                             | a card of payment is no interface; a case in the same test                                            |

## R3

Scoped since `dba7d76`: must 0, should 1. Findings 1 and 8 are closed. 9: a plain "header" no longer loaded the skill ("make the header sticky", "sửa header"). Fixed after the last round: `header` counts again, without the names of request headers. Its proof is the test of the sentences, there was no fourth review.

## Proof

| Requirement                | Result  | Evidence                                                                                                  |
| -------------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| 1, 3, 4, 5, 6              | PASS    | `pnpm test`: 399 tooling tests and the unit tests of every package passed, on the fix pass over `6b5c80c` |
| 2                          | NOT RUN | a guide, nothing to run                                                                                   |
| checks                     | PASS    | `pnpm check`, `pnpm knip` exit 0                                                                          |
| CI workflow, browser tests | NOT RUN | only CI runs the workflow; browser suites were left out                                                   |
