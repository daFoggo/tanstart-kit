# Sign-in and backend access: review record

Budget: R1 full, then up to two scoped rounds.

- Base: `84fde953785ae978d8ab70fbc38c35d81c9e2906` (snapshot of the uncommitted structure work on `35a2292`)

## Checks before review

`pnpm check`, `pnpm knip`, `pnpm test` (51 tests) and `E2E_KEYCLOAK=1 pnpm test:e2e` (15 tests, 19 s) passed. By hand, on the production build: Keycloak down returns to `/login?error=failed`; missing variables give status 500 and a log that names them; the client bundle holds no server library or variable name; importing `@workspace/auth/server` in a component fails the build.

## Verifier

Verdict: fail S2, everything else PASS (both providers alone and together, cookie flags, refresh, outages, guest access, OIDC state, nonce and PKCE, forged `Host`, replayed callback, off-site return addresses, error mapping, no tokens in the browser, two instances with token reuse 5).

- S2: with no provider set, the server starts and then answers every request with 500; the spec said it fails at startup.
- Ruling: S2 — corrected the spec, not the code. Start loads `env.server.ts` with the first request, and on Vercel both behaviors look the same. Cost if wrong: on a plain Node host, a bad configuration shows on the first request instead of at launch.
- Observation: a backend that never answers shows the error after about 20 s, not 10 s.

NOT RUN: the real FastAPI and Keycloak backends, a Keycloak outage during refresh, Vercel, the CI job.

## R1, full

Snapshot: `f2cd386` (package `sdlc-review-84fde95-f2cd386.md`). Verdict: fix 1. Counts: must=0 should=1 minor=3.

1. **Should fix, fixed.** Sign-out could leave cookies behind when the same request also refreshed the session into more cookies. The same pattern hit `clear`, a rejected session and a new sign-in, so the fix is in the shared cookie adapter: reads include what the request already wrote. Tests: three unit cases (failed first) and the e2e test "signs out when the same request made the session larger" (fails without the fix).
2. **Minor, fixed.** `account/schemas.ts` says its shape is an example.
3. **Minor, fixed.** A failed provider sign-in keeps the page the user wanted (`auth.returnTo()`; unit and e2e tests).
4. **Minor, fixed.** README: Keycloak sign-in on a Vercel preview needs its own `APP_URL`.

Accepted limits: a hanging auth backend delays a page with an expired token by up to 10 s; a parallel refresh that answers after a sign-out can restore the cookie, which only a server-side session store prevents.

Checks after the fixes: `pnpm check`, `pnpm knip`, 54 unit tests and 16 e2e tests with Keycloak passed.

## R2, scoped

Snapshot: `d44ff1a`. Verdict: ship. Finding 1 addressed, no new breakage. Counts: must=0 should=0 minor=0. Two of three rounds used.

## Check against the real backends (2026-12-24, after R2)

Throwaway containers ran the code of both backends with empty databases. Nothing in either project changed.

| Check                                                                                 | Result                                       |
| ------------------------------------------------------------------------------------- | -------------------------------------------- |
| `anno-bot-merge`: sign-in, wrong password, unknown email, reload, sign-out, next user | Pass, no code change                         |
| `anno-bot-merge`: 3 rounds of 5 parallel requests with an expiring token              | Pass, 3 refreshes                            |
| `anno-bot-merge`: JWT in what the browser receives                                    | None                                         |
| `project-wattprint`: its realm file, account service and Envoy gateway                | Pass, once `profileSchema` reads `full_name` |
| `project-wattprint`: two servers, `refreshTokenMaxReuse: 0`                           | Fails: users are signed out                  |
| `project-wattprint`: two servers, `refreshTokenMaxReuse: 5`                           | Pass                                         |
| `project-wattprint`: Keycloak session after sign-out                                  | Ended                                        |

A cookie copied before sign-out works until its access token expires (up to 15 minutes in that realm), or for 10
seconds after a shared refresh. The gateway checks the JWT signature only, so the app cannot end it sooner.
