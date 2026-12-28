# Review: start a project from the kit

Base `600a377`. Budget: R1 and one scoped round. Lane M, because the commit check gets new logic.

## R1, full, snapshot `ca3f5351b2cb`

1. Must: the steps for a later fix lead to a commit that CI refuses, when the kit's commit only edits an old record (`c32d933`) or cites one (`edbe42b`). **Fixed** in `docs/start-a-project.md`: check the range after each pick, and give such a commit a short record of the project.
2. Should: no test showed that the first commit's own records and specs are still judged. **Fixed**: "is still judged for the records and specs it adds".

## R2, scoped, snapshot `af3fdf4`

Both are closed. One new Should: after an amend nothing said to run the range check again, and the hook does not see missing rows in an amend. **Fixed** in the guide. This last pass changed one sentence of the guide and no code, so it got no third round.

## Broken once

| Test                                                                                              | Taken out                                                                                          | Red                                            |
| ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `tooling/__tests__/check-sdlc.test.ts`, "owes nothing for its pages and tests, the next one does" | the exemption for pages; the one for tests; then the condition that the check was not there before | each time this test, at the line for that case |
| `tooling/__tests__/check-sdlc.test.ts`, "is still judged for the records and specs it adds"       | `recordProblems`, then `specProblems`, for the commit that brings the kit in                       | each time this test                            |
| `tooling/__tests__/docs-links.test.ts`, "links to the records of the kit by URL"                  | the four guides as they were                                                                       | 4, one for each guide                          |
| `packages/auth/src/__tests__/shared-sessions.server.test.ts`, no new test                         | the name stored in clear beside the sealed session                                                 | "the store holds nothing readable"             |

## Proof

The first project was made on tree `831483b02b9c`; the picks and the checks of the kit ran on snapshot `af3fdf4`. After it only one sentence of the guide and records changed.

| Requirement | Result | Evidence                                                                                                                                                                                                                                                                                                                                           |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | scratch repository with files of its own: `git commit` through the hooks took 676 files with `Sdlc-Lane: S` and refused them without; `check-sdlc.ts range` exits 0 from the commit before and for a first push. The old check refuses the same commit for 8 pages. A page of the project's own in the next commit is refused                      |
| 2           | PASS   | in that repository `pnpm check`, `pnpm knip` and `pnpm test` exit 0; the 25 link checks for the kit alone are skipped there                                                                                                                                                                                                                        |
| 3           | PASS   | the commands ran as written, with a local clone for the address of the kit. A real folder in `.claude/skills` gave "is beyond a symbolic link" from `git stash create`, and not after its removal was committed. `git cherry-pick`: four commits from `39bda13` on passed as they are; `c32d933` and `edbe42b` passed with a record of the project |
| 4           | PASS   | `pnpm dlx skills add supabase/agent-skills --skill supabase-postgres-best-practices --agent codex --yes` changed only the skill and `skills-lock.json`; `commit` and `computedHash` equal those of the first project; `docs-links.test.ts` accepts the link                                                                                        |
| 5           | PASS   | `vp test run shared-sessions`: 26 passed; 1 failed with the name in clear                                                                                                                                                                                                                                                                          |

`pnpm check` (6 s), `pnpm knip` (5 s) and `pnpm test` (77 s) exit 0.

NOT RUN: `pnpm test:e2e`, because no route, server function or router changed; the guide on macOS or Linux; the fetch from GitHub.
