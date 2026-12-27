# Spec: a Keycloak login theme, and the sign-in around it

Status: approved by delegation on 2026-12-27: the owner's standing instruction for this repo is to decide by one's own proposal and go on, and to ask only for a push, production, something irreversible or a UI design choice. Source: conversation, 2026-12-27. Record: none. Base: `61cb4c4`, which holds the first commits of `daFoggo/ui-and-apps`; the work began on `f15e99f`.
Lane: L. A new package that builds a jar, sign-in code in `packages/auth`, both apps, the development Keycloak, CI. Review budget: R1, then up to two scoped rounds.

## Intent

In the owner's words: research "how to make a Keycloak auth theme and everything related to handling this auth", use the earlier project `wattprint-nextjs` as a reference ("that is a Next.js project, we are TanStack Start"), follow the best practice of keycloakify.dev, and end with the best, most correct and most optimal result "according to the documents of both TanStack Start and Keycloak".

Today a visitor who picks Keycloak on our `/login` lands on Keycloak's stock page: another look, English only, no memory of the light or dark they chose. Signing out leaves them signed in at Keycloak when another app shares that sign-in. The development Keycloak is 26.4.7, which has no Vietnamese and misses every security fix since.

The outcome: the pages of Keycloak look and read like our `/login`, in the visitor's language and theme, and a visitor can register, reset a password, sign in and sign out through them.

Constraints: indigo on neutral greys, hairline borders, shadcn `base-nova` sizes, Geist, light and dark, English and Vietnamese; basic but coherent. pnpm only. No push, no production Keycloak. `daFoggo/ui-and-apps` is still changing the shared files, so changes to them stay small.

## Requirements

### Theme

1. `apps/keycloak-theme` builds a login theme named `tanstart` with Keycloakify 11. **Every** login page of Keycloak uses our frame, components' classes and tokens; no PatternFly stylesheet is loaded. Proved by: a unit test that renders every page id of Keycloakify's mocks without an error and finds our frame and no hard-coded English, and e2e that reads the stylesheets of the real login page. A few `pf-` names stay in Keycloakify's markup; without the stylesheet they do nothing.
2. The login page matches the sign-in card of requirement 11 in the [ui-and-apps spec](../2026-12-27-ui-and-apps/spec.md): the same frame, card, title size, field, button, focus ring, font and colors, in light and dark. Both take their parts from `packages/ui`, and this change does not restyle `/login`. Proved by: e2e that compares the computed styles of the field and the main button on both pages; screenshots of both, side by side, named in `review.md`.
3. English and Vietnamese, with no English text on a Vietnamese page, including messages that Keycloak's server writes. The page has links to switch language. Proved by: e2e for a wrong password in Vietnamese; a unit test that the Vietnamese file has every key of Keycloakify's default set.
4. The page opens in the language and theme the visitor had in the app. A theme of `system` follows the device, also when the same tab opened Keycloak with another theme before. Proved by: e2e for that case, and from `/vi/login` with the dark theme chosen on a light device, on the login page and on the next page (forgotten password).
5. At 320 px and at 200% zoom nothing scrolls sideways. Every control has a visible focus and a name, an error is tied to its field, and text reaches 4.5:1. Proved by: e2e at 320 px in both languages; the `better-accessibility` review.
6. The theme loads nothing from another host. Proved by: e2e that records the requests of the login page.

### Sign-in and sign-out

7. Signing out in either app ends the session of this app, then goes through Keycloak's logout page and back to `/login` in the visitor's language. When no other app uses the Keycloak session, the visitor sees no extra page. When another one does, Keycloak asks whether to sign out there too; signing out of our app does not depend on the answer. Proved by: e2e with one client and with two.
8. When Keycloak cannot be reached or refuses the revocation, sign-out still ends our session and opens `/login`, not Keycloak. A password provider signs out as it does today. Proved by: unit tests of `auth.signOut`.
9. A sign-in that takes up to 30 minutes, Keycloak's own limit, still finishes; today ours ends after 10. Proved by: unit test of the `Max-Age` that the browser gets.
10. When Keycloak answers `temporarily_unavailable` with `authentication_expired`, the app starts the sign-in again by itself with the same return address. Keycloak sends this when the visitor finished signing in in another tab, and then our flow cookie is already used up: without it the app opens `/`, without an error. Proved by: e2e on `/auth/callback`, with and without the flow cookie.
11. The change signs nobody out: the session cookie keeps its name and content. Proved by: the diff touches no session schema; existing session tests pass unchanged.

### Development Keycloak

12. `docker compose up -d --wait` builds Keycloak 26.8.4 with the theme in it, without Java or Maven on the machine. Proved by: a clean `docker compose build`, and CI.
13. Both development realms allow registration with a confirmed email, password reset, English and Vietnamese, lock out repeated wrong passwords, and refuse a password that is shorter than 8 characters or equals the username or email. Keycloak checks this for imported users too, so `lan` / `password` stays valid; `docs/auth.md` asks for a longer one in production. The client `web` is limited to the role it needs and to exact sign-in and sign-out addresses. Mail goes to a local Mailpit. Proved by: e2e that registers and resets a password through the received mail, in Vietnamese.
14. `docs/auth.md` says how to change the theme, how to install it in a real Keycloak, and which realm settings production needs. Proved by: review.

## Design

**One frame, no copied pages.** Keycloakify's advice is to restyle before ejecting ([CSS customization](https://docs.keycloakify.dev/css-customization)). `KcPage` renders its `DefaultPage` for all page ids, with `doUseDefaultCss={false}`, our own `Template`, and a `classes` map from Keycloakify's class keys to Tailwind. A page is ejected only when its markup cannot meet requirements 1 to 5, and `plan.md` then names it and why. Known now: `LoginRecoveryAuthnCodeConfig`, which has English text and PatternFly classes written into it.

**Reuse.** `Template` uses `Page`, `Frame`, `Card`, `Alert` and `buttonVariants` from `packages/ui`, and `globals.css` for tokens and Geist. The class map takes the button from `buttonVariants`; the input classes are exported from `input.tsx` as `inputClass`, so there is one copy.

**Vietnamese.** Keycloakify ships none, Keycloak 26.8.4 does (`messages_vi.properties`, Apache-2.0). `i18n.vi.ts` is made from that file, plus the 15 keys that Keycloakify has and it lacks. Email texts come from Keycloak itself, so there is no email theme.

**Hand-over from the app.** `/auth/start` passes the language as `ui_locales`, the standard parameter, and the theme as `theme=light|dark|system`, following Keycloakify's [dark mode page](https://docs.keycloakify.dev/common-use-case-examples/dark-mode-persistence). The theme page accepts only those three values, keeps the choice in `sessionStorage`, and sets the class that `globals.css` already reads. `provider.start(redirectUri, { locale, theme })` keeps `packages/auth` free of Paraglide. The language of `/auth/start` comes from its `redirect` parameter, as `signInFailed` reads it today: the address itself has no language.

**Sign-out.** `auth.signOut` clears our session and revokes the refresh token, as now, and then returns the provider's logout address. It returns nothing when there was no session, the provider has no logout page, or the revocation failed. The button opens that address, else `/login`. A server function's address has no language either, so the browser sends the localized `/login` path and the language as validated input; the path goes through `safeReturnTo`. The address carries `client_id`, `post_logout_redirect_uri`, `ui_locales` and `theme`, built with `buildEndSessionUrl` of the installed `openid-client`.

**Build.** Keycloakify starts `npx vite`. The Vite+ core that this workspace puts in place of `vite` has no such command, so this one package gets the real Vite 8 through a scoped override. On Windows `npx` also mislocates pnpm's `vite.cmd`; `vite.config.ts` sets `npm_config_script_shell` to PowerShell there. The jar is built in Docker: one stage with Node, Java and Maven, then the official Keycloak image with the jar in `providers/`, as [Keycloakify](https://docs.keycloakify.dev/deploying-your-theme) and [Keycloak](https://www.keycloak.org/server/containers) describe. `pnpm build` compiles the theme without Maven, so CI and every machine catch a broken one. The preview script is not called `dev`, so `pnpm dev` does not start a third server.

**Follows** `docs/project-structure.md`, `docs/ui.md`, `docs/auth.md`, `docs/testing.md`, `.claude/rules/features.md`. `apps/keycloak-theme/**` joins `riskyPaths`: it handles passwords.

## Approaches considered

| Choice            | Picked                                               | Instead of                                                                   | Why                                                                                                                                         |
| ----------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Base of the theme | Keycloakify's default pages, own frame and class map | ejecting pages, as `wattprint` did for three; the third-party shadcn starter | all pages match at once and upgrades stay cheap; the starter brings a second set of components and its own tokens                           |
| Sign-out          | revoke, then Keycloak's logout with `client_id`      | `id_token_hint`                                                              | the hint needs the ID token in the session cookie, about 1 kB more on every request, and signs the visitor out of other apps without asking |
|                   |                                                      | only revoking, as today                                                      | leaves the Keycloak session alive when another app shares it                                                                                |
| Vietnamese        | Keycloak's own file                                  | translating 470 texts, as `wattprint` did                                    | maintained upstream                                                                                                                         |
| Building the jar  | Docker                                               | Maven on each machine                                                        | the machine has no Maven, and CI and laptops build the same way                                                                             |
| Password form     | on Keycloak's page                                   | our own form with direct access grants                                       | the browser flow keeps lockout, second factor and passkeys, and the app never sees the password                                             |

## Safe because

**The fact it rests on:** after revoking the refresh token, Keycloak's logout with only `client_id` returns to us without a question when nobody else uses the session, and asks when somebody does. Measured on 2026-12-27 against Keycloak 26.8.4 with a theme jar built by Keycloakify 11.16.8:

| Run                                                          | Result                                                                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| One client: sign in again after revoking                     | login form: the Keycloak session is gone                                                   |
| One client: logout with `client_id`                          | 302 straight to `/vi/login`                                                                |
| Two clients: sign in again after revoking                    | a code at once: the session is still alive                                                 |
| Two clients: logout with `client_id`                         | `logout-confirm`, in Vietnamese; after confirming, 302 to `/vi/login`, then the login form |
| `ui_locales=vi`, then a wrong password                       | page and server message in Vietnamese                                                      |
| `fullScopeAllowed: false` with the role mapped to the client | the token still holds `admin`                                                              |
| Vite 8.4, React 19, Java 21, Maven 3.9                       | the jar builds and Keycloak serves it                                                      |

26.4.7 lacks the code that skips the question, so the upgrade is part of this change.

**Who could abuse it.** The sign-in form posts straight to Keycloak; the theme never reads a password. Text that Keycloak passes as HTML goes through Keycloakify's `kcSanitize`. `post_logout_redirect_uri` is built from `APP_URL` and Keycloak accepts exact addresses only, so logout is no open redirect. `theme` in a crafted link can only be one of three words. The callback of requirement 10 can only start a sign-in, as a link to `/auth/start` can today. Sign-out stays a `POST` behind the CSRF check.

`unproven`, settled by the build: the scoped Vite override next to the workspace's own one (first task of the plan); `theme` surviving Keycloak's redirects between pages (requirement 4); Vietnamese mail from Keycloak's stock email theme (requirement 13).

## Areas of concern

- **The dashboard and web share one client.** To Keycloak they are one app, so signing out of one is signing out of both, as `docs/apps.md` says.
- **Whoever runs a real Keycloak** must add `/login` and `/vi/login` of the app to _Valid post logout redirect URIs_ before deploying this. Without it Keycloak shows an error page after sign-out; our own session is already gone by then.
- **Lockout can be used against a user** by someone who guesses their name on purpose. Keycloak's temporary lockout limits this to minutes.
- **Two sign-ins at once in one browser** share one flow cookie, so the one started first can fail with "Could not sign in" and works on the next try. It is so today; requirement 10 covers only Keycloak's own answer for it.
- **Memory on this machine is nearly full.** Docker is started only for the final checks, and stopped afterwards.

## Out of scope

Google and other identity providers (the theme styles their buttons; a provider needs its own secrets). Changing a password, second factor or deleting an account from inside the app, and step-up: `kc_action` supports them, and Keycloak's account console covers them until a product asks. An account or admin theme. Back-channel logout: it needs a session index that the cookie sessions do not have. A production Keycloak with its database.

## Fresh read

Understood as: a new package builds a Keycloak login theme with our tokens in English and Vietnamese, Docker puts it into Keycloak 26.8.4, `/auth/start` hands over language and theme, sign-out goes through Keycloak's logout page, and an expired sign-in starts again.

Points: 8, used: 8. The card of `/login` that did not exist yet, the used-up flow cookie, the source of the language at sign-out, `system` after another choice, when sign-out returns nothing, the password rule against the seeded user, the rule for ejecting pages, and the minute that `iron-session` takes off a cookie.

Different from what the owner asked: nothing left out on purpose except the list in Out of scope, of which `wattprint` has several (Google, account settings, step-up). Added by this spec: the upgrade of Keycloak, Mailpit, the limited client scope, the longer flow cookie and the restart of an expired sign-in.
