# Plain base, one-command reset and public site: plan

> For agents: work on the stage you were given, in its own branch, step by step, tests first. Read [spec.md](spec.md) too; the numbers in brackets are its requirements.

**Goal:** a stock shadcn base without examples, `apps/site` with the documentation and every example, and one command that removes it.

**Architecture:** the base proves itself on a page that exists for tests alone; then sign-in becomes optional; then the look becomes stock; then the examples move into a separate app that a visitor can use without a backend; then the guides are rendered there.

**Tech:** TanStack Start, Vite+, Nitro, Tailwind 4, shadcn `base-nova`, Paraglide, Playwright; new only in `apps/site`: `marked`.

## Rules for every stage

- One branch from `origin/main`, one pull request, one `docs/sdlc/2027-01-02-plain-base-<stage>/review.md`. `main` works after each merge.
- `pnpm check`, `pnpm knip`, `pnpm test` exit 0, and the e2e files the stage reaches pass. Call `pnpm -C <root>` and never from inside `node_modules`.
- Commits are Conventional Commits without attribution lines. No secret, no personal detail.
- No switch in `packages/*/src` or `apps/{web,dashboard}/src` for a test or a sample.
- A test that moves keeps what it proves. One that goes is named in the record with its reason.

## Review focus

Inputs that no stage would test by itself, each given to the stage that owns the code:

1. A project that had a sign-in provider loses its variable in production: everyone becomes a guest and the page says so; no page opens (stage 3).
2. A visitor with cookies off opens an example: one page with the reason, no endless redirect (stage 6).
3. A visitor comes back with a cookie of an older shape after a deployment: it is dropped, the page works (stage 6).
4. `pnpm reset-project` is run from another folder, on Windows, or with uncommitted work: it stops or works, and never stops halfway (stage 5).
5. A link to a heading of a guide, opened from outside or from the search: the heading is in view and has the focus (stage 5).

## Stage 2: the base proves itself (`test/base-page`) [9]

Files: `apps/dashboard/vite.config.ts`; new `apps/dashboard/e2e/{vite.config.ts,tsconfig.json,pages/_authed.probe.tsx}` with the features it needs beside it; `apps/web/playwright.config.ts`, `apps/web/scripts/fake-backend.ts`, the specs of the base; `knip.json` when it asks.

- `vite.config.ts` exports `dashboardConfig(router?: TanStackStartInputConfig["router"])` and its call as default. The e2e config passes `virtualRouteConfig` (the base's routes by `physical`, and `e2e/pages`), its own `generatedRouteTree`, and an alias of `./routeTree.gen`. The Playwright server of the dashboard runs this build, and so does the broken one.
- The page `/dashboard/probe` holds: a guarded read with a loader, a list with one filter in the URL, a form with a guarded write (it can succeed, be refused with a field error, conflict, fail, and hang), and `/dashboard/probe-admin` a page that needs the role `admin`. The fake backend serves it under `/probe`.

- [ ] Write the page and its config; the guard answers 307 to a guest; the normal build does not contain the text `probe-page` (a unit or e2e test greps the output).
- [ ] Sort the specs. About the base: access, auth, errors, dashboard-errors, connection, forms, language, layout, layout-shift, leaks, log, redis, security, shared-session, state-boxes, static-error, theme, reused-connection, leave-early, keycloak. About an example: projects, new-project, users, preferences, drawer, and single tests inside the others.
- [ ] Point each base test at the probe or at a page of the base. Leave example tests as they are; they move in stage 5.
- [ ] Prove it: with the routes and features of the four examples deleted in a throwaway copy, the base specs pass. Record the command and the result.

## Stage 3: nothing to set up (`feat/optional-integrations`) [5, 6, 7]

Files: `packages/auth/src/{instance.server,env.server,start,personal-cookies}.ts`, `packages/core/src/request/*`, both apps' `env.server.ts`, `start.ts`, `login` page, messages; `docs/{auth,redis,operations,language-and-search,apps}.md`.

- `packages/core` exports `createAppStart(getUrlOrigin, requestMiddleware)` with security headers, CSRF, errors and log. Each app passes `sessionMiddleware` to it, and `packages/auth/src/start.ts` is gone.
- Without a provider `auth` knows only guests: `getUser` gives none, `requireUser` refuses, `signIn` refuses. `SESSION_SECRET`, `WEB_ORIGIN` or `REDIS_URL` are required only with a provider, and never have a default. A `SESSION_SECRET` that is set is still checked.
- The login page shows a `role="note"`: no sign-in is set up, in both languages; for the person in development it names the guide.
- Personal cookies are those whose name starts with `personal-`; sign-in and sign-out clear each.

- [ ] Unit tests: start without any variable; provider without a secret stops; guard without a provider refuses a request that carries an old session cookie.
- [ ] e2e: one more Playwright server started with `APP_URL` alone; landing 200, `/login` shows the note, `/dashboard` leads there.
- [ ] Guides: for Keycloak, FastAPI, Redis, second language, SEO and Docker one section "Add it" and one "Remove it", files and lines named. Follow each removal in a throwaway copy with the four checks.

## Stage 4: stock look (`feat/stock-look`) [1, 2, 3, 4]

Files: `packages/ui/**`, `packages/core/src/**/components`, all apps' components, `apps/keycloak-theme`, `vite.config.ts` (lint), `docs/ui.md`, `docs/product/design-system.md`, `.agents/skills/{ui-flow,verify-web,tanstart-base}`.

- [ ] Move page, state page, failure alert, form, CSP provider, `ButtonLink` to `packages/ui/src/custom/`, imported as `@workspace/ui/custom/<name>`. Run `shadcn add -y -o` for every file left in `components/`; delete those nobody uses; keep that folder out of lint and format.
- [ ] Neutral tokens from the registry, then the contrast test over the pairs in use; change only tokens that fail, with the ratio beside each.
- [ ] Rebuild landing, login, error pages, dashboard shell, the four examples and the Keycloak theme from stock parts as the shadcn docs and blocks compose them (`sidebar-07`, `login-01`, `Card`, `Table`, `Field`, `Dialog`, `Empty`). No `Frame`, no drawer form, no own shadow, no own variant.
- [ ] English words: the accessibility-tree test on `/vi` pages fails first, then props or composition.
- [ ] Remove the lint rules, tests and guide parts that guard the old taste; keep those for keyboard, names, focus, zoom, motion, overflow and layout shift.
- [ ] Pictures at 1440 and 390, light and dark, beside the same kind of page on ui.shadcn.com.

## Stage 5: the site with the documentation, and the reset (`feat/site`) [10, 13, 17, 18]

It comes before the examples move, as it touches nothing that stage 4 changes.

Files: new `apps/site/**` with `guides.ts`, `reset.ts`, `src/features/guides/**`, `src/routes/**`; root `package.json` (`"reset-project": "node apps/site/reset.ts"`); `ci.yml`.

- `guides.ts` is a Vite plugin with `virtual:guides` (names and titles; the groups are a list in `src/features/guides/groups.ts`), one lazy module for each guide, and a lazy index for the search. Slugs of headings as in `docs-links.test.ts`; both use `tooling/heading-slug.ts`.
- Pages: `/` (what the kit is, how to start, links), `/docs` (the list of guides) and `/docs/<name>`, in English and `/vi`. The shell is the stock sidebar. Table of contents from `h2` and `h3`. Search in the stock `Command`, opened by a button and by Ctrl or Cmd K. The site runs on port 3002 with no variable.

- [x] Renderer with a unit test over all guides; an unknown element fails it.
- [x] Search, contents, copy button; e2e in `apps/site` for keyboard, phone width, both languages, no English name on the Vietnamese frame outside `lang="en"`. `ci.yml` runs the e2e suite of each app that has one.
- [x] `reset.ts`, started from any folder: check `git status` (or `--force`), check that `apps/site` exists (stage 6 adds `apps/web/vercel.json` to both lists: the script and its test), then delete, edit `package.json`, run `pnpm install`, print the next steps.
- [x] `apps/site/e2e/reset.spec.ts`, which took the place of `reset.yml`: copy, reset, `git status` shows only the expected paths, check, knip, test, build. Start guide: reset before the first commit.
- [x] Pictures beside the shadcn and Supabase docs.

Built: [the record](../2027-01-02-plain-base-site/review.md).

## Stage 6: examples in the site, and the live address (`feat/site-examples`) [8, 11, 14, 15, 16]

Files: `apps/site/**`, `apps/site/to-vercel.ts`, `apps/web/vercel.json`; out of `apps/dashboard`: account, preferences, projects, users; `tooling/__tests__/{server-functions,docs-links,messages,lessons}.test.ts`; all guides and skills.

- `/examples/{account,preferences,projects,users,sign-in,errors}`, in English and `/vi`, in the site's shell. Each has the tabs Preview and Code.
- `src/lib/sample.server.ts`: `answer(request: Request): Promise<Response>`; people `admin` and `member`; projects seeded, a visitor's own at most 20 of 60 characters in the cookie `sample-projects`.
- `/login` in the site: signs in as `?as=admin|member` (default admin) and returns to `redirect`; a second pass without a session answers 400 with the reason (cookies are off). A "Reset sample data" button and a switch of the person are in the user menu.
- Dashboard: an overview and a menu with one entry; the texts both shells use live in `packages/core/messages`.
- Open server functions carry `// open to guests: <reason>`.

- [ ] Move the four features with their specs.
- [ ] Guides with complete code, each proven by pasting it into a throwaway copy; `docs-links.test.ts` refuses names that only `apps/site` knows, seen failing first.
- [ ] `vercel.json`: build command; the preview deployment answers for `/`, a guide, each example, a write, and a second browser.

## Stage 7: proof (`docs/proof`) [7, 12]

- [ ] In a fresh copy after the reset, an agent with guides and skills alone builds a list page, a form and a protected page. Its stumbles become fixes of the guides, then a second agent repeats the part that failed.
- [ ] Visit the live site as a stranger: every page, search, every example, 390 and 1440, light and dark.
- [ ] The sdlc plugin 0.15.0: `.claude/sdlc.json` gets `"delegated": ["spec", "merge", "last-round"]` (the owner's word of 2026-12-28, 2026-12-29 and 2027-01-02), `fix` for the checks, a `via` for the route trees and a short `verifyFull`; `CLAUDE.md` and `docs/sdlc/README.md` lose what the plugin says itself; the start guide says that a new project empties `delegated`.
- [ ] Debt, lessons, clean-up.
- [ ] When all is merged and live, one release audit by two fresh agents, quality and security, with the questions of the plugin's `release-audit.md`. Then the report.
