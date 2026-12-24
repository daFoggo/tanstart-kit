# Theme, two languages and SEO: implementation plan

Spec: [spec.md](spec.md), approved by the owner on 2026-12-25. Record: none. Base: `d68a8c0`. Built inline, then `sdlc:verifier` and `sdlc:reviewer`.

**Goal:** a theme switch, English at `/` and Vietnamese at `/vi`, and pages that search engines read correctly.

**Architecture:** the root loader reads the theme cookie and React renders the class. Paraglide's middleware sets the language of a request from its URL, and the router's `rewrite` keeps `/vi` out of the routes. Routes call `publicPage` to be indexed.

**Tech stack:** installed packages, plus `@inlang/paraglide-js` 3.5.1 and `@inlang/plugin-message-format` as devDependencies of `apps/web`.

## Global constraints

- No `suppressHydrationWarning`, no inline script of our own, no effect.
- Absolute URLs come from `APP_URL`, never from the request's host.
- `src/paraglide` is generated: not committed, not linted, not formatted.
- `packages/ui` holds no text.

## Review focus

- `redirect` with a hostile value on `/auth/start` and `/vi/login`: stays on this site.
- Switching language on `/login?redirect=/vi/account`: the visitor ends in the new language.
- A session that ends while a page is open at `/vi/...`: the redirect that a server function throws leads to `/vi/login`.
- Two quick theme changes: the last one wins.
- A request with a forged `Host`: canonical, `hreflang` and sitemap do not change.

## Task 1: theme

**Files:** create `features/theme/{schemas,server,functions,queries}.ts`, `components/theme-select.tsx`, `__tests__/server.test.ts`, `e2e/theme.spec.ts`; change `routes/__root.tsx`, `packages/ui/src/styles/globals.css`.
**Interfaces:** `themeSchema`, `Theme`, `themeQuery`, `saveThemeMutation`, `ThemeSelect`.
**Standards:** `features.md`; [data](../../data.md#write).

1. Red: unit test, cookie `dark` gives `dark`, `<script>` and no cookie give `system` (R6). E2e for R1 to R5.
2. Green: port from the trial.

## Task 2: languages

**Files:** create `messages/{en,vi}.json`, `project.inlang/`, `components/language-switch.tsx`, `lib/sign-in-failed.ts`, `__tests__/messages.test.ts`, `e2e/language.spec.ts`; change `router.tsx`, `server.ts`, `vite.config.ts` (root and app), `package.json` (root and app), `knip.json`, `.gitignore`, every component with text, `_authed.tsx`, `login.tsx`, `auth/{start,callback}.ts`, `features/auth/queries.ts`.
**Interfaces:** `LanguageSwitch()`; `signInFailed(returnTo?: string)` returns a redirect to the login page in the language of `returnTo`.
**Standards:** `features.md`; [sign-in](../../auth.md).

1. Red: the key test (R11); e2e for R7 to R10 and the review focus.
2. Green: port from the trial. The login page passes `localizeHref(redirect)` on, so a switch there also changes the page after sign-in.
3. Lint: `react/jsx-no-literals` for `apps/web/src`, so new text cannot skip the messages.

## Task 3: search engines

**Files:** create `lib/seo.ts`, `routes/sitemap[.]xml.ts`, `routes/robots[.]txt.ts`, `e2e/seo.spec.ts`; delete `public/robots.txt`; change `routes/__root.tsx`, `routes/index.tsx`.
**Interfaces:** `localizedUrl(path, locale)`, `publicPage({ path, title, description })`.

1. Red: e2e for R13 to R15.
2. Green: port from the trial, add `robots.txt`.

## Task 4: guides and skill, after the checks pass

`docs/language-and-search.md`, a theme section, rows in `standards.md`, `tanstart-base`, `verify-web`, the rule card, README.

## Risks

- `pnpm check` on a fresh clone fails without the generated messages: the script compiles them first.
- The commit hook lints staged files without compiling. The files exist after any `pnpm check`, `pnpm test` or `pnpm dev`.
