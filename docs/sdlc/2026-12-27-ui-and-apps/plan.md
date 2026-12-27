# One interface over two apps: implementation plan

**Goal:** a landing app and a dashboard app that look like one product and share one sign-in, on one server without Redis.
**Architecture:** apps, then `packages/auth`, then `packages/core`; `packages/ui` holds the look. Web forwards `/dashboard` to the second app. Only web refreshes a session.
**Spec:** [spec.md](spec.md). Numbers in brackets are its requirements. **Base:** `75713c6`; there `pnpm check`, `pnpm knip` and `pnpm test` pass.

## Global constraints

- pnpm only; the lockfile changes only through `pnpm add` and `pnpm remove`. Never edit `routeTree.gen.ts`.
- No `any`, `as`, `!`, effects or timers in the apps. No comments except `// why:` and `// shortcut:`. No barrel files. Text only from messages, `en` and `vi` together.
- The apps use components of `packages/ui`; a new look is a variant there. Workers do not add or change one: they ask.
- Load `tanstart-base` first, and `shadcn` for `packages/ui`. Check an API in the installed package. Failing test first for new logic.
- Conventional Commits without attribution lines, on the worker's own branch. No push.

## How a task runs

1. A Gemini Neon worker (`antigravity`, `gemini-4-neon`, high effort; Helium built task 1, then the owner chose Neon) gets its task, the spec and this plan, in its own worktree cut from this branch, with the sdlc plugin installed as the README says.
2. It ends with `pnpm check && pnpm knip && pnpm test`, the e2e files its task names, and one WIP commit.
3. The coordinator asks the worker how it did it: skills loaded, the order of its steps, the test that failed first with its output, choices it made alone, what did not run. A claim that its log (`worker-read`) or the diff does not show goes back to it. The answer goes into `workers.md`.
4. A fresh Claude Opus 5.6 at high effort reviews that commit against the task. The worker fixes, once; what is left the coordinator fixes.
5. The coordinator reads the diff, merges it, and runs the checks again on this branch.

| Wave | Tasks   | Who                     | Starts when      |
| ---- | ------- | ----------------------- | ---------------- |
| 1    | 1 and 2 | Helium; coordinator     | the spec is read |
| 2    | 3, 4, 5 | Neon; coordinator; Neon | wave 1 is merged |
| 3    | 6, 7    | Neon, two workers       | 4 is merged      |
| 4    | 8       | Neon                    | wave 3 is merged |
| 5    | 9       | reviewers, coordinator  | 8 is merged      |

## Task 1: shared packages and the second app [1, 2, 3 in part, 8, 9]

**Files:** everything of `git diff c4cfc22 backup/dashboard-2026-12-27` except `packages/ui`; web's `lib/`, `env.server.ts`, `server.ts`, `start.ts`, `router.tsx`, `features/auth`, `features/theme`.
**Produces:** `@workspace/core/{api,api-error,env,error-page,log,middleware,redis,report-error,server-fn-fetch,start-handler,theme,url-patterns}`, `@workspace/auth/{env,functions,instance,session}`.

- [x] Bring the stored dashboard work onto this branch. Where a file also changed in the error handling, the version of this branch wins and the dashboard's change is added to it.
- [x] Compare each copy in `core` and `auth` with web's file and bring over what is missing: `ConnectionError`, `requestId`, `answeredByUs`, `errorAdapter`, `X-Return-To`, `isRejectedInput`.
- [x] Point web at the packages, one file at a time, and delete web's copy and its duplicated test. `pnpm graph impact <file>` before each.
- [x] The dashboard gets the same error page, not-found page, browser error report (`/dashboard/api/browser-errors`, its own counter name) and `/dashboard/api/health`.
- [x] Tests: the moved unit tests pass in the packages; `url-patterns.test.ts`; web without `DASHBOARD_ORIGIN` has no rule and no link. Web's whole e2e suite passes with the new `urlPatterns`; `dashboard.spec.ts` passes.
- Standards: `docs/standards.md`, `docs/auth.md`, `docs/project-structure.md`, `.claude/rules/features.md`.

## Task 2: the look [16, 17, 20, 21]

**Files:** `packages/ui/src/styles/globals.css`, `button`, `card`, `field`, `form`, `item`, `page`, `pagination`, `sidebar`, `table`, `toggle`, `toggle-group`, new `state.tsx`; `tooling/lint-markup.ts` and its test; `vite.config.ts` (rule entries); `docs/ui.md`.
**Produces:** `Frame`, `FrameHeader`, `FrameTitle`; `ButtonLink`; `Page` (`size`), `PageHeader`, `PageTitle` (takes focus), `PageText`, `PageProgress`, `SkipLink`; `StatePage` for landing, error, not-found and empty; `SidebarNav`, `SidebarTitle`; toggle variant `segmented`; item media `tile`; `Form`, `SearchForm`.

- [x] Failing test `packages/ui/src/__tests__/tokens.test.ts`: contrast of each text pair at least 4.5, ring at least 3 on every surface, surfaces pairwise different, borders at least 3 under `prefers-contrast: more`.
- [x] Take the tokens and components from `backup/ui-2026-12-27` one by one, each against the spec. Not the inset frame.
- [x] The lint rule with its unit tests, no exception for the error pages. It is switched on at the end of wave 3, when no page breaks it.
- Standards: `docs/ui.md`.

## Task 3: refresh without Redis [4, 5, 6, 7]

**Files:** `packages/auth/src/{auth.server,env.server,instance.server}.ts`, `apps/web/src/routes/api/session.ts`, `apps/dashboard/src/env.server.ts`, web's Vercel check, both `.env.example`, `playwright.config.ts`, `docs/auth.md`, `docs/apps.md`, `docs/redis.md`.

- [x] Failing tests first: `web-refresh.server.test.ts` (sends the cookie, copies `Set-Cookie`, a second read in one request sees the new value, timeout and a refused session), `env.server.test.ts` (neither variable; Vercel without Redis).
- [x] The diff of the [research](../2026-12-27-dashboard/research-no-redis.md), adapted to the code after task 1.
- [x] e2e: ten parallel rounds without Redis with single-use tokens; sign-out in both directions.
- [ ] The copied cookie with `E2E_REDIS=1`: needs a Redis, not run yet.
- Standards: `docs/auth.md`.

## Task 4: the shell [3, 12, 15 in part, 19]

**Files:** `apps/dashboard/src/routes/{__root,_authed}.tsx`, `components/{app-sidebar,page-heading,form}.tsx`, `features/{sidebar,auth,theme}`; shared parts used by both apps in `packages/ui` or `packages/core`.
**Produces:** `PageHeading({ title, lead, children })`, `useAppForm`, `FailureAlert`, `ThemeSwitch`, `LanguageSwitch`, one finished page that tasks 6 and 7 follow.

- [x] e2e first: state after a reload, the active item, the sheet at 390 px, sign-out, focus on the title after a navigation, the skip link.
- [x] Sidebar, user menu, 403 and error pages inside the shell.

## Task 5: landing and sign-in [9, 10, 11]

**Files:** `apps/web/src/routes/{__root,index,login}.tsx`, `features/auth/components/*`, `features/theme`, messages. Deletes the footer, `UserBar` and `ThemeSelect`.

- [x] e2e first: the button as guest and signed in, both switches, the return after sign-in, demo accounts absent from the production build.
- [x] `login-page.test.tsx` and `e2e/theme.spec.ts` follow the new controls.

## Task 6: overview and projects [13, 14]

**Files:** `apps/dashboard/src/features/projects/**`, `routes/_authed/{index,projects}.tsx`, `apps/web/scripts/fake-backend.ts` (`created_at`, its sort), messages. Deletes the same feature from web.

- [x] Tests first: search schema defaults (`-created`, page 1), the list after creating from a filtered page, the overview when `/projects` fails, name taken shown at the field.

## Task 7: account, preferences and users [3, 8, 15, 25, 26]

**Files:** `apps/dashboard/src/features/{account,preferences,users}/**`, `components/{app-sidebar,table-pages}.tsx`, `routes/_authed/{account,preferences,users}.tsx`, `apps/web/scripts/fake-backend.ts` (`GET /users`), messages, `docs/{apps,testing}.md`, `verify-web`. Deletes account and preferences from web, and `features/access`, `access-examples.ts` and the routes `session`, `role`, `permission` and `refused`.
**Built by:** the coordinator, not a worker: the slice sits on uncommitted work and the machine has no memory left for a second set of servers. An Opus reviewer checks it like any other slice.

- [x] e2e first, one per row: status on a load, the same page after a link, `admin@`, `forbidden@`, `blocked@`; no token in any body; the theme changes in both apps.

## Task 8: the edges [18, 22]

- [x] `e2e/layout.spec.ts`: every page, both languages, five widths: no sideways scroll; at 1280×720 no scroll at all.
- [ ] `Dockerfile` with `APP`, `tooling/check-image.sh <image> <app>`, CI for both images, risky paths and their test, rule card, `verify-web` map, README, `docs/apps.md`, `docs/forms.md`, `docs/tables.md`.
- [x] A lint error placed in the dashboard fails `pnpm check`; removed again.

## Task 9: audits and review [20, 23, 24]

- [ ] Three rounds. Each: four fresh Opus 5.6 reviewers at high effort (look; counter-argument; break and access; features, logic and flows), one merged report, one fix pass.
- [ ] R1 with `sdlc:verifier` on the same tree, then at most two scoped rounds. `review.md` with `## Proof`.
- [ ] `pnpm check && pnpm knip && pnpm test`, build, `pnpm test:e2e`. Commit.

## Task 10: codebase audit [27]

- [ ] Starts when the rounds of task 9 are fixed and committed, so that it reads the final code.
- [ ] Three rounds. Each: three fresh reviewers, Claude Opus 5.6 and Gemini Neon, one per area of requirement 27. Lenses: `codebase-design`, `improve-codebase-architecture`, `vercel-composition-patterns`, `domain-modeling`, `redis-*`, `security-audit`, `ponytail-audit`, the TanStack skills, `docs/standards.md` and the rule cards. A finding from one provider that matters is given to the other to disprove.
- [ ] One fix pass per round, a failing test first for logic. A mistake found twice becomes a lint rule or a test, not a sentence.

## Task 11: performance session [28]

- [ ] Starts after task 10 is committed: a new Orca worktree with `antigravity`, `gemini-4-neon`, high effort, and a written brief. A handoff, so it runs its own spec, plan and three rounds.

## Shift left

What each task checks before a reviewer sees it: `pnpm check`, `pnpm knip`, unit tests, the e2e files it touches, and the changed page by hand in both themes, both languages and at 390 px. Audits are for what these cannot see. When Claude runs out of usage, Gemini Neon takes over the open task from this plan, and the other way round.

## Review focus

Inputs no task names above, each with a test in the task that owns it:

- A session that expires while the new-project dialog is open: the typed name is not lost without a word (6).
- Web is down or slow when the dashboard asks for a refresh: an error page, not a sign-out (3).
- A project name of 100 letters without a space, in the table and the overview (6).
- Back and forward after search, sort and page (6).
- JavaScript that has not loaded yet: links work, buttons wait, typed text is kept (4, 5).

## Risks

- **Task 1 moves security code.** It is one worker and one review, before anything is built on it.
- **Tasks 6 and 7 both edit the messages and delete from web.** The coordinator merges 6 first.
