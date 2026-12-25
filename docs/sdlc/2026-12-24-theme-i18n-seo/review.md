# Review: theme, two languages and search engines

Budget: R1 full, up to two scoped rounds. Base: `d68a8c0da8251f49a25f6100349d0d402d880430`.

## Verifier

S1 to S15, T1 and T3: PASS, on the production build and the dev server, with a real Keycloak sign-in in both languages. T2: FAIL, `GET //` answers 500 (finding 3). Not run: the production host.

## R1, full

Snapshot: `5a9edfd8ca04f8ced4a31b5296fa0ec7dd02a86c`. Counts: must 1, should 2, minor 2.

| #   | Finding                                                                                                                   | Severity | Result                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Open redirect: `/login?redirect=/vi//evil.test/x` leaves the site after sign-in, because `/vi` is removed after the check | Must     | Fixed: checked again after `localizeHref`. E2e in `language.spec.ts`                                                                      |
| 2   | Two quick theme choices on a slow network show the first one again                                                        | Should   | Fixed: only the last save reads the cookie. E2e with a 150 ms delay                                                                       |
| 3   | `GET //` answers 500: `new URL("//", APP_URL)` throws                                                                     | Minor    | Fixed: the path is set on a copy of `APP_URL`. Unit test                                                                                  |
| 4   | A failed theme save shows no message                                                                                      | Minor    | Fixed: an alert in both languages. E2e                                                                                                    |
| 5   | `.vscode/settings.json` has a Windows path                                                                                | Should   | Ruling: not part of this change — the owner's own edit, already there, left out of the commit — cost if wrong: none, it stays uncommitted |

Same pattern as 1: `LanguageSwitch` also calls `localizeHref` on a path. Ruling: no check there — the server answers `/vi//evil.test` with a redirect to `/vi/evil.test` and `/vi/.//evil.test` with 400, so no page renders such a link — cost if wrong: a link on a 404 page leads to another site.

## R2, scoped

Snapshot: `d5ccc559929792e6b9aff863d65b2cecaa838c0f`. Findings 1 to 4 addressed, 5 closed by its ruling, nothing new. Counts: must 0, should 0, minor 0. Verdict: ship.

Final checks: `pnpm check`, `pnpm knip`, `pnpm test` (178 passed) and `E2E_KEYCLOAK=1 pnpm test:e2e` (66 passed) on the code of this snapshot.
