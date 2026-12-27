# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-28 Two apps with a different `SESSION_SECRET` send the visitor round in a circle, without a line in the log. `docs/apps.md` warns of it. Pay when a third app is added, or when it happens once.
- 2026-12-28 A display name that is saved slowly, while the person signs out and another signs in, is shown to the second one (`apps/dashboard/src/features/preferences/server.ts`). Pay when a personal cookie holds more than a name: store the id of the user with it.
- 2026-12-28 Signing out in an app that lacks the provider of the session does not revoke the token at the provider, and writes no line (`signOut` in `packages/auth/src/auth.server.ts`). Pay when the two apps differ in their providers on purpose.
- 2026-12-28 In the project dialog: a save without an answer, then a try with a text that is not valid, then closing, loses the text and opens no list (`new-project-dialog.tsx`). Pay with the next change of that dialog.
