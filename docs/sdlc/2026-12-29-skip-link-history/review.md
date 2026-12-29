# Review: the skip link leaves the history alone

Base `e4e779e`. Budget: R1 and up to two scoped rounds. Lane M.

R1 has not run yet: the agent that asked for this change starts it and records it here.

## Broken once

| Test                                                                                 | Taken out                          | Red                                                 |
| ------------------------------------------------------------------------------------ | ---------------------------------- | --------------------------------------------------- |
| `apps/web/e2e/dashboard.spec.ts`, "Back after the skip link leaves the page at once" | the click handler, not yet written | after Back the address was still `/dashboard/users` |

## Checks

`pnpm check && pnpm knip && pnpm test` exits 0 (82 s). `E2E_PORT=5173 playwright test dashboard.spec.ts -g "skip|marks the open"`: 3 passed in Chromium. The new test also passed in WebKit, with a throwaway configuration.

NOT RUN: the rest of the e2e suite (CI runs it), Firefox, a real screen reader, a page with `useBlocker`.
