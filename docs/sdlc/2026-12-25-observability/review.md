# Review: trace every error, and ship

Base: `e42af9a`. Budget: R1 full, then at most two scoped rounds.

## R1, full (snapshot `89ebcf94c42af7e2f426ecbcff00253731689ebc`)

1. **Must fix, fixed.** An error page from a reload in the background (Back to a cached page) was never reported: the router sends no event for it. `router.tsx` now watches the match store. Test: `e2e/log.spec.ts`, failed first.
2. **Should fix, fixed.** Nothing tested the `ApiError` filter or the limit of 5. Tests: `lib/__tests__/report-error.test.ts`, and "Try again" in `e2e/log.spec.ts`.

Found while fixing: the match store publishes the first page together with its address, so the errors that the server already wrote were sent again. `createErrorWatcher` leaves them out. Unit test failed first; also seen in a browser with a temporary route.

## R2, scoped (snapshot `0994e04`)

Both findings addressed, no new ones. Verdict: ship.

## Verifier

S1 to S4 and T1 to T3 pass. S5 (live site, CI) and S6 (GitHub settings) failed because nothing was pushed yet. Not run by the verifier: a failed sign-out at the provider.

## Rulings

Ruling: a malformed URL gets a 400 without a request id: Nitro refuses it before our code runs, and it reaches no backend. Cost if wrong: one kind of bad request cannot be looked up.

Ruling: requests that share one token refresh write one `[auth]` line, with one id: there is only one call to the backend. Cost if wrong: the other requests are found by time, not by id.

Ruling: invalid reports count toward the 60 a minute: otherwise junk costs unlimited work. Cost if wrong: a flood hides real reports for that minute.

Ruling: React also reports "error #419" when the server fails late in a page: it is noise beside the real line, but the same path carries real hydration errors. Cost if wrong: one of the 5 reports is used up.

## Checks on the fixed code

| Command                                | Result           |
| -------------------------------------- | ---------------- |
| `pnpm check`, `pnpm knip`, `pnpm test` | exit 0           |
| `E2E_KEYCLOAK=1 pnpm test:e2e`         | 109 passed, 37 s |

One earlier e2e run failed 36 tests: another process on this machine held port 4173 and stopped halfway, so the tests ran against its server.
