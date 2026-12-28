# Review: Keycloak's pages appear at once

Base: `7caa0bd`. Budget: R1 with the verifier, at most two scoped reviews; one was used.

## R1, full, with the verifier

Snapshot: `3975c0f5bbb7f91c02b1d7be33cd67d545a49789`. Counts: must=0 should=0 minor=2. Verdict: ship. Both fixed:

1. The test "shows without a wait" ran in English only. It runs in both languages now, 76 cases.
2. The example script could not be run by anyone else. `proof/measure.txt` says how to build what it needs and takes the paths as arguments.

The verifier passed all six requirements. It saw that the rule card `features.md` does not load for files of the theme. Ruling: stays so — the card is about features and routes, and lint refuses the old way in the theme (`tooling/lint-boundaries.ts`); `.claude/sdlc.json` loads `tanstart-base` there, which names the guide — cost if wrong: one more red lint message.

It also saw that Keycloak's own account console answers 401 for `lan`. That console is not ours and not part of this change; not looked into.

## Broken once

| Test                                                     | Taken out                                                                          | Red                                  |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------ |
| `apps/keycloak-theme/src/login/__tests__/pages.test.tsx` | the page is held behind `lazy` and `Suspense` again                                | 76 of 76                             |
| the same                                                 | the row of one page in `REPLACED`                                                  | 1                                    |
| `apps/web/e2e/keycloak-pages.spec.ts`                    | the cache options of `start-dev`: the header is `no-cache`, which the test refuses | by the header, not by a run          |
| `tooling/lint-boundaries.ts`, no test file               | an import of `lazy`, `Suspense` and `DefaultPage` in web and in the theme          | refused, and `useEffect` beside them |

## Proof

On snapshot `3975c0f5bbb7f91c02b1d7be33cd67d545a49789`; after it only the two fixes above and records changed.

| Requirement | Result | Evidence                                                                                                                                                                                                                                                                           |
| ----------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | `proof/measure.txt`, 38 pages in both languages, run by the verifier: median 647 ms before, 55 after; slowest 947 and 65. `pages.test.tsx`, "shows without a wait". On the real Keycloak, medians of 6: forgotten password 512 to 80 ms, sign-in 440 to 76, registration 820 to 88 |
| 2           | PASS   | the verifier added `pages/terms.tsx` and nothing else: the built page showed it, and `pages.test.tsx` asked for its row                                                                                                                                                            |
| 3           | PASS   | `vp check` red on each import in both apps, seen by the coordinator, R1 and the verifier                                                                                                                                                                                           |
| 4           | PASS   | `keycloak-pages.spec.ts`, "the browser keeps the files of the theme"; `curl -I`: `max-age=2592000`; 0 kB for each further page                                                                                                                                                     |
| 5           | PASS   | `E2E_KEYCLOAK=1 playwright test`: 321 of 321 with a Keycloak built from this change; the verifier registered, reset a password by mail, signed out and blocked the Vietnamese file                                                                                                 |
| 6           | PASS   | `docs-links.test.ts`; the verifier added its page by following `docs/auth.md`                                                                                                                                                                                                      |

`pnpm check`, `pnpm knip` and `pnpm test` exit 0 on the final tree.

NOT RUN: Firefox, Safari, a real phone, a Keycloak started with `kc.sh start`. That `start` has the caches on comes from the source of Keycloak 26.8.4.
