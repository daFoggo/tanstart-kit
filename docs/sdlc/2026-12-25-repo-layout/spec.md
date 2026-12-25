# Repository layout

Source: the owner asked for an audit of the layout at every level, then to clean and improve the code base. That request is the approval of this spec.

The problem, in the owner's words (translated): files look messy and scattered; tests, lint and documents are mixed everywhere.

## Requirements

1. The root holds only files that a tool looks for there. Check: `pnpm check`, `pnpm test`, and a bad commit message is still refused.
2. `apps/web/e2e/` holds the specs, and `helpers/` what they share. Data of the local backends is in `apps/web/scripts/`. Check: `pnpm test:e2e`, `docker compose config`.
3. Unit tests in every package follow `__tests__/<file>.test.ts`, and lint enforces it. Check: a misplaced test in `packages/auth` fails `pnpm check`.
4. `docs/project-structure.md` explains every folder. Check: the links test.
5. A theme cannot be chosen before the page is ready. Before, the control showed Dark, the page stayed light and nothing was saved. Check: `e2e/theme.spec.ts`.
6. A slash at the end of `API_BASE_URL` or `FASTAPI_AUTH_URL` is dropped. Check: `env.server.test.ts`.
7. The word "Guest" is not saved as a name. Check: `e2e/preferences.spec.ts`.
8. `@workspace/ui/lib/highlighter` can be imported. Check: TypeScript resolves it from the app.
9. E2e tests never run against a server that was already there. Check: Playwright stops when port 4173 is taken.

## Areas of concern

- `KEYCLOAK_ISSUER` keeps its slash: a slash can be part of the issuer's name.
- Moved tests may lose coverage without a warning. The number of tests before and after is in `review.md`.
- The image check needs Docker, which only CI runs.
