# Spec: see the hidden boxes, guard the repeated mistakes, use T3 Code without a reminder

Status: lane L, approved by delegation ("cứ tự đề xuất và triển khai đến hết", 2026-12-29). Source: conversation. Record: none. Base: `918df54` (the two commits before it were put on top of the six new ones of `origin/main`). Budget: R1, at most two scoped reviews.

## Intent

Three things the owner asked for:

1. "Code agents ignore the backgrounds that show only in a state such as hover, so their review of padding and spacing is wrong." An agent looks at a picture at rest. A ghost button or a menu item then looks like bare text, and the room that it takes is not seen. Wanted: a view that shows that room, a check for what can be measured, and the present pages corrected.
2. The process names three mistakes that came back without a guard: `claim-not-tried`, `copy-not-checked`, `check-weaker-than-claim`. Wanted: a guard for the newest case of each.
3. "How do the agents always know to use T3 Code orchestration, so that I need not remind them? Without T3, skip it."

Out of scope: a plugin or a hook for other repositories, the pages of Keycloak, a new look.

## What was measured first

A trial tinted every control on 12 screens at 1280 and 390 px, and measured each box:

| Found                                                                                                                                    | Where                          | Verdict                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------- |
| The button in the search field is 8 px from the top and the bottom and 10.2 px from the right                                            | `InputGroup` `variant="panel"` | fault                                       |
| The text of a page number row starts 20 px from the frame; the chevron of "Next" ends 27 px from it                                      | `TablePages`                   | fault, against decision A                   |
| "All projects", the sort buttons, the menu items and the menu button line up with the text above them, to 1 px: the border was forgotten | overview, projects, sidebar    | right                                       |
| "Home" above the sign-in tray lines up with the tray by its box                                                                          | sign-in                        | right: its neighbour is a surface, not text |
| No control overlaps another or leaves its surface                                                                                        | everywhere                     | right                                       |

Two readers, Claude and Gemini, then looked at the pictures of the first build. They found what the table misses, and it was fixed in this change: the chevrons of the page buttons stood 4 px off the middle on a phone, the search panel left a gap of 1 px under itself, the × was 12 px beside icons of 16 px, one footer of a frame was 36 px high and the others 48 px, and a button that wraps had no smaller padding beside its icon. The background that a browser gives to a filled-in field had square corners over the rounded border of its group.

A child agent of Antigravity reported: it has the T3 tools and the variables `T3CODE_*`; only `AGENTS.md` was in its context, not `CLAUDE.md`. T3's own text tells every agent that ordinary coding tasks need no T3 tools. That is why nobody uses them unasked.

## Requirements

1. `apps/web/e2e/helpers/x-ray.css` tints every control in any state: one color for the content, another for the padding, a line around the box. It holds nothing about one page, so it can also be pasted into a running page. Proved by: `apps/web/e2e/state-boxes.spec.ts`, which writes one picture for each screen to `apps/web/test-results`, looked at by a person or an agent.
2. `apps/web/e2e/state-boxes.spec.ts` measures links, buttons, fields and menu items at 1280 and 390 px, on the landing, the sign-in, an unknown address, the pages of the dashboard, the open account menu, the open menu of a phone and the dialog for a new project. The surface of a control is its nearest parent with a background, a border, a shadow or its own scrolling. The test fails when:
   - two controls that are not inside each other overlap, inside the topmost open layer;
   - a control leaves its surface or the window;
   - a control with only an icon sits in a corner of its surface (both gaps under 16 px) and the two gaps differ by more than 1.5 px;
   - a control that is invisible at rest, whose surface is a `Frame`, stands within 24 px of its left or right side, and its text or icon is more than 1.5 px off the text column of the frame;
   - a control that is invisible at rest in the head of a table is more than 1.5 px off the text of its column;
   - the icon of a control with only an icon is more than 1.5 px off the middle of its box.
     Proved by: that test, each of the six seen failing on a fault put in on purpose, and red on the two faults above before their fix.
3. The two faults, and those that the two readers found, are gone, in `packages/ui` and in the pages of the dashboard. Proved by: the same test for what it measures, and pictures before and after for the rest.
4. The audit stage of the skill `ui-flow` demands the x-ray pictures, and its checklist in `docs/ui.md` gets a line for the test and for what it does not see. `docs/product/design-system.md` holds decision A with its reason. Proved by: `tooling/__tests__/skills.test.ts` (under 700 words) and `tooling/__tests__/docs-links.test.ts`.
5. A limit is a constant in a test file whose name contains `LIMIT`, `TOLERANCE` or `THRESHOLD`, in any case, with a number. `tooling/check-sdlc.ts` refuses a commit that adds such a limit or changes its number, unless a row in `## Broken once` names the file and holds `limit <n>, healthy <n>, broken <n>` for that number, the limit strictly between the other two. This also holds for a commit that changes only tests. Proved by: `tooling/__tests__/check-sdlc.test.ts`, with the old case: limit 0.003, healthy 0.0005, broken 0.0021.
6. When a `review.md` is committed, `tooling/check-sdlc.ts` refuses it if a line of its `spec.md` has the path of a Markdown file in backticks followed by says, states, names, explains or tells, and no quotation in double quotes on that line, or one that the file does not hold. No exception for a requirement: when the change closes, its sentence exists. Proved by: the same test file, with the old case: "`docs/ui.md` says so."
   Rules 5 and 6 start with the folders dated after 2026-12-29, so that commits already made stay valid. This change keeps to them all the same.
7. A test fails when one sentence of five words or more stands twice in our own guides and skills. Tables, headings, code and link texts do not count. Proved by: `tooling/__tests__/docs-links.test.ts`, with the old case: "Measure radii, contrast and widths."
8. `CLAUDE.md` holds one rule: with the tool `delegate_task` of T3 Code, lanes M and L use several providers without being asked; without the tool, or when T3 marks the message as sent by an agent, skip it. `docs/sdlc/README.md` holds who does what. Proved by: fresh sessions that get the same task with the tool, without the tool and as a child, five runs each; the same task without the rule is the comparison. The result is in [trial.md](trial.md).
9. `apps/web/e2e/layout-shift.spec.ts` waits for events and not for 500 ms, which `tooling/__tests__/e2e-clock.test.ts` forbids. Proved by: both tests, and a block of 40 px that comes 150 ms late and turns the first one red.

## Design

**X-ray.** Plain CSS on elements and roles, plus any class that names a hover background: `a, button, input, select, textarea, summary, [role^="menuitem"], [role="option"], [role="tab"], [class*="hover:bg-"]`. The test loads it as an adopted stylesheet, which the security policy allows. The six measurements run in the page, in the manner of `apps/web/e2e/access.spec.ts`. Its test for nested radii stays where it is.

**Decision A.** A control that is invisible at rest lines up by its text or icon with the text beside it, and its background hangs over. Beside a visible surface it lines up by its box. Reason: at rest the eye sees only the text, and an indented word looks like a mistake; the hover background appears for a moment and has room in the padding.

**T3 rule.** Text, not a hook. Antigravity reads `AGENTS.md`, which sends it to `CLAUDE.md`; Claude reads `CLAUDE.md` itself. A hook would know only an environment variable, and a child has the same variables as its parent. The mark is the tool itself. A child sees the line with which T3 opens its task, "the agent in T3 thread … sent this message, not the user", and each brief says that it is a child. Who does what:

- the agent that talks with the owner writes the spec and the plan, decides, joins the work and commits;
- a slice with files of its own goes to Gemini Neon through Antigravity in its own worktree; slices that share files, or are smaller than their brief, are built by the main agent;
- R1 goes to two readers at the same time, the reviewer of the plugin and one from the other provider, with the same package. That is one round with one fix pass;
- a child does its work itself.

## Approaches considered

- Forcing `:hover` with the developer tools for each element: real colors, but one element at a time, and the picture still shows one state. Refused: the tint shows all boxes at once.
- Outlining every element: noise. Refused.
- A skill of its own for the x-ray: one more name to remember. Refused: it is one line in the audit stage.
- A SessionStart hook for T3: only Claude Code reads it, see above. It comes back if the trial of requirement 8 fails.

## Safe because

What reaches a user is spacing: no behavior changes. The fact that the measurements judge what a person sees was tried: the trial above found both faults, and nothing else. The largest healthy difference is 1 px, the smallest fault 2.2 px, so the limit is 1.5 px.

## Areas of concern

- The tint is no real hover color; a wrong hover color is still found only by hovering.
- "Next" on the last page and "Previous" on the first are disabled and still measured.
- Requirement 6 reads words. "The guide covers it" gets past it. Requirement 5 does not see a limit under another name or a bare number in a condition.
- Requirement 7: one sentence stands in both `docs/apps.md` and `docs/auth.md` today. One of the two becomes a link or other words.
- Two reviewers cost more tokens. The owner said that tokens do not matter.
- Requirement 8 is advice to a model; five runs show a tendency, not a promise. The trial uses a stand-in for the T3 server in a fresh Claude session, without the owner's memory, and stops at the first decision: the first edit of code or the first call of `delegate_task`; a fresh Antigravity main session with T3 is `unproven, accepted`: only the owner opens such a thread.

## Fresh read

Understood as: an x-ray stylesheet and a browser test for boxes that show only in a state, two spacing fixes, two commit checks and a test for repeated sentences, and a rule to use several providers through T3 Code.

Points: 8, used: 8. The largest: the new rules would have refused commits that were already made, local `main` was six commits behind, the search button could not pass both of two measurements, and a child had no sign that it is a child.

Different from what the owner asked: "always use T3" is limited to lanes M and L, because a change of a text gains nothing from a second agent. Added: decision A, chosen by the agent under the delegation; the second reader in R1.
