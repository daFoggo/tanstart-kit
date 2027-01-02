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

The table follows with the last commit.
