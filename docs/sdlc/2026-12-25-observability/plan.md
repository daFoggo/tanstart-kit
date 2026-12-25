# Plan

Spec: [spec.md](spec.md). Standards: `.claude/rules/features.md`. Built inline, failing test first.

1. **Request id.** `lib/log.server.ts`, `server.ts`, `lib/middleware.ts` (response header), `lib/api.server.ts`, `packages/auth/src/providers/fastapi.server.ts`, `lib/auth.server.ts`. Test: log, server and api unit tests, fastapi provider test, e2e.
2. **Console lines.** `logConsole()`, called by `server.ts` in production. Test: unit.
3. **Browser errors.** `lib/browser-errors.ts` (schema and sender), `client.tsx`, `routes/api/browser-errors.ts`. Test: unit for the limits, e2e for the three sources.
4. **Docs.** `docs/operations.md`, skill row if a task changed.
5. **Ship.** Commit, push `main`, wait for CI, repository settings, check the live site.

Risks: the id is lost when React continues a stream outside the request's context; tried on a scratch copy.

## Changes during the build

- Built in a separate worktree, on top of `e42af9a`: another session changed the main checkout at the same time.
- `lib/report-error.ts` holds the sender, `lib/browser-errors.server.ts` the receiver.
- Our router patch shows a loader error without a throw, so `onCaughtError` never sees it. `router.tsx` watches the router's match store and reports each new error once, also one from a reload in the background. The method has no published type, so `router.tsx` declares it on `@tanstack/router-core`, now a dev dependency.
- `scripts/check-image.sh` pipes each file: curl on Windows sometimes fails to write to `/dev/null` (exit 23), though the server sent the whole file.
