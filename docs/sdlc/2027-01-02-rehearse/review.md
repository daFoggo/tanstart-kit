# Review: rehearse before push, and a faster CI

Status: waits for review

Base: `ad1e844`. Lane M. Built by a child agent of the main agent; not yet read by a reviewer that built nothing.

## Proof

| Requirement          | Status  | Evidence                                                                                                                                                                                                                                                                                                                                          |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. `pnpm rehearse`   | PASS    | One run on this machine, exit 0, 4 min 26 s with the first image build and an empty pnpm store: install 36, audit 1, check 10, knip 6, test 34, `access.spec.ts` three times 121 s. Its tree was recorded.                                                                                                                                        |
| 2. No app named      | PASS    | `pnpm test`, `rehearse.test.ts`: an app called `other` runs from its own folder; Keycloak and Redis files are listed as left to CI.                                                                                                                                                                                                               |
| 3. The push          | PASS    | `git push` to a new bare repository: refused by the hook before the rehearsal (exit 1, no ref there), accepted after it (exit 0, the ref at the tried commit).                                                                                                                                                                                    |
| 4. CI side by side   | PASS    | `pnpm test` (`ci-scope.test.ts`), `pnpm dlx node-actionlint` without findings, `pnpm test:e2e --list --shard=n/2`: 190 + 190 of 380 tests. CI itself has not run: nothing was pushed.                                                                                                                                                             |
| 5. Agents, sdlc.json | PASS    | The guides read; 9 destructive git commands match `denyBash` and 6 harmless ones do not (a script over the patterns, not through the hook); `sdlc.mjs doctor` says `ok` for this worktree.                                                                                                                                                        |
| Rules seen failing   | PASS    | Broken one at a time, each turned a test red: the tree match, the code test, the guide rule, the missing `origin/main`, the reason length, the unknown commit, the service files, `--repeat-each`, both stops of `readWorkflow`, the gate's `cancelled` and `needs`, the scope `if`, and under Git Bash a step that reads input and a shared log. |
| Verifier             | NOT RUN | Tooling, tests, CI and guides: nobody can use it from a page.                                                                                                                                                                                                                                                                                     |

## CI time

Last ten runs: a pull request took 7 to 9 min in one job; the browser step 188 to 257 s, Redis 19 to 78 s, compose 53 to 62 s, both images 50 to 67 s, the Playwright install 30 to 34 s. Expected now: 4.5 to 6 min, set by one browser shard (install, compose, its own build of the servers, half the tests). It is an estimate: the share of the build inside the browser step is not measured.

## Unit tests

The kit hashes no password, so there is no slow hash to make cheap. The slowest suites start real programs (git, jsdom, a Vite config) and prove less without them. Nothing changed: 23 to 28 s in CI, about 45 s here.

## Open

- A rehearsed tree does not say which e2e files ran with it.
- `git push --no-verify` passes the hook.
- `apps/keycloak-theme` test "ties an error that appears while filling in the form" failed once on this machine under load (4 s limit, app source not in scope) and passed on the next run.
