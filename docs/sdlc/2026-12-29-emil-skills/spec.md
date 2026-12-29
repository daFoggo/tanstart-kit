# Spec: what the skills of aiforui.dev add to our interface work

Status: lane M, approved by delegation ("tích hợp vào"). Source: conversation, 2026-12-29. Base: `600a377`. Budget: R1, at most two scoped reviews.

## Intent

The owner asked to read all of [aiforui.dev/skills](https://aiforui.dev/skills), its skills, workflows and lessons, to study them against the skills and the process here, and to integrate them.

Read: the public pages in their Markdown form (two articles, 17 prompts, 16 skill pages, four workflows, open source) and the [source of the skills](https://github.com/emilkowalski/skills) at `3ee2f06`, MIT. Whole: the four that were taken, and `emil-design-eng`, `prototype`, `pick-ui-library`, `learn-taste`, `ask-emil` and the review, rules and removal parts of `improve-animations`. In part: `choreograph`, `gestures`, `apple-design`. Only their page: `animate-expo`, `ask-sonner`, `animation-vocabulary`. Not read: the paid course.

## What we lacked

- Stage 1 of `ui-flow` had no skill for looking at how others solve a thing.
- The only skill for hostile content, `/break`, starts when a person types it, so an agent never ran it.
- `docs/ui.md` asked that nothing shifts, and no test measured it. It was measured by hand on 2026-12-27.
- No skill covered what goes wrong only on a phone.

## Each skill, judged

| Skill                                                  | Verdict  | Why                                                                                                                                                                                                                     |
| ------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-research`                                          | taken    | fills stage 1: findings with a source, then one recommendation                                                                                                                                                          |
| `break-ui`                                             | taken    | an agent can start it; plausible data instead of nonsense, Vietnamese included                                                                                                                                          |
| `fix-layout-shift`                                     | taken    | its catalog of causes; its harness became one test of ours                                                                                                                                                              |
| `mobile-native`                                        | taken    | from symptom to cure; its baseline for every app is not                                                                                                                                                                 |
| `learn-taste`                                          | the idea | only a person can start it, and `design-system.md`, `lessons.md` and `reflect` do its work. Taken into `ui-flow`: a correction becomes a rule for all such parts, with the owner's reason, never an invented one        |
| `emil-design-eng`, `improve-animations`, `choreograph` | refused  | `better-motion` owns movement. The values differ: press 0.97 against 0.96, bounce up to 0.3 against 0, stagger 30 to 80 ms against 100. Two owners give an agent two answers. Whether to animate at all, both ask first |
| `prototype`                                            | refused  | the same name as a skill we have, and the compare stage and `/variant` do it                                                                                                                                            |
| `pick-ui-library`, `ask-sonner`                        | refused  | the choices are made here: Base UI, and our own toast because the security policy blocks Sonner                                                                                                                         |
| `gestures`, `apple-design`                             | not now  | nothing is dragged except the drawer, which Base UI drives. Take `gestures` with the first gesture of our own                                                                                                           |
| `animate-expo`, `write-swift`                          | refused  | no native app                                                                                                                                                                                                           |
| `animation-vocabulary`, `ask-emil`                     | refused  | a dictionary for people, and a router to skills we do not have; `ui-flow` is the router                                                                                                                                 |

The four workflows run in an order that `ui-flow` already has: several versions, build, break, review, keep the corrections. What theirs had and ours did not is in the table. The articles agree with how the owner works: write the reason beside the rule, prefer few good sources, and let a person decide what matters.

## Requirements

1. The four skills are installed from the lock file, unchanged, with their licence, and Claude Code finds them through relative links. Proved by: `tooling/__tests__/skills.test.ts` and a comparison with the source.
2. `ui-flow` names them in the stage that needs them and stays under 700 words. Proved by: `tooling/__tests__/skills.test.ts`.
3. `docs/ui.md` says where they disagree with this repository. Proved by: reading.
4. A test opens the landing, the sign-in and the five pages of the dashboard with fonts and scripts held back and fails when content moves by itself. Proved by: `apps/web/e2e/layout-shift.spec.ts`, seen failing.

## Areas of concern

- The browser reports no shift for text that grows without moving a neighbour, and the test sees nothing that moves after a click. `docs/ui.md` says so.
- The limit is 0.001 for a whole load. The highest healthy value was 0.0004 on Windows and 0.0005 in Chromium on Linux; a late block of 40 px gives 0.002 or more on every page. A font with other widths can come near the limit: read the named elements before you raise it.
- Chromium now and then paints a page whose HTML has arrived only in part, and the rest then pushes the first part aside. The test counts from the second frame after the HTML is complete, so it does not judge that jump.
- `break-ui` and `/break` overlap. `/break` stays: other skills of its author point to it.

Different from what the owner asked: twelve of the sixteen published skills are not installed, for the reasons above. Added: the test of the links, because the installer leaves a Windows junction.
