# Nothing to set up

Stage 3 of [the plan](../2027-01-02-plain-base/plan.md), requirements 5, 6 and 7 of [the spec](../2027-01-02-plain-base/spec.md). Lane L, risky: `packages/auth`, `packages/core`. Built by Claude Sonnet 5.6; reviewed by Gemini Neon (`sdlc:reviewer` and verifier).

Status: closed after R2

Base: `ed3d920`

Snapshots: R1 read `048fadf`; R2 reads the commit that holds this record.

## Built

- Web and the dashboard start with `APP_URL` alone. Without a provider `auth` is `guestsOnly`: it opens no cookie, so it needs no secret. A request that carries our session cookie counts as an ended session. No secret has a default.
- The list of providers in `packages/auth/src/instance.server.ts` alone decides: with one entry the start asks for `SESSION_SECRET`, and on Vercel two apps for `REDIS_URL`. The dashboard then also asks for `WEB_ORIGIN` or `REDIS_URL`. `API_BASE_URL` is asked for by the first `api()` call.
- A production server without a provider writes one `start` line to the log, when it loads the server entry, which is at the first request.
- The login page shows a note; in development it also names `docs/auth.md`.
- `createAppStart(getUrlOrigin, requestMiddleware)` is in `@workspace/core/request/start`. `packages/auth/src/start.ts` is gone.
- Sign-in and sign-out clear every cookie whose name starts with `personal-` and that can be written. `display-name` is now `personal-display-name`, so a name saved before the deployment is no longer shown.
- The language switch shows nothing when there is one language.
- After merging `t3/stage-1-open-faults`, `findBodyFault` counts bytes and pieces apart ([body limit](../2027-01-02-body-limit/spec.md)).

## Review R1

| #   | Finding                                                             | Result                                                                                                                                  |
| --- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | endless redirect when only web has a provider                       | fixed: a guest with the cookie `web` or `__Host-web`, chunks too, has an ended session; unit and browser test; `docs/apps.md` corrected |
| 2   | a cookie name with a space or a non-ASCII byte stops sign-out       | fixed: reproduced over HTTP, such names are skipped; unit test                                                                          |
| 3   | removing Redis fails `pnpm check`                                   | fixed: the guide names the test, the realm file and a command that lists the text that stays                                            |
| 4   | the removals were not replayed from their own text                  | done, see Proof                                                                                                                         |
| 5   | removing Docker drops `.dockerignore`, which Keycloak's image needs | fixed: it stays while `apps/keycloak-theme` exists                                                                                      |
| 6   | an added provider left `hasProvider` false                          | fixed: the list decides, in `instance.server.ts`; unit tests and guide                                                                  |
| 7   | weak test of the app start                                          | fixed: identities and the CSRF middleware are run; the dead mock is gone                                                                |
| 8   | the guests test passed with `guestsOnly` bypassed                   | fixed: it asserts that no cookie value is read                                                                                          |
| 9   | a shell or `.env.local` could leak settings into tests              | fixed in the tests of web and in the bare servers                                                                                       |
| 10  | `VITE_APP_TITLE` listed as a setting of sign-in                     | fixed                                                                                                                                   |
| 11  | guides did not set sign-in in both apps                             | fixed                                                                                                                                   |
| 12  | theme rules without their lint tests                                | fixed                                                                                                                                   |
| 13  | `MAX_PIECES` not a whole number                                     | fixed                                                                                                                                   |
| 14  | the trailing-slash test stays after removing FastAPI                | fixed in the guide                                                                                                                      |
| 15  | the start line's test did not parse it                              | fixed                                                                                                                                   |
| 16  | no unit test of the login page with no options                      | added                                                                                                                                   |

## Proof

The verifier of R1, on `048fadf`:

- 5: with only `APP_URL` all routes answer; each half setup stops the start with its reason.
- 6: `core` alone starts web: 200 with the headers, and a cross-site POST answers 403.
- 7: **FAIL.** The second language was replayed and passed, Redis failed.
- A provider lost in production: a saved form leads to `/login?error=ended`. Personal cookies are cleared, others stay.

After the fixes, by the builder:

| Check                          | Result                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`, `knip`, `test`   | pass                                                                                                                            |
| browser tests                  | 107 passed on port 5500 (`auth`, `access`, `security`, `log`, `errors`, `language`, `nothing-set`, `preferences`, `body-limit`) |
| removals, from the guide alone | all six pass check, knip, test, build                                                                                           |

Each removal ran in its own copy. Gaps found by the replay and closed in the guides: formatting and the checks to run (all), the Keycloak variables in the FastAPI tests, the `import` of the settings in the Redis removal, and plain mentions of `Dockerfile`. The replay did not run the browser tests, and it did not rewrite those that sign in with a removed form or open `/vi`.

## R2, scoped

Snapshot: f2225b3. `sdlc:reviewer` followed five removal guides in clones of its own: all findings addressed, one Minor on `verify-web`, fixed. `must=0 should=0 minor=1`.

After the merge of `origin/main` the whole browser suite ran with Keycloak (400 passed) and with Redis (6 passed) against containers on this machine.

## Not proven

- No axe check: the repository has no axe helper.
