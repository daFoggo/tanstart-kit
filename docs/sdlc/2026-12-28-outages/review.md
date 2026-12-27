# Review

Base: `a9f7c44`. R1 snapshot: `5309f30`. Budget: three rounds, used: 1.

## R1, full

Must 0, should 0, minor 1. Verdict: ship. The verifier ran beside it on the same tree: no FAIL.

| #   | Finding                                                                                                                     | Fix                                |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1   | Minor. A remembered failure is one error object, so the log has its reason once; a later 503 within 10 seconds has no cause | a sentence in `docs/operations.md` |

The fix changes no code, so there was no second round.

Ruling: a 404 to a read keeps its own shorter line, without the field `backend` (seen by the verifier) — requirement 4 is about the line of a failed call, its proofs do not name 404, and that line has the path and status already — cost if wrong: that line lacks the method, which is always GET.

Found before R1 by breaking each guard once: two breaks went unnoticed. The test of a paused process now uses the old cookie, and a new test covers a request that read the session before sign-out.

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

The app ran with stand-ins for the sign-in service, the backend and Redis. NOT RUN: a real Redis, Keycloak, the Docker images, a real proxy with a header limit.
