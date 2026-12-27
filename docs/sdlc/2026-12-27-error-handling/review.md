# Review: error handling, part A

Base: `4662a01`. Budget: R1 and up to two scoped rounds. Used: R1 and R2 (scoped). Closed.
Snapshot R1: `7a2169936b44866e306a74b9bdd378706077b670`.

## Proof

The verifier ran a production build and a build with failure switches, with `curl` and headless Chromium, before the fixes of R1.

| Req. | Result  | Evidence                                                                                                                                                             |
| ---- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | PASS    | `curl -H 'Accept: text/html' /%`: 400 and a page with its own policy; [Vietnamese, dark](proof/static-badurl-vi-darkcookie.png), [320 px](proof/static-root-320.png) |
| 2    | PASS    | `curl /%` without `Accept: text/html`: 400 JSON; `/missing.js` keeps 404                                                                                             |
| 3    | PASS    | a page that crashes while the server renders it answers 500                                                                                                          |
| 4    | PASS    | a page for each of 403, 404, 500, 503 and offline; [500](proof/page-down.png), [offline](proof/offline-vi.png)                                                       |
| 5    | PASS    | after a navigation and a failed retry the focus is on the `h1`; the tab has the title of the error                                                                   |
| 6    | PASS    | the references on the pages match a `requestId` in the server log                                                                                                    |
| 7    | NOT RUN | part B, not built here                                                                                                                                               |
| 8    | PASS    | offline: nothing was sent, the text stayed, no second POST after reconnecting                                                                                        |
| 9    | PASS    | a faked 502, a wifi page and a 403: the body is neither in the page nor in the log                                                                                   |
| 10   | PASS    | 403, 503, 500 and a lost connection each have their text; [lost](proof/form-lost-vi.png)                                                                             |
| 11   | PASS    | a session that ended during a write returns to `/projects?page=2` after sign-in                                                                                      |
| 12   | PASS    | no page or answer held the text of the four planted errors                                                                                                           |
| 13   | NOT RUN | part B, not built here                                                                                                                                               |
| 14   | PASS    | the guides have the table, `pnpm test` passed                                                                                                                        |

Seen outside the requirements:

- Without JavaScript, a page that crashes while the server renders it shows [no error text](proof/render-js-false.png). The status is 500. Open.
- The heading of the static page has the size of the text. Open.

## R1

Verdict: fix 1 and 2. Counts: must=0 should=2 minor=1.

| Finding                                                                                                      | Result                                                                                      |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Should 1: an error object that returns in a later request got a reference that no log line has (`server.ts`) | Fixed: the page takes the id of the logged error. The test in `server.test.ts` failed first |
| Should 2: a raw `div` in `default-error.tsx` and `default-not-found.tsx`, against the plan                   | Fixed: `PageActions` in `packages/ui`                                                       |
| Minor 3: unused parts in `page.tsx`                                                                          | Fixed: removed                                                                              |

## R2, scoped

Package: since the snapshot of R1. Verdict: ship. Counts: must=0 should=0 minor=0. All three findings are addressed. The reviewer ran 23 unit tests, `pnpm check` and `pnpm knip`.

## Checks on the final tree

| Command         | Result                       |
| --------------- | ---------------------------- |
| `pnpm fix`      | passed                       |
| `pnpm knip`     | passed                       |
| `pnpm test`     | passed, 162 tests in the web |
| `pnpm test:e2e` | 161 passed, 50 s             |

The proof images are from before the fixes of R1.
