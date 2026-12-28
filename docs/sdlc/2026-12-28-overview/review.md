# Review: the new overview of the dashboard

Base: `37975ef`. Lane M. Budget: R1 and at most two scoped rounds. Used: R1 and R2.
Snapshots: R1 `b37529ced127df32b500b0d6908f0d210cdcc6dd`, R2 `493af819dd25932f0dd0603e635f17b9c60f2f5d`.

Look chosen: A, 8 of 8 votes, the link to all projects in every state from B and the full width for long names from C

![Four states in both themes](proof/overview.jpg)

![Five states on a phone](proof/phone.jpg)

## Proof

`CI=1 playwright test --retries=0` in a copy with the code of `493af81`, without one comment: 300 passed. The pictures are of the snapshot `b37529c`; the fixes after it do not change these states once they are loaded.

| Req. | Result | Evidence                                                                                                                                                      |
| ---- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | PASS   | `dashboard.spec.ts`, "the overview starts a project"                                                                                                          |
| 2    | PASS   | `dashboard.spec.ts`, "shows the five newest projects" and "shows a long name whole"; `access.spec.ts`, the corners of the rows                                |
| 3    | PASS   | `dashboard.spec.ts`, "shows the five newest projects" and "works without the projects"                                                                        |
| 4    | PASS   | `dashboard.spec.ts`, "without a project offers to create one, not a list"                                                                                     |
| 5    | PASS   | `dashboard.spec.ts`, "offers nothing that the backend refuses": the page, the HTML of the server, and a held second request                                   |
| 6    | PASS   | `layout.spec.ts`, large text at 320 px; a script measured five states, both themes and both languages: no page wider than 320 px, none taller than 1280 x 720 |

The look was chosen in [the trial](../2026-12-28-ui-flow/trial.md). Its floor had not measured large text; the browser tests found that "All projects (35)" was wider than a phone then.

## Broken once

| Test                                                                | Taken out                                                           | Red    |
| ------------------------------------------------------------------- | ------------------------------------------------------------------- | ------ |
| `apps/web/e2e/dashboard.spec.ts`, the five newest, starts a project | the new overview; today's stood there                               | 1 each |
| the same, without a project                                         | the condition on the total                                          | 1      |
| the same, what the backend refuses                                  | the condition on the button; later the answer that the loader keeps | 1; 1   |
| the same, a long name                                               | its wrapping: on one line; on one line with "…"                     | 1; 1   |
| `apps/web/e2e/access.spec.ts`, the corners                          | the radius of a row                                                 | 1      |
| `apps/web/e2e/layout.spec.ts`, large text                           | the link may wrap and shrink                                        | 2      |

## R1, full: must 1, should 1, minor 1

| Finding                                                                                                                           | Result                                                             |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Must 1: a refused person saw the button and the link while the list was asked for again, on each visit and each return to the tab | Fixed: the loader keeps that it was refused. The test failed first |
| Should 2: the check of the corners opened no page with a row                                                                      | Fixed: it opens the overview                                       |
| Minor 3: no test for a long name                                                                                                  | Fixed: a test. `line-clamp-none` had no effect, so it is gone      |

## R2, scoped: must 0, should 0, minor 1. Verdict: ship

Ruling: the kept answer is that of the first load, so after a 503 and then a 403 the button can show for a moment, and after a 403 and then a 503 the reason is the old one. Not fixed: it needs two different failures in a row, the backend refuses the write anyway, and the next load is right. Cost if wrong: a short flash of a button.

After R2 only the test of the long name changed: it had measured the height alone and passed when the name ran off the screen. It now wants the whole name on the screen.

## Checks on the final tree

`pnpm check`, `pnpm knip` and `pnpm test` passed. The whole browser suite runs again in CI on the pull request, before this reaches `main`.
