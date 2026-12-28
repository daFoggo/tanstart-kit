# The record of each change

One folder for each change, `<date>-<slug>/`, with its `spec.md`, `plan.md` and `review.md`. The [sdlc plugin](../../README.md#required-the-sdlc-plugin) holds the process and the templates. [lessons.md](lessons.md) lists the mistakes, [debt.md](debt.md) what was put off.

## One change, from request to main

![One change, from request to main: the owner asks; the main agent writes a spec that a fresh agent reads, and builds test first; a fresh reviewer and a verifier check the whole change; each fix pass gets a scoped review until no Must and no Should is open; the commit check and CI read the record; the owner's word pushes it](process.svg)

- **Lane S**, a change without new logic, goes from the request to the commit check. Lane M writes its spec in the chat, unless it touches a risky path.
- **A new page** adds two steps from the skill `ui-flow`: three versions are compared before the build, and the interface is audited before the record.
- **Three reviews at most**: R1 and two scoped ones. What is still open then goes to the owner.
- **No audit after a closed review**, except for a change on a risky path: on 2026-12-28 three of them found no Must and no Should ([look back](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-look-back/report.md)).

## What we ask beyond the plugin

`tooling/check-sdlc.ts` reads the records at each commit and in CI. It refuses:

| In                                           | What it needs                                                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `spec.md`                                    | the line "Different from what the owner asked:" with what differs, or "nothing". The plugin's template says "user"                                                                          |
| `spec.md`, when its `review.md` is committed | nothing that is still `unproven`. Prove it, or write `unproven, accepted` and why. One line for each fact: an accepted one hides another on its line                                        |
| `review.md`, `## Proof`                      | after each `PASS` a command, a test or a picture; and the commit or snapshot that the evidence was made on, with a letter in it, so that no date counts                                     |
| `review.md`, `## Broken once`                | when the commit adds tests: a row for each new guard: the test with the path of its file, what you took out of the code, what turned red. The check sees only that each test file has a row |
| `review.md`, `## Screens` and `Look chosen:` | when the commit adds a page: see the skill `ui-flow`                                                                                                                                        |

A record is read when a commit adds it. A record in a folder dated after 2026-12-28 is also read when a commit changes or cites it. Records of older changes stay as they are. The commit that brings the kit into a new project owes no `## Broken once`, `## Screens` or `Look chosen:`: [start a project](../start-a-project.md). The check sees words, not truth: the reviewer still reads them.
