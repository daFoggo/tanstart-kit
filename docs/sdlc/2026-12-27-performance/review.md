# Review: performance, round 1

Base: `3df655a`. R1 snapshot: `84bab2a`. Budget: three rounds.

## R1, full (Claude Opus 5.6, fresh)

Counts: must=0 should=2 minor=1. No bug found.

1. **Should: the overview loads both queries at once, without a measurement.** Taken back. The reviewer also named the risk: two refreshes of one session at the same moment.
2. **Should: `check-sdlc.ts` and `sdlc.json` are not performance work.** They go into a commit of their own.
3. **Minor: a change of language drops the hash.** Accepted: the server never sees a hash, so equal links cannot carry it. The visitor lands at the top of the same page. The commit message says so.

## R2, scoped (Claude Opus 5.6, fresh)

Counts: must=0 should=0 minor=0. Verdict: ship. All three are closed. Rounds used: 2 of 3.

## Checks

Node 22, as in CI. `pnpm check`, `pnpm knip`, `pnpm test`: exit 0. `pnpm test:e2e` with Keycloak: 298 passed; with Redis: 6 passed. Both ran before the overview loader went back to its old code. In development, `/login?redirect=/dashboard/projects` in both languages, `/login#content` and `/?utm_source=a%20b` open without a console message.

No test of their own: the header of the sidebar state, `submitted.current` in the sign-in form, and the font of the static error page.
