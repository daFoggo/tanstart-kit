# Debt

Known faults that were there before the change that found them. Each names when to pay it.

- 2026-12-28 Two apps with a different `SESSION_SECRET` send the visitor round in a circle, without a line in the log. `docs/apps.md` warns of it. Pay when a third app is added, or when it happens once.
- 2026-12-28 Signing out in an app that lacks the provider of the session does not revoke the token at the provider, and writes no line (`signOut` in `packages/auth/src/auth.server.ts`). Pay when the two apps differ in their providers on purpose.
- 2026-12-28 With `WEB_ORIGIN` set and no Redis, the dashboard does not remember that web itself hangs: each request can wait 25 seconds (`WEB_TIMEOUT` in `packages/auth/src/web-sessions.server.ts`; the outages worker reported it and did not measure it). Pay when the dashboard runs without Redis in production, or when it happens once.
- 2026-12-28 `accountDisabledMessage` tells a stranger that an account exists and is disabled, in both languages; only the temporary lock got the answer of a wrong password (`apps/keycloak-theme/src/login/i18n.vi.ts`). Pay with the next change of the Keycloak texts.
- 2026-12-28 With two password providers the sign-in button "Continue with …" cuts a long provider name (`apps/web/src/features/auth/components/password-form.tsx`). Pay when a second password provider is added.
- 2027-01-02 On a phone, the browser's Back changes the page of the dashboard and its menu stays open over it. The open state lives in the stock `SidebarProvider`, which cannot be told from outside (`packages/ui/src/custom/responsive-sidebar.tsx`); the website has its own menu and closes it. Pay when shadcn lets a parent control `openMobile`, or when the sheet gets a state of its own.
