# Review

Base: `15220ef`. R1 by a fresh reviewer: NOT RUN. The agent that built this was told to start no other agent; the main agent arranges the review before the push.

## Proof

| Requirement                | Result  | Evidence                                                                                     |
| -------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| 1, 3, 4, 5, 6              | PASS    | `pnpm test`: 383 tooling tests and the unit tests of every package passed, before the commit |
| 2                          | NOT RUN | a guide, nothing to run                                                                      |
| checks                     | PASS    | `pnpm check`, `pnpm knip` exit 0                                                             |
| CI workflow, browser tests | NOT RUN | only CI runs the workflow; browser suites were left out                                      |
