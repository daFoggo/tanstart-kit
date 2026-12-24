# Review: forms, toasts, a server-side table and a Docker image

Base: `24472cec3c33c0de9241a4aa01ffc1c1bf28f3f5`. R1 snapshot: `e573bce4e2e8d27bbfff6934469333b2c993a0d6`.
Budget: one full review, up to two scoped follow-ups, and the verifier.

## R1 (full) and verifier

Reviewer: must 0, should 3, minor 3. Verifier: S13 and S15 failed; S1 to S12, S14 and T1 to T4 passed.

| Finding                                                                                                                                                                                    | Fix                                                  | Check that failed first                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | ----------------------------------------------------------- |
| Verifier S13: pages from the image link a stylesheet that is not there. Without `.gitignore` in the build context, Tailwind reads other files in the server build than in the client build | `.gitignore` is in the context                       | `check-image.sh` fetches every linked script and stylesheet |
| Should 1 and verifier S15: `docker run --env-file` with `.env.example` gives 500, because Docker keeps the quotes                                                                          | no quotes in `.env.example`, a line in the guide     | `check-image.sh` runs the image with that file              |
| Should 2: the title cannot be set in an image build                                                                                                                                        | `ARG VITE_APP_TITLE` and the command in the guide    | built with another title and found it in the server code    |
| Should 3: "Remove the examples" misses files                                                                                                                                               | a search step, the tests to repoint, and `pnpm knip` | none, it is a guide; the steps were not run                 |
| Minor 4: a search loses the focus                                                                                                                                                          | the input stays, and resets after the navigation     | e2e "a search from the keyboard keeps the focus"            |
| Minor 5: an early search drops the sort                                                                                                                                                    | a hidden `sort` field                                | e2e "a search before the page is ready keeps the sort"      |
| Minor 6: number limits speak of characters                                                                                                                                                 | only text gets those messages                        | `form.test.ts`                                              |

No finding was rejected.

Known limit: a click made while an error page hydrates is lost, because React replaces the page at that moment. See the plan.

## R2 (scoped) and verifier

Reviewer: all seven closed, two new Minors, verdict "ship". Verifier: S13 and S15 pass.

- Minor 9, fixed: `check-image.sh` stopped without a reason when a page links no file. It now says so.
- Verifier note, fixed: the skill runs `check-image.sh` through `bash`, because the file is not executable in git.
- Verifier note, fixed: the test that lists the installed TanStack skills failed once while Docker used the machine, probably at its 5 s limit. It starts a process, so its limit is now 30 s.
- Ruling: Minor 8, text typed but not searched stays in the box after Back — clearing it needs a React effect, which this repo bans, and the list itself is right — cost if wrong: a box that does not match the list until the next search.

## Commands on the final tree

`pnpm check`, `pnpm knip`, `pnpm test` and `check-image.sh` pass. `E2E_KEYCLOAK=1 pnpm test:e2e`: 85 passed before the last pass, which changed no app code.
Not run: the new CI step on GitHub, Vercel, a real screen reader, and the steps of "Remove the examples".
