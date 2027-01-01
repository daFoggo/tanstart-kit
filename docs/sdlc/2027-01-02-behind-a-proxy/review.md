# Review: connections that a proxy uses again

Base `ea1eed8`. Built by one Opus agent; the fixes after the review by the main agent.

## What was found in the kit

Measured on the production builds of `ea1eed8`, over one raw connection, a body of 5 MB and then `GET /api/health`.

| Fault                                                | Before                                         | After                    |
| ---------------------------------------------------- | ---------------------------------------------- | ------------------------ |
| 1. a report that is too big, in chunks, in both apps | 413, then closed after 6.0 s without an answer | 413, then 200 in 5–43 ms |
| 1. the same, refused by its length. Not in the brief | the same                                       | 200 in 24 ms             |
| 2. the dashboard through web: 413 twice and a 404    | the same                                       | 200 in 14–21 ms          |
| 3. the next request after 8 s, web and through web   | the connection was closed                      | 200                      |

The times after the change are from the same listener, loaded with `--import` into the old builds.

## Broken once

| Test                                     | Taken out                            | Red                                                              |
| ---------------------------------------- | ------------------------------------ | ---------------------------------------------------------------- |
| `apps/web/e2e/reused-connection.spec.ts` | the whole change, before it was made | all 7: no second answer in 4 s five times, no `timeout=95` twice |

## Found by the builder

- The comment in `packages/core/src/request/connections.server.ts` cited `lib/_http_server.js` of Node, which only passes on another file since Node 26. **Fixed**: it names `lib/internal/http/server.js`.

## Findings

R1, full, `Snapshot: cec2bd1`: one Must, one Should, one Minor, all fixed.

- Must: when a body arrived slowly through web, the next request hung for 96 seconds. The forwarding had destroyed the request by then, and `resume()` does nothing on such a one. `_dump` of Node does.
- Should: the test sent the body at once and missed that. It sends the rest after the 413 now; both cases through web were red on the old code, and all 7 pass.
- Minor: the spec said that a client which stops in the middle holds its connection no longer than before. It does, and the spec says so.

R2, scoped, since that snapshot: ship, no Must, no Should, no Minor. The reviewer sent 480 slow bodies over raw connections, and each next request got its 200.

The very first answer after a start says `timeout=5`, because Node copies the value before the listener runs. That connection is kept for 95 seconds too.

## Proof

By the builder and, for 1 and 2, also by a verifier: 48 combinations over raw connections against both built apps, each next request 200 within 31 ms; idle for 93 seconds, then 200. With the listener off both faults came back.

| Requirement            | Result  | Evidence                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1                      | PASS    | `apps/web/e2e/reused-connection.spec.ts`, 5 tests                                                                                                                                                                                                                                                                              |
| 2                      | PASS    | `E2E_PORT=5850 pnpm exec playwright test`: the 2 idle tests of `apps/web/e2e/reused-connection.spec.ts` passed, `keep-alive: timeout=95` from both apps; a script with `node:net` against `node .output/server/index.mjs` of web: `GET /api/health` answered `HTTP/1.1 200`, and again on the same connection after 91 seconds |
| All checks             | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `E2E_PORT=5850 pnpm exec playwright test`: 356 passed                                                                                                                                                                                                                        |
| Images                 | PASS    | `tooling/check-image.sh` for both, built here                                                                                                                                                                                                                                                                                  |
| Build for Vercel       | PASS    | `NITRO_PRESET=vercel DASHBOARD_ORIGIN=https://dashboard.test pnpm --filter web build` finished; `apps/web/.vercel/output/config.json` has 2 routes to `https://dashboard.test/dashboard/`, the number that CI asks for                                                                                                         |
| A real Caddy or tunnel | NOT RUN | the tests speak to the servers as a proxy does, over one connection                                                                                                                                                                                                                                                            |
| Keycloak and Redis     | NOT RUN | CI runs them                                                                                                                                                                                                                                                                                                                   |
