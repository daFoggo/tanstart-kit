# Review: faults that say nothing

Base: `177b051`. Budget: R1 with the verifier, at most two scoped reviews.

## R1, full

Snapshot: `d08bdac0fc07a846dfb217fc0eb38f483b89e7f1`. Counts: must=0 should=2 minor=0. No fault in the code.

1. Should: `docs/apps.md` said that the CI step for the forwarding routes fails when web forwards more. It counts only the dashboard. Fixed; a Vercel build in a copy with a third app counted 2 and 2.
2. Should: `docs/apps.md` said that a copied server function needs its own line in the test. The name would stand twice. Fixed; renamed in the copy, the test passes.

The verifier (`FAIL` for requirement 6): the guide left out the copied `return-address.test.ts`. Fixed; in the copy it failed before the step and passed after it.

## R2, scoped

Snapshot: `5498736`. Counts: must=0 should=0 minor=0. The verifier followed the guide beside it and found two more gaps (`FAIL` for requirement 6):

1. `error_home` and `error_bad_url_text` cannot move to `packages/core/messages`; each app needs its own words. Fixed in the guide; with own words the test passed in the verifier's copy.
2. The copied test of `return-address.ts` is silent when both files are forgotten. The guide now says so.

## R3, scoped, the last one

Snapshot: `f4c4423`. Counts: must=0 should=0 minor=0. The verifier followed the corrected guide beside it: PASS for requirement 6.

## Audit after R3

An independent audit on another model got the spec, the guides and the code, not this file. Must 0, should 0, minor 5.

1. Minor: when web lacks the provider and refreshes for the dashboard, the visitor gets 503, not the sign-in page. Fixed: the sentence in `docs/operations.md`.
2. Minor: a personal cookie named `__Host-` or `__Secure-` would never be cleared. Fixed: the sentence in `docs/add-a-feature.md`.
3. Minor: a display name whose answer comes after another person has signed in is shown to them. Older than this change; `docs/sdlc/debt.md`.
4. Minor: signing out in the app that lacks the provider does not revoke the token at the provider and writes no line. Older; `docs/sdlc/debt.md`.
5. Minor: no test saw that the record in Redis stays. Fixed: a test in `shared-sessions.server.test.ts`, which fails when the session is cleared instead of marked. Ruling: the test of `return-address.ts` passes with the old code while there are two languages — it is for the third — cost if wrong: extra redirects for one odd link.

The fixes change guides and a test, no code, so there was no further review.

## Not in this change

- After a save without an answer, a second try with a text that is too long or empty, and then closing, opens no list and loses the text. The code did this before.
- Another `SESSION_SECRET` in one app gives the same circle as requirement 1, without a line in the log. The guide names it.

## Proof

| Requirement | Result             | Evidence                                                                                                                                                                                                                                                                                                                |
| ----------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS               | Both built apps with a stand-in for Keycloak, on web only: before, 19 redirects and `ERR_TOO_MANY_REDIRECTS`, no line; after, the third answer is the sign-in page, one JSON line for each request with a `requestId` and no user, web still signed in, a password sign-in reaches the page. The unit test failed first |
| 2           | PASS               | `vp test run` in `packages/auth`: 123 passed, also with an empty list; without the clearing 2 fail. `playwright test preferences`: the cookie is gone after sign-out and after another sign-in; without the clearing both tests fail                                                                                    |
| 3           | PASS               | A second field in the schema: `vp check` passes without the type argument, and with it says `TS2741: Property 'owner' is missing`                                                                                                                                                                                       |
| 4           | PASS               | `playwright test new-project`: both new tests failed on the old code and pass; with the rules of the dialog broken, 3 tests fail                                                                                                                                                                                        |
| 5           | PASS               | `vp test run` in `apps/dashboard`: 42 passed; the verifier added `fr`: 2 tests fail on the old code, 12 pass on the new                                                                                                                                                                                                 |
| 6           | PASS after the fix | A third app made in a copy of the repository: a missing pattern sends `/admin/vi` to `/admin/`, a missing rule answers 404, and the named tests fail and pass as the guide says                                                                                                                                         |

After the review: the browser tests with a real Keycloak (301 passed) and a real Redis (6 passed) on `dcaafcf`. NOT RUN: a deploy on Vercel before the pull request. No Docker image or browser test was made for the third app.

On the final code: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `CI=1 playwright test --retries=0` passed 288 of 288 in one minute. After that run only guides and records changed.
