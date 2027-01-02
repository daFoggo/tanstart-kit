# Nothing to set up

Stage 3 of [the plan](../2027-01-02-plain-base/plan.md), requirements 5, 6 and 7 of [the spec](../2027-01-02-plain-base/spec.md). Lane L, risky: `packages/auth`, `packages/core`. Built by a Claude sub-agent; the main agent reviews.

Status: waits for review

Base: `c6952af`

## Built

- Web and the dashboard start with `APP_URL` alone. Without a provider `auth` is `guestsOnly`: it opens no cookie, so it needs no secret, and an old session cookie opens nothing. A provider without `SESSION_SECRET` stops the start; no secret has a default. `WEB_ORIGIN`, `REDIS_URL` and Redis on Vercel are asked for only with a provider, `API_BASE_URL` only by the first `api()` call.
- A production server without a provider writes one `start` line to the log, when it loads the server entry, which is at the first request.
- The login page shows a note; in development it also names `docs/auth.md`.
- `createAppStart(getUrlOrigin, requestMiddleware)` is in `@workspace/core/request/start`. `packages/auth/src/start.ts` is gone; each app passes `sessionMiddleware`.
- Sign-in and sign-out clear every cookie whose name starts with `personal-`. `display-name` is now `personal-display-name`, so a name saved before the deployment is no longer shown.
- The language switch shows nothing when there is one language.
- Added by the main agent during the stage: after merging `t3/stage-1-open-faults`, `findBodyFault` counts bytes and pieces apart, so a body just below 2 MB is no longer refused ([body limit](../2027-01-02-body-limit/spec.md)). The two new unit tests failed first.
- Guides say how to add and remove Keycloak, FastAPI sign-in, Redis, the second language, search engines and Docker.

## Proof

| Requirement | Result | Evidence                                                                                                                                                                     |
| ----------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 5           | PASS   | unit tests of the settings and of `auth`; `e2e/nothing-set.spec.ts`: both apps started with `APP_URL` alone, and a session cookie of web opens nothing on the bare dashboard |
| 6           | PASS   | `packages/core/src/request/__tests__/start.test.ts`; `core` has no dependency on `auth`                                                                                      |
| 7           | PASS   | the removals below                                                                                                                                                           |

`E2E_PORT=5500 playwright test auth.spec access security log.spec errors language.spec nothing-set preferences body-limit`, which takes in `dashboard-errors`: 106 passed.

2,000,000 bytes through web to the dashboard, both started with `APP_URL` alone, 75 times with a `Content-Length` and 75 times in chunks: none refused. Each answered 500, because the server function `any` does not exist.

The login page was looked at in English at 1440 and in Vietnamese at 390.

### Removals followed

Each in its own copy, until `pnpm check`, `pnpm knip`, `pnpm test` and `pnpm build` passed. The browser tests were not run in a copy.

| Removed         | What it needed beyond deleting its own files                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Keycloak        | the settings and their tests, `openid-client`, lines of Playwright, Compose, CI and Dependabot, three entries of `sdlc.json`, then the guide passages, debt lines and lesson guards that `pnpm test` named |
| FastAPI sign-in | the settings tests use it as their provider and need Keycloak's variables instead                                                                                                                          |
| Redis           | the counter name of the browser errors, `requireRedisOnVercel`, the two-server setup of Playwright, the `redis-*` skills, `docs/redis.md` and its links                                                    |
| Second language | the `/vi` rows of two tests; the switch now hides itself                                                                                                                                                   |
| Search engines  | a build to update the route tree, then guide and skill lines                                                                                                                                               |
| Docker          | two CI steps, one Dependabot entry, lines of `docs/apps.md`                                                                                                                                                |

## Not proven

- The Redis and Keycloak browser tests: Docker is off.
- No axe check: the repository has no axe helper. The console is read on the landing and the sign-in page.
- The guides were written from the steps that were run, and were not replayed from their own text.
- Removing FastAPI sign-in leaves browser tests that sign in with its form.
