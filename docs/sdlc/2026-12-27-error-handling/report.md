# Report: Part A

Worktree: `C:\Users\Foggo\orca\workspaces\tanstart-kit\error-handling`, branch `daFoggo/error-handling`, on `4662a01`. Nothing is committed. One deletion is staged: `api-error.test.ts`, whose test moved into `middleware.test.ts`.

## What changed

- A static page answers page requests that fail outside the router (`lib/error-page.ts`, `error-handler.ts`, `server.ts`).
- One serialization adapter keeps the text of unknown errors on the server and sends a reference instead (`lib/middleware.ts`).
- Server functions have their own browser `fetch`, which spots foreign answers and lost connections (`lib/server-fn-fetch.ts`).
- `DefaultError`, `DefaultNotFound` and the new `FormError` choose the text, in both languages.
- A session that ends during a write returns to the page of the form (`lib/session.ts`).
- `packages/ui` has `page.tsx`, a copy from the UI work (that worker has changed theirs since, and theirs wins at the merge), and `document-title.tsx`.
- The guides, the feature map and `plan.md` are up to date.

## Proof

| Req. | Test                                                                                                                    | Result |
| ---- | ----------------------------------------------------------------------------------------------------------------------- | ------ |
| 1    | `static-error.spec.ts`: `/%`, middleware, root, shell, broken configuration, theme, no JavaScript; `error-page.test.ts` | PASS   |
| 2    | `static-error.spec.ts`: requests that do not accept HTML                                                                | PASS   |
| 3    | `errors.spec.ts`: a page that crashes on the server answers 500                                                         | PASS   |
| 4    | `errors.spec.ts`, `connection.spec.ts`, both languages                                                                  | PASS   |
| 5    | `errors.spec.ts`, `connection.spec.ts`: focus and title                                                                 | PASS   |
| 6    | `errors.spec.ts`, `leaks.spec.ts`, `static-error.spec.ts`: page against server log                                      | PASS   |
| 8    | `connection.spec.ts`: click and form while offline, nothing sent later                                                  | PASS   |
| 9    | `server-fn-fetch.test.ts`, `report-error.test.ts`, `connection.spec.ts`, `log.spec.ts`                                  | PASS   |
| 10   | `form-error.test.ts`, `new-project.spec.ts`                                                                             | PASS   |
| 11   | `session.test.ts`, `new-project.spec.ts`                                                                                | PASS   |
| 12   | `middleware.test.ts`, `leaks.spec.ts` (all 5 failed before the fix)                                                     | PASS   |
| 14   | link test in `tooling`; the review is still to come                                                                     | PASS   |

Browser JavaScript, gzip, all files: 201,024 to 202,575 bytes, so 1,551 more.

## Commands

| Command                        | Result                                      |
| ------------------------------ | ------------------------------------------- |
| `pnpm check`                   | exit 0                                      |
| `pnpm knip`                    | exit 0                                      |
| `pnpm test`                    | exit 0; web 161, the other suites 93 and 56 |
| `pnpm test:e2e`                | exit 0; 161 passed, 57 s                    |
| `E2E_REDIS=1 pnpm test:e2e`    | exit 0; 3 passed, 70 s                      |
| `E2E_KEYCLOAK=1 pnpm test:e2e` | exit 0; 163 passed, 57 s                    |

The code and tests did not change between these runs, only this report. Docker Desktop had restarted in between; the coordinator allowed starting the Redis and Keycloak containers, and they still run.

## Departures from the spec

1. One adapter covers all four leaks, also request middleware. `errorMiddleware` stays as it was and there is no outer middleware.
2. The header that marks our answers is set in `securityMiddleware`, not `server.ts`. A failure before it counts as foreign.
3. "Try again" on the static page has an empty `href`, so the page holds no text from the request.
4. A JSON answer is read to its end, so one that breaks off counts as a lost connection. An answer that is streamed as JSON would lose its streaming.
5. Sign-in, sign-out and the theme have their own text for "no answer": nothing there could be saved twice.
6. Requirement 3 is proved by e2e through the real server. The switches that throw are in a second build, never in the app.
7. Owner's rule on raw HTML: the error pages use `Page`, `PageTitle` and `PageDescription`, and `FormError` uses `FieldError`. So the look does change: an error page has the column, the large title and the grey text of the UI work, and a failed write is small and red. The static page keeps the plain look of before. `PageTitle` hides the focus ring of the heading.

## Existing tests whose expectation changed

- `preferences.spec.ts`, `log.spec.ts`, `new-project.spec.ts`, `forms.spec.ts`: an aborted request is now a lost connection, with the new texts and the name `ConnectionError` (requirements 4, 9 and 10).
- Two new tests were unstable in full runs and are fixed. One clicked before the page was ready. The other read the page, which Playwright counts as an action of the visitor, and so the heading took the focus. After that, four spec files passed six times each (270 tests).

## Not checked, and known limits

- The error pages with the newest `page.tsx` of the UI work. Look at them again after the merge.
- Vercel, Firefox, Safari and a real screen reader.
- Something thrown that is not an `Error`, such as a string, in a loader still reaches the HTML. Lint refuses such code.
- `pnpm dev` shows the errors of Nitro and Start, not the static page. `/`, `/preferences` and the 404 page were opened there.
- The theme that is chosen while offline stays on the screen until a reload, although the message says that it was not sent.
- `user-bar`, `password-form`, `theme-select`, `preferences-page` and `new-project-form` still hold raw HTML that was there before. The UI work rewrites them, so expect conflicts where `FormError` was added.
