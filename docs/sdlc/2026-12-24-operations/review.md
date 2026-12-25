# Review

Base `d6f5faf`. Budget: one full round, up to two scoped rounds. R1 snapshot `4564a93`.

## Verifier (before the fixes)

S1 to S4, S6 to S11 and T1 to T5: PASS. S5 failed: a Zod `parse()` failure was not logged, a server route error was printed again by Start, and a thrown string wrote two lines. S12 was not run: only GitHub can show Dependabot working, and it may refuse the YAML merge keys the file used.

## R1, full: 1 must, 4 should, 3 minor

| Finding                                                     | Result                                                                                                                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Must: a Zod failure in server code was not logged           | fixed: only a plain `Error` counts as rejected input                                                                           |
| Should: a refused side query gave the whole page status 403 | fixed: `server.ts` sets 403 only when a route match failed with it                                                             |
| Should: Start printed a route error a second time           | fixed for routes, functions and visitors who leave: `logError` gives the error a `status`, which Start checks before it prints |
| Should: `.vscode/settings.json` in the diff                 | not part of this change; left out of the commit                                                                                |
| Should: no test that the log is connected                   | fixed: `server.test.ts` runs a real router, `middleware.test.ts` runs both middlewares                                         |
| Minor: `cause` could quote the backend's answer             | fixed                                                                                                                          |
| Minor: no test for the `admin` role                         | fixed: FastAPI and Keycloak e2e                                                                                                |
| Minor: fake accounts not listed                             | fixed                                                                                                                          |

Also fixed: the thrown string (S5), Dependabot written out in full (S12), and `/auth/start` and `/auth/callback` now use the same log line.

Checked again on the built server with temporary routes: a plain error with a cause, a string, a Zod failure, a `ForbiddenError`, a loader error and a route error each wrote one line, on a direct load and on a click. A page with a refused side query answered 200.

## R2, scoped (snapshot `dfb8157`): 1 should

The reviewer confirmed the fixes above. New: the log no longer said why Keycloak refused a sign-in, because `openid-client` keeps the reason in a `cause` that is not an `Error`. Fixed: the log has the OAuth `error` code, never its description. With a wrong client secret against the local Keycloak, the line ends with `"cause":"unauthorized_client"`. A `SyntaxError` also no longer quotes the text it could not read.

## R3, scoped (snapshot `424efa8`): ship

No open findings. Not covered: a provider that answers with a `WWW-Authenticate` header; its line has the error name and message, but no code.
