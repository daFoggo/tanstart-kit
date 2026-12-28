# Review: faults of the kit that an audit of its first project found

Base `0a12438`. Budget: R1 and up to two scoped rounds, all used. Lane M with a saved spec, because `packages/core/**` and `apps/dashboard/src/router.tsx` are risky paths.

## R1, full, snapshot `87ff3be`

No Must, three Should, no Minor. The verifier ran beside it: requirement 4 failed, on finding 2.

1. Should: `markup/confirm-after-answer` refused a toast in the `onSuccess` of a mutation inside `onSubmit`, which is right. **Fixed**: the rule stops there; that shape is a valid case of its test.
2. Should: `carousel.tsx` still said "carousel" and "slide" to a screen reader. **Fixed**: required properties, and the attribute is in both lint lists. The same kind of fault in `Calendar` (names of its buttons) and `CommandList` ("Suggestions") came from their libraries. **Fixed** the same way.
3. Should: the clock test did not see `setTimeout(() => route.continue(), 1500)`, `test.setTimeout(3000)` or `page.setDefaultTimeout(2_000)`. **Fixed**: it reads the syntax tree.

## R2, scoped, snapshot `97679cf`

Findings 1 to 3 are closed. No Must, no Should, one Minor. The verifier: requirement 4 failed on finding 4, 5 and 8 passed.

4. Minor: `Calendar` took a locale of `date-fns`, which has no names for the buttons. **Fixed** in part: five labels became required.

## R3, scoped, snapshot `6c5c6d2`

No Must, no Should, finding 4 stays open as a Minor: the names of the days and weeks could still be English. The verifier failed requirement 4 on the same point. **Fixed** after the round: `labels` takes all names of the library, so leaving one out fails the type check. No reviewer read this last fix, three lines of types in `calendar.tsx`, nor the change of `log.spec.ts` below.

After R3 the new test in `log.spec.ts` failed once with a closed connection: the server refuses without reading the rest, so the sender can meet a closed connection instead of the 413. The test takes both, and still fails when no answer comes.

## Broken once

| Test                                                                                                | Taken out                                                        | Red                                                                                                  |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `tooling/__tests__/server-functions.test.ts`                                                        | the new way to read: the old function was run on the same shapes | a type argument and an alias gave no function at all, a guard in a comment counted                   |
| `tooling/__tests__/messages.test.ts`                                                                | English, renamed to `fr` in all message folders                  | the old test: 6 failures, no such file `en.json`; the new one: 10 passed                             |
| `packages/core/src/request/__tests__/browser-errors.server.test.ts`                                 | the fix                                                          | 413 instead of 204 without a length; 400 instead of 413 with a false one                             |
| `apps/web/e2e/log.spec.ts`, "answers a report without a length"                                     | `preventCancel`                                                  | no answer until the test ran out of time                                                             |
| `tooling/__tests__/lint-markup.test.ts`                                                             | the stop at `onSuccess` and `aria-roledescription`               | those two cases; before the texts were taken out, the two rules reported twelve files of the package |
| `tooling/__tests__/e2e-clock.test.ts`                                                               | the changes of the end-to-end tests                              | six places in five files                                                                             |
| `apps/web/e2e/connection.spec.ts`, "only the pages in the menu of this person load ahead"           | the new `router.tsx`                                             | the code of `users` was loaded for a person who has no such page                                     |
| `apps/web/e2e/theme.spec.ts`, "two quick choices never show the first one again", held by the event | the line in `theme/queries.ts` that waits for the last save      | 3 of 3 runs: light and dark again                                                                    |
| `packages/ui/src/__tests__/dialogs.test.ts`                                                         | the three classes of `alert-dialog.tsx`                          | "a tall alert-dialog scrolls"                                                                        |

## Proof

Made by the verifier and the author on snapshot `87ff3be`, 4, 5 and 8 again on `97679cf`, 4 again on `6c5c6d2` and after it.

| Requirement | Result | Evidence                                                                                                                                                                                                                                                                        |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1           | PASS   | functions added in a copy, `vp test run --dir tooling server-functions`: typed, aliased, guarded in a comment and `getTheme` in the other app are each named                                                                                                                    |
| 2           | PASS   | a copy with `en.json` renamed, `vp test run messages`: 10 passed                                                                                                                                                                                                                |
| 3           | PASS   | `curl` with `Transfer-Encoding: chunked` to web, the dashboard and the dashboard through web: 204 up to 16,000 bytes, 413 for 16,001 and 900,000, each in less than 0.1 s                                                                                                       |
| 4           | PASS   | the type check refuses each missing name, seen by the verifier for all but the last names of `Calendar`; those by the author with `vp check` on a probe: a set of labels without `labelDayButton` fails with TS2322, a full one passes                                          |
| 5           | PASS   | `vp test run e2e-clock`: all shapes of R1 are named, the real files pass                                                                                                                                                                                                        |
| 6           | PASS   | the built dashboard in a browser: `lan` loads `projects` and `account` ahead but not `users`, `admin` also `users`; every link of the menu opens offline; a blocked file is asked for again after the next page change                                                          |
| 7           | PASS   | `pnpm exec playwright test` with a throwaway spec that put the classes on an open dialog of the built page, 300 px high, and read `getBoundingClientRect()`: before from -190 to 490 px, with the last button outside; now from 21 to 279 px, and it scrolls to the last button |
| 8           | PASS   | `vp lint` on a probe: one report, on the toast in `onSubmit` beside `onSubmitAsync`; three right shapes pass                                                                                                                                                                    |
| 9           | PASS   | `pnpm knip` and the builds of web, the dashboard and the Keycloak theme exit 0 with Tailwind in `devDependencies`                                                                                                                                                               |

`pnpm check` (4 s), `pnpm knip` (5 s), `pnpm test` (52 s) and `E2E_PORT=5573 pnpm test:e2e` (105 s, 307 passed) exit 0 on the final code.

Known limits: the clock test does not see a limit held in a variable, `window.setTimeout` or `setInterval`; no test uses them. A tall alert dialog opens scrolled to its first button, because that one gets the focus.

NOT RUN: the e2e tests with Keycloak and with Redis, the Docker images, a real proxy that takes the length away, a real screen reader. CI runs the first three.
