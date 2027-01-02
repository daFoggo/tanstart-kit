# Review: rehearse before push, and a faster CI

Status: closed after R2

Base: `ad1e844`. Lane M. Built by a child agent of the main agent. R1 by `sdlc:reviewer`, which built nothing.

Snapshot R1: 5794cad

Counts: must=1 should=2 minor=5

## R1, all fixed

- Must 1: the job `checks` checked out one commit, and `start-a-project.test.ts` pushes HEAD. Now `fetch-depth: 0`; `ci-scope.test.ts` holds it.
- Should 2: Git quotes a path that is not ASCII, so such a guide counted as code. `check-push.ts` and `ci-scope.ts` share `changedFiles`, with `-z`; `rehearse.ts` lists the e2e files the same way.
- Should 3: the owner's words for `delegated` are in `spec.md`; `CLAUDE.md` says what a merge to `main` needs; `docs/start-a-project.md` has a new project empty the list.
- Minor 4: `process.svg`, its description and the line in `lessons.md` are true again.
- Minor 5: a push of a commit that `origin/main` already has passes the hook.
- Minor 6: a changed `redis.spec.ts` is listed as left to CI, because Playwright is asked once for each set of files.
- Minor 7: the container gets 4 processors, or fewer when Docker has fewer.
- Minor 8: `denyBash` refuses the four commands named; `git-rules.test.ts` holds the patterns. `git push origin '+main'`, in quotes, passes: the hook blanks quoted text.
- Also: the Redis leg runs `pnpm --filter web test:e2e`.

## Merged

`origin/main` at `7494a86` (pull request 37). It removed the test whose measuring this change had made wait (`access.spec.ts`), so that edit is gone.

## Proof

| Requirement          | Status  | Evidence                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. `pnpm rehearse`   | PASS    | `pnpm rehearse landing` on the merge commit `d897e21`: exit 0, 2 min 36 s (install 19, check 7, knip 5, test 34, `landing.spec.ts` three times 68 s). Before the merge, with the first image build: 4 min 26 s.                                                                                                 |
| 2. No app named      | PASS    | `pnpm test`, `rehearse.test.ts`. With real Playwright, a changed `redis.spec.ts` is listed only when asked with `E2E_REDIS`.                                                                                                                                                                                    |
| 3. The push          | PASS    | `git push` to a bare repository before the merge: refused before the rehearsal (exit 1), accepted after it (exit 0). `check-push.test.ts` runs the hook for a branch that moves to `origin/main`.                                                                                                               |
| 4. CI                | PASS    | Each job's commands in a Linux clone of its depth: `scope` and `checks` full, `images` and `e2e` one commit (`--list` only for the browsers; both images built on Windows from such a clone and `check-image.sh` passed). `start-a-project.test.ts` fails in the shallow one with `shallow update not allowed`. |
| 5. Agents, sdlc.json | PASS    | 9 commands through `guard` of the plugin 0.15.1 in Bash and PowerShell, 18 answers as meant.                                                                                                                                                                                                                    |
| Verifier             | NOT RUN | Tooling, tests, CI and guides: nobody can use it from a page.                                                                                                                                                                                                                                                   |

CI itself has not run: nothing was pushed. `docker compose up`, the Playwright install and the whole browser suite were not run here.

## CI time

Last ten runs before this change: a pull request took 7 to 9 min in one job. Expected: 4.5 to 6 min, set by one browser shard. An estimate.

## Open

- A rehearsed tree does not say which e2e files ran with it.
- `git push --no-verify` passes the hook.
- The theme test "ties an error that appears while filling in the form" failed twice under load, because 4 s were too short for a lazy import. It waits up to 20 s now.

## R2, scoped

Snapshot: 31715c7. `sdlc:reviewer`: `must=0 should=0 minor=2`, both fixed: the `<desc>` of `process.svg` still told the old rule, and the example in `docs/testing.md` named a spec that is gone.
