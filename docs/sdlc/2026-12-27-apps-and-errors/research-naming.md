# How should the apps be named?

Read on 2026-12-27. Each statement is marked **[documented]**, **[measured]** or **[opinion]**.

## Recommendation

**Keep `apps/web`. Add the second app as `apps/dashboard`. Do not rename to `www`.** [opinion]

| What                       | Folder           | Package name     | Dev port |
| -------------------------- | ---------------- | ---------------- | -------- |
| Public site (today's app)  | `apps/web`       | `web`            | 3000     |
| Signed-in product          | `apps/dashboard` | `dashboard`      | 3001     |
| Documentation site, if any | `apps/docs`      | `docs`           | 3002     |
| Staff-only tool, if any    | `apps/admin`     | `admin`          | 3003     |
| Shared code                | `packages/<x>`   | `@workspace/<x>` | none     |

The rules behind the table [opinion, from the evidence below]:

1. Name an app after its job for the user, not its framework. Use `dashboard`, not `start-app`.
2. Folder name and package name are the same word. Then `pnpm --filter dashboard` and `apps/dashboard` never disagree.
3. Apps have no scope, because nothing imports them. Shared packages have the scope, because apps import them.
4. Keep the scope `@workspace`. It is what the shadcn monorepo template uses, so `shadcn add` keeps matching its docs.
5. Fix each dev port in the app's own `dev` script. Give each app its own `cookieName`, equal to its package name.
6. Write one line in `docs/project-structure.md` for each app, saying what it is. `web` alone does not say it.

**Both conventions the owner noticed are real, but neither is a standard.** `www` is a minority choice, and shadcn has dropped it. No tool gives a meaning to the name.

**When to think again:** if the signed-in pages stay in `apps/web` and the new app is something else, such as a staff tool, then call the new one `admin`. `web` as the name of the product is also common.

## 1. What real repos use

All rows are [measured]. I listed folders with `gh api repos/<repo>/contents/<dir>?ref=<sha>` and read each `package.json` from `raw.githubusercontent.com` at the same commit. "Not in repo" means that I found no separate app for it there.

| Repo (commit, date)                                      | Public site                    | Signed-in product                    | Docs                         | Shared packages                            |
| -------------------------------------------------------- | ------------------------------ | ------------------------------------ | ---------------------------- | ------------------------------------------ |
| [supabase/supabase][sb] (`9824607`, 2026-12-25)          | `apps/www` = `www`, 3000       | `apps/studio` = `studio`, 8082       | `apps/docs` = `docs`, 3001   | mixed: `ui`, `common`, `@supabase/pg-meta` |
| [shadcn-ui/ui][sh] (`7d685c2`, 2026-12-25)               | `apps/v4` = `v4`, 4000         | none                                 | same app                     | `shadcn`, `@shadcn/react`                  |
| shadcn `templates/start-monorepo` (same commit)          | `apps/web` = `web`, 3000       | none                                 | none                         | `@workspace/ui`                            |
| [vercel/next.js][nx] (`323db03`, 2026-12-26)             | not in repo                    | none                                 | no app; text in `docs/`      | `next`, `@next/*`                          |
| [turborepo `examples/basic`][tb] (`bf3d13c`, 2026-12-26) | `apps/web` = `web`, 3000       | none                                 | `apps/docs` = `docs`, 3001   | `@repo/*`                                  |
| turborepo `examples/kitchen-sink` (same commit)          | `storefront` 3002, `blog`      | `apps/admin` = `admin`, 3001         | none                         | `@repo/*`                                  |
| [calcom/cal.com][cal] (`f54cedc`, 2026-12-25)            | not in repo                    | `apps/web` = `@calcom/web`           | `apps/docs` = `@calcom/docs` | `@calcom/*`, `@coss/ui`                    |
| [dubinc/dub][dub] (`583cebf`, 2026-12-26)                | not in repo                    | `apps/web` = `web`, 8888             | not in repo                  | `@dub/*`; some without a scope             |
| [midday-ai/midday][mid] (`5158731`, 2026-06-13)          | `apps/website`, 3000           | `apps/dashboard`, 3001               | not in repo                  | `@midday/*`, apps too                      |
| [triggerdotdev/trigger.dev][tr] (`33ff850`, 2026-12-16)  | not in repo                    | `apps/webapp` = `webapp`, 3030       | `apps/docs` = `docs-site`    | `@trigger.dev/*`, `@internal/*`            |
| [TanStack/router][ts] (`f440836`, 2026-12-26)            | not in repo                    | none                                 | no app; text in `docs/`      | `@tanstack/*`                              |
| [TanStack/tanstack.com][tc] (`edaafae`, 2026-12-26)      | the repo root = `tanstack.com` | same app                             | same app                     | none; no `apps/` or `packages/`            |
| [t3-oss/create-t3-turbo][t3] (`8f945b7`, 2025-12-12)     | none                           | `nextjs`, `tanstack-start`, `expo`   | none                         | `@acme/*`, apps too                        |
| [nrwl/nx-examples][nxe] (`085e2d6`, 2026-12-23)          | none                           | `apps/products`, `apps/cart`         | none                         | in `libs/`; apps are `@nx-example/*`       |
| [better-auth][ba] (`7c1e9f9`, 2026-12-23)                | `docs/`: landing page, pricing | none; samples in `demo/`             | `docs/` = `docs`, 3000       | `better-auth`, `@better-auth/*`            |
| [documenso][doc] (`1af8027`, 2026-12-22)                 | not in repo                    | `apps/remix` = `@documenso/remix`    | `apps/docs`                  | `@documenso/*`                             |
| [formbricks][fb] (`2925cf6`, 2026-12-25)                 | not in repo                    | `apps/web` = `@formbricks/web`, 3000 | not in repo                  | `@formbricks/*`                            |

Notes on the table:

- The task named the turborepo example `with-shadcn-ui`. It no longer exists at this commit [measured]. I used `basic`, `kitchen-sink` and the shadcn template instead.
- "Signed-in product" for cal.com, trigger.dev, documenso and formbricks is my reading of the folder lists. For dub I saw a `(dashboard)` route folder in `apps/web/app/app.dub.co` [measured].
- `create-t3-turbo` names its apps by framework because it shows the same product in three of them [opinion].
- TanStack has no Start example with several apps. Its two monorepo examples, `router-monorepo-simple` and `router-monorepo-react-query`, are for Router. They put `app`, `router` and `post-feature` side by side in `packages/` [measured].

### What the table says

- **`www` appears once**, in Supabase. Its [developer guide][sbdev] calls it "The main website", and calls `studio` the "Studio dashboard" [documented].
- **shadcn no longer has `apps/www`.** The commit [`2bfc1c8`][shwww], "chore: deprecate www (#8629)", dates from 2025-10-29 [measured]. The app that replaced it is called `v4`, after a version. That is history, not a pattern to copy [opinion].
- **shadcn never paired `www` with a product.** It has no signed-in app in this repo. Only Supabase does what the owner described [measured].
- **`web` has two meanings.** In cal.com, dub and formbricks it is the product. In starter templates it is simply the first app [measured].
- **Only two of these repos hold both a public site and a product:** Supabase (`www` + `studio`) and Midday (`website` + `dashboard`) [measured]. Both give the product a name of its own. They do not agree on the name of the site.
- **`docs` is the one name everybody shares** when a docs app exists. Trigger.dev differs only in its package name, `docs-site` [measured].
- **Two styles exist for app package names:** the bare word (Supabase, dub, trigger.dev, Turborepo, shadcn) and the scoped word (cal.com, Midday, t3, documenso, formbricks) [measured].

## 2. Is there a written rule?

**There is no written rule for what to call an app.** I found none in the pages below. What they do say:

- **Turborepo** on folders: "We recommend starting with splitting your packages into `apps/` for applications and services and `packages/` for everything else, like libraries and tooling." [documented, [Structuring a repository][tdoc]]
- **Turborepo** on names: "It should be unique within your workspace." And: "It's best practice to use a namespace prefix for your Internal Packages to avoid conflicts with other packages on the npm registry." [documented, same page]
- **Turborepo** on why apps need no scope: Application Packages should be "the 'end' of your Package Graph, not being installed into other packages of your repository." The conclusion that a scope is then of little use is mine. [documented, [Package types][ttypes]; conclusion is opinion]
- **Nx**: "Nx works with any folder structure you choose, and the structures below are conventions that have held up in large workspaces, not requirements." Its examples name apps by domain: `booking`, `check-in`. [documented, [Folder structure][nxdoc], commit `1678f26`]
- **pnpm** has no rule for app names in its [workspace][pw] page. Its [filter][pf] page says: "Specifying the scope of the package is optional, so `--filter=core` will pick `@babel/core` if `core` is not found." So bare or scoped makes no difference on the command line. [documented]
- **Vercel** skips unchanged projects only when "All packages within the workspace must have a **unique** `name` field". [documented, [Monorepos][vmono]]
- **shadcn**: its [monorepo page][shdoc] uses `apps/web`, named `web`, and `@workspace/ui`. It is an example, not a rule. [documented]
- **Next.js**: the [Multi-Zones guide][zones] is about several apps on one domain. It gives no naming rule. [documented]
- **TanStack**: no file name under `docs/` in TanStack/router contains `monorepo`, `workspace` or `structure`. A GitHub code search for `apps/web` there finds one docs page, the Next.js migration guide. [measured]

About the scope: `https://registry.npmjs.org/@workspace%2fui` and `@workspace%2fauth` both answer 404, and a search for `scope:workspace` finds 0 packages [measured]. So nothing public clashes today. I could not check whether somebody owns the name. Turborepo chose `@repo` because it is "unused, unclaimable" [documented]. This matters little here, because pnpm links these packages with `workspace:*` [opinion].

## 3. This repo

### What `apps/web` is today

It is both things at once [measured, `apps/web/src/routes`]: a public home page, `login` and `preferences`, and the signed-in pages `_authed/account` and `_authed/projects`. When the dashboard arrives, the signed-in pages can move there. `web` is then the public site, and `dashboard` beside it makes that clear [opinion].

### What a rename would touch

Counted with `git grep` in the working tree, which holds uncommitted work of another task. All counts are [measured].

| Place                                                    | What changes                                                                             |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| The path `apps/web`                                      | 66 lines in 19 files, without `docs/sdlc`, the lockfile and the 106 files inside the app |
| `vite.config.ts`                                         | 19 of those lines: the lint globs                                                        |
| `.claude/sdlc.json`, `.claude/rules/features.md`         | 8 and 2 lines: risky paths, tests, rule cards                                            |
| `tooling/`                                               | 8 lines: two test files and `check-image.sh`                                             |
| `README.md`, `docs/`                                     | 7 and 13 lines                                                                           |
| Skills `tanstart-base`, `verify-web`                     | 4 lines, and the name `verify-web` itself                                                |
| `Dockerfile`, `compose.yaml`, `knip.json`, `ci.yml`      | 1, 2, 1 and 1 lines                                                                      |
| The package name `web` (`--filter web`, `web#dev`)       | 14 lines in 8 files, four of them in the root `package.json`                             |
| `pnpm-lock.yaml`                                         | the importer key; `pnpm install` rewrites it                                             |
| `docs/sdlc/`                                             | 18 lines in 13 records. Leave them: they describe the past                               |
| Vercel **Root Directory**                                | a project setting, outside git                                                           |
| Cookie name `web` in `apps/web/src/lib/auth.server.ts`   | leave it                                                                                 |
| Keycloak client id `web` (realm file, Playwright config) | leave it; it is an id in another system                                                  |

Two of these need care:

- **Vercel.** The README tells people to set Root Directory to `apps/web` [measured]. Vercel stores it as a [path in the project settings][vroot] [documented]. The setting and the commit cannot change together, so a build in between looks for a folder that is not there. Open branches with the old path would break as well [opinion; not tried].
- **The cookie.** Its real name is `__Host-web` on https [measured, `packages/auth/src/auth.server.ts:58`]. A new name signs every user out, because the old cookie is no longer read [opinion, from the code]. A folder rename does not force this.

### Does the benefit pay for it?

**No.** [opinion] The gain is one clearer word. The price is a change in about 20 files, a manual step on production, and conflicts for open branches. It would also move the repo away from the shadcn template, which uses `web`. One line in the docs gives the same clarity.

If the owner still wants another name, choose `website`, not `www`. It says what it is, and Midday uses it with `dashboard`. Do it before the second app exists, in a commit of its own.

### What matters more: `apps/web` is written into the checks

A second app is **not covered** today by several checks, whatever its name [measured]:

- **Lint.** Every app rule in `vite.config.ts` starts with `apps/web/`. In `apps/dashboard`, the import direction, `no-process-env` and the untranslated-text rule would not run. Change the globs to `apps/*/`.
- **sdlc settings.** The risky paths and test globs in `.claude/sdlc.json`, and `.claude/rules/features.md`, name `apps/web` only.
- **Root scripts.** `dev` and `test:e2e` run `web` only. `check` and `fix` compile the messages of `web` only.
- **Docker and CI.** The `Dockerfile` builds `web` only. CI installs the browser through `web` and uploads only its traces.
- **Knip.** The entry and ignore settings exist for `apps/web` only.

Do this work when the dashboard is added. After it, the lint globs no longer depend on an app's name [opinion].

### Ports and cookies

- Taken today [measured]: 3000 (dev), 4100 (fake backend), 4173 to 4175 (e2e), 6379 (Redis), 8080 (Keycloak).
- Use 3001 for the dashboard. Supabase, Turborepo and Midday also count up from 3000 [measured].
- Give the dashboard its own e2e ports, for example 4183 to 4185. `E2E_PORT` moves only the first one; 4174 and 4175 are fixed in `playwright.config.ts` [measured].
- A different port does **not** separate cookies: "Cookies do not provide isolation by port." [documented, [RFC 6265, section 8.5][rfc]] Two apps on `localhost` with the same `cookieName` would overwrite each other's session. `docs/auth.md` already says "Give each app its own `cookieName`."
- The Keycloak realm accepts callbacks on 3000 and 4173 only [measured]. The dashboard needs its own redirect addresses, and best its own client [opinion].

## What I could not check

- The real Vercel setting. No `.vercel` folder is present, and I did not open the account. The README is my only source.
- Where the public sites of cal.com, dub, trigger.dev, documenso and formbricks live. They are not among the apps of these repos.
- A rename itself. I did not try one, so the Vercel effect is reasoning, not a test.
- Private repos, where most products with both a site and a dashboard live. The table shows open source only.

[sb]: https://github.com/supabase/supabase/tree/98246072d25f51d0f61ce7e229fab00fab4fb0c0/apps
[sbdev]: https://github.com/supabase/supabase/blob/98246072d25f51d0f61ce7e229fab00fab4fb0c0/DEVELOPERS.md
[sh]: https://github.com/shadcn-ui/ui/tree/7d685c2bd1f478c9227ccf762c5724d98d15bbcd/apps
[shwww]: https://github.com/shadcn-ui/ui/commit/2bfc1c82babb1170b75c1fe127392b780b77d496
[shdoc]: https://ui.shadcn.com/docs/monorepo
[nx]: https://github.com/vercel/next.js/tree/323db031ba0e13d87bc9f62eb231b3084ca49462
[tb]: https://github.com/vercel/turborepo/tree/bf3d13ce5d62f56b72b89226c3e5890bf3932a28/examples
[cal]: https://github.com/calcom/cal.com/tree/f54cedca20f59de526c432f06d26e26ecd71b9ee/apps
[dub]: https://github.com/dubinc/dub/tree/583cebf4b435774dbf3bcd74c8eecf489a479820/apps
[mid]: https://github.com/midday-ai/midday/tree/51587319f26a0ffaa9dfccab1920373cb65689b7/apps
[tr]: https://github.com/triggerdotdev/trigger.dev/tree/33ff850594f22d5bb0303c45cc9a5be500c6e039/apps
[ts]: https://github.com/TanStack/router/tree/f440836dd1b2a7e142c5458235070a7a371e05dc/examples/react
[tc]: https://github.com/TanStack/tanstack.com/tree/edaafae10ebb5de8faf88f4b8f9f73bd16dd0781
[t3]: https://github.com/t3-oss/create-t3-turbo/tree/8f945b7bb3bfb3ca8358d48b1ff0214079bc11ee/apps
[nxe]: https://github.com/nrwl/nx-examples/tree/085e2d6d59c3c4e71c68240fb2e318d3ab69d245/apps
[ba]: https://github.com/better-auth/better-auth/tree/7c1e9f9e669d0637004d2711d5866a10ab3d9916
[doc]: https://github.com/documenso/documenso/tree/1af80278910157ec04783552cfeafd2ce017fbad/apps
[fb]: https://github.com/formbricks/formbricks/tree/2925cf6e69cfa2db0ccf50a669270013dddd7c5a/apps
[tdoc]: https://github.com/vercel/turborepo/blob/bf3d13ce5d62f56b72b89226c3e5890bf3932a28/apps/docs/content/docs/crafting-your-repository/structuring-a-repository.mdx
[ttypes]: https://github.com/vercel/turborepo/blob/bf3d13ce5d62f56b72b89226c3e5890bf3932a28/apps/docs/content/docs/core-concepts/package-types.mdx
[nxdoc]: https://nx.dev/docs/kb/folder-structure
[pw]: https://pnpm.io/workspaces
[pf]: https://pnpm.io/filtering
[vmono]: https://vercel.com/docs/monorepos
[vroot]: https://vercel.com/docs/builds/configure-a-build#root-directory
[zones]: https://github.com/vercel/next.js/blob/323db031ba0e13d87bc9f62eb231b3084ca49462/docs/01-app/02-guides/multi-zones.mdx
[rfc]: https://www.rfc-editor.org/rfc/rfc6265#section-8.5
