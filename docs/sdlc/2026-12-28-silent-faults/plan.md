# Plan: faults that say nothing

Spec: [spec.md](spec.md). Base: `177b051`. Lane L (two apps, `packages/auth`, guides), built inline.
Budget: R1 with the verifier, then at most two scoped reviews.

**Standards** for every task: `.claude/rules/features.md`, `docs/standards.md`, comments say only why.

## Reproduced on the unchanged code

- Requirement 1: both built apps, a stand-in for the second provider, Keycloak set on web only. `/dashboard/account` is answered with 307 nineteen times, then the browser gives up with `ERR_TOO_MANY_REDIRECTS`. The log of the dashboard stays empty.
- Requirement 4: two browser tests fail. After a lost answer the field holds the text that was sent, not the one typed later. After an offline save it is empty.

## Tasks

1. **Unknown provider.** `packages/auth/src/auth.server.ts`, `load`: a saved session without a provider in this app does `ended.add` and one `console.error("[auth] …", new Error(…))` with the id. No `clear`. Test: `packages/auth/src/__tests__/auth.server.test.ts` (null, ended, no cookie written, the line has the id and nothing of the user). `docs/operations.md` and `docs/apps.md` name it. Check: the same requests against the new builds; one line for each request.
2. **Personal cookies.** `personalCookies: readonly string[]` in `packages/auth/src/personal-cookies.ts`. `createAuth` clears them at `/` in `startSession` and in `signOut`; `signOutCurrentUser` no longer does it itself. Tests: the list replaced by two names, sign-in with a password, sign-in by redirect, sign-out; `apps/web/e2e/preferences.spec.ts` looks for the cookie itself. Guides: `docs/add-a-feature.md`. Trial: an empty list, the tests of `packages/auth` stay green.
3. **Missing field text.** `fieldErrors<keyof NewProject>(…)` in the dialog and in `docs/forms.md`. Trial: a second field, `vp check` before and after.
4. **Kept text.** `new-project-dialog.tsx`: the dialog holds the draft, the form reports each change. Opening clears it unless the last save has no answer or was not sent. Closing opens the list only when the project may exist. Tests: the two above. Guide: "In a dialog" in `docs/forms.md`.
5. **Languages.** `apps/dashboard/src/lib/return-address.ts` builds its pattern from `locales`. Tests run over every language that is not the base one. `docs/language-and-search.md` loses the step.
6. **Guide for an app.** "Add an app" in `docs/apps.md`, each place read in the code; the comment in `apps/web/.env.example`.

## Risks

- 1 must not end the session for the app that works: the test checks that no cookie is written, the run that web is still signed in.
- 2 moves the clearing at sign-out: it stays the first step, before the provider or Redis can fail.
- 4: the draft lives in the component, so it goes with the page.
