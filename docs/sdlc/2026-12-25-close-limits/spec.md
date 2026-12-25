# Spec: close the known limits of the base

Status: approved 2026-12-25. Source: conversation, after step 3 of the base audit. Record: none. Base: `0e10cb8`
Lane: L. It changes the backend client, sign-in, the error pages and a dependency. Review budget: R1, then up to two scoped rounds.

## Intent

In the owner's words: "fix it for good, no limits left", and "are error handling, not found and the base API request done yet?" The parts exist but are incomplete. The base must turn every backend failure into the right page or form message, and lose none of the visitor's clicks, text or sessions.

"Tried" below means a production build of a scratch copy on 2026-12-25, tested with Playwright.

## Requirements

**Backend requests**

1. A failed request keeps its status, its `code` and the names of the rejected fields, on the server and in the browser. It reads the error formats of both real backends. Proved by: unit tests on both formats, and e2e.
2. The backend's own sentences never reach the browser or the log. Proved by: unit test, and e2e reads the response.
3. A read that the backend answers with 404 shows the not-found page with status 404, on a page load and on a navigation. Proved by: e2e.
4. `api()` can call a public endpoint without a session, and then sends no token. Proved by: unit test.

**Pages and forms**

5. The error page tells "the service is unavailable" (429, 502, 503, 504) apart from other failures. **Try again** loads the page once the backend works again. Proved by: e2e in both languages.
6. The not-found page has a readable heading and a link home. Proved by: e2e in both languages.
7. A rejected field shows its message in the form, in the page's language, and gets the focus. The visitor can correct it and send again. Proved by: e2e on a new "New project" form in the sample, with a 409 and a 422.
8. Two password providers on `/login` have different button names. With one provider the page looks as it does now. Proved by: unit test of the rendered page.

**Nothing gets lost**

9. The browser keeps the error page that the server sent, so a click on a link during startup works. **Try again** needs its script, so it is disabled until the page is ready. Proved by: e2e checks that the same element is still in the page and that the button starts disabled.
10. The search box always matches the list after Back, Forward or a sort. Text typed while results load, or before the page is ready, stays. Proved by: e2e.

**Docs**

11. The steps in "Remove the examples" work. Proved by: doing them on a scratch copy, then the full checks.
12. The guides and the `tanstart-base` skill describe the new behaviour. Proved by: the link test and the review.

## Design

- **One error type.** `src/lib/api-error.ts` holds `ApiError { status, code?, fields }` and its serialization adapter. It replaces `ForbiddenError` and its adapter: a refusal is status 403.
- **`api()`** takes `null` for "no session". A 404 on a GET becomes `notFound()`. On a write it stays an `ApiError`, because the visitor is in a form.
- **Error formats.** `code` is read from the body. Field names come from `errors[].field` (anno-bot) or `detail[].loc` (wattprint).
- **Forms** get one helper in `src/components/form.tsx` that turns an `ApiError` into field messages.
- **Search box.** React state tied to the current history entry, reset while rendering. No effect.
- **Router.** `patches/` holds a small `pnpm patch` for `@tanstack/react-router`: the browser renders the error component where the server did.
- **Standards:** `.claude/rules/features.md`, `docs/data.md`, `docs/auth.md`, `docs/forms.md`, `docs/tables.md`, `docs/operations.md`.

## Approaches considered

| Choice                         | Picked                               | Instead of                     | Why                                                                                                                                                                      |
| ------------------------------ | ------------------------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Error page replaced at startup | patch the router until the fix ships | wait for the release           | it is TanStack bug [#8843](https://github.com/TanStack/router/issues/8843). The fix, [#9281](https://github.com/TanStack/router/pull/9281), is open with no release date |
| Backend messages               | our own text, chosen by `code`       | showing the backend's sentence | the backend writes one language, the page has two                                                                                                                        |
| 404 on a read                  | inside `api()`                       | each feature checks            | nobody can forget it                                                                                                                                                     |

## Safe because

- **The router patch works.** Tried: before, the error page's button and link were replaced at startup. After, both stayed, and React's console errors were gone.
- **Who could abuse it:** someone who sends odd error bodies needs to control the backend. `code` and field names are length-limited and only compared, never shown.

## Areas of concern

- **The patch must go when TanStack ships the fix.** pnpm stops the install when the patch no longer applies to a new version, so it cannot be forgotten silently. This is `unproven` until the build tries it.
- **A wrong `API_BASE_URL` now looks like "not found"** on every read. `api()` therefore logs each backend 404 with its path, without the query string.
- **One trial run failed 9 tests** with an early version of the search box. The final version passed all 91 tests from a cold start. The cause of that one run is not known.

## Out of scope

- **File uploads, a shared list format, automatic retries.** Nothing here uses them, and the two backends disagree on list formats.
- **Sharing a token refresh between app instances.** With several instances and a Keycloak realm that allows a refresh token once, a visitor can be signed out: 15 of 15 rounds in a trial. The answer is the realm setting _Refresh Token Max Reuse_ = 5, already in `docs/auth.md`. A shared store (Redis) also worked, 0 of 15, but it is one more service to run. The owner questioned it, so it is left out.
- **Ending a session on every device at once.** That needs a session store that is read on every request.

## Open questions

None.
