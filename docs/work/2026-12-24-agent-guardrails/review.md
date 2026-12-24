# Review

Base `4e38a8ac89275e6f1218142aa24d211f5b7c2e83`, R1 snapshot `23fee720904ee564917daac5c1bcc9034ed9410a`.

## R1, full: must 0, should 1, minor 3

| Finding                                                                               | Level  | Result                                                             |
| ------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------ |
| `default-error.tsx`: the only effect waiver covers something the click handler can do | should | fixed: `reset()` runs in `onClick`, no waiver left                 |
| `lint-comments.ts` reports a shebang line                                             | minor  | fixed, failing test first                                          |
| `node:timers/promises` gets past the timer ban                                        | minor  | fixed in `lint-boundaries.ts`, confirmed on a deliberate violation |
| `session.ts`: the new `why:` was false                                                | minor  | fixed: it states that Start runs the middleware once               |

The e2e test for "Try again" also passes without `reset()`, because the route loader refetches. `reset()` stays for queries that have no loader.

## R2, scoped (`23fee72` to `441d3ad`): must 0, should 0, minor 1. Verdict: ship

All four R1 findings are closed. The new minor, a missing rule name in the timer row of `docs/project-structure.md`, is fixed.

The owner asked for commits without a prompt on 2026-12-24, so the `CLAUDE.md` line about commits is intended.

## Checks

On the R2 tree: `pnpm check`, `pnpm knip`, `pnpm test` and `pnpm test:e2e` (15 passed) exit 0. Each new rule was also tried on a deliberate violation. Not run: the Keycloak e2e tests and a failing CI run that uploads traces.
