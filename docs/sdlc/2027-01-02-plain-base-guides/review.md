# The guides stand alone

Status: closed

Plan: stage 6 of [the plain base](../2027-01-02-plain-base/plan.md), the guide side. Requirement 11, and the ground for 12. `<base>`: `fd55074`.

Someone with only the guides and the skills builds a list with search, sort and pages, a dialog and a form whose writes can be refused or fail, a detail page, a page for one role, and their tests. One example, `tasks`, runs through all guides, each file whole.

## What changed

| File                                                                                    | Change                                                                                                                                                                      |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/add-a-feature.md`                                                                 | the spine: which guide shows which file, then the data, the texts, the menu and the detail page in full. "Remove the examples" is gone: the reset does it                   |
| `docs/data.md`                                                                          | the whole route of a list, and the whole part of a page that does not wait                                                                                                  |
| `docs/tables.md`                                                                        | the whole list and its search, how to install the table, and the pages that every list shares                                                                               |
| `docs/forms.md`                                                                         | a whole form on a page and a whole dialog                                                                                                                                   |
| `docs/auth.md`                                                                          | a whole page for one role                                                                                                                                                   |
| `docs/testing.md`                                                                       | the unit test, the e2e test and the change to the fake backend; the names of the old examples are gone                                                                      |
| `docs/language-and-search.md`                                                           | the date, with its test                                                                                                                                                     |
| `docs/{apps,operations,ui,standards,project-structure,start-a-project}.md`, `README.md` | no name of an example; one sentence says what the website holds                                                                                                             |
| `.agents/skills/{tanstart-base,ui-flow,verify-web}`, `.claude/rules/features.md`        | no row about an example; rows about faults of the backend open "a page that reads from the backend"                                                                         |
| `docs/sdlc/debt.md`                                                                     | two lines about files that leave the base. The dialog of the guide does not have the fault that its line named                                                              |
| `tooling/__tests__/docs-links.test.ts`                                                  | refuses a path, a name, an address of the dashboard or a package that the base lacks, unless a guide prints or installs it; the "Change" blocks must fit the files of today |
| `tooling/guide-code.ts`                                                                 | takes the code out of the guides; run by hand in a clean checkout, it writes all of it                                                                                      |

## Decisions

- **The script stays, and CI runs it.** Its parser is shared with the test, so names, imports and "Change" blocks are checked in every `pnpm test`. `apps/site/e2e/reset.spec.ts` runs the script in its stripped copy, for each pull request.
- **`list-pages.tsx`, not `table-pages.tsx`**: the test page of the base has a file of the old name, and lint refuses a second one.

## Proof

The copies were made outside the repository and are deleted. In each: the four examples out, `pnpm reset-project`, a commit, then `node tooling/guide-code.ts`, which wrote the 35 blocks as printed. By hand came only what the guide asks for in words: the two builds, and the new pages in the lists of the measuring specs.

- **Copy A**: `fd55074` with the examples taken out by a script.
- **Copy B**: the working tree of `feat/site-examples` of 2027-01-02, 14:30, not committed there yet. Its test page did not pass the type check then, and one of its tests was half edited: one line changed in each, neither about the guides. The blocks of this branch equal the ones proven here.

| Requirement                                     | Result  | Evidence                                                                                                                                                                                                                                                                    |
| ----------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The check refuses the text of before            | PASS    | on the guides of `fd55074`: 16 tests fail on old names, such as `features/preferences`, `lib/pages.ts`, `profileSchema`, `/dashboard/account`; a 17th because nothing was printed yet                                                                                       |
| The printed code passes the checks              | PASS    | copy B: `pnpm check` 0 (296 files), `pnpm knip` 0, `pnpm test` 0, both builds of the dashboard. Copy A: the same, and `pnpm build` 0                                                                                                                                        |
| It works in the browser                         | PASS    | both copies: `tasks`, `layout`, `layout-shift`, `state-boxes`, `own-language`: 48 passed. `tasks.spec.ts` has 11 of them: filters in the address, a refused, a failed and an unanswered write, a session that ends, a missing task, a part that fails, the role, Vietnamese |
| This branch, with `feat/site` at `0e4f480`      | PASS    | `pnpm check`, `pnpm knip` and `pnpm test` exit 0; the browser tests of the website: 149 passed, while another browser suite ran on the machine                                                                                                                              |
| A person who knows only the guides can build it | NOT RUN | nobody fresh has tried; that is requirement 12                                                                                                                                                                                                                              |
| The tree that `feat/site-examples` will commit  | NOT RUN | it does not exist yet: run the script there once more                                                                                                                                                                                                                       |
| `pnpm rehearse`                                 | NOT RUN | nothing is pushed from here                                                                                                                                                                                                                                                 |

## Round 1

Two first reads, at `cd256e2`. A is `sdlc:reviewer`, B the second read.

**B1, Enter while a write is pending: not as described, but a duplicate write in Safari was real.** Measured on `/dashboard/probe` with the answer held, requests sent:

| What the person does                        | Chromium | WebKit |
| ------------------------------------------- | -------- | ------ |
| Enter, wait half a second, Enter twice more | 1        | 1      |
| Enter three times at once                   | 1        | 3      |
| Enter held down, 15 repeats                 | 1        | 7      |
| two clicks, or two submits, in one tick     | 1        | 1      |

Once the button is busy, nothing gets through: Enter makes the browser click it, and Base UI stops that click, so there is no second submit event. Before the button is drawn as busy, every Enter is a submit. `Form` now ignores a submit while `isSubmitting`, before the caller's `onSubmitCapture` runs; the printed forms need no change. `apps/web/e2e/submit-once.spec.ts` runs in WebKit: 7 requests without the guard, 1 with it. Every form that uses `Form` of `@workspace/core` with `onSubmitAsync` had the fault, also the examples and projects built on the kit. The form that sends from `onSubmit` with `mutate` sent 1 request with and without the guard.

- Fixed: A1 the comment is explained in `auth.md` and `standards.md`, and `apps.md` no longer speaks of a list. True only together with `feat/site-examples`, whose lint and test know the comment.
- Fixed: A2 deleting the comment and the five lines below it is enough; done in the copy, all checks pass.
- Fixed: A3 four rows name `/dashboard/probe`. The session rows keep any page: those accounts fail at the token.
- Fixed: A4 the script also builds the dashboard twice and refuses a `diff` block without its "Change" line. Cost here: 80 seconds (24 for the script, 55 for the second `check`, `knip` and `test`). The whole spec took 3.3 minutes; its limit is 15. The time in CI was not measured. On this branch alone the spec cannot pass: `lib/pages.ts` still stands in the dashboard, so the script refuses. It needs the merge.
- Fixed: A5, A6, A7, A9 as proposed.
- Fixed: A8 and B7 the list is "Check it" in `add-a-feature.md`; the skill links to it, `ui.md` links to the four specs in `testing.md`.
- Fixed: B2 the sentence names only `alert-dialog`, which the base keeps.
- Fixed: B3 one `read` for the script and the test, without `\r`. Tried with every guide in CRLF: 174 tests pass.
- Fixed: B4 packages are compared with the `dependencies` of the base and the patched ones; a package of the website alone is refused; `+` lines are read; the self-test first asserts that its names exist, which already found one that `feat/site-examples` lacks. Names such as `code-block` without an ending still pass: the test cannot tell them from words.
- Fixed: B5 the form of the test page, and "Probe static" as the second page.
- Fixed: B6 the script does the builds, `standards.md` says where to run it.
- Fixed: B8 the test waits for the answer of the second try.
- Fixed: B9 languages come from the settings; only paths under `apps/`, `packages/` and `tooling/` are blocks; flags, several packages, comments and placeholders are read right.
- Fixed: B10 "Add to" throws when the file does not end as expected; the guides are sorted.
- Fixed: B11 all four.

### Proof of round 1

The copy: this branch at `d2628e7` merged with `feat/site-examples` at `6bb10db`, without a conflict, the lines of A2 deleted, and the new self-test of B4. It is deleted.

| What                                                                      | Result  | Evidence                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The merged tree                                                           | PASS    | `pnpm check`, `pnpm knip`, `pnpm test` exit 0                                                                                                                                                                                                |
| `reset.spec.ts` with `CI=1`                                               | PASS    | 1 passed, 3.3 minutes                                                                                                                                                                                                                        |
| The guides, pasted after `pnpm reset-project`                             | PASS    | script, `check`, `knip`, `test` exit 0; the new pages added to three measuring specs and the rename form to `submit-once`, then `tasks`, `layout`, `layout-shift`, `state-boxes`, `own-language`, `submit-once`, `forms`, `probe`: 68 passed |
| This branch                                                               | PASS    | `pnpm check`, `pnpm knip`, `pnpm test` exit 0; 90 browser tests of the forms and 149 of the website passed, as its builder reported                                                                                                          |
| The two new empty states in a browser                                     | NOT RUN | type check and lint only: the fake backend of the guide always has members and tasks                                                                                                                                                         |
| `feat/site-examples` after `6bb10db`, `pnpm rehearse`, Linux, real Safari | NOT RUN | WebKit of Playwright stands for Safari                                                                                                                                                                                                       |

## Round 2

Scoped, at `60fd387`: must 0, should 0. Four small points, fixed after the merge into `feat/site-examples`:

- A failed command of `reset.spec.ts` now shows what it printed; it said only "Command failed: pnpm check".
- `tables.md` installs the exact `@tanstack/react-table@9.3.8`, so that a release cannot turn an unrelated pull request red.
- "Check it" in `add-a-feature.md` says that a route of another app needs the build of that app.
- This record: the row "This branch", and a guess about the speed of CI.

**The guard of B1 was half of the answer.** A form that sent from `onSubmit` with `mutate` still sent again: `mutate` returns at once, so `isSubmitting` ends before the button is drawn as busy. The table of B1 missed it, because its keys came one by one. Measured on the merged tree with the name form of the website, 20 times Enter, the answer held, six rounds:

| Keys                   | WebKit | Chromium |
| ---------------------- | ------ | -------- |
| one after the other    | 1 to 2 | 1 to 3   |
| queued at once         | 1 to 3 | 20       |
| queued, processor busy | 2 to 6 | 20       |

Fixed in all five such forms (sign-in of web and of the website, name, note, `/dashboard/probe-form`): `onSubmit` returns `mutateAsync(…).catch(() => undefined)`, so the form waits for the answer. Then 1 request in each of 80 rounds: four forms of the website, both browsers, with and without load. `markup/wait-for-write` refuses `mutate` in an `onSubmit`, and `forms.md` no longer advises it. `submit-once.spec.ts` queues its keys and runs in Chromium too: without this fix `probe-form` sent 15 there, without the guard in `Form` the dialog form sent 5 in WebKit. A project built on the kit gets the fix only when it changes its own forms.

### Proof on the merged tree

At `07aea08` of `feat/site-examples`. The copy is deleted.

| What                                            | Result  | Evidence                                                                                                                                                                                           |
| ----------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The guides, pasted after `pnpm reset-project`   | PASS    | the script, `check`, `knip`, `test` exit 0; the new pages added to the four measuring specs and the rename form to `submit-once`; then the whole suite of web in both browsers: 327 passed         |
| The two new empty states                        | PASS    | members and newest tasks, with a backend that has none: 1440 and 390 px, light and dark, English and Vietnamese. Looked at six pictures of them; no overflow and no console error in any of the 16 |
| `pnpm rehearse`, Linux, real Safari             | NOT RUN |                                                                                                                                                                                                    |
| A person who knows only the guides can build it | NOT RUN | requirement 12, stage 7                                                                                                                                                                            |

## Last read

Of `d696053..c9e618e`, together with [the examples](../2027-01-02-plain-base-examples/review.md#last-read), where each fix stands. For the guides: `forms.md` sends `submitted.current` in both places, says where to confirm a save, and when the focus stays; `operations.md` says that a server route may bring its own policy; `markup/wait-for-write` refuses two more ways. The code of the guides passed again after the reset, in `reset.spec.ts` at `fdc3a47`.
