# The record of each change

One folder for each change, `<date>-<slug>/`, with its `spec.md`, `plan.md` and `review.md`. The [sdlc plugin](../../README.md#required-the-sdlc-plugin) holds the process and the templates. [lessons.md](lessons.md) lists the mistakes, [debt.md](debt.md) what was put off.

## One change, from request to main

![One change, from request to main: the owner asks; the main agent writes a spec that a fresh agent reads, and builds test first; a fresh reviewer and a verifier check the whole change; each fix pass gets a scoped review until no Must and no Should is open; the commit check and CI read the record; the owner's word pushes it](process.svg)

- **Lane S**, a change without new logic, goes from the request to the commit check. Lane M writes its spec in the chat, unless it touches a risky path.
- **A new page** follows the skill `ui-flow`: its pictures are put beside the design reference before the e2e tests and the record.
- **Three reviews at most**: R1 and two scoped ones. What is still open then goes to the owner.
- **No audit after a closed review**, except for a change on a risky path: on 2026-12-28 three of them found no Must and no Should ([look back](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-look-back/report.md)).

## With T3 Code

When T3 Code runs the session, the agent has the tool `delegate_task` and can start agents of other providers. Then a change of lane M or L uses them, without a word from the owner. Lane S does not. Without the tool, the process above holds as it is.

| Who                                                                                             | Does                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The main agent, which talks with the owner                                                      | writes the spec, the plan and the guides, decides, joins the work, runs the checks, commits. It writes no code itself, unless Neon cannot run: then it says so                                                            |
| Gemini Neon: provider `antigravity`, model `gemini-4-neon`, `thought_level` high                | writes all code, tests and fixes after a review included, in its own checkout: `isolation: "worktree"`. Slices with files of their own run at the same time; slices that share files go to one agent, one after the other |
| Two reviewers who built nothing: the one of the plugin on Claude, and one on the other provider | read the same package at the same time, with the reviewer instructions of the plugin. Together they are one round: join their findings, then one fix pass                                                                 |
| For a changed screen, one agent of each provider                                                | judges the same pictures                                                                                                                                                                                                  |

- Call `orchestrator_capabilities` once for the providers that can run. A provider that is missing or out of usage: say so in one line and go on with the others.
- A brief says: you are a child, start no other agent; the goal; the files it may change; the checks to run; what to report. It never holds a secret. A new checkout holds only what is committed, so give the full path of a spec that is not.
- Send a fix to the agent that wrote the code, with `t3_thread_send`: it still knows why. Its checkout must hold what you joined since.
- Read the diff that comes back, not only the report. Ask how the work was done, and run the checks again after you join it.
- The record names who built and who reviewed.

## What we ask beyond the plugin

`tooling/check-sdlc.ts` reads each commit, here and in CI. It refuses:

- code that changed without a `review.md`, committed with it or cited by `Sdlc-Review:`, unless the message ends with `Sdlc-Lane: S`;
- a new page without a row in `## Screens` of that record: see the skill `ui-flow`. The commit that brings the kit into a new project owes none: [start a project](../start-a-project.md).

The check does not read the findings: an open Must is the reviewer's and the author's to close.
