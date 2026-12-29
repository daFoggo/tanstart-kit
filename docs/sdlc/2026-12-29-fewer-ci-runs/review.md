# Fewer runs of CI: review

Status: open. Base: `55fdeb0`.

## Findings

R1 pending.

## Proof

Run on `55fdeb0` with this change.

| Requirement | Result | Evidence                                                                                                                                                                                                  |
| ----------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | `node tooling/ci-scope.ts push 6f33404` for the merge `8e1f0fa` of the shop: "To test: nothing"                                                                                                           |
| 2, 3        | PASS   | `node tooling/ci-scope.ts` for the commit `65105df` of the shop, Markdown only: "guides"; for `8e1f0fa` as a pull request: "all"; as a push with a wrong token: "Could not tell what changed", then "all" |
| 4           | PASS   | `tooling/__tests__/docs-links.test.ts`: the new link opens and no sentence repeats                                                                                                                        |

## Broken once

| Test                                                                           | Broken                                                        | Red                                                                         |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `tooling/__tests__/ci-scope.test.ts`, "CI tests what is left"                  | `.md` read as `.md` anywhere in the name; `isTested` left out | "a file that only looks like a guide"; "what a pull request already tested" |
| `tooling/__tests__/ci-scope.test.ts`, "the slow steps of CI ask for the scope" | the `if` of `pnpm test:e2e` taken out                         | that test                                                                   |
