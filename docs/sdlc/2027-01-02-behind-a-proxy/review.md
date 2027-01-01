# Review: connections that a proxy uses again

Status: open. R1 and the verifier have not run: the builder is a subagent that may start no other agent. The main agent runs both before the merge. Base `ea1eed8`.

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

## Proof

Made by the builder, not by a verifier.

| Requirement            | Result  | Evidence                                                                                                                                                                                                                                                                                                                       |
| ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1                      | PASS    | `apps/web/e2e/reused-connection.spec.ts`, 5 tests                                                                                                                                                                                                                                                                              |
| 2                      | PASS    | `E2E_PORT=5850 pnpm exec playwright test`: the 2 idle tests of `apps/web/e2e/reused-connection.spec.ts` passed, `keep-alive: timeout=95` from both apps; a script with `node:net` against `node .output/server/index.mjs` of web: `GET /api/health` answered `HTTP/1.1 200`, and again on the same connection after 91 seconds |
| All checks             | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `E2E_PORT=5850 pnpm exec playwright test`: 356 passed                                                                                                                                                                                                                        |
| Images                 | PASS    | `tooling/check-image.sh` for both, built here                                                                                                                                                                                                                                                                                  |
| Build for Vercel       | PASS    | `NITRO_PRESET=vercel DASHBOARD_ORIGIN=https://dashboard.test pnpm --filter web build` finished; `apps/web/.vercel/output/config.json` has 2 routes to `https://dashboard.test/dashboard/`, the number that CI asks for                                                                                                         |
| A real Caddy or tunnel | NOT RUN | the tests speak to the servers as a proxy does, over one connection                                                                                                                                                                                                                                                            |
| Keycloak and Redis     | NOT RUN | CI runs them                                                                                                                                                                                                                                                                                                                   |
