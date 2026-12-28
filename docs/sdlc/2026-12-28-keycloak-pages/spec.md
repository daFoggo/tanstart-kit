# Spec: Keycloak pages that look like ours, and a roomier landing

Status: approved by delegation on 2026-12-28: "do the rest completely, still by the sdlc process", and "follow the process of ui-flow". Source: conversation, 2026-12-28, with a picture of "Forgot your password?". Base: `d4c8537`.
Lane: L, `apps/keycloak-theme/**` is a risky path. Budget: R1 with the verifier, at most two scoped reviews.

## Intent

The owner, about the page for a forgotten password: "fix this filthy UI; why does it come out like this each time I ask for the Keycloak UI", "look at that back to login button". About the landing: "make the block at the landing larger, so that it is roomy and follows the content, instead of stuffing everything into a tiny, cramped piece".

**Why it kept coming back.** The theme recolors the markup of Keycloak's stock pages and never decided how such a page is laid out. The tests ask for our frame, a name for each control and both languages; none asks where the way back stands or how wide a button is. All 38 pages were pictured on 2026-12-28. The same faults repeat:

| Fault                                                                       | Pages                                                                                                                            |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| "« Back to …" as a text link beside or between the controls                 | `register`, `login-reset-password`, `logout-confirm`, `info`, `error`                                                            |
| "Click here" where a button belongs                                         | `login-page-expired`, `login-verify-email`, `login-idp-link-email`, `login-idp-link-confirm-override`, `info`                    |
| Buttons as wide as their word, side by side, while other pages fill the row | `login-reset-password`, `delete-account-confirm`, `login-oauth-grant`, `login-x509-info`, `login-oauth2-device-verify-user-code` |
| The explanation below the button                                            | `login-reset-password`                                                                                                           |
| Deleting looks like any other main action                                   | `delete-credential`, `delete-account-confirm`                                                                                    |
| Uneven gaps, a field of double height, an empty gap                         | `login-update-password`, `update-email`, `login-reset-otp`, `code`, `terms`, `delete-account-confirm`                            |
| No title, or one sentence shown twice                                       | `select-organization`, `info`                                                                                                    |

## Requirements

1. **The way back** to an earlier step is one ghost button with a chevron above the tray, as "Home" on our sign-in: on `register` and `login-reset-password` to the sign-in, on `logout-confirm` to the app. No page shows "«" or "»". Proved by: a unit test over all page ids and both languages, and a browser test on the real `register` and `login-reset-password`.
2. **The next step is a button that names it.** No page says "Click here" or "Nhấp vào đây". On `info` and `error` the way on is the filled button. Where two ways exist, the first is filled and the second outlined. Proved by: the same unit test.
3. **Step buttons fill the row** and stand under each other with one gap, on every page. Not steps: show password, add and remove a value, and print, download and copy on `login-recovery-authn-code-config`. Proved by: the unit test asks each step button for the class `w-full`; a script that measures every button against its card on all pages in both languages at 320 and 1280 px.
4. **An explanation stands before the field it explains**: on `login-reset-password` above the field; its button says "Send instructions". Proved by: a unit test of the order.
5. **Deleting uses the destructive look** of `packages/ui`, on `delete-credential`, `delete-account-confirm` and `login-reset-otp`. Proved by: a unit test.
6. **Gaps**: 20 px between blocks, 8 px inside one, a field 32 px high, no empty block. Every page has a title, and no sentence stands there twice. Proved by: pictures of all pages, and a unit test for the title.
7. **Nothing that Keycloak receives changes**: each form keeps its address, field names and hidden fields, each link its address. Proved by: a unit test that compares the forms and links of each replaced page with the stock page, and the browser tests with a real Keycloak (sign-in, registration, reset by mail, sign-out).
8. **The landing and the sign-in get room**, chosen by the compare stage of `ui-flow`: three versions, two tested judges. The Keycloak pages take the width and padding of the winner. No page scrolls sideways from 320 px on, also with large text, and landing and sign-in fit 1280 x 640 and 320 x 640. Proved by: the votes, and the browser tests `landing.spec.ts` and `layout.spec.ts`.
9. **It does not come back**: `docs/auth.md` and `docs/product/design-system.md` say how a page of Keycloak is laid out, and the unit test of 1 to 3 covers a page that Keycloakify adds later. Proved by: the test runs over the list of page ids of the installed version.

## Design

Structure comes from our own components instead of more CSS. The template gets the way back from the page id. Nine pages are replaced by our own, 20 to 60 lines each: `login-reset-otp` (its stock title is "Sign in" and its button "Submit", although it removes an authenticator), `login-reset-password`, `logout-confirm`, `info`, `error`, `login-page-expired`, `login-verify-email`, `login-idp-link-email`, `login-idp-link-confirm-override`. On the last one "start again" is filled and the override outlined, because overriding a link is the riskier way. `login-idp-link-confirm` keeps two equal outlined choices: neither is the usual one. `select-organization` gets its title from the template. `register` keeps the stock form, because its fields and captcha come from Keycloakify; its stock link back is hidden. The rest is the class map and `index.css`.

New texts go to `withCustomTranslations` in `i18n.ts`, in both languages. "Submit" stays on the other pages: two instructions of Keycloak name that button.

Look chosen: for the Keycloak pages the existing pattern, `apps/web/src/features/auth/components/login-page.tsx`. For the landing: version A, 8 of 8 votes; see `review.md`. Width and padding are the sizes `md` of `Page` and `lg` of `Frame` in `packages/ui`. `Page size="sm"` stays for the state pages (`state.tsx`).

**Approaches.** More CSS on the stock markup was the approach until now, and it is the cause: CSS cannot turn "Click here" into the name of a step. Replacing all 38 pages would copy forms for passkeys, codes and captcha, which upstream fixes. Picked: replace the pages whose words or order are wrong.

**Safe because** the replaced pages send what the stock pages send. Requirement 7 compares them: address, method, field names and values, hidden fields, and the name and value of the submit button.

**Who could abuse it.** The messages of the server are HTML; the replaced pages keep `kcSanitize`. No new address is read from the page's own address.

## Areas of concern

- `logout-confirm` posts `session_code`; losing it breaks signing out.
- A page for a user who came by mail has no way back; the template must not invent one.
- `login-verify-email` sends the mail again by opening `url.loginAction` with GET, as the stock link does.
- Not in this change: a theme switch on the Keycloak pages.

## Fresh read

Understood as: the pages of Keycloak get the layout of our sign-in by a template that knows the way back, pages of our own and a test over all page ids; the landing and the sign-in get a larger tray, chosen by a comparison; nothing that Keycloak receives changes.

Points: 11, used: 11. The corrections are in requirements 3, 5 and 8 and in the design: which buttons count as steps, the real sizes of the browser test, where width and padding live, which way is the first on the override page, the third page that deletes, what the comparison of the forms includes, the title of `select-organization`, the count of replaced pages, and that `ui-flow` had to land first.

Different from what the owner asked: they showed one page, "Forgot your password?", and asked that it stop happening. This changes all pages of Keycloak that have the fault. They asked for a larger landing; the sign-in and the pages of Keycloak get the same size, so that the tray does not change between two steps.
