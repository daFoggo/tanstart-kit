---
name: ui-flow
description: The stages of interface work here, from idea to review - direction, spec, compare, build, audit, close - with the skills and the evidence for each. Use before you add or change a page, a component, a layout, a theme or a look, and when you review one.
---

# Interface work, stage by stage

**A small change** (text, spacing, one color; no new screen, component or state): look at it before and after, and skip the rest.

Otherwise load only the skills of your stage. [This repository wins](../../../docs/ui.md#when-a-skill-and-this-repository-disagree).

| Stage | Load | Hand over | Go on when |
| --- | --- | --- | --- |
| 1. Direction | `ui-research` for a pattern we do not have; `build-design` for a given design | who opens the screen, to do what, and the page or reference it follows | it serves a person, not the code |
| 2. Spec | `better-layout` | the states of [step 1](../../../docs/ui.md#build-a-screen), real data, sizes, [windows](../../../docs/ui.md#open-something-over-the-page) | each state says what the person can do next |
| 3. Compare | see below | `Look chosen: …` | one base stands |
| 4. Build | `shadcn`, `tanstart-base` | every state, in the running app | the floor below holds |
| 5. Audit | see below | findings, each fixed or ruled | none is open that a user would meet |
| 6. Close | `verify-web` | `## Screens`, pictures, the address | the commit check passes |

Read [the owner's taste](../../../docs/product/design-system.md) in stage 1. Each correction by the owner goes there as a rule for all such parts, with their reason (none given: ask), and into lint or a test when measurable.

## Compare

Only for a new look or kind of page. A page that repeats an agreed one writes `Look chosen: existing pattern, <that page>`.

1. **Three versions of one real screen**, outside the repository, each by a fresh agent, from more than one provider when there is one. Same brief: the job, the real data, the owner's taste. Each takes its own position on one axis: structure, density or emphasis.
2. **The floor** is measured and never trades against taste: lint and what [the guide](../../../docs/ui.md#before-you-finish) measures. A version that fails is repaired once or dropped.
3. **Pictures**: one sheet for each version with its normal, empty, failed and long states and a phone. Look at each: an error page misleads a judge. Send the owner the sheets and go on: their choice wins.
4. **Judges** who built none compare the sheets in pairs with [this prompt](judge.md), twice, with the sides swapped. An answer that changes is a tie.
5. **The most wins is the base.** Take at most two ideas the judges name and redo them in the base's own system. The result must win against the base, or the base stays.
6. **At most two rounds.** What all judges still ask for is fixed. No clear winner: the simplest version.

Trust a judge only after [its test](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-ui-flow/judges.md): the accepted version in 8 of 10 pairs. Test again for a new model or criteria. Without such a judge, keep the simplest version that passes the floor and fits the taste, and say so. [One run](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-ui-flow/trial.md) shows the cost.

## Audit

- **A new screen**: one fresh agent with `better-interface` and the address. It loads its topic skills.
- **A changed screen**: the topic skills that fit, at most three, of `better-ui`, `better-layout`, `better-typography`, `better-colors`, `better-motion`, `better-accessibility` and `better-writing`.
- **Both**: `break-ui` for data, `mobile-native` for drags and fixed parts, `fix-layout-shift` for jumps.

Judge padding by the [x-ray](../../../docs/ui.md#see-the-hidden-boxes). Measure radii, contrast and widths.

## Close

A new page needs this in its `review.md`; the commit check reads it:

```md
Look chosen: <base>, <votes>, <what was taken from the others>

## Screens

| Page | Who opens it and why | States seen | Sizes and themes | Measured |
| --- | --- | --- | --- | --- |
| `apps/dashboard/src/routes/_authed/tasks.tsx` | … | … | … | … |
```

Show the owner the address and pictures. Then the [checks before you finish](../../../docs/ui.md#before-you-finish) and the sdlc review.
