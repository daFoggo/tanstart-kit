# The website of the kit

It shows the guides in `docs/`. A new project does not need it: `pnpm reset-project` at the root deletes this folder, `.github/workflows/reset.yml` and its own line in `package.json`, and installs again. It stops when work is not committed, unless you add `--force`.

```bash
pnpm --filter site dev      # http://localhost:3002, needs no variable
pnpm --filter site test     # also refuses a guide that the site cannot show
pnpm --filter site test:e2e # SITE_E2E_PORT=<port> for another port than 4273
```

- `guides.ts` turns each guide into data when the site is built. Markdown that it does not know stops the build: teach it there and in `src/features/guides/components/guide-body.tsx`.
- A new guide needs a row in `docs/README.md`, which also gives its description, and a place in `src/features/guides/groups.ts`.
- On Vercel the site takes its own address from the System Environment Variables, which must be on. Elsewhere it is `APP_URL`, or `http://localhost:<PORT>` without one.
- No other file of the repository may name this folder. A test here searches for it.
