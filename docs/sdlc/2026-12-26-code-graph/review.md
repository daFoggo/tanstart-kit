# Review

Lane M. Budget: one full round and up to two scoped ones.

- Base: b4f769eacc3d77fb05578d398f298a3baa9a71e3
- R1 snapshot: fa8cb1fb306ce508bbcee9c921fa0c128f3564bc

## R1, full: must=0 should=1 minor=2

1. Should: `chain` had no test, though the spec said so, and could break unseen on an upgrade. Fixed: `chain` is removed; no measurement supported it.
2. Minor: "every import is counted" was false for route files, which `routeTree.gen.ts` imports, and for `typeof import()`. Fixed: the output, its test, the guide and `CLAUDE.md` name the exceptions.
3. Minor: `chain` showed one of several functions with the same name without saying so. Fixed by 1.

## R2, scoped: must=0 should=0 minor=0

Snapshot: 1ce154a13bc1c50ed54e3d594b68f9be51248a69. All three findings are closed. Verdict: ship. Rounds used: 2 of 3.

## Proof

| Requirement                      | Result  | Evidence                                                                                                     |
| -------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| 1. `impact` lists the dependents | PASS    | tests; same importers as TypeScript for 182 files, 217 pairs                                                 |
| 3. The graph follows the code    | PASS    | tests; R1 deleted and restored a file                                                                        |
| 4. Fixed version, clear message  | PASS    | version set in `tooling/graph.ts`; without uv it exits 1 and says how to install it                          |
| 5. Nothing runs on its own       | PASS    | no hook, no CI step; `pnpm check`, `pnpm knip` and `pnpm test` never call it                                 |
| 6. Agents use it                 | PASS    | 9 of 9 runs in the last round, see the spec                                                                  |
| Linux                            | PASS    | fresh `node:22-bookworm` container: 11 s cold, 0.07 s warm, same output as Windows; clear message without uv |
| Windows, first run               | PASS    | fresh clone, empty caches, the PATH that a new terminal gets: 16.5 s, then 0.2 s                             |
| macOS                            | NOT RUN | no Mac available                                                                                             |

`pnpm check`, `pnpm knip` and `pnpm test` exit 0. `pnpm test:e2e` was not run: no route, server function or router changed.
