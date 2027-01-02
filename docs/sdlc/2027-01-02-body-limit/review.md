# Review: a limit on the size and time of a request body

Base `cf97c0f`. Built by Claude Opus 5.6. R1 by `sdlc:reviewer` (Claude) and Gemini Neon, the verifier on Claude. Snapshots: `f539ad1` (R1), `e2a226b` (after the fix pass).

## What was found in the kit

Measured on the production build of web at `cf97c0f`, on Windows with Node 26.15.1 and a small heap (`--max-old-space-size`), not in the image. Each row is one request to a fresh server, to the server function `signIn`, without a sign-in. "Lists" is valid JSON of empty lists, `[[],[],…]`. An idle server takes 66 MB.

| Heap   | Body                   | Before                                              | After                    |
| ------ | ---------------------- | --------------------------------------------------- | ------------------------ |
| 128 MB | 12 MB of lists         | the process ended, exit 134, out of memory; 414 MB  | 413 in 0.02 s, 94 MB     |
| 128 MB | the same, in chunks    | the process ended after 2.1 s, exit 134             | 413 in 0.02 s, 101 MB    |
| 256 MB | 12 MB of lists         | 500 after 1.6 s, 455 MB                             | 413 in 0.02 s, 96 MB     |
| 256 MB | 40 MB of lists         | the process ended after 7.2 s, exit 134             | 413 in 0.03 s, 123 MB    |
| 128 MB | 12 MB, one long text   | 500 after 0.14 s, 148 MB                            | 413, 94 MB               |
| 128 MB | 2 MB of lists, allowed | 500 after 0.23 s, 138 MB                            | the same, 139 MB         |
| any    | half a body            | no answer in 45 s; the limit of Node is 300 seconds | 408 after 54.6 to 55.6 s |

After R1, the same server function and up to 1.9 million pieces of one byte, each written on its own. "Before" is the first version of this change.

| Heap   | Body                  | Before                                                               | After           |
| ------ | --------------------- | -------------------------------------------------------------------- | --------------- |
| 128 MB | in chunks             | the process ended, exit 134, after 708,152 pieces                    | 413 after 0.9 s |
| 256 MB | in chunks             | 408 after 57 s here; the reviewer's own server ended, exit 134       | 413 after 0.9 s |
| 128 MB | with a Content-Length | the process ended, exit 134, twice                                   | 413 after 1.1 s |
| 256 MB | with a Content-Length | the process ended, exit 134, after 754,206 pieces; a second time 408 | 413 after 1.1 s |

The claim holds, with one difference: not every address reads the body. `/`, `/nowhere` and `/api/health` answered 406 to the same 12 MB within 0.03 s and stayed below 100 MB. They answer 413 now. The shop saw exit 139 in its container; here it is 134, V8 giving up.

## Broken once

| Test                                                                                        | Taken out                                 | Red                                |
| ------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------- |
| `apps/web/e2e/body-limit.spec.ts`, six refusals                                             | the whole change, before it was made      | all six: 500 instead of 413        |
| `packages/core/src/request/__tests__/server-entry.server.test.ts`, by length and in chunks  | the same                                  | both: 200 instead of 413           |
| the same file, a visitor who leaves                                                         | the `catch` around the reading            | the entry threw `aborted`          |
| `packages/core/src/request/__tests__/connections.server.test.ts`                            | the whole change                          | `requestTimeout` was 300000        |
| the same file                                                                               | only the line of `headersTimeout`         | 60000 is more than 30000           |
| `packages/core/src/request/__tests__/server-entry.server.test.ts`, very many pieces         | the fix pass, before it was made          | both: the body was let through     |
| the same file, a visitor who leaves                                                         | the same                                  | 413 instead of 400                 |
| `packages/core/src/request/__tests__/browser-errors.server.test.ts`, the middle of a letter | the flush of the decoder                  | 204 instead of 400                 |
| `apps/web/e2e/body-limit.spec.ts`, the sign-in                                              | the right password, in a copy of the test | no session cookie in an answer 200 |

Green from the start, because they guard what worked before: the two bodies of 2 MB that arrive whole, and the sign-in in chunks.

## Found by the builder

- The first version threw when a visitor left in the middle of a body in chunks, and Nitro then printed a bare `Error: aborted` to the log. The build of `cf97c0f` prints nothing. **Fixed**, with a test.
- `apps/web/e2e/reused-connection.spec.ts` sent 1 MB in chunks and waited for the 413 of `/api/browser-errors`, which has its own limit of 16 KB. A body in chunks is now read up to 2 MB before any route sees it, so that answer comes later. **Test changed**: the first part is 3 MB. It still sends the rest after the 413.

## Findings

R1, full, `Snapshot: f539ad1`: one Must, three Should, two Minor, all fixed in one pass.

- Must: a body under 2 MB in very many tiny pieces still ended the process. **Fixed**: a piece counts for at least 256 bytes, and a body with a `Content-Length` is counted too.
- Should: the count decoded the body and threw the text away. **Fixed**: a plain loop; the reader went back into `browser-errors.server.ts`.
- Should: a body that broke off got a 413. **Fixed**: 400, and the test asserts it.
- Should: the e2e test of the sign-in in chunks passed for a refused one too. **Fixed**: it asserts the session cookie.
- Minor: two guides said that an answer without `X-Answered-By` never reached the app. **Fixed** in `docs/data.md` and `docs/operations.md`.
- Minor: the decoder of a browser error was never flushed. **Fixed**, with a test.

Ruling: a report in chunks to `/api/browser-errors` that pauses after 16 KB waits for the deadline — browsers send a length — one connection held for a minute at most.

Ruling: the default timeouts hold until the very first request — there is nothing to hold on to before it — one slow start.

Ruling: `Content-Length: -1` is not checked — the parser of Node answers 400 first, measured by the verifier — none.

R2, scoped, since `f539ad1`, snapshot `72f313d`: `sdlc:reviewer` sent one-byte pieces to the built apps on all three routes with a heap of 128 MB, got 413 each time and a healthy server after it. All four findings addressed, nothing new: `must=0 should=0 minor=0`. Closed.

## Proof

The verifier passed S1 to S4 on `f539ad1`: the exact limit on all three routes, slow and chunked bodies, 408 after 40 to 60 s, and `/api/health` 200 on the same connection. Its report reached the builder as a summary without its commands. The builder therefore ran S1 to S3 again after the fix pass, with a script over `node:net` against `node .output/server/index.mjs` of both apps, and S4 with the e2e file:

| Scenario | Result | Evidence                                                                                                                                                                                                                                                                                       |
| -------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1       | PASS   | `POST` of 2,000,001 bytes to web, the dashboard and through web, with a length, in 1 and in 20 chunks: `HTTP/1.1 413` nine times. 2,000,000 bytes: none of 75 refused by web, none of 75 by the dashboard. Through web 38 of 75 were refused, and none at 1,990,000 bytes: the spec names this |
| S2       | PASS   | `POST` of a sign-in to `/_serverFn/<signIn>` in 20 chunks, and one that took 24.7 s to arrive: both `HTTP/1.1 200` with the session cookie                                                                                                                                                     |
| S3       | PASS   | `POST` of half a body to the three routes, with a length and in chunks: `HTTP/1.1 408 Request Timeout` after 55.3 s, six times                                                                                                                                                                 |
| S4       | PASS   | `pnpm --filter web exec playwright test reused-connection`: 7 passed, each next `GET /api/health` answered `HTTP/1.1 200`                                                                                                                                                                      |

By the builder:

| Requirement                | Result  | Evidence                                                                                                                                                                                                                                                                                                            |
| -------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                          | PASS    | `apps/web/e2e/body-limit.spec.ts`, six tests, and the table above                                                                                                                                                                                                                                                   |
| 2                          | PASS    | `packages/core/src/request/__tests__/server-entry.server.test.ts`; the sign-in in chunks answered 200                                                                                                                                                                                                               |
| 3                          | PASS    | half a body to web, the dashboard, and the dashboard through web, with a length and in chunks: `HTTP/1.1 408` after 54.6 s six times, nothing in the log                                                                                                                                                            |
| 4                          | PASS    | `apps/web/e2e/reused-connection.spec.ts`, 7 tests                                                                                                                                                                                                                                                                   |
| 5                          | PASS    | `POST` of up to 1.9 million pieces of one byte to `/_serverFn/<signIn>`, heaps of 128 and 256 MB, in chunks and with a length: `HTTP/1.1 413` after 0.9 to 1.1 s, four times, and the process went on; `vp test run request` in `packages/core`: 104 passed                                                         |
| All checks                 | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `E2E_PORT=5200`, the files body-limit, reused-connection, connection, log, static-error, errors, security and forms: 102 passed. After the fix pass: the three commands again exit 0, and the files body-limit, reused-connection, auth and connection: 45 passed |
| The image, with its memory | NOT RUN | Docker was not running, and the heap of Node showed the fault without it                                                                                                                                                                                                                                            |
| Vercel, Keycloak, Redis    | NOT RUN | CI runs the last two                                                                                                                                                                                                                                                                                                |
