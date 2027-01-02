---
name: ui-flow
description: The order of interface work here - build, compare pictures with the design reference, fix or explain each difference, then tests and records. Use before you add or change a page, a component, a layout, a theme or a look, and when you review one.
---

# Interface work

**A small change** (text, spacing, one color; no new screen, component or state): look at it before and after, and skip the rest.

Otherwise, in this order:

1. **Build the screen**, with every state of [the guide](../../../docs/ui.md#build-a-screen), in the running app. Load `shadcn` and `tanstart-base`; `ui-research` for a pattern we do not have; `build-design` for a given design.
2. **Put a full-page picture beside the design reference**, at 1440 and at 390 px. The reference is the design you were given; without one, the page it follows and [the owner's taste](../../../docs/product/design-system.md).
3. **Fix each difference, or write it down with its reason.** Look at the whole page first: structure, spacing, size, type, color.
4. **Only then** the e2e tests and the record.

A new screen then gets one reading with `better-interface`. A change takes at most three of `better-ui`, `better-layout`, `better-typography`, `better-colors`, `better-motion`, `better-accessibility` and `better-writing`. `break-ui` is for data, `mobile-native` for drags and fixed parts, `fix-layout-shift` for jumps. [This repository wins](../../../docs/ui.md#when-a-skill-and-this-repository-disagree) over a skill.

Each correction by the owner goes to the taste page, with their reason.

## Close

A new page needs this in its `review.md`; the commit check reads it:

```md
## Screens

| Page | Who opens it and why | Beside what | Differences kept, and why |
| --- | --- | --- | --- |
| `apps/dashboard/src/routes/_authed/tasks.index.tsx` | … | … | … |
```

Show the owner the address and the pictures. Then the [checks before you finish](../../../docs/ui.md#before-you-finish).
