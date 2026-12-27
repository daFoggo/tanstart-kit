# Spec: one interface over two apps, landing and dashboard

Status: approved by delegation on 2026-12-27: the owner told the coordinator to propose and go on under the sdlc loop. Source: conversation, 2026-12-27. Record: none. Base: `75713c6`.
Lane: L. A new app, sign-in code that moves, a new look, the build and CI. Review budget: R1, then up to two scoped rounds.
Replaces parts of the [dashboard spec](../2026-12-27-dashboard/spec.md): its pages, its shell, its order of work and its requirements 1, 3, 4, 5, 7, 8 and 10. Its requirements 2, 6, 9 and 11, its design and its evidence stay valid where this page says nothing else.

## Intent

In the owner's words: a base that is "basic, but not makeshift and patched together", "clean, minimal, modern", with a more seamless experience between the parts, and "where is the dashboard monorepo?". What fits the landing lives in the landing app, what fits the dashboard lives in the dashboard app. Earlier rounds edited the UI without a spec or an audit and never closed.

The outcome: a visitor lands on web, signs in there, and works in a dashboard with a sidebar. Both apps look like one product. It runs on one server without Redis.

Constraints from the owner: indigo accent; clean backgrounds like interfaces.dev; spacing, radius and shadow of shadcn `base-nova`; hairline borders; the standard shadcn sidebar on one continuous surface with the content, as on oklch.fyi, not a boxed inset; no header, no footer; each screen fits one view; components from `packages/ui`, no raw HTML in the apps; no Redis now; no push.

## Requirements

### Apps and sign-in

1. `apps/web` serves `/` and `/login`, its API and sign-in addresses, `robots.txt` and the sitemap. `apps/dashboard`, package `dashboard`, serves `/dashboard`, `/dashboard/projects`, `/dashboard/account`, `/dashboard/preferences` and `/dashboard/users`. Vietnamese is under `/vi` and `/dashboard/vi`. Projects, account and preferences leave web. `pnpm dev` starts both, and the dashboard works through port 3000 with hot reload. Proved by: e2e through web's address, and a run of `pnpm dev`.
2. The whole dashboard needs a sign-in. A guest who opens any page of it goes to web's `/login` in the same language and comes back to that page, search included, after signing in. A sign-in without a return address ends on the dashboard's overview. An unknown address answers 404, for a guest too. Proved by: e2e, with the hostile addresses of the research.
3. On a page load, signed in, every dashboard page answers 200, with two exceptions. A missing right answers 403: `/dashboard/users` without the role `admin`, and `/dashboard/account` as `forbidden@`, where the service does not name the right, so the page says that the account may not open it. A token that the backend refuses with 401 ends the session and goes to `/login`, on every page that asks the backend, so as `blocked@` on the overview, projects and account. A 403 page keeps the sidebar and says which right is missing. Proved by: e2e for each row.
4. Signing out in either app removes the cookie of both. With `REDIS_URL` a copied cookie is refused at once. Without it a copied cookie works, as on web alone today, until the provider refuses its token. Proved by: e2e in both directions without Redis; the copied cookie with `E2E_REDIS=1`.
5. Ten rounds of parallel requests to both apps, each needing a refresh, keep the session on one server without Redis, also when the backend takes each refresh token once. Proved by: e2e without Redis, and with `E2E_REDIS=1`.
6. The dashboard answers 500, with the reason in its log, when it has neither `WEB_ORIGIN` nor `REDIS_URL`, and on Vercel without `REDIS_URL`. A web on Vercel that was built with a dashboard needs `REDIS_URL` too. Web on one server keeps it optional. Proved by: unit tests.
7. The change signs nobody out: the cookie keeps its name and content. Proved by: a run that signs in on the build of `75713c6` and loads the new build.
8. Errors behave in both apps as the [error handling spec](../2026-12-27-error-handling/spec.md) says for web: a reason, a reference, sign-in again with the return address, and a log line. Proved by: web's e2e for errors, and the same cases on one dashboard page.
9. Web built without `DASHBOARD_ORIGIN` still works: no forwarding, no link to the dashboard, and a sign-in without a return address ends on `/`, where a signed-in visitor sees their name and one button, "Sign out". Proved by: unit test of the link, and a run of that build.

### Interface

10. **Landing.** One view: the app's name, one sentence, one filled button. A guest gets "Sign in", a signed-in visitor "Open dashboard" and a ghost button "Sign out". When the session cannot be read, the page shows the guest state and still answers 200. The language and theme switches are on it and on the sign-in page. Proved by: e2e for both states, and for a store that is down.
11. **Sign-in.** One card. "Home" is a ghost button with a chevron. The demo accounts show in development only. Proved by: e2e, and a search of the production build for `example.test`.
12. **Shell.** The shadcn sidebar, `variant="sidebar"`, `collapsible="icon"`, one hairline between it and the content, no header and no footer. It lists Overview, Projects, Account and Preferences, and Users for the role `admin` only. The language and theme switches are above the user, hidden when it is folded. The user is at the bottom, with a menu that holds the link to web and sign-out. The open state survives a reload without a jump. Below 768 px it is a sheet. Proved by: e2e for the state after a reload, the active item, the sheet and sign-out.
13. **Overview** greets the visitor and shows the five newest projects. When the projects cannot load, the greeting and the sidebar still work and the list offers "Try again"; a 401 is not such a case, it ends the session. Proved by: e2e with a failing backend.
14. **Projects** has search, sorting by name, owner and date, pages of ten, newest first by default, and creating one in a dialog. After creating, the list is unfiltered on page one and holds the new project. Proved by: e2e.
15. **Preferences** has the display name, the theme and the language. The display name greets the visitor on the overview, where the account's name stands in when it is empty; the sidebar always shows the account's name. Signing out and a new sign-in remove the display name, so the next person does not see it, and only a signed-in visitor can save one. Changing the theme changes both apps. Proved by: e2e.
16. **Forms** check a field when the visitor leaves it filled, and all fields on submit; the first wrong field gets the focus; each message says how to fix it; the submit button is never disabled for wrong input. Proved by: component tests.
17. **Tokens.** Text reaches 4.5:1 and focus rings 3:1 as drawn, opacity included, on the surface they are drawn on, in light and dark. So the components stop drawing the ring at half strength (`ring-ring/50`, about 2.4:1). `background`, `card`, `muted`, `secondary` and `accent` are pairwise different. Under `prefers-contrast: more` borders reach 3:1. Proved by: a unit test that reads `globals.css`, and one that finds no ring with an opacity in `packages/ui`.
18. **Layout.** At 1280×720 no page scrolls with its default data. From 320 px, and at 200% zoom, no page scrolls sideways and no text is cut without a way to read it. Below 390 px a data table may scroll inside its card, which fades at the cut edge. Proved by: e2e that measures every page at 320, 390, 768, 1280 and 1440 px, in both languages.
19. **Keyboard and screen reader.** A skip link comes first; after a navigation to another path inside an app the focus is on the page title, while sorting, searching and paging leave it where it is; every control has a visible focus and a name; targets are at least 24 px. Proved by: e2e by keyboard for the title and the skip link, the audit for the rest.
20. **Motion.** Nothing uses `transition-all`; with reduced motion nothing moves. Proved by: search, and the audit.
21. **No raw HTML in the apps.** Lint refuses HTML tags other than `html`, `head`, `body` and `div` in `apps/*/src`, and classes on them that are not layout. The error pages have no exception. `packages/core` follows the same rule. `apps/keycloak-theme` is exempt: Keycloakify gives it its markup. Proved by: unit tests of the rule.

### Quality

22. Lint, types, knip, unit tests, e2e, Docker, CI, the risky paths and the rule card cover `apps/dashboard` and `packages/core` as they cover web. Proved by: a lint error placed in the dashboard fails `pnpm check`, a test that no risky path of today loses its mark, and the CI file. The image check of the dashboard loads its 404 page, which needs no sign-in, and fetches every asset of it.
23. Every worker says how it worked: which skills it loaded, which test failed first, what it checked and what it did not. The coordinator asks again where the answer is vague, and compares it with the worker's log and the diff before the merge. Proved by: `workers.md` beside this page.
24. Three audit rounds in a real browser over both apps, each with fresh reviewers that did not build it: one judges the look, one argues against the design choices, one tries to break the pages and checks access, and one walks the features: every flow from the first visit to sign-out as a guest, a user, an admin, `forbidden@` and `blocked@`, the logic behind it, wrong and late input, back and forward, two tabs, and an expired session. They get the running app, screenshots, the owner's constraints and this spec, never the builder's reasons. Each round covers light and dark, English and Vietnamese, 320 to 1440 px, 200% zoom, keyboard, reduced motion, and the hover, focus, empty, error, loading and long-text states, and uses every UI skill of the repo. All findings of a round are fixed or ruled before the next. Proved by: `audit-1.md` to `audit-3.md` beside this page, in the report format of `better-interface`.

### Added during the build

25. **Account** shows what the service knows (name, email) and what the session holds (how the visitor signed in, their roles), and never a token. Proved by: a unit test that no token is returned, and e2e.
26. **Users** lists name, email and roles, ten to a page, for the role `admin`. Anyone else does not see it in the sidebar, gets a 403 that names the role at its address, and gets no data from its server function. The backend checks the role again. An address past the last page leads to the last one. Proved by: e2e for the menu, the address, the server function called as `lan@`, the pages and `/vi`.
27. **Codebase audit.** Three rounds over the whole repo, not only this change, each with fresh reviewers from more than one provider: architecture and duplication; correctness, security and data flow; standards, tests and guides. A reviewer does not see the findings of the other reviewers or of earlier rounds. Every finding is reproduced or traced in the code before it is fixed, and a finding that is refused gets a ruling. Proved by: `codebase-1.md` to `codebase-3.md` beside this page.
28. **Performance audit.** After the UI and the codebase are done, a session of its own with Gemini Neon measures production builds of both apps: Lighthouse, web vitals, console, network and caching, connection and server timing, bundle size, memory. It fixes only what a measurement shows, measures again the same way, and checks its changes against the repo's patterns. Three rounds with fresh reviewers. It has its own spec. Proved by: numbers before and after, in its own folder of `docs/sdlc`.

## Design

- **Order.** Start from the stored dashboard work (`backup/dashboard-2026-12-27`), port the error handling into it, then make web use the shared packages, then the look. Two copies of security code never reach `main`.
- **Packages, one direction:** apps, then `packages/auth`, then `packages/core`. `core` holds `ApiError` and `ConnectionError`, the adapter, the log, the middleware, the backend client, the browser error report, Redis and the theme cookie. `auth` holds the session, the guards, `getCurrentUser` and `signOut`. `packages/ui` holds the look and no text. What both apps show, such as the form fields, the error page and the switches, exists once, as components in `packages/core/src/components`, and gets its text from the app. `packages/ui` does not import `core`. Tailwind's `@source` and the lint rule for raw HTML cover `packages/core` as well, or its classes would get no CSS.
- **Refresh without Redis.** Only web refreshes. The dashboard sends the visitor's cookie to web's `GET /api/session` at `WEB_ORIGIN`, which answers 204 without a body, and copies its `Set-Cookie`. With `REDIS_URL` the shared lock is used instead. Code and measurements: [research](../2026-12-27-dashboard/research-no-redis.md).
- **Look.** Neutral greys, one indigo accent used for the main action, the active icon and the focus. Page backgrounds `oklch(0.991 0 0)` and `oklch(0.173 0 0)`. Geist stays. A page is a title, at most one sentence, and its content, in one column that starts at the same place on every dashboard page. Landing, error, not-found and empty states share one pattern: icon, title, one sentence, one main action.
- **Frames.** Added on 2026-12-27, after the owner named hairlineui.com, interfaces.dev and loading.dev as the way to wrap and separate groups. Measured there: an outer tray with a hairline and 4 px of padding around panels that have their own hairline, with radii that differ by those 4 px (16 and 12 on interfaces.dev). Here `Frame` in `packages/ui` is the tray (`rounded-2xl`, 18 px, `p-1`, `gap-1`) and the panels in it are the standard `Card` (`rounded-xl`, 14 px), so the curves are parallel. A frame groups what belongs together: its title sits on the tray, its content in the panels. One level only, never a frame in a frame, and no frame around a single line, the sidebar or the whole page. Their headers, large type, pills and artwork are not copied.
- **Switches.** Theme is a segmented control with icons. Language is a pair of links with the language names, so it works without JavaScript. They do not look alike.
- **From the stored UI work** (`backup/ui-2026-12-27`) come the tokens, `ButtonLink`, the form fields, the table and the lint rule, each checked against this page. Its inset frame and its home page of link cards do not.
- **Between the apps** links are plain `<a>`. `@view-transition` is tried and kept only if it helps.
- **Follows** `docs/project-structure.md`, `docs/ui.md`, `docs/forms.md`, `docs/tables.md`, `docs/auth.md` and `.claude/rules/features.md`. The guides change with the code, `docs/auth.md` also where it says that _Max Reuse_ 5 prevents a lost session.
- **Who builds.** The coordinator writes the plan and the shared components. Gemini workers (Helium for task 1, Neon from then on) in their own worktrees build slices against them and do not decide the look. Claude Opus 5.6 at high effort reviews each slice before it is merged. These slice checks are part of the build; R1 to R3 stay the review of the whole change.

## Approaches considered

| Choice                        | Picked                     | Instead of                 | Why                                                                                  |
| ----------------------------- | -------------------------- | -------------------------- | ------------------------------------------------------------------------------------ |
| Where the shell lives         | the dashboard only         | one shell in both apps     | a landing page has nothing to navigate, and web stays small                          |
| Guests in the dashboard       | all pages need a sign-in   | an open overview           | the sidebar never has a guest state                                                  |
| Refresh across two apps       | the dashboard asks web     | Redis, SQLite, one process | no service to run; 50 of 50 rounds kept                                              |
| Theme and language, signed in | sidebar and Preferences    | on Preferences only        | the owner looked for them and did not find them; folded, Preferences still has them  |
| Showing how access works      | real pages: Users, Account | four example pages         | Session and Role looked the same and served nobody; a real page shows the same guard |
| The stored UI work            | take parts                 | merge it whole             | it was built for one app and never checked                                           |

## Safe because

- **Only one process refreshes a session.** Measured on 2026-12-27 with two production builds: 50 of 50 rounds with the fake backend, 40 of 40 with Keycloak and single-use tokens. That was before the error handling was merged: requirement 5 measures it again.
- **Who could abuse it.** `GET /api/session` returns no body and only renews the cookie it was sent. `WEB_ORIGIN` comes from the environment, never from a request. A page guard only steers; every server function checks the session, and the backend decides last. Both apps are one origin, so a script bug in one reaches the other; the Content Security Policy stays on in both.
- **The rewrite on Vercel** is `unproven`; a preview settles it, and that needs the owner.

## Areas of concern

- **After this change web alone is a landing page and a sign-in.** Projects, account and preferences need the dashboard. On Vercel that means a second project, `DASHBOARD_ORIGIN` and a Redis. Pushing to `main` before that takes those pages away from production. The owner decides.
- **A copied cookie outlives sign-out without Redis.** Web has this limit today. The owner has not accepted it yet.
- **Input borders** are hairlines and miss 3:1, as in shadcn and as the owner asked. The label, the fill and the focus ring mark the field, and `prefers-contrast: more` raises the border.

## Changed during the build

2026-12-27, after the owner saw the app: "route session & role y hệt nhau?", "nếu thế thì thiết kế ko đúng ý nghĩa", then left the choice to the coordinator. The pages Session, Role, Permission and Refused part are gone. What they showed now happens on real pages: the session on Account (25), a role on Users (26), a refusal by the service on Account as `forbidden@` (3), and a page that survives a failed part on Overview (13). The switches came back to the sidebar (12), also at the owner's word.

Later the same day the owner added 27 and 28: "mỗi mảng, nhóm khác nhau audit lại kỹ 3 round với các subagent độc lập", several providers that check and argue against each other, every UI and codebase skill of the repo and more than those, and "shift left".

## Out of scope

Creating, changing or removing users, searching or sorting them.
Redirects from web's old page addresses, subdomains, a permission list in `User`, a command palette, a mobile tab bar, any change in Vercel.

## Fresh read

Understood as: web shrinks to a landing page, the sign-in and its APIs; a second app under `/dashboard` takes the pages in a sidebar shell; both share one cookie, and without Redis only web refreshes it.

Points: 9, used: 9. The largest: web had lost its only sign-out; `forbidden@` and `blocked@` could not get the promised 200; the focus ring would have passed its test and failed on screen; the landing page would have failed with the store; and styles used only in `core` would have had no CSS.

Read before the section "Changed during the build" existed; a spec is read once, so requirements 25 and 26 have no fresh read and R1 checks them.

Different from what the user asked: nothing known. Added: the Users page, a greeting that uses the display name, and its removal at sign-out.
