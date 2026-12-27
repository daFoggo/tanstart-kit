# Review

Base: `a9f7c44`. R1 snapshot: `5309f30`. Snapshot before the fixes of the audit: `ceae809`. Budget: three rounds, used: 2.

## R1, full

Must 0, should 0, minor 1. Verdict: ship. The verifier ran beside it on the same tree: no FAIL.

| #   | Finding                                                                                                                     | Fix                                |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | Minor. A remembered failure is one error object, so the log has its reason once; a later 503 within 10 seconds has no cause | a sentence in `docs/operations.md` |

The fix changes no code, so it had no round of its own.

Ruling: a 404 to a read keeps its own shorter line, without the field `backend` (seen by the verifier) — requirement 4 is about the line of a failed call, its proofs do not name 404, and that line has the path and status already — cost if wrong: that line lacks the method, which is always GET.

Found before R1 by breaking each guard once: two breaks went unnoticed. The test of a paused process now uses the old cookie, and a new test covers a request that read the session before sign-out.

## Audit after R1, then R2, scoped

An independent audit on another model got the spec, the guides and the code, not this file. Must 0, should 0, minor 3. All three are fixed.

| #   | Finding                                                                                                                                                                      | Fix                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 1   | Minor. "Written once" is wrong for a dashboard that refreshes through web: it writes a line for each request                                                                 | the sentence in `docs/operations.md`                                   |
| 2   | Minor. The query was cut from the logged path only up to a line break. No caller sends one                                                                                   | the expression in `api.server.ts`; five cases of its test failed first |
| 3   | Minor. No test failed without the timer that removes a remembered failure. Two smaller gaps: the paused process is tested for one kind only, and no unit test covers the 401 | a test for each kind; both fail without the timer                      |

Ruling: no more tests for the two smaller gaps — both kinds use the one function `shareRefreshes`, and the verifier saw no line for a 401 in the running app (requirement 4) — cost if wrong: an extra log line, or an outage remembered for longer after a pause.

R2 on these fixes: must 0, should 0, minor 0. Verdict: ship. The reviewer removed the timer in memory, and exactly the two new tests failed.

## Proof

| Requirement   | Result | Evidence                                                                                                                                                                                         |
| ------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1             | PASS   | `vp test run` in `packages/auth`: 0, 9.9 and 10.1 seconds, both kinds. In the running app: the first load during a hang took 10.7 s, the next 0.7 s with no call to refresh                      |
| 2             | PASS   | `vp test run` in `packages/auth`: 115 passed, with "ends the session when the refresh is rejected" for both kinds; in the app 400, 401 and 422 to a refresh ended the session and left no cookie |
| 3             | PASS   | `shared-sessions.server.test.ts`; in the app 25.9 s, then 0.7 s without a try for the lock, still signed in                                                                                      |
| 4             | PASS   | `api.server.test.ts`, `middleware.test.ts`; in the app one line for each failure, none for a 401, and no `backend` in 11 answers to the browser                                                  |
| 5             | PASS   | `fastapi.server.test.ts`; in the app 403 refused a sign-in and kept a session at refresh                                                                                                         |
| 6             | PASS   | both `env.server.test.ts`; without the address the dashboard answered 500 and logged `Set API_BASE_URL`, web served its pages                                                                    |
| 7             | PASS   | read. The number was measured with `sealData`: tokens of 4000 and 800 characters make 6985, 5000 and 800 make 8329                                                                               |
| Browser tests | PASS   | `CI=1 playwright test --retries=0`: 285 passed                                                                                                                                                   |

The app ran with stand-ins for the sign-in service, the backend and Redis. After R1 the browser tests also ran against a real Keycloak (298 passed) and a real Redis (6 passed), on the code before the fixes of the audit. NOT RUN: the Docker images, a real proxy with a header limit.
