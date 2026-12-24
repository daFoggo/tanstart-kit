# tanstart-kit

TanStack Start monorepo: `apps/web` (app) and `packages/ui` (shared shadcn/ui components).

Requires Node.js 22.22.1 or later and pnpm. npm and yarn are not supported.

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm check    # format, lint, types (`pnpm fix` repairs what it can)
pnpm test     # unit tests, cached
pnpm test:e2e # Playwright against a production build
pnpm knip     # unused files, exports and dependencies
pnpm build    # cached
```

[Vite+](https://viteplus.dev/guide/) runs all of it except Playwright and Knip. Lint, format and staged-file rules live in the root `vite.config.ts`; app plugins live in `apps/web/vite.config.ts`. Git hooks are in `.vite-hooks`; commit messages follow Conventional Commits.

The first e2e run needs a browser: `pnpm --filter web exec playwright install chromium`.

## Environment variables

Copy `apps/web/.env.example` to `apps/web/.env.local`. Add each variable to `apps/web/src/env.ts`, which validates it at startup.

## Deploy

[Nitro](https://nitro.build/) builds the server. Vercel deploys `main` to <https://tanstart-kit.vercel.app> on every push once CI passes, and gives each pull request a preview.

To set up another Vercel project, import the repository and set **Root Directory** to `apps/web`. Add the variables from `.env.example` in the project settings.

Anywhere else, run the Node.js server after `pnpm build`:

```bash
node apps/web/.output/server/index.mjs
```

## Components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add card -c apps/web
```

Shared components go to `packages/ui/src/components`. Import them from the `ui` package:

```tsx
import { Button } from "@workspace/ui/components/button"
```
