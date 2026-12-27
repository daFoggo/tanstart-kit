# How the workers worked

What each worker said about its own work, and what the log and the diff show.

## Task 2, reviewer (Claude Opus 5.6, high)

- **Did:** rendered the components in a throwaway page with the real CSS, measured contrast from pixels, ran the lint rule through `RuleTester`.
- **Read in full:** `better-ui`, the spec, the plan. **Only in part:** `better-accessibility`, `better-colors`, `better-motion`, shadcn's styling rules. **Not:** `better-typography`, `better-layout`.
- **Not checked:** other browsers, 200% zoom, a real screen reader. The audits have to load every skill in full.

## Task 1, shared packages (Gemini Helium, high)

- **Loaded:** `tanstart-base`, the rule card, `docs/standards.md`, `docs/project-structure.md`, `docs/auth.md`, the three specs and the plan; `redis-connections` because `sdlc.json` names it. No TanStack skill, because it moved code and used no new API.
- **Test first:** four test files in `packages/core` failed with a missing module and two tests of web's Vite configuration failed, before the code was written. The moved code kept its moved tests.
- **Checks:** `check`, `knip` and unit tests pass. e2e: 181 of 182 on the first full run; `new-project.spec.ts:86` failed once and passed on the next run. The worker calls it a race and says that it did not prove it.
- **Not run:** e2e with Redis or Keycloak, `pnpm dev` with both apps, a build without the dashboard.
- **Process:** it installed the plugin as the README says, wrote no `review.md` of its own and did not pass the commit hook. The work is staged.

## Errors, log and guides (Gemini Neon, high)

- **Loaded:** all guides, `tanstart-base`, `verify-web`, the Intent skill for server routes. Not: `sdlc` as a skill; it followed the brief.
- **Test first:** 4 of 6 handler tests, 2 log tests and 5 link tests failed before the fix. For the new e2e file it broke four source files on purpose and saw 10 of 10 fail, then restored them.
- **Checks:** check, knip, unit tests, its own e2e file.
- **Not run:** the other e2e files, Redis, Keycloak, Docker, a live 502 through web.
- **Decided alone:** the malformed address is tested on the dashboard's own port, because web refuses it before it forwards.

## Session across servers with Redis (Gemini Neon, high)

- **Did:** reproduced a flaky test with 24 busy threads: a test that timed out kept running into the next one. After the fix 20 of 20 runs passed.
- **Not run:** e2e.

## Shell reviewer (Claude Opus 5.6, high)

- **Did:** 20 findings on snapshot `7f5c9fd`, with the browser.

## Account and Users (coordinator)

- **Loaded:** `sdlc`, `ponytail`, `tanstart-base`, the Intent skills for server functions and search params, the `better-*` skills.
- **Test first:** `describeAccount` failed before the code. `users.spec.ts` was written before the page but **not run before it**, so nobody saw it fail.
- **Seen by hand:** Users, Account and Overview at 1280 px, light, English; Users at 390 px in Vietnamese. That showed two value columns that did not line up; fixed.

## Slice reviewer of tasks 6 and 7 (Claude Opus 5.6, high)

- **Loaded:** `tanstart-base`, `codebase-design`, `vercel-composition-patterns`, `ponytail-review`, `better-writing`.
- **Did:** read the package and the connected code, and used the dev server in English.
- **Not run:** tests, a production build, Vietnamese.

## Refresh without Redis, and the edges (coordinator)

- **Test first:** `web-refresh.server.test.ts` and the environment tests failed before the code. `shared-session.spec.ts` runs ten parallel rounds.
- **Fixes of the slice review:** ten tests failed as intended before the fixes.
- **Not run:** e2e with Redis and with Keycloak, and the Docker images, because Docker is off.

## Slice reviewer of tasks 3 and 8 (Claude Opus 5.6, high)

- **Loaded:** `REVIEW.md`, the rule card, `tanstart-base`, `docs/standards.md`, the spec, the plan, the records. In part: `docs/{data,auth,apps,operations}.md`. No Intent skill.
- **Did:** two short Node processes proved finding 1; findings 2 to 5 come from reading, and the coordinator reproduced 1 to 3.
- **Not run:** tests, builds, a browser. The coordinator asked for that, because another run used the machine.

## Audit round 1 (four Claude Opus 5.6, high)

- **Look:** all `better-*` skills, `web-design-guidelines`, `frontend-design`. Judged printed pages, because the browser stopped drawing for lack of memory.
- **Counter-argument:** `better-interface`, `better-layout`, `better-writing`, `codebase-design`, `grilling`, `vercel-composition-patterns`.
- **Break and access:** `better-accessibility`, `better-layout`, `better-motion`, `web-design-guidelines`, `break`, and `state-machine` in part. Most screenshots failed.
- **Features and flows:** `tanstart-base`, `verify-web`, three Intent skills, 13 accounts.
- **Fixes (coordinator):** browser tests first; 21 failed on the old code as intended. The unit tests for the page count, the initial, the focus rings and the shared texts were written together with their fix, so nobody saw them fail.

## Audit round 2 (five Claude Opus 5.6, high)

- **Look:** all `better-*` skills with their references, `web-design-guidelines`, `frontend-design`. Not seen: real forced colors, reduced motion, browser zoom, a production build.
- **Counter-argument:** `better-interface`, `better-writing`, `codebase-design`, `grilling`; `better-layout` and `vercel-composition-patterns` in part. Not seen: forced colors, zoom, 320 px, the keyboard, two tabs, a production build.
- **Rules and radii (asked for by the owner):** measured every corner in the running app against the corner around it.
- **Break and access, features and flows:** each found one must that no test covered.
- **Fixes (coordinator):** browser tests first; 20 failed on the old code as intended. The unit test for `isUnanswered` came after its code, so nobody saw it fail.
- **A wrong statement of the coordinator:** it told the owner that the toggle's radius was wrong, before measuring. It is not (`audit-2.md`, ruling 2).

## Audit round 3, codebase round 1, R1 and the verifier (Claude Opus 5.6, high)

- **Look and corners:** `better-interface` with its seven skills, `web-design-guidelines`, `shadcn` in part. Not seen: 200% zoom, Safari, Firefox, a production build.
- **Flows and access:** `better-accessibility`, `better-writing`, `break`, `state-machine`, `verify-web`. It used two windows side by side, which rounds 1 and 2 did not, and found the must.
- **Codebase:** `tanstart-base`, the three Redis skills, `codebase-design` in part. Not looked at: `apps/keycloak-theme`, `packages/ui`, `tooling/`, the client bundle.
- **R1:** read the diff and tried the lint rules on a file that breaks them. The verifier found the same fault on its own.
- **Fixes (coordinator):** browser tests first, seen to fail; one of them looked for the wrong element, see `audit-3.md`. The unit tests of the 409 answer were written after their code.
- **A wrong statement of the coordinator:** it told the owner that lint refuses raw HTML in the apps. It did not (R1 no. 1).
