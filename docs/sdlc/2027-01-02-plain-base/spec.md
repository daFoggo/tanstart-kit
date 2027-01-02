# A plain base, examples that one command removes, and a public documentation site

Status: approved on 2027-01-02 by the main agent, with the owner's leave

## Intent

The owner, 2027-01-02:

> hiện tại cái design system đang có sẵn của tanstack kit đang làm t cảm thấy khó chịu, t muốn đưa về nguyên bản minimal chỉ cần design theo shadcn basic, sử dụng các components của nó cho các thành phần, không cần gì nhiều.

> Và tất cả mọi thứ liên quan đến việc code example ( ko phải code dạng tích hợp), thì đưa hết vào dạng thư mục kiểu example và t muốn có cái để chạy clear cái đó khi người khác muốn start base ( lấy ý tưởng từ expo), tuy nhiên phải đảm bảo mọi phần docs đã chuẩn hóa đúng để ko có example thì vẫn xây dựng được code chuẩn.

> Và tất cả những cái hiện tại khi deploy đều yêu cầu login backend thì t muốn làm sao đưa về dạng preview all trên web được luôn nhưng vẫn thể hiện mọi thứ của codebase, và web cung cấp các thông tin về codebase giống như 1 trang document vậy, vd giống document shadcn, supabase,.... các thứ ấy.

> Làm sao để clean base nhất có thể và các cái design system custom của base ( ko phải các skills hay quy định gốc) làm ảnh hưởng tới việc người khác start base và bị ảnh hưởng bởi các example đang có.

> nghiên cứu xong thì cứ chủ động đề xuất xử lý loop đến hết triệt để các project luôn nhá. t sẽ treo máy nên m tự động làm tới hết, ko cần hỏi xin gì cả t cấp all quyền

The kit carries its owner's old taste, its examples and its product in the same folders. Whoever starts from it must first find out what to delete, and whoever visits the live address sees a sign-in form without a backend. Afterwards the base is stock shadcn and holds no example, one command removes what belongs to the kit alone, and the live address is a documentation site where every feature works for a visitor.

The owner is away and gave leave to approve this spec after its fresh read, and to push branches and merge on green. Limits: no push to `main`, no cost, no secret in this public repository, no sample account that could work in a real product, no switch in base code that skips a guard.

## Requirements

**The base**

1. Every file in `packages/ui/src/components` is what `shadcn add --overwrite` writes, and lint and format leave that folder alone. Check: the command runs on a copy and `git diff` is empty, apart from the version of the registry.
2. The theme is shadcn's neutral one. Only tokens that miss WCAG with the stock value differ, and `globals.css` names each with its ratio: `ring` on the background (2.59, needs 3), `muted-foreground` on `muted` (4.34, needs 4.5), and by the fresh read's sums `sidebar-ring` on `sidebar` and `destructive` on its own tint. Check: a unit test computes the ratio of every pair the components use, light and dark.
3. `Frame`, the alignment rules, the indigo and the tests that guard them are gone. `docs/product/design-system.md` states the new look and the refusal of "pages about the code" is gone. Keyboard, names, focus, zoom and reduced motion are still tested. Check: `git grep`, and the e2e suite.
4. No English word appears on a Vietnamese page, in visible text or in an accessible name. Check: an e2e test that reads the page's accessibility tree, on every page of the base.
5. Web and dashboard build and start with no integration set up: no sign-in provider, no Redis, no backend, and no variable for them. Everyone is a guest then, a protected page leads to the sign-in page, and that page says that no sign-in is set up. `SESSION_SECRET` is needed only with a provider, and the dashboard's `WEB_ORIGIN` or `REDIS_URL` too; with a provider and without them the start stops with its reason, and no secret has a default. `API_BASE_URL` is asked for by the first call that needs it. Check: an e2e run of such a build, and unit tests of the settings.
6. `packages/core` alone can start an app: security headers, CSRF, errors and the log need no `@workspace/auth`. Check: the unit test of the start, and the page test of 5.
7. Each of Keycloak, FastAPI sign-in, Redis, a second language, SEO and Docker has a guide section that says how to add it and how to remove it. Check: a reader with a throwaway copy follows each removal; the four checks pass.

**Examples and the reset**

8. Everything that is example or site is in `apps/site`, plus `apps/web/vercel.json` and `.github/workflows/reset.yml`. The base's apps, packages, tests, messages and dependencies name none of it. Check: 10.
9. The base's e2e suite opens only pages of the base and one page that exists for tests alone, which no normal build contains. Check: the suite passes without `apps/site`; a search of the production output for the page's text finds nothing.
10. `pnpm reset-project` at the root removes the site, its two files and itself. It stops on uncommitted work unless told otherwise. No other file changes except `package.json` and the lockfile; it never touches `docs/sdlc`, where a project's own records are. Then `pnpm check`, `knip`, `test` and `build` pass with no edit by hand. Check: `reset.yml` does this on a copy in every pull request.
11. No guide, rule card or skill of the base names a file, a component or a package that only the site has, and a test fails when one does, with the site present. A guide may teach a package that the base lacks when the same guide gives the command that adds it, as `tables.md` does. Guides hold complete code. Check: that test, seen failing once; and 12.
12. After the reset, an agent that knows nothing but the guides and skills builds a list page, a form and a protected page in a throwaway copy, and the checks pass. What it stumbled on is fixed in the guides. Check: its report in the review record.

**The public site**

13. `https://tanstart-kit.vercel.app` shows the documentation: a start page, a sidebar, every guide (`docs/*.md`) rendered from the one file in the repository, with links to other files of the repository leading to GitHub, a table of contents, highlighted code with a copy button, search by keyboard and pointer, light and dark, English and Vietnamese frame. Guide text stays English and is marked so. Check: e2e in `apps/site`, and a visit of the live site.
14. Every example page works for a visitor with no account, no form to fill in and no backend, and shows its source files beside it: account, preferences, projects (list, search, sort, paging, create, refused and failed writes), users (a role), the error pages. The sign-in form has a page of its own, where the visitor may fill it in with a sample person. Check: same.
15. Those pages run the real guards and the real session of `packages/auth`. Nothing in `packages/` or in the base's apps knows about a sample. The sample people and the backend that knows them are in `apps/site`. Check: reading, and 16.
16. What a visitor writes stays in their own browser's `httpOnly` cookie, is checked on every read, has a cap, and can be reset. Nobody else sees it, and it holds when each request reaches another server instance. Sample projects survive a change of the sample person; the display name belongs to the person and goes, as in a real app. Check: e2e with two browsers, and the built Vercel function with a new process for each request.
17. Texts, descriptions and headings of other pages are not in the scripts that a page loads at first. Titles are, because the sidebar shows them. Check: a test of the built client files.
18. A guide that the site cannot render fails the unit tests, which also run for a change of Markdown alone, and a failed build on Vercel leaves the old site live. The site's e2e suite is part of the job `check`, which production waits for. Check: an unknown Markdown element seen failing, and the CI log.

## Design

Two designers worked apart and each built a trial. Both came to one removable app; the trials showed why a folder inside an app is worse: import protection and part of lint silently stop there (proven twice), a dependency, a message pattern and a config edit stay behind.

- **`apps/site`** is a normal TanStack Start app, so all globs (`apps/*`) cover it and none needs an edit when it goes. Only it depends on `marked` and `@tanstack/react-table`.
- **Guides**: a Vite plugin in the app reads `../../docs/*.md` at build time and gives each page as data, rendered by React elements; shiki runs at build time. Fumadocs was tried: the same JavaScript (231 to 229 KB gzip), 115 more packages, a second theme system. Unknown Markdown stops the build. Pages are rendered per request with the normal nonce, not prerendered, so there is one security policy.
- **Examples** live under the site's own shell, a page with its source in a second tab. A guard that finds no session leads to the site's `/login`, which signs the visitor in as a sample person through the normal `auth.signIn` and returns. `?as=member` shows what a role without access sees.
- **The sample backend** is a function `answer(request)` inside the site; its server wraps `fetch` for that one address. Sample sessions are sealed with a secret that is public and named so. The site sets its own variables and ignores real ones, so a real backend never meets a sample person.
- **The test-only page** lives in the e2e folder. A second Vite config gives the router `virtualRouteConfig`, with the base's routes and that page, and its own route tree. Tried: `src/` does not change, the guard holds (307), a normal build lacks it.
- **Start**: `createAppStart` moves to `packages/core` and takes the session middleware as an option; `packages/auth` passes its own. The list `personalCookies` becomes the prefix `personal-`, so a feature registers nothing in `packages/auth`.
- **Stock files**: what the kit wrote itself moves to `packages/ui/src/custom`: page, state page, failure alert, form, nonce provider, and `ButtonLink`, as a stock `Button` that renders a link calls itself a button. `packages/ui/src/components` is what shadcn writes. `ResponsiveDrawer` goes, with its handling of Back on Android: a form opens in the stock `Dialog`. Components that neither the base, the guides nor the site use are deleted; `shadcn add` brings one back. The stock `chart` and `input-otp` write a `<style>` without a nonce, so `docs/ui.md` gives the line to add. English words come in as props from the apps; where stock has none (the title of the mobile sidebar) the app composes the stock parts itself.
- **Open server functions**: the central list in `server-functions.test.ts` becomes a comment beside the function, `// open to guests: <reason>`, which the test asks for. So an app that goes takes its own with it.
- **CI**: `ci.yml` runs the e2e suite of each app that has one, without a name, so the site's is in `check` and nothing is left to edit after the reset.
- **Vercel** keeps its project and root `apps/web`. `apps/web/vercel.json` has a build command that builds the site and puts its output where Vercel looks. After the reset the file is gone and the project deploys `apps/web`.
- **From Expo's `reset-project`** (read: its template's script): one command, whole folders. Not taken: moving the old code to `/example`, which lint and types would still read, as git keeps it; fresh files from strings in the script, which nobody tests; leaving dependencies and its own line behind.

Each stage is a branch, a pull request and a record of its own that cites this spec; `main` works after each. The order is in [plan.md](plan.md).

## Who could abuse it

- A forged or copied sample session: reads and writes only the forger's own cookie. The public secret must not reach another app: a unit test refuses it outside `apps/site`, and there is nothing after the reset.
- A very large or broken cookie: read through a schema, capped, dropped when invalid.
- A base without a sign-in provider: nobody can have a session, so each guard refuses. It fails closed.

## Out of scope

- Removing an integration. The brief keeps all; what we would drop goes into the final report.
- Versioned docs, translated guides, `llms.txt`, analytics, "edit this page", a daily cap on error reports, a response cache, sign-in limits, share images, Lighthouse, load tests.
- The repository `khanh-linh-furniture`.

## Areas of concern

- `unproven`: Vercel takes the output that the build command copies. Settled by the preview deployment of the stage that adds it. If not: change the root directory by the command line, which is signed in.
- `unproven`: lint and types accept the site's import of raw source for the code tab. Settled in that stage.
- `unproven`: the pages of the Keycloak theme can run live inside the site under its security policy. If not, the site shows pictures of them.
- `unproven`: every English word of the stock files can be replaced by props or by composing parts. Known exceptions so far: the mobile sidebar and the list of toasts.
- "Skip deployment when unaffected" in Vercel may hold back a commit that touches only `apps/site`. Looked at in the stage that deploys.

## Fresh read

The reader understood it as: `packages/ui` goes back to stock shadcn, every example and a new documentation site move into the one app `apps/site`, one command removes that app, and the live address serves it with the real guards against a sample backend.

Points: 14, used: 14. What they changed: the place of the kit's own components, `ButtonLink` and `ResponsiveDrawer`; the reset leaves `docs/sdlc` alone; open functions are marked in place; the table guide; what a change of the sample person deletes; the page of the sign-in form; the gate of the live site; the nonce of two stock components; four tokens instead of two; what half a setup is; which files become pages. The two points about things that exist already are in the plan: the test page joins the e2e folder's way of a second build, and `code-block` stays until the site takes it.

The spec adds to the request: the base starts without sign-in (5, 6), contrast (2), and the proof by a fresh agent (12). It changes one thing: a form opens in a dialog, not in a drawer.
