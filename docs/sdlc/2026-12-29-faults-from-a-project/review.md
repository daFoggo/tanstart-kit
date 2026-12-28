# Review: faults of the kit that its first project found

Base `e956b43`. Budget: R1 and up to two scoped rounds. Lane M with a saved spec, because `apps/web/vite.config.ts` is a risky path.

## R1, full, snapshot `9772bf1`

No Must, no Should, one Minor.

1. Minor: `tooling/__tests__/start-a-project.test.ts` had no time limit of its own and failed at 5 seconds when it was run alone. **Fixed**: 60 seconds, as in `check-sdlc.test.ts`.

## R2, scoped, snapshot `a51bd16`

The Minor is closed. No Must, no Should, no Minor.

## Broken once

| Test                                                                                              | Taken out                                                                                                                                                 | Red                                                         |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `apps/web/e2e/layout.spec.ts`, "a wide table scrolls beside the menu and does not widen the page" | `min-w-0` on `SidebarInset`                                                                                                                               | the page is 1024 px wide in a window of 768 px              |
| `apps/web/e2e/compression.spec.ts`, "web sends its own scripts and styles compressed"             | `compressPublicAssets` of web                                                                                                                             | no `Content-Encoding` on the stylesheet                     |
| `apps/web/e2e/compression.spec.ts`, "the files of the dashboard leave web unpacked"               | nothing: it writes down what the proxy of Nitro does, and was never red                                                                                   | not seen red                                                |
| `packages/ui/src/__tests__/tokens.test.ts`, "red text reads on its own tint"                      | the new tints of `badge.tsx` and `bubble.tsx`                                                                                                             | light: 8 pairs in both files; dark: the bubble on a popover |
| `tooling/__tests__/start-a-project.test.ts`                                                       | in the guide, one at a time: the part that leaves the old records behind, the lane of the commit, the right name of the branch, and the lessons that stay | each time, at the line for that case                        |
| `tooling/__tests__/docs-links.test.ts`, the rows for `docs/sdlc/debt.md`                          | a line with a missing path and a missing link added to the debt list                                                                                      | "has no broken links" and "has no broken code paths"        |

## Proof

Made on snapshot `9772bf1`. After it only a time limit in one test and these records changed.

| Requirement | Result | Evidence                                                                                                                                                                                                           |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1           | PASS   | the production build, `/dashboard/users` with a table of 1200 px: the page is as wide as the window at 375, 600, 768, 1024 and 1280 px and the frame scrolls; without `min-w-0` 816 px at 768 px; `layout.spec.ts` |
| 2           | PASS   | `curl` through web: its stylesheet 27205 bytes as `br`, 34845 as `gzip`, 241031 plain, the same bytes after unpacking; `/dashboard/assets/*` without `Content-Encoding`; `compression.spec.ts`                     |
| 3           | PASS   | `FormApi` of the installed package, run with `node`: `onSubmit` ran after a failure without a field and not after one that names a field                                                                           |
| 4           | PASS   | the commands of the guide in a scratch repository with files of its own; `check-sdlc.ts range HEAD~1` exits 0; a later page without a lane is refused                                                              |
| 5           | PASS   | `vp test run tokens`: 57 passed. The lowest value is 4.52:1, light, on a frame; Chromium rounds the painted color, which gives 4.48 to 4.50 there                                                                  |
| 6           | PASS   | `vp test run docs-links` on the debt list; one missing path in a copy turns it red                                                                                                                                 |

`pnpm check` (4 s), `pnpm knip` (5 s), `pnpm test` (84 s) and `E2E_PORT=5573 pnpm test:e2e` (88 s, 304 passed) exit 0. A build of web with `NITRO_PRESET=vercel` keeps its two routes to the dashboard.

NOT RUN: the e2e tests with Keycloak and with Redis, the Docker images, a real proxy in front, a deployment on Vercel. CI runs the first three.
