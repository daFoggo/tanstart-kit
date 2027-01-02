# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-28 Two apps with a different `SESSION_SECRET` send the visitor round in a circle, without a line in the log. `docs/apps.md` warns of it. Pay when a third app is added, or when it happens once.
- 2026-12-28 A display name that is saved slowly, while the person signs out and another signs in, is shown to the second one (`apps/dashboard/src/features/preferences/server.ts`). Pay when a personal cookie holds more than a name: store the id of the user with it.
- 2026-12-28 Signing out in an app that lacks the provider of the session does not revoke the token at the provider, and writes no line (`signOut` in `packages/auth/src/auth.server.ts`). Pay when the two apps differ in their providers on purpose.
- 2026-12-28 In the project dialog: a save without an answer, then a try with a text that is not valid, then closing, loses the text and opens no list (`apps/dashboard/src/features/projects/components/new-project-dialog.tsx`). Pay with the next change of that dialog.
- 2026-12-28 With `WEB_ORIGIN` set and no Redis, the dashboard does not remember that web itself hangs: each request can wait 25 seconds (`WEB_TIMEOUT` in `packages/auth/src/web-sessions.server.ts`; the outages worker reported it and did not measure it). Pay when the dashboard runs without Redis in production, or when it happens once.
- 2026-12-28 `accountDisabledMessage` tells a stranger that an account exists and is disabled, in both languages; only the temporary lock got the answer of a wrong password (`apps/keycloak-theme/src/login/i18n.vi.ts`). Pay with the next change of the Keycloak texts.
- 2026-12-28 With two password providers the sign-in button "Continue with …" cuts a long provider name (`apps/web/src/features/auth/components/password-form.tsx`). Pay when a second password provider is added.
- 2027-01-02 The theme test "ties an error that appears while filling in the form" fails now and then: 4 s for a lazy import is too little under load, seen twice (`apps/keycloak-theme/src/login/__tests__/pages.test.tsx`). Pay with the next change of the theme, or at once if CI meets it.
