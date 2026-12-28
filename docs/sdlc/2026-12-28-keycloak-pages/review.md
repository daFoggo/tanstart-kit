# Review: Keycloak pages that look like ours, and a roomier landing

Base: `53f59aa`. Budget: R1 with the verifier, at most two scoped reviews; all three were used.

Look chosen: version A, 8 of 8 votes, taken from the others: the product name on one line at 320 px

Three versions of the landing were built by fresh agents and judged in pairs by four judges, with the sides swapped: A beat B 4 to 0 and C 4 to 0, B against C was 2 to 2. A is one column in a centered tray 464 px wide. All judges asked for the name on one line. A script outside the repository measured 96 views of it: no fault before that fix and none after it.

![The page for a forgotten password](proof/reset-password.png)

![Remove an authenticator app, 390 px, Vietnamese](proof/remove-authenticator.png)

![The landing](proof/landing.png)

## Screens

| Page                                        | Who opens it and why                                  | States seen                                                                 | Sizes and themes                                     | Measured                                                                       |
| ------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| `apps/keycloak-theme/src/login/pages/*.tsx` | someone who signs in, registers, resets or signs out  | every page id with its sample data; long names, errors, no client, no title | 320 and 1280 px, both languages, light and dark      | 152 views, 192 buttons: each step fills its row, nothing wider than the window |
| `apps/web/src/components/entry-page.tsx`    | a visitor who meets the product, and one who signs in | signed out, signed in, one and several ways to sign in, failed sign-in      | 320 to 1440 px, both languages and themes, 200% text | tray wider than 440 px at 1280, name on one line at 320 px, no sideways scroll |

## R1, full, with the verifier and an audit

Snapshot: `3a28954614ce5587e1f8336131498791e066c91a`. Counts: must=0 should=1 minor=3. All four fixed: the sample data reached one of four links of `info`; a missing client; the empty block under a title; a test that waited too briefly.

The audit loaded three topic skills: 3 Must, 6 Should, 6 Minor. Fixed: names of passkeys hidden, long names cut, the way back wider than the window at 200% text, a disabled button that looked ready, "Sign in" as the title of the page that removes an authenticator, "log in" beside "sign in", and the smaller ones.

The verifier: FAIL on requirement 6 (gaps of 12 px on `code` and `login-oauth-grant`) and on 8 (the way back did not wrap at 200%, 44 px too wide). Both fixed, a test first for the second.

Ruling: `register`, `login-config-totp`, the recovery codes, a sign-in with an alert and three providers, and a profile with a second button still scroll at 1280 x 720 — their content is long (`apps/keycloak-theme/src/login/pages/login-recovery-authn-code-config.tsx` shows 12 codes); the padding went from 112 to 48 px — cost if wrong: one short scroll.

## R2, scoped

Snapshot: `43e4fa111`. Counts: must=1 should=0 minor=4. All fixed: a browser test still asked for the old title of the sign-out page (the browser suite was red on it too); checkbox labels without a pointer; a rule without effect on the list of passkeys; two sentences with "logging out" and "logged in", which the word check now sees; a guard named in `lessons.md` that does not cover the empty block.

## R3, scoped

Snapshot: `74502e628ee13f48a1766dda917009b26d4b7f4c`. Counts: must=0 should=0 minor=0. Messages of the server, such as "You are logged out", keep Keycloak's words: the pages do not hold them.

## Broken once

| Test                                                     | Taken out                                                          | Red            |
| -------------------------------------------------------- | ------------------------------------------------------------------ | -------------- |
| `apps/keycloak-theme/src/login/__tests__/pages.test.tsx` | the whole change: the tests before the first build                 | 47             |
| the same                                                 | the way back; the check for an app on the sign-out page            | 5; 1           |
| the same                                                 | the title of `select-organization`; the full width; the red button | 3; 50; 4       |
| the same                                                 | our page, with the stock page in its place, for three of the nine  | 3; 3; 4        |
| the same                                                 | `session_code` of the sign-out; the required actions of `info`     | 1; 1           |
| the same                                                 | the fixes of R1 and the audit                                      | 10             |
| the same                                                 | `skipLink` in `info` and `error`                                   | 2              |
| the same                                                 | the two sentences of R2                                            | 2              |
| `apps/web/e2e/landing.spec.ts`                           | `size="md"` of the page, with `sm` in its place                    | 1: 336 px wide |
| `apps/web/e2e/keycloak-pages.spec.ts`                    | the wrap of the way back at 200% text: 364 px in a window of 320   | 1              |

Not broken once: the browser test for the width of the buttons on a real Keycloak. The unit test asks for the same.

## Proof

On snapshot `74502e628ee13f48a1766dda917009b26d4b7f4c`, which is the committed code before the rebase.

| Requirement | Result | Evidence                                                                                                                                                                                                                                                                 |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1           | PASS   | `pnpm --filter keycloak-theme test`: 155 of 155, over all page ids in both languages; `keycloak-pages.spec.ts` on the real `register` and `login-reset-password`                                                                                                         |
| 2           | PASS   | `pages.test.tsx`, "the next step is a button with its name": 76 of 76; the word check includes "logging out" and "logged in"                                                                                                                                             |
| 3           | PASS   | the same test of `pages.test.tsx`, and `measure.mjs`, a script outside the repository: 152 views, 192 buttons, none narrower than its row                                                                                                                                |
| 4           | PASS   | the unit test of the order; [picture](proof/reset-password.png)                                                                                                                                                                                                          |
| 5           | PASS   | the unit test for the three pages; [picture](proof/remove-authenticator.png)                                                                                                                                                                                             |
| 6           | PASS   | `pages.test.tsx` for the title and the repeated sentence; `measure.mjs` after the verifier's FAIL: 8 px on `code` and `login-oauth-grant`; pictures of all pages, looked at                                                                                              |
| 7           | PASS   | `pages.test.tsx`, "sends what the page of Keycloakify sends": 14 of 14, 14 states of nine pages compared with the stock pages; `keycloak-pages.spec.ts`; the verifier registered, confirmed the mail, reset by mail and signed out on a real Keycloak, in both languages |
| 8           | PASS   | the votes above; `landing.spec.ts` and `layout.spec.ts` in the browser suite                                                                                                                                                                                             |
| 9           | PASS   | the unit test runs over `LOGIN_THEME_PAGE_IDS` of the installed version; `docs/auth.md`, `docs/product/design-system.md`                                                                                                                                                 |

`pnpm check`, `pnpm knip` and `pnpm test` exit 0. The browser suite with a real Keycloak (`E2E_KEYCLOAK=1 playwright test`): 316 of 316 in 2.2 minutes. Its Keycloak ran the theme from before R2's fixes, which are three sentences and three cursors.

NOT RUN: a real phone, another browser than Chromium, a screen reader, a real passkey, a real outside provider.
