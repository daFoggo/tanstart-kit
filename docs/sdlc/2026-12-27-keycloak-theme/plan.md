# Plan: a Keycloak login theme, and the sign-in around it

**Goal:** Keycloak's pages look and read like our `/login`, and signing in and out passes through them cleanly.

**Architecture:** A new Vite app, `apps/keycloak-theme`, wraps Keycloakify's default pages in our frame and class map; Docker turns it into a jar inside Keycloak. `packages/auth` hands language and theme to the provider and returns the provider's logout address; the apps only follow it.

**Tech stack:** Keycloakify 11.16.8, Vite 8 (real, this package only), React 19, Tailwind 4, `packages/ui`, `openid-client` 6, Keycloak 26.8.4, Mailpit.

**Spec:** [spec.md](spec.md). Build: inline, task by task (`superpowers:test-driven-development` for logic). **One commit at the end**, after the checks pass and the review is closed; no commits per task.

## Constraints for every task

- pnpm only. No Java or Maven on the machine: the jar is built in Docker.
- Memory is scarce: one heavy process at a time, Docker only from task 6 on, stopped at the end. Skip a heavy run while another session tests.
- Ports 3000, 3001, 4100, 4500, 4600, 4601 are taken. Start and stop only our own processes.
- Never write to the `ui-and-apps` worktree. Changes to `packages/ui`, `vite.config.ts`, `compose.yaml` and CI stay small, because that branch changes them too.
- Theme values are exactly `system`, `light`, `dark`. Languages are exactly `en`, `vi`. Theme name `tanstart`.

## Review focus

Inputs the requirements do not name. Each has its test in the task shown.

1. A page opened from an email, in a new tab with no `theme`: follows the device, no error (task 3).
2. `sessionStorage` blocked by the browser: the page still renders (task 3).
3. A return address with its own query (`/dashboard/projects?page=2&sort=-name`) survives the restart of an expired sign-in (task 5).
4. Sign-out clicked when the session is already gone: `/login`, no error (task 4).
5. Client-side errors that appear while typing in the registration form are tied to their field, not only errors the server sent (task 2).

## Tasks

### 1. The package builds next to Vite+

Files: create `apps/keycloak-theme/{package.json,tsconfig.json,vite.config.ts,index.html}`, `src/{main.tsx,kc.gen.tsx}`, `src/login/{KcPage.tsx,KcContext.ts,i18n.ts}`; modify `pnpm-workspace.yaml`, `vite.config.ts` (lint), `knip.json`.

- [ ] Overrides: keep `vite@*: "catalog:"`, add `"keycloak-theme>vite": 8.4.5`, the version that shares `rolldown` 1.5.1 with Vite+; 8.4.6 would move both apps to 1.6.0. `pnpm --filter keycloak-theme exec vite --version` prints 8.x, and `pnpm --filter web exec vp --version` is unchanged. If pnpm refuses the narrower rule, declare the real Vite under an alias; if that fails too, stop and correct the spec.
- [ ] `vite.config.ts`: React, Tailwind, `keycloakify({ themeName: "tanstart", accountThemeImplementation: "none", keycloakVersionTargets: { "22-to-25": false, "all-other-versions": "tanstart-theme.jar" } })`. On `win32` set `process.env.npm_config_script_shell = "powershell.exe"`; this covers `build`, and `build:jar` on Windows needs the variable in the shell too, which Docker makes unnecessary.
- [ ] Scripts: `build` (`vite build`), `build:jar` (`vite build && keycloakify build`), `test`. The preview is plain `vite`. None is called `dev`.
- [ ] `kc.gen.tsx` is generated and committed: add it to `generated` and to `protect` in `.claude/sdlc.json`. `KcPage.tsx` and `KcContext.ts` get a filename exception, because `kc.gen.tsx` imports those names.

Check: `pnpm --filter keycloak-theme build` and `pnpm check` exit 0. Standards: `docs/project-structure.md`.

### 2. Our frame on every page

Files: create `src/login/{template.tsx,classes.ts,repair-markup.ts}`, `src/index.css`, `src/login/pages/login-recovery-authn-code-config.tsx`, `src/login/__tests__/pages.test.tsx`; modify `packages/ui/src/components/input.tsx`.

Interfaces:

- `inputClass: string`, exported from `input.tsx` and used by `Input` itself.
- `classes: Partial<Record<ClassKey, string>>` in `classes.ts`. Buttons come from `buttonVariants`, inputs from `inputClass`.
- `Template(props: TemplateProps<KcContext, I18n>)`: `Page size="sm"` → `Frame` → `Card` with the realm name, title, `Alert`, content; language links below the card. It keeps `useInitialize`, which loads Keycloak's own scripts, and the "try another way" and restart links.
- `repairMarkup(root)`, a ref callback in `repair-markup.ts`, empties the English `alt` of the barcode (the text beside it says the same) and sets `aria-describedby` on each `[aria-invalid=true]` control to the `[id^=input-error]` of its group, and follows changes with one `MutationObserver`. Keycloakify's pages leave this out; the alternative is to eject every page with a form.

Decisions: `doUseDefaultCss={false}`. Font Awesome is gone with that stylesheet, so the icons that carry meaning (show and hide password, alert, arrow, restart) become CSS masks from the SVG files of `@tabler/icons`. Provider buttons show their name only. `LoginRecoveryAuthnCodeConfig` is ejected (English and PatternFly in its markup). Another page is ejected only if the test below names it, and is then added here.

- [ ] Add `happy-dom` as a dev dependency of this package only. Failing tests first, over every id in `loginThemePageIds`:
  - `renders <id> in our frame`: `[data-slot=frame]` exists, nothing thrown, and no `<link>` to PatternFly.
  - `<id> has no text of its own`: render in `en` and `vi`; visible text, `aria-label`, `title` and button values that are equal in both must come from the mock data. The allowed list is written out in the test.
  - `ties an error to its field`, for a server error on `login.ftl` and for one that appears later on `register.ftl`.
- [ ] Implement until they pass.

Standards: `docs/ui.md`, skill `shadcn`; lint exceptions only for the files that hold the class map.

### 3. Language and theme

Files: create `src/login/i18n.vi.ts`, `src/theme.ts`, `src/login/__tests__/i18n.test.ts`, `src/__tests__/theme.test.ts`; modify `src/login/i18n.ts`, `src/main.tsx`.

Interfaces: `applyTheme(search: string): void`, called in `main.tsx` before React renders. `?theme=light|dark` stores the value and sets the class on `<html>`; `system` clears the stored value and the class; anything else uses the stored value, if it is one of the two.

- [ ] Failing tests: the four cases above, an invalid value (`theme=red`), and a `sessionStorage` that throws.
- [ ] Failing test: `i18n.vi.ts` has exactly the keys of Keycloakify's `en` set, no empty value, and the same `{0}` placeholders as `en`.
- [ ] Convert Keycloak 26.8.4's `messages_vi.properties` once, with a throwaway script; keep its license line. Translate the 15 missing keys by hand. Register `vi` with `withExtraLanguages`.

### 4. `packages/auth`

Files: modify `types.ts`, `providers/keycloak.server.ts`, `auth.server.ts`, `functions.ts` and their tests. Run `pnpm graph impact` on each first.

Interfaces:

```ts
export type PageHints = { locale: string; theme: string }
// RedirectProvider
start: (redirectUri: string, hints: PageHints) => Promise<{ url: string; check: RedirectCheck }>
signOutUrl?: (returnTo: string, hints: PageHints) => Promise<string>
// createAuth()
start(id: string, returnTo: string, hints: PageHints): Promise<string>
flow(): Promise<{ provider: string; returnTo: string } | undefined> // replaces returnTo()
signOut(returnTo: string, hints: PageHints): Promise<string | undefined>
// functions.ts: POST, input { returnTo, locale }; the theme comes from readTheme()
signOut({ data }): Promise<string | undefined>
```

`Base.signOut(refreshToken)` keeps its shape: `sessions.server.ts` calls it too. `returnTo` passes `safeReturnTo` and is made absolute with `appUrl`. `locale` is limited to 35 characters.

- [ ] Failing tests: `start` puts `ui_locales` and `theme` in the address; `signOutUrl` has `client_id`, `post_logout_redirect_uri=https://app.test/vi/login`, `ui_locales`, `theme` and no `id_token_hint`; `signOut` returns the address, and `undefined` for a password provider, a failed revocation, failed discovery and no session, with the session cleared each time; a foreign `returnTo` becomes `/`; the flow cookie's `Max-Age` is `1800`.
- [ ] Implement. `FLOW_TTL = 31 * 60`, with the reason: `iron-session` takes 60 seconds off.

Standards: `docs/auth.md`, skill `tanstart-base`.

### 5. Both apps

Files: modify `apps/web/src/routes/auth/{start,callback}.ts`, `apps/web/src/features/auth/{server,queries}.ts`, `apps/dashboard/src/features/auth/queries.ts`; test `apps/web/e2e/auth.spec.ts`.

- `returnLocale(returnTo?: string)` moves out of `signInFailed` in `server.ts`; `/auth/start` uses it for the hints.
- `/auth/callback`: for `error=temporarily_unavailable` with `error_description=authentication_expired`, redirect to `/auth/start?provider=…&redirect=…` when `auth.flow()` has a sign-in, otherwise to `/`.
- Both `signOutMutation`s send `{ returnTo: localizeHref("/login"), locale: getLocale() }` and open the answer, else `localizeHref("/login")`.

- [ ] Failing e2e that needs no Keycloak: an expired answer without a flow cookie opens `/` with no error; password sign-out from `/vi` opens `/vi/login`.
- [ ] Implement; `pnpm check && pnpm knip && pnpm test`, then `pnpm test:e2e` when no other session is testing.

### 6. Keycloak in Docker

Files: create `apps/keycloak-theme/Dockerfile`; modify `compose.yaml`, `.dockerignore`, both realm files.

- Stage 1: the Node image of the root `Dockerfile` plus `maven` and a headless JDK, `pnpm install --frozen-lockfile --filter keycloak-theme...`, `build:jar`. Stage 2: `quay.io/keycloak/keycloak:26.8.4` with the jar in `/opt/keycloak/providers/`.
- Compose: `keycloak` gets `build`; new `mailpit`, with its version pinned, on `127.0.0.1:8025`.
- Realms: `loginTheme: tanstart`; `internationalizationEnabled`, `supportedLocales: [en, vi]`, `defaultLocale: en`; `registrationAllowed`, `verifyEmail`, `resetPasswordAllowed`; `bruteForceProtected`; `passwordPolicy: "length(8) and notUsername(undefined) and notEmail(undefined)"`; `smtpServer` → Mailpit; client `fullScopeAllowed: false` with a scope mapping for `admin`; `post.logout.redirect.uris` with `/login` and `/vi/login` on ports 3000 and 4173, joined by `##`.
- A second client, `other`, in the realm `tanstart` only, for the two-client e2e.

- [ ] Before starting, check that no other session uses the compose project's containers; otherwise use `docker compose -p keycloak-theme` with other ports.
- [ ] `docker compose build keycloak`, then `docker compose up -d --wait`: healthy, and the login page shows our frame.

### 7. E2e with Keycloak

Files: modify `apps/web/e2e/keycloak.spec.ts`; create `apps/web/e2e/keycloak-pages.spec.ts`, listed beside it in `playwright.config.ts`.

- [ ] Tests, each named after its requirement: only our stylesheet and no foreign host (1, 6); computed styles of the field and main button equal those on `/login`, light and dark (2); a wrong password in Vietnamese (3); `/vi/login` in dark on a light device, on the login page and the forgotten-password page, then `system` in the same tab (4); 320 px in both languages without sideways scroll (5); sign-out with one client, and with `other` signed in too (7); an expired answer with the flow cookie returns to `/projects?page=2&sort=-name` (10); registration and reset through Mailpit in Vietnamese (13).
- [ ] Run with `E2E_KEYCLOAK=1`, then with `E2E_REDIS=1`.

### 8. Docs, CI, and the look

- [ ] `docs/auth.md`: change the theme, install it in a real Keycloak, the realm settings production needs (exact logout addresses, a longer password, SMTP, TLS). Short updates to `docs/testing.md`, `docs/apps.md`, `docs/project-structure.md`, README, and the feature map of `verify-web`.
- [ ] `.claude/sdlc.json`: `apps/keycloak-theme/**` in `riskyPaths`. CI already runs `docker compose up -d --wait`, which now builds the theme; raise its time limit only if a measured build needs it.
- [ ] Merge `daFoggo/ui-and-apps` if it has new commits. Browser review with `better-interface`: every page id in the preview, and the real login, registration, reset, logout and error pages, in light, dark, `en`, `vi`, at 320 px and 1280 px.

Then R1 and the verifier together, one fix pass, scoped rounds as needed, `review.md` with `## Proof`, `lessons.md`, the commit, and Docker stopped.

## Risks

| Risk                                                     | Seen by | Then                                             |
| -------------------------------------------------------- | ------- | ------------------------------------------------ |
| The scoped Vite override does not hold                   | task 1  | an alias; failing that, back to the spec         |
| `theme` is lost between Keycloak's pages                 | task 7  | `sessionStorage` already covers it in one tab    |
| Keycloak sends English mail to a Vietnamese visitor      | task 7  | set the user's locale at registration            |
| `ui-and-apps` moves `functions.ts` and the sign-out code | task 8  | our change there is a few lines, applied by hand |
| Too little memory for Docker                             | task 6  | report NOT RUN with the reason; do not guess     |
