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

With the updated libraries two browser tests failed: the phone menu in `access.spec.ts` and the reload in `log.spec.ts`. Repeated 25 times each, they failed 13 of 50 runs here and 10 of 50 on the old `main`, so the change did not cause it: they acted before the page was ready, and the retries of CI hid that. They now wait, as do two others with the same fault; 175 of 175 repeated runs passed, then the whole suite with Keycloak: 298 passed.

No test of their own: the header of the sidebar state, `submitted.current` in the sign-in form, and the font of the static error page.

## Proof

Round 1 only. The numbers were measured on `3df655a`, before the fixes, and the table below is still that round. A second round followed on `d371bf5`; [round-2-measured.md](round-2-measured.md) holds what was measured of it and, for those findings, whether to fix them. Only the large text says "fix now" ([large-text](../2026-12-28-large-text/spec.md)). "Report" is the first measurement, "check" the reviewer's own; `round-1.md` holds both. No separate verifier ran.

| Requirement                                                      | Result                  | Evidence                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Loading: LCP at most 2.5 s, TBT at most 200 ms, Lighthouse 95 | PASS, with gaps         | deployed landing 1076 ms, sign-in 1180 ms (report); signed-in pages 1524 to 1828 ms, TBT 115 to 144 ms with Brotli (check). Lighthouse performance 97 to 100. Search scores 54 on pages that ask not to be indexed. Speed Index with compression: not run |
| 2. Layout stability: CLS at most 0.05                            | PASS                    | highest 0.042, a new project with a long name at 390 px (check); [round-1.md](round-1.md), the line "CLS of a whole visit"                                                                                                                                |
| 3. Response: INP at most 200 ms                                  | PASS, barely            | menu on a phone 184 ms (±40, nine runs, check); so a single run can exceed the target. The other controls ran once each                                                                                                                                   |
| 4. JavaScript and CSS                                            | PASS, with gaps         | bytes per route measured; renders without a change: not run                                                                                                                                                                                               |
| 5. Fonts and images                                              | PASS                    | the font swap moves the landing by 0.003 (report); [round-1.md](round-1.md), the table of pages                                                                                                                                                           |
| 6. Network                                                       | PASS                    | HTTP/2, Brotli, assets `immutable` on the deployed site (report)                                                                                                                                                                                          |
| 7. Server                                                        | PASS, with gaps         | one Redis read per signed-in page, none for a guest (report); time of Redis on Vercel: not run                                                                                                                                                            |
| 8. Browser: no console error, no hydration mismatch              | FAIL before, PASS after | `language-switch.test.tsx`: 3 failed, then 3 passed; four addresses opened in development, console empty                                                                                                                                                  |
| 9. Patterns                                                      | PASS after fixes        | code review of round 1, then R1 `must=0`, R2 `ship`                                                                                                                                                                                                       |
| Signed-in pages in production                                    | NOT RUN                 | no backend there                                                                                                                                                                                                                                          |
| Real phones, Safari, Firefox                                     | NOT RUN                 | not available here                                                                                                                                                                                                                                        |
