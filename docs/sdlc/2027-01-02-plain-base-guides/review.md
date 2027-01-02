# The guides stand alone

Status: waits for review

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

- **The script stays, no CI job runs it yet.** The test shares its parser, so its fast half (names, imports, "Change" blocks) runs in every `pnpm test`. The full proof needs a stripped copy, two builds and about a minute. `apps/site/e2e/reset.spec.ts` already makes such a copy: one more step there would run it for each pull request. That file belongs to another branch.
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
