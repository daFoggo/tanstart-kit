# Review

Base: `d371bf5`. R1 snapshot: `4626025`. No shipped code changes: only tests, lint settings, guides, tools and settings of the agents.

## R1, full

Claude Opus 5.6. Must 1, should 0, minor 5. All fixed in one pass.

| #   | Finding                                                                                                     | Fix                                                 |
| --- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | Must. The new helper `openAs` waits for a button that a phone does not show, so the phone test always fails | it waits for the menu button, which every width has |
| 2   | The lockfile rule refuses `CI=1 pnpm install` and `corepack pnpm install`                                   | both are allowed and tested                         |
| 3   | The README says "once per clone" beside commands for the whole machine                                      | "once per machine"                                  |
| 4   | The check of names in guides leaves out the config files                                                    | they are read; a test names one                     |
| 5   | A test keeps its own list of languages                                                                      | it reads the settings                               |
| 6   | The table "When lint stops you" lacks the two rules against raw HTML                                        | two rows                                            |

Ruling: `sed … pnpm-lock.yaml; pnpm install` in one command is not reported — a pattern that refused it would also refuse `pnpm install && git diff pnpm-lock.yaml` — cost if wrong: a hand edit that the install after it mostly rewrites.

Found after R1 by running, not by the review:

- `openAs` failed 2 of 285 tests: for a moment the page holds two menu buttons. It waits for exactly one now.
- The `shadcn` skill did not load with `pnpm dlx` either: at the root of the workspace the command answers with an error. It names `packages/ui` now, and a test holds that.

## R2, scoped

Claude Opus 5.6, on the fixes since the R1 snapshot. All six closed. Must 0, should 0, minor 0. Verdict: ship. It also saw `__tests__` written as bold in the ledger: corrected.

After its package only the command of the `shadcn` skill, its test, and records changed; the test was seen failing with the old command. Review rounds used: 2 of 3.

## Proof

| Requirement   | Result | Evidence                                                                                                                              |
| ------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1             | PASS   | a test that fails once: `CI=1 playwright test` says "1 flaky" and exits 1                                                             |
| 2             | PASS   | `tooling/__tests__/server-functions.test.ts`, red when a guard was removed                                                            |
| 3             | PASS   | `lint-markup.test.ts` and `risky-paths.test.ts` with a third app, red with the narrower patterns                                      |
| 4             | PASS   | after a build of both apps, `pnpm graph impact packages/ui/src/components/button.tsx`: 68 files, none from `.output` or `.vercel`     |
| 5             | PASS   | `skills.test.ts`, red with the old commands; a new session loaded the skill and read `src/styles/globals.css` from it                 |
| 6             | PASS   | the plugin's guard: `pnpm add`, `remove`, `update`, `install`, `dedupe` allowed, `sed` and Edit refused; `risky-paths.test.ts`        |
| 7             | PASS   | `require-sdlc.test.ts`; `agy plugin install` itself was run on this machine on 2026-12-27                                             |
| 8             | PASS   | read against the code; `docs-links.test.ts`; detail page tried in a copy: `/tasks/7` 200, `/tasks/8`, `a.b` and `..%2Fusers%2Fme` 404 |
| 9             | PASS   | `url-patterns.test.ts`, red with a language after `en`                                                                                |
| 10            | PASS   | `playwright test --repeat-each=10 --retries=0`: 2850 passed                                                                           |
| 11            | PASS   | `lessons.test.ts`; `repeatedLessons` of the plugin names `claim-not-tried` and `owner-need-missed`                                    |
| 12            | PASS   | two worktrees at the same time with `E2E_PORT` 4173 and 5273: 285 passed each                                                         |
| With Keycloak | PASS   | `E2E_KEYCLOAK=1`: 298 passed                                                                                                          |
| With Redis    | PASS   | `E2E_REDIS=1`: 6 passed                                                                                                               |
