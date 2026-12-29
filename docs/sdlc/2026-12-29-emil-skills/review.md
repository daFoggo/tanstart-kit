# Review

Base: `600a377`. R1 snapshot: `2f6d7a3`. No shipped code changes: skills, guides, two tests.

## R1, full

Claude Opus 5.6. Must 0, should 1, minor 2. All fixed in one pass.

| #   | Finding                                                                                   | Fix                                                  |
| --- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1   | Should. With the limit 0.003 a late block still passes on the landing at 1440 px (0.0021) | the limit is 0.001; every page is red with the block |
| 2   | The guide does not say that text which grows without a neighbour is not seen              | it does                                              |
| 3   | "Measure radii, contrast and widths." stands twice in `ui-flow`                           | once; the link to the trial run is back              |

Found after R1 by running, not by the review: with the tighter limit the sign-in failed on Linux in 1 of 12 runs, then 1 of 30, with 0.0014. The theme control was painted before its buttons. The first cure waited for two frames, but counted frames from before the HTML was complete. A page sent in two halves showed it: the old wait counted the jump in 30 of 30 loads, the new one in 0 of 30.

## Broken once

| Test                                | Taken out or put in                                                | What turned red                                                                    |
| ----------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `apps/web/e2e/layout-shift.spec.ts` | `Page` draws a block of 40 px once its script runs                 | both tests, on all 16 loads, 0.0021 to 0.0362                                      |
| `tooling/__tests__/skills.test.ts`  | the link of `ui-research` as the junction that `skills add` leaves | "Claude Code reads every skill through a relative link", which names `ui-research` |

## R2, scoped

Claude Opus 5.6, on the fixes since `2f6d7a3`. All three closed. Must 0, should 0, minor 0. Verdict: ship. Review rounds used: 2 of 3.

## Proof

Made on snapshot `171e171`; after it only this record changed.

| Requirement                              | Result  | Evidence                                                                                                                                 |
| ---------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Four skills, unchanged, linked        | PASS    | `diff -r` against the source at `3ee2f06`: no difference; `tooling/__tests__/skills.test.ts`                                             |
| 2. `ui-flow` names them, under 700 words | PASS    | `tooling/__tests__/skills.test.ts`                                                                                                       |
| 3. The guide says where they disagree    | PASS    | read in R1; `tooling/__tests__/docs-links.test.ts`                                                                                       |
| 4. A page that moves fails a test        | PASS    | `pnpm test:e2e`: 303 passed. `playwright test layout-shift --repeat-each=15` with Chromium on Linux: 30 passed. With the block: both red |
| All checks                               | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0                                                                                         |
| Pages on a real phone                    | NOT RUN | no shipped code changed                                                                                                                  |
