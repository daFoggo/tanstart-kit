# The record of each change

One folder for each change, `<date>-<slug>/`, with its `spec.md`, `plan.md` and `review.md`. The [sdlc plugin](../../README.md#required-the-sdlc-plugin) holds the process and the templates. [lessons.md](lessons.md) lists the mistakes, [debt.md](debt.md) what was put off.

## One change, from request to main

![One change, from request to main: the owner asks; the main agent writes a spec that a fresh agent reads, and builds test first; a fresh reviewer and a verifier check the whole change; each fix pass gets a scoped review until no Must and no Should is open; the commit check and CI read the record; it is merged once the review is closed and CI is green](process.svg)

Lanes, approvals, review rounds, pushes and merges are the plugin's; `.claude/sdlc.json` says what the owner handed over. This repo adds:

- **A new page** follows the skill `ui-flow`: its pictures are put beside the design reference before the e2e tests and the record.
- **No audit after a closed review**, except for a change on a risky path and the one audit before a release: on 2026-12-28 three of them found no Must and no Should ([look back](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-look-back/report.md)).

## More than one agent

An agent builds alone, unless the work has two or more parts that do not need each other: then each part may go to its own agent, in its own checkout. The review of lanes M and L stays with someone who wrote none of it.

- A brief says: you are a child, start no other agent; the goal; the files it may change; the checks to run; what to report. It never holds a secret. A new checkout holds only what is committed, so give the full path of a spec that is not.
- Read the diff that comes back, not only the report, and run the checks again after you join it.
- The record names who built and who reviewed.

## What we ask beyond the plugin

`tooling/check-sdlc.ts` reads each commit, here and in CI. It refuses:

- code that changed without a `review.md`, committed with it or cited by `Sdlc-Review:`, unless the message ends with `Sdlc-Lane: S`;
- a new page without a row in `## Screens` of that record: see the skill `ui-flow`. The commit that brings the kit into a new project owes none: [start a project](../start-a-project.md).

The check does not read the findings: an open Must is the reviewer's and the author's to close.
