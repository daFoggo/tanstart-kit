# Review: a page left while it starts does not blank the next one

Base `2c71c51`. Budget: R1 and up to two scoped rounds. Lane M.

Status: closed. Snapshot: `9c10f2f`.

R1, full, by a fresh reviewer: must=0 should=0 minor=0, verdict ship. It noted one limit and did not count it: `hydrate()` in `router-core` still reads `window.$_TSR` after `hydrateStart` has waited for the router, as in TanStack/router#9083. It found no case where that blanks the next page.

## Broken once

| Test                                                                                                    | Taken out                         | Red             |
| ------------------------------------------------------------------------------------------------------- | --------------------------------- | --------------- |
| `apps/web/e2e/leave-early.spec.ts`, "a page left while it starts does not blank the next one", 10 times | both patches                      | 39 of 60 leaves |
| the same                                                                                                | the patch of `router-core`        | 15 of 30 leaves |
| the same                                                                                                | the patch of `react-start-client` | 16 of 30 leaves |
| the same                                                                                                | nothing                           | 0 of 60 leaves  |

Counted on Windows in Playwright's WebKit, with `E2E_PORT=5373 playwright test --project=webkit --repeat-each=6 --workers=2` (`--repeat-each=3` with one patch). A red leave showed no "Sign in" button at all.

## Checks

`pnpm check && pnpm knip && pnpm test` exits 0 (210 s). An earlier run failed 5 tests of `api.server.test.ts`, because the folder of the worktree had "lan" in its name, which they look for in a log line with a stack; the folder was renamed. A second one stopped a test of `check-sdlc.test.ts` at its limit of 60 seconds on a loaded machine; the file then passed alone, and in the last run.

`E2E_PORT=5373 playwright test --workers=4`: 318 passed in 2.0 minutes, 10 of them in WebKit.

NOT RUN: the e2e tests with Keycloak and with Redis (CI runs them; `E2E_REDIS=1 playwright test --list` shows no WebKit test), the Linux build of WebKit (CI runs it), real Safari.
