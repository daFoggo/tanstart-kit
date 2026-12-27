# Codebase audit, round 1

Tree: `a2e73ab`. One fresh Claude Opus 5.6 reviewer at high effort: structure, security, Redis, deployment.

| #   | Finding                                                                                  | Fix                                                                                                        |
| --- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | Should. Dead sessions stay in Redis for 30 days; a full Redis refuses every sign-in      | a session lives as long as its refresh token                                                               |
| 2   | Should. A waiting refresh sends about 40 commands a second; a free plan allows about 100 | it asks every 250 ms; the guide names the limits                                                           |
| 3   | Should. The guide for two Vercel projects is incomplete, and one line is wrong           | "Two projects" in `docs/operations.md`                                                                     |
| 4   | Should. The Redis test with two servers reaches only one process that refreshes          | it also loads the landing page on each server                                                              |
| 5   | Should. The entry code exists twice, and one copy has no test                            | `createEntry` and `createErrorHandler` in core, `createAppStart` in auth; each app keeps three short files |
| 6   | The provider guide names the wrong file; an export has no user                           | corrected; removed                                                                                         |
| 7   | The documented image of the dashboard loses the product name                             | the build argument is in both commands                                                                     |
| 8   | CI never builds for Vercel                                                               | it does, and checks the two `/dashboard` routes                                                            |
| 9   | The fixed security headers are written twice                                             | one constant in core                                                                                       |

Ruling: `getNonce` and the query defaults stay in each `router.tsx`. They are a few lines, and that file registers types for its own app. Cost if wrong: two places to edit.

Rounds 2 and 3 follow with the performance audit.
