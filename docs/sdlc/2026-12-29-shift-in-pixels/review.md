# Review: the test for pages that jump counts pixels

Status: open, R1 has not run. The builder was told to start no other agent, so the parent dispatches it. Snapshot `639c032347`, which holds the change of `2026-12-29-drawer-faults` too.

## Broken once

| Test                                                                        | Taken out or put in                                                                               | What turned red                                                                                                   |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/layout-shift.spec.ts`                                         | the old measure, on a thing of 40 x 20 px that jumps 100 px                                       | it scored 0.0006 at 390 px and 0.0001 at 1440 px, so the old limit of 0.001 let it pass                           |
| `apps/web/e2e/layout-shift.spec.ts`, `DOWN_LIMIT_PX`                        | the page pushed down by 40 px, 150 ms after its scripts: limit 4, healthy 3, broken 20            | all 16 loads, from 20 px                                                                                          |
| `apps/web/e2e/layout-shift.spec.ts`, `SIDE_LIMIT_PX`                        | the page pushed to the side by 24 px, 150 ms after its scripts: limit 16, healthy 10.4, broken 24 | 13 of 16 loads, from 24 px. The landing and the sign-in at 1440 px stand in the middle, move 12 px and stay green |
| `apps/web/e2e/layout-shift.spec.ts`, "an element that is replaced is named" | the name of an element that has left the page                                                     | that test: an empty list                                                                                          |

The healthy values are the highest of 16 loads in the Linux image of Playwright; on Windows they were 3 and 6.9.

## Proof

Made by the builder on snapshot `639c032347`.

| Requirement | Result | Evidence                                                                                                                               |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1 to 4      | PASS   | the three last tests of `apps/web/e2e/layout-shift.spec.ts`; the one for 4 was added after the full run and passed with the whole file |
| All checks  | PASS   | `pnpm check`, `pnpm knip`, `pnpm test` exit 0; `E2E_PORT=5840 pnpm exec playwright test`: 346 passed                                   |
