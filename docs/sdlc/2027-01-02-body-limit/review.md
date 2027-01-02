# Review: a limit on the size and time of a request body

Base `cf97c0f`. Built by one Opus agent, a subagent that may start no other.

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

The claim holds, with one difference: not every address reads the body. `/`, `/nowhere` and `/api/health` answered 406 to the same 12 MB within 0.03 s and stayed below 100 MB. They answer 413 now. The shop saw exit 139 in its container; here it is 134, V8 giving up.

## Broken once

| Test                                                                                       | Taken out                            | Red                         |
| ------------------------------------------------------------------------------------------ | ------------------------------------ | --------------------------- |
| `apps/web/e2e/body-limit.spec.ts`, six refusals                                            | the whole change, before it was made | all six: 500 instead of 413 |
| `packages/core/src/request/__tests__/server-entry.server.test.ts`, by length and in chunks | the same                             | both: 200 instead of 413    |
| the same file, a visitor who leaves                                                        | the `catch` in `arrivesWithinLimit`  | the entry threw `aborted`   |
| `packages/core/src/request/__tests__/connections.server.test.ts`                           | the whole change                     | `requestTimeout` was 300000 |
| the same file                                                                              | only the line of `headersTimeout`    | 60000 is more than 30000    |

Green from the start, because they guard what worked before: the two bodies of 2 MB that arrive whole, and the sign-in in chunks.

## Found by the builder

- The first version threw when a visitor left in the middle of a body in chunks, and Nitro then printed a bare `Error: aborted` to the log. The build of `cf97c0f` prints nothing. **Fixed**, with a test.
- `apps/web/e2e/reused-connection.spec.ts` sent 1 MB in chunks and waited for the 413 of `/api/browser-errors`, which has its own limit of 16 KB. A body in chunks is now read up to 2 MB before any route sees it, so that answer comes later. **Test changed**: the first part is 3 MB. It still sends the rest after the 413.

## Findings

No independent review was run: the builder may start no other agent. This change is on a risky path, so R1 and the verifier are still owed.

## Proof

By the builder, not by a verifier.

| Requirement                | Result  | Evidence                                                                                                                                                                          |
| -------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1                          | PASS    | `apps/web/e2e/body-limit.spec.ts`, six tests, and the table above                                                                                                                 |
| 2                          | PASS    | `packages/core/src/request/__tests__/server-entry.server.test.ts`; the sign-in in chunks answered 200                                                                             |
| 3                          | PASS    | half a body to web, the dashboard, and the dashboard through web, with a length and in chunks: `HTTP/1.1 408` after 54.6 s six times, nothing in the log                          |
| 4                          | PASS    | `apps/web/e2e/reused-connection.spec.ts`, 7 tests                                                                                                                                 |
| All checks                 | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `E2E_PORT=5200`, the files body-limit, reused-connection, connection, log, static-error, errors, security and forms: 102 passed |
| The image, with its memory | NOT RUN | Docker was not running, and the heap of Node showed the fault without it                                                                                                          |
| Vercel, Keycloak, Redis    | NOT RUN | CI runs the last two                                                                                                                                                              |
