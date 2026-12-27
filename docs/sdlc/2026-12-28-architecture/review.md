# Review

Base: `c32d933`. R1 snapshot: `c5d7708`. R2 package: `c5d7708` to `e881cb7`. Budget: three rounds, used: 2.

## R1, full

Must 0, should 1, minor 1. The verifier ran beside it on the same tree: all requirements PASS.

| #   | Finding                                                                                                                                                                                                                  | Fix                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Should. Without a provider only the first failed request had a line in the log, and later pages showed its reference. `instance.server.ts` loads after the server entry, and Node throws the same error object each time | both `src/env.server.ts` import `@workspace/auth/instance`, so the entry fails as before. A test in each app, seen failing first |
| 2   | Minor. The list in `docs/apps.md` of what names `/dashboard` left out `Dockerfile` and `tooling/check-image.sh`                                                                                                          | the sentence                                                                                                                     |

Seen by the verifier: a dashboard without `WEB_ORIGIN` and without a provider named `WEB_ORIGIN` first, no longer the provider. The fix of 1 restores the order.

## R2, scoped

Must 0, should 0, minor 0. Verdict: ship. The reviewer started both built apps without a provider: a line in the log for each of four requests.

## Proof

"Before" is a build of `c32d933`, "after" one of the final code, both kept outside the repo.

| Requirement | Result | Evidence                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | `new-project.spec.ts`. In a copy with a second field: `vp check` gives one error, TS2741 at `empty`; with the field added 25 passed, both promises on that field. Compared by object, exactly the two "taken back" tests fail                                                                                                                                                                                         |
| 2           | PASS   | `schemas.test.ts` of projects and users; `projects.spec.ts` and `users.spec.ts` in the browser suite                                                                                                                                                                                                                                                                                                                  |
| 3           | PASS   | `tooling/__tests__/messages.test.ts`: 10 passed, and each of seven faults turned it red. Compiled from an empty output. A changed text: `cache miss: 'packages/core/messages/en.json' modified` and the text in both outputs; both open development pages showed it without a reload. First script of this step alone: the same file in both apps. At the end: web 493007 to 492899 bytes, dashboard 545428 to 545253 |
| 4           | PASS   | `instance.server.test.ts`: 4 passed. Built apps without a provider: 500 on `/` and `/api/health`, still running, five requests give five log lines, before and after; 30 answers for each app are the same                                                                                                                                                                                                            |
| 5           | PASS   | `report-error.test.ts` for `/`, `/dashboard` and `/dashboard/`; the links of 108 pages are equal. `basepath` went: all browser tests pass without it, Start takes it from `base`                                                                                                                                                                                                                                      |
| 6           | PASS   | `pnpm check` exits 0; `git grep projects/format` finds nothing outside the records                                                                                                                                                                                                                                                                                                                                    |
| 7           | PASS   | a fault in `create-app-form.ts` and one in `failure-text.ts` each turn a test in core red; four pairs of swapped messages turn `form-messages.test.tsx` red in each app                                                                                                                                                                                                                                               |
| 8           | PASS   | `lint-markup.test.ts`, three new cases failed first                                                                                                                                                                                                                                                                                                                                                                   |
| 9           | PASS   | the verifier: `createBrowserErrorHandler()` gives TS2554                                                                                                                                                                                                                                                                                                                                                              |
| 10          | PASS   | read against the code; `docs-links.test.ts`; `git grep` for the old names finds none                                                                                                                                                                                                                                                                                                                                  |
| 11          | PASS   | `CI=1 playwright test --retries=0`: 286 passed. 108 pictures, both languages and themes: 107 are equal to the byte, one differs in 37 pixels at a rounded corner, as two runs of "before" do                                                                                                                                                                                                                          |

`pnpm check`, `pnpm knip` and `pnpm test` exit 0 on the final code.

NOT RUN: the browser tests with a real Keycloak and a real Redis, and the Docker images, because Docker must stay off here.
