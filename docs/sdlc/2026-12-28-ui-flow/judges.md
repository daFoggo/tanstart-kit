# The judges, tested

2026-12-28. The prompt is [judge.md](../../../.agents/skills/ui-flow/judge.md). One provider was used, Anthropic; a second one could not be started from this session.

**Result: the prompt may be used with the owner's taste filled in, with Sonnet 5.6 and with Opus 5.6. Without the taste it may not.**

## The pairs

Ten pairs of the same screen at 1440 x 900: landing, sign-in, projects, account and preferences.

- Accepted: `main` at `7b38027`, a production build with the fake backend.
- Refused, pairs 1 to 5, light: commit `5fc3fcd`.
- Refused, pairs 6 to 10, dark: the rebuild of the same day, before the sidebar.

The pictures were named `A` and `B`. Each judge was a fresh agent that saw all ten pairs in one order of the sides; a second one saw them swapped. A pair counts only when both orders name the accepted version; one that changes, or a tie, does not.

| Judge      | With the taste                                           | Without                                                            |
| ---------- | -------------------------------------------------------- | ------------------------------------------------------------------ |
| Sonnet 5.6 | 10 of 10                                                 | not run                                                            |
| Opus 5.6   | 9 of 10; pair 9, account in dark, was a tie in one order | 6 of 10; pairs 6 and 9 went to the refused one, 4 and 10 were ties |

The prompt then got one more line: what the winner should take over from the other. So the ten pairs ran again with the final text, by fresh agents: Sonnet 5.6 10 of 10, Opus 5.6 9 of 10, with the same tie in pair 9.

![The ten pairs](proof/judge-pairs.jpg)

In no run did a judge name one version in one order and the other version in the other. What changed was always between a winner and a tie.

## What this does not show

- The text of the taste was written after the accepted version and describes it: sidebar, tray, indigo. A judge said so itself. So 9 and 10 show that a judge can apply what the owner said, not that it has the owner's eye. The run without the text shows how much is missing there.
- The accepted versions are the later ones and have more on the page. Without the taste, the simpler account page won.
- Five screens, two refused versions, one day. A bad judge is found by this, a good one is not proved.
- `Calm` went to the refused version most often: a page that lacks something looks calmer. Read it together with `Job`.
- The first pictures of the dashboard all showed one error page, because web reads `DASHBOARD_ORIGIN` when it is built and not when it starts. The script now stops when a page does not answer 200 with its own heading, and every picture was looked at before a judge saw it.
