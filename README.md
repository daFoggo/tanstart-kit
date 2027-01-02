# tanstart-kit

TanStack Start monorepo: `apps/web` (site and sign-in), `apps/dashboard` (second app under `/dashboard`), `packages/ui` (shared shadcn/ui components), `packages/auth` (sessions and sign-in) and `packages/core` (shared errors, requests, forms, theme and the Redis client).

To build a product on it, [start a project from the kit](docs/start-a-project.md).

Requires Node.js 26 and pnpm. `.nvmrc` names the major that CI and production run; an older one is refused. npm and yarn are not supported.

```bash
# Windows: turn on Developer Mode first, then
#   git config core.symlinks true && git checkout -- .claude/skills
pnpm install
cp apps/web/.env.example apps/web/.env.local # enough to start, as a guest
# to sign in: take the # off FASTAPI_AUTH_URL, SESSION_SECRET and API_BASE_URL in it
cp apps/web/.env.local apps/dashboard/.env.local
echo "WEB_ORIGIN=http://localhost:3000" >> apps/dashboard/.env.local
pnpm --filter web dev:api # fake backend; any email, password "password"
pnpm dev      # http://localhost:3000 and /dashboard, in a second terminal
pnpm check    # format, lint, types (`pnpm fix` repairs what it can)
pnpm test     # unit tests, cached
pnpm test:e2e # Playwright against a production build
pnpm knip     # unused files, exports and dependencies
pnpm build    # cached
pnpm graph impact <file> # what depends on a file, needs uv
```

[Vite+](https://viteplus.dev/guide/) runs all of it except Playwright and Knip. Lint, format and staged-file rules live in the root `vite.config.ts`; app plugins live in `apps/web/vite.config.ts`. Git hooks are in `.vite-hooks`; commit messages follow Conventional Commits.

The first e2e run needs two browsers: `pnpm --filter web exec playwright install chromium webkit`.

## Structure

Code is split by feature, and lint enforces the boundaries. The [guides](docs/README.md) say how to add a feature, load data, protect it and test it. They hold the complete code of an example: a list, forms, a detail page and a page for one role. Such pages run on [the website of the kit](https://tanstart-kit.vercel.app), which [a new project deletes](docs/start-a-project.md).

## Agent skills

Skills live in `.agents/skills`, which Codex and Antigravity read. Claude Code reads `.claude/skills`, which holds one relative symlink per skill, so edit only `.agents/skills` and add a relative link with each new skill; on Windows `skills add` leaves a junction instead, which you replace. `skills-lock.json` records where the copied ones come from.

Add a skill from its owner at the repository root. The command writes the files and the entry in `skills-lock.json`; never write its `commit` or `computedHash` by hand:

```bash
pnpm dlx skills add <owner>/<repo> --skill <name> --agent codex --yes
ln -s ../../.agents/skills/<name> .claude/skills/<name> # Git Bash on Windows: MSYS=winsymlinks:nativestrict ln -s …
```

`--agent codex` keeps it out of `.claude/skills`, where it would make an absolute link on Windows. Add the license of a new owner to `.agents/skills/LICENSES.md`.

On Windows, turn on Developer Mode and clone with symlinks, or Claude Code finds no skills:

```bash
git clone -c core.symlinks=true https://github.com/daFoggo/tanstart-kit.git
```

## Required: the sdlc plugin

Every change made with an agent follows the [sdlc process](https://github.com/daFoggo/ai-native-sdlc). Install its plugin once per machine, for each tool you use:

```bash
# Claude Code
claude plugin marketplace add daFoggo/ai-native-sdlc
claude plugin install sdlc@ai-native-sdlc --scope user

# Codex, then trust its hooks with /hooks
codex plugin marketplace add daFoggo/ai-native-sdlc
codex plugin add sdlc@ai-native-sdlc

# Antigravity
agy plugin install https://github.com/daFoggo/ai-native-sdlc
```

Start Claude Code at the repository root: a session started in a subfolder loads neither the plugin nor this check. Until the plugin is installed, Claude Code and Antigravity refuse to edit files here. Codex only reads the rule in `AGENTS.md`.

Whatever tool made it, a commit that changes code, lint rules, hooks or CI must include its `docs/sdlc/<date>-<slug>/review.md`. The commit hook and CI refuse it otherwise. Two trailers cover the other cases: `Sdlc-Review: <path>` cites a review that is already committed, and `Sdlc-Lane: S` marks a change with no new logic. A new page always needs a review. Merges and `git revert` pass. [What a record must hold](docs/sdlc/README.md).

## Environment variables

Web and the dashboard need `APP_URL` and nothing else: without a sign-in provider, Redis or a backend, everyone is a guest. `apps/web/.env.example` lists the others. When one that an integration requires is missing or invalid, every request fails with status 500 and the log names it. Add each `VITE_*` variable to `apps/web/src/env.ts`, which validates it at startup. [Where a secret goes](docs/project-structure.md#secrets). Never give one the `VITE_` prefix.

## Languages and theme

English is at `/`, Vietnamese at `/vi`. Text is in the `messages` folder of each app, and in the one of `packages/core` when both apps say the same. The landing page, the sign-in page and the dashboard's sidebar switch the language and the theme. [How it works](docs/language-and-search.md).

## Sign-in

Everything under `/dashboard` needs a signed-in user. Sign-in is off until you set the variables of a FastAPI backend, Keycloak, or both, with a `SESSION_SECRET`. `docker compose up -d --wait` starts a local Keycloak with [our theme](docs/auth.md#its-pages) (user `lan`, password `password`) and a mailbox for its emails at `http://localhost:8025`; `E2E_KEYCLOAK=1 pnpm test:e2e` tests against it. [How it works](docs/auth.md).

## Deploy

[Nitro](https://nitro.build/) builds the server. Vercel deploys `main` to <https://tanstart-kit.vercel.app> on every push once CI passes, and gives each pull request a preview.

Until you [remove the website of the kit](docs/start-a-project.md), a deployment of `apps/web` publishes that website, with these guides, and not your app.

To set up another Vercel project, import the repository and set **Root Directory** to `apps/web` and **Node.js Version** to the one in `.nvmrc`. Set the public `APP_URL` in the project settings, plus the variables of the integrations you use from `apps/web/.env.example`, with a new `SESSION_SECRET` for sign-in, and leave `DASHBOARD_ORIGIN` unset unless you also deploy `apps/dashboard`: [two projects](docs/operations.md#two-projects). Sign-in through Keycloak returns to `APP_URL`, so it does not work on a preview unless that preview has its own `APP_URL` and Keycloak allows its `/auth/callback`.

Anywhere else, run the Node.js server after `pnpm build`:

```bash
node apps/web/.output/server/index.mjs
```

Or build the [Docker image](docs/operations.md#docker-image). The proxy in front must compress scripts and styles: without that the dashboard sends 802 kB, and a slow phone can use it only after 5.5 seconds.

## Components

`packages/ui/src/components` holds the shadcn/ui components that the apps use, exactly as `shadcn` writes them. Add a missing one from the repository root, and [never edit it](docs/ui.md#add-or-change-a-shared-component):

```bash
pnpm dlx shadcn@latest add <name> -c packages/ui
```

Your own shared components go to `packages/ui/src/custom`. Import both from the `ui` package:

```tsx
import { Button } from "@workspace/ui/components/button"
```
