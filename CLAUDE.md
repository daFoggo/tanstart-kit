# tanstart-kit

TanStack Start monorepo. Read [docs/project-structure.md](docs/project-structure.md) before you add or move code.

- Follow the `sdlc` skill. `.claude/sdlc.json` holds this repo's settings; work records go to `docs/work/<date>-<slug>/`.
- Use pnpm, and `pnpm dlx` for one-off tools.
- Verify with `pnpm check && pnpm knip && pnpm test`; each exits 0. CI also runs `pnpm test:e2e`, so run it when a route, a server function or the router changes.
- Check an API in the current docs or the installed package before you use it. These libraries change fast.
- Use Conventional Commits without attribution lines. Commit a change once its checks pass and its review is closed. Push only when asked: `main` deploys to production.
