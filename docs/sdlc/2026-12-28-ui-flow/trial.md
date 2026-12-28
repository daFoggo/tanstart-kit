# One trial of the compare stage

2026-12-28. The screen: the overview of the dashboard, the first page after signing in. It was built in a copy outside the repository, from `7b38027`. Nothing of it ships: whether the overview changes is the owner's decision.

![Four versions in four states](proof/trial-versions.jpg)

## The brief

A small company keeps its projects here. The person wants to get back to work: see what is new, go on to the list, or start a project. Real data only: the name, the newest projects, how many there are. States: normal, empty, failed, no access, loading, a name of 100 characters. The owner's taste from [design-system.md](../../product/design-system.md). The axis was structure:

| Version | Position                               | Built by                     |
| ------- | -------------------------------------- | ---------------------------- |
| A       | one column, one frame, one main action | Opus 5.6                     |
| B       | two regions, the list and "What next"  | Sonnet 5.6                   |
| C       | a set of equal tiles in one tray       | Fable 5.2                    |
| M       | A, with two ideas from the others      | the coordinator of the trial |

One provider was used.

## The floor

One script opened every version in five states, five sizes from 320 to 1440 px, both themes and both languages: 100 pages for each version.

| Measured                                                | A, B, C, M                                                                           |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `vp check`                                              | no finding; A, B and C each waive one rule for a list item, and M keeps the one of A |
| Contrast of every text, at least 4.5 (3 for large text) | holds                                                                                |
| Nothing cut, no sideways scroll                         | holds                                                                                |
| Layout shift above 0.01                                 | none                                                                                 |
| Fits 1280 x 720, without the long names                 | holds                                                                                |
| Keyboard reaches every control, with a visible focus    | holds, in English and light at 1280 px                                               |

Loading was not seen: the loader waits for the list, so a page load never shows it.

## The votes

Two judges, Sonnet 5.6 and Opus 5.6, both [tested before](judges.md), each with both orders of the sides. No answer changed its winner with the sides.

| Pair    | Votes                             | Why                                                                                     |
| ------- | --------------------------------- | --------------------------------------------------------------------------------------- |
| A and B | A, 4 of 4                         | "New project" stands beside the greeting; B hides it on a phone and needs a second tray |
| C and A | A, 4 of 4                         | the newest run straight down; the actions of C come last and vanish when loading fails  |
| B and C | C, 4 of 4                         | one tray for the list and its actions                                                   |
| M and A | M, 4 of 4, by two criteria to one | "All projects" stays when loading fails; long names fit the window                      |

In the form of the skill: `Look chosen: A, 8 of 8 votes, the link to all projects in every state from B and the full width for long names from C`.

All four judges of the last pair asked for one thing more: no "All projects (0)" when there is none. It was not built, because the trial was over.

## What it cost

|                                     | Time                        | Agents | Tokens  |
| ----------------------------------- | --------------------------- | ------ | ------- |
| Test of the judges                  | 1 minute, plus the pictures | 6      | 456,000 |
| The same test with the final prompt | half a minute               | 4      | 306,000 |
| Three versions                      | 2 minutes, side by side     | 3      | 240,000 |
| First comparison                    | half a minute               | 4      | 226,000 |
| M and the second comparison         | 3 minutes                   | 4      | 176,000 |

From the start of the builders to the last vote it took about ten minutes, with the script of the floor and its mistakes.

## What it changed in the skill

- **The taste belongs in the prompt.** Without it a judge agreed with the owner in 6 of 10 pairs.
- **One sheet of states for each version.** The failed and long states are named as reasons in two of the four pairs, the phone in a third. With only the normal state, M and A look almost the same.
- **Look at each picture first.** Once every dashboard page was an error page, once "Skip to the content" stood in some pictures because the keyboard had been measured before. A judge would have judged that.
- **Check the script of the floor too.** Its first run skipped all Vietnamese pages and still printed a total.
- **Ask the judges what the winner should take over.** They named the same two things, and nobody had to invent them.
- **What all judges ask for at the end is fixed and measured, without a third round.**
