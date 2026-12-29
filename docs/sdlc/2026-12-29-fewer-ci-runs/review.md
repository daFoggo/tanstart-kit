# Fewer runs of CI: review

Status: closed. Base: `55fdeb0`.

## Findings

**R1, full**, one package for each of the two repositories. Counts: must=1 should=2 minor=1.

| #   | Finding                                                                                                                            | Fix                                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 1   | Must. Markdown alone on a red commit gave a green check, so a broken `main` could be released, also through a stacked pull request | "guides" only when the base commit has a green run |
| 2   | Should. Nothing tested the decision to skip everything                                                                             | the reader of GitHub is an argument now, ten cases |
| 3   | Should. The kit's job limit rose from 20 to 30 minutes without a reason; the shop's rule on work from the kit was not in the spec  | kit: 20 again; shop: requirement 6                 |
| 4   | Minor. The kit's guide gave the shop's run time                                                                                    | taken out                                          |

**R2, scoped**, the fixes and the new `tooling/check-push.ts`. Counts: must=1 should=0 minor=0. The four fixes hold.

| #   | Finding                                                                                                                                                     | Fix                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 5   | Must. After a rebase the range of new commits also held the commits of `main` and the old ones of the branch, so a used or foreign cause let a guess go out | commits of `origin/main` are left out, and a cause the last push already had does not count; tested on real repositories with a rebase |

**R3, scoped**, the fix of 5. Counts: must=0 should=0 minor=0. It also tried a merge of `main` in place of a rebase.

## Proof

Run on `55fdeb0` with this change.

| Requirement | Result | Evidence                                                                                                                                                                                                                      |
| ----------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | `node tooling/ci-scope.ts push 6f33404` for the merge `8e1f0fa` of the shop: "To test: nothing"                                                                                                                               |
| 2, 3        | PASS   | `node tooling/ci-scope.ts` for the push `309225e` of the kit, Markdown only on the green `8358acb`: "guides"; for `8e1f0fa` as a pull request: "all"; as a push with a wrong token: "Could not tell what changed", then "all" |
| 5           | PASS   | `node tooling/check-push.ts` with the push of 29/12 that went wrong in the shop, `9010c88` to `d8c281f`: refused, exit 1; on top of the green `0b77aee`: exit 0                                                               |
| 4           | PASS   | `tooling/__tests__/docs-links.test.ts`: the new link opens and no sentence repeats                                                                                                                                            |

## Broken once

| Test                                                                           | Broken                                                                                                             | Red                                                                                   |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `tooling/__tests__/ci-scope.test.ts`, "CI tests what is left"                  | the comparison of trees out; the green run of the pull request out; the green base out; `.md` anywhere in the name | "had other files"; "was not green"; "is red or still runs"; "only looks like a guide" |
| `tooling/__tests__/ci-scope.test.ts`, "the slow steps of CI ask for the scope" | the `if` of `pnpm test:e2e` out                                                                                    | that test                                                                             |
| `tooling/__tests__/check-push.test.ts`                                         | the commits of `origin/main` counted; the used causes counted                                                      | "another branch brought to main"; "does not count again after a rebase"               |
