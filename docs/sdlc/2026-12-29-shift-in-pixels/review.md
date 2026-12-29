# Review: the test for pages that jump counts pixels

Status: closed. R1: one finding, fixed; the scoped review of that fix: ship, must 0, should 0, minor 0. Snapshot `639c032347`, which holds the change of `2026-12-29-drawer-faults` too.

## R1, full, snapshot `aeae0f71c5`

For both commits, `7d5d265` and `3a818d5`. Must 0, should 1, minor 0.

1. Should: the test dropped the score of the browser, so a large block that moves a little now passed: 1000 px wide and 12 px to the side, or 350 px wide and 4 px down. **Fixed**: the score is summed beside the pixels with its old limit of 0.001, and each of the three limits can fail a page.

## Broken once

| Test                                                                                       | Taken out or put in                                                                                                        | What turned red                                                                                                   |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/layout-shift.spec.ts`                                                        | the old measure, on a thing of 40 x 20 px that jumps 100 px                                                                | it scored 0.0006 at 390 px and 0.0001 at 1440 px, so the old limit of 0.001 let it pass                           |
| `apps/web/e2e/layout-shift.spec.ts`, `DOWN_LIMIT_PX`                                       | the page pushed down by 40 px, 150 ms after its scripts: limit 4, healthy 3, broken 20                                     | all 16 loads, from 20 px                                                                                          |
| `apps/web/e2e/layout-shift.spec.ts`, `SIDE_LIMIT_PX`                                       | the page pushed to the side by 24 px, 150 ms after its scripts: limit 16, healthy 10.4, broken 24                          | 13 of 16 loads, from 24 px. The landing and the sign-in at 1440 px stand in the middle, move 12 px and stay green |
| `apps/web/e2e/layout-shift.spec.ts`, "an element that is replaced is named"                | the name of an element that has left the page                                                                              | that test: an empty list                                                                                          |
| `apps/web/e2e/layout-shift.spec.ts`, `SCORE_LIMIT` and "a large block that moves … counts" | the score left out of the sum; the block moves 12 px to the side or 4 px down: limit 0.001, healthy 0.00054, broken 0.0015 | both tests: the page counts as still. To the side it scores 0.0021                                                |

The healthy values are the highest of 16 loads in the Linux image of Playwright; on Windows they were 3 and 6.9.

## Proof

The verifier passed all 10 requirements of both records on snapshot `aeae0f71c5`. The fix after R1 was checked by the builder on snapshot `cebb938cd0`.

| Requirement | Result | Evidence                                                                                                                                               |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1 to 4      | PASS   | the three last tests of `apps/web/e2e/layout-shift.spec.ts`; the one for 4 was added after the full run and passed with the whole file                 |
| 5           | PASS   | the tests "a large block that moves … counts" in `apps/web/e2e/layout-shift.spec.ts`; the pages stay under the limit on Windows and in the Linux image |
| All checks  | PASS   | `pnpm check`, `pnpm knip`, `pnpm test` exit 0; `E2E_PORT=5840 pnpm exec playwright test`: 346 passed                                                   |
