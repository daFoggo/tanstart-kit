# Spec: slow and refusing services

Status: approved by delegation (as in `../2026-12-28-guards/spec.md`). Source: whole-repository audit of 2026-12-28. Record: none

## Intent

When the sign-in service hangs, one click can wait 20 to 30 seconds, because each request tries again. When the backend fails, the log does not say which call it was. The dashboard starts without the address of its backend. Outcome: a slow service costs one wait, and an operator sees what failed.

Out of scope: a new shape of the saved session, retries, a circuit breaker.

## Requirements

1. After a token refresh failed for another reason than a refusal, requests with the same token within the next 10 seconds do not call the sign-in service again from the same server process. They get what they get today after a failure: the session with its old token while that is valid, else the session with `accessToken: null`, so `requireUser` keeps working and `requireSession` answers 503. It holds for cookie sessions and for sessions in Redis; there each server learns by itself, so a second server can wait once more. Proved by: unit tests that count the calls to `refresh`, for both kinds, with 0, 9.9 and 10.1 seconds between.
2. A refusal (`AuthRejected`) ends the session at once, as today. Proved by: the existing tests.
3. A server that waits for another one's refresh and gives up keeps the session. That is so today and has no test. It is remembered like any other failure. Proved by: a unit test with a lock that nobody releases, clock moved by 25 seconds.
4. The line that a failed backend call already writes also names the call: a field `backend` with the method, the path without the query, and what the backend answered (its status, or `no answer`). Still one line for each error, and nothing new for a 401, which becomes a redirect. No token, no body, no query, and the browser does not receive the field. Proved by: unit tests for no answer, 500, 409, wrong JSON and wrong shape, and one that reads what is sent to the browser.
5. From the FastAPI sign-in service, 400 counts as "no" like 401 and 422, because OAuth answers a refused refresh token so (RFC 6749, 5.2). 403 counts as "no" at sign-in only: a proxy that answers 403 for a while must not sign everybody out. Proved by: `fastapi.server.test.ts`.
6. The check of `API_BASE_URL` moves with its test: the dashboard, whose features call the backend, refuses to start without it. Web never calls the backend, so its check goes away. Proved by: the tests of both `env.server.ts`.
7. The guides say which statuses mean "no", and that access tokens over about 4000 characters need Redis or a higher header limit at the proxy.

## Safe because

A remembered failure never signs anybody out and never outlives 10 seconds. Proved by requirement 1's tests in `auth.server.test.ts` and `shared-sessions.server.test.ts`, also for a process that was paused, whose timers fire late.

## Areas of concern

- 1: after the service is back, "Try again" can fail for up to 10 more seconds.
- 5: a proxy that wrongly answers 400 to a refresh ends that session. Accepted: such a proxy is set up wrong for every call.
- 6: production of the dashboard has a placeholder address set, so it still starts. Check before the push.
- Abuse: failures are remembered by refresh token, so one visitor cannot make another one fail.

## Fresh read

Understood as: the server remembers a failed token refresh for 10 seconds, the log names the backend call that failed, some answers count as a final no, and the dashboard instead of web demands the backend's address. Points: 8, used: 8. Different from what the owner asked: nothing; they asked for the audit's findings to be solved. Added: nothing.
