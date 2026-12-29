# Review: the skip link leaves the history alone

Base `e4e779e`. Budget: R1 and up to two scoped rounds. Lane M.

Status: closed. Snapshot: `75e44c7`.

R1, full, by a fresh reviewer: must=0 should=0 minor=0, verdict ship. It noted two limits and did not count them: Ctrl+click on the skip link now moves the focus in the same tab, and a press before React has started still adds the entry.

## Broken once

| Test                                                                                 | Taken out                          | Red                                                 |
| ------------------------------------------------------------------------------------ | ---------------------------------- | --------------------------------------------------- |
| `apps/web/e2e/dashboard.spec.ts`, "Back after the skip link leaves the page at once" | the click handler, not yet written | after Back the address was still `/dashboard/users` |

## Checks

`pnpm check && pnpm knip && pnpm test` exits 0 (82 s). `E2E_PORT=5173 playwright test dashboard.spec.ts -g "skip|marks the open"`: 3 passed in Chromium. The new test also passed in WebKit, with a throwaway configuration.

NOT RUN: the rest of the e2e suite (CI runs it), Firefox, a real screen reader, a page with `useBlocker`.
