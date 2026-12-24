# Spec: theme, two languages and search engines

Status: approved 2026-12-25, with English at `/`. Record: none. Base: `d68a8c0`
Lane: L. It touches the router, the server entry and the sign-in return path.

The owner asked for a theme switch, Vietnamese and English, and SEO that follow TanStack Start, not `next-foundry`, each one researched and tried first. "Tried" below means a production build of a scratch copy on 2026-12-24, tested with Playwright.

## Requirements

**Theme**

1. The user picks System, Light or Dark. The choice survives a reload, for one year.
2. The first paint already has the right colors, and the control already shows the saved choice. Check: e2e samples each frame, for every choice on a light and on a dark OS.
3. System follows the OS while the page is open, and works without JavaScript. Check: e2e.
4. System on a dark OS and Dark show the same colors. Check: e2e compares every color token. This catches `shadcn apply`, see Areas of concern.
5. No hydration warning, no CSP violation, no `suppressHydrationWarning`. Check: e2e reads the console.
6. An edited cookie value counts as System. Check: unit test.

**Languages**

7. English is at `/…`, Vietnamese at `/vi/…`. The URL alone decides the language. `<html lang>`, the text and the title agree with it. Check: e2e.
8. A switch in the page changes the language and keeps the path and the search string. Check: e2e.
9. Sign-in and sign-out keep the language: `/vi/account` → `/vi/login` → `/vi/account`, and sign-out ends at `/vi/login`. A failed Keycloak sign-in returns to the login page in the language the user came from. Check: e2e.
10. Parallel requests in two languages never mix. Check: e2e.
11. All text in the app comes from messages. A text missing in one language fails `pnpm test`. Check: a unit test compares the keys of the two files.
12. `/api/health`, server functions and `/auth/callback` keep their current URLs. Check: the existing e2e.

**Search engines**

13. A page is `noindex` unless it asks to be found. Login, account, preferences and 404 stay `noindex`. Check: e2e.
14. A public page has its own title and description, Open Graph tags, a canonical link to itself, and `hreflang` links for `en`, `vi` and `x-default`. All are full URLs built from `APP_URL`, never from the request's host. Check: e2e.
15. `/sitemap.xml` lists every public page in both languages, and `/robots.txt` names the sitemap. Every URL in it answers 200, is indexable and is its own canonical. Check: e2e reads the sitemap and opens each URL.

## Design

- **Theme:** `features/theme`, built like `features/preferences`: a cookie, two server functions, a query and an optimistic mutation. The root loader reads it, and React renders `class="light"`, `class="dark"` or nothing on `<html>`. In `globals.css`, the `dark` variant also matches `prefers-color-scheme: dark` when neither class is set, and the dark tokens move into that variant.
- **Languages:** Paraglide 3, which the TanStack Start guide recommends. Messages are in `apps/web/messages/{en,vi}.json`. The router's `rewrite` translates URLs, and `server.ts` wraps the handler in `paraglideMiddleware` with an effective URL built from `APP_URL`. Generated code is not committed; `pnpm check` and `pnpm test` compile it first (2 s). The message plugin loads from `node_modules`, not from the CDN that the examples use.
- **Return path:** `_authed` stores `location.publicHref` in place of `location.href`, and sign-out goes to `localizeHref("/login")`.
- **SEO:** one `publicPage({ path, title, description })` in `src/lib/seo.ts` for a route's `head`, a `noindex` default in the root route, and server routes for the sitemap and `robots.txt`.
- **Packages:** `packages/ui` stays without text. A component takes its text as a prop, as the Paraglide monorepo guide advises.
- **Standards:** the docs and the `tanstart-base` skill get these rules only after the checks pass.

## Approaches considered

| Choice                    | Picked                         | Instead of                                                        | Why                                                                                                                                                                                                                                |
| ------------------------- | ------------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Where the theme is stored | a cookie that the server reads | `localStorage` and `ScriptOnce`, as in the Router docs and shadcn | tried both: neither flashes, but with `localStorage` the control shows System first and then jumps, System is wrong without JavaScript, and `<html>` needs `suppressHydrationWarning`. TanStack's hydration guide prefers a cookie |
| System theme              | CSS media query                | a script                                                          | no script to run, and it follows the OS by itself                                                                                                                                                                                  |
| Language library          | Paraglide                      | use-intl, i18next, Lingui                                         | the official guide and example use it, messages are typed functions, unused ones are dropped, and it added 3 kB to the main bundle. The others were compared on paper, not tried                                                   |
| Language in the URL       | a prefix for Vietnamese only   | a cookie, or a prefix for both                                    | search engines need one URL for each language. Existing URLs stay the same                                                                                                                                                         |
| First visit               | the URL decides                | a redirect from the browser's language                            | a redirect can keep a crawler or a shared link away from the page it asked for                                                                                                                                                     |

## Areas of concern

- **`shadcn apply` breaks System.** Tried: it appends a separate `.dark` block, so Dark gets the new colors and System keeps the old ones. Requirement 4 fails until the block moves into the variant. `shadcn add` does not touch the tokens.
- **Another open tab** takes the new theme after a reload or when it reads the query again, not at once. Accepted.
- **Both languages ship to the browser.** Fine for this size. Paraglide's build for one language is still experimental.
- **Server functions run at a URL without a language.** They return codes, and the page turns them into text.
- **Preview deployments:** Vercel adds `noindex` by itself, except on a custom branch domain.
- **The production host is not tested** until the owner pushes.

## Out of scope

Open Graph images and JSON-LD (they need a real brand), prerendering (the CSP nonce and the session are per request), translated paths, a language saved in the user's account, `llms.txt`.
