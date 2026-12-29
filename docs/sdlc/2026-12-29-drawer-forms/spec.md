# Spec: a form that creates or changes something opens in a drawer

Status: lane M. Source: the owner, 2026-12-29, in Vietnamese; in short: where it fits, as with the dialogs that create and change things, always prefer a drawer to a plain dialog, for its looks and because it adapts to the window. Record: none. Base: `ffa96a2`. Budget: R1 by two readers, at most two scoped reviews.
Different from what the owner asked: they named Vaul. The Drawer of shadcn for Base UI replaced Vaul with the one of Base UI, which our kit already holds, so no package is added. A question with two answers, such as "Delete?", stays an `AlertDialog`: a swipe must not answer it.

## Requirements

1. `packages/ui/src/components/drawer.tsx` has `ResponsiveDrawer`: under 48rem it comes from the bottom with a handle, from 48rem on it stands at the right side over the full height. It is one component in one place of the tree, so a window that crosses the width keeps what was typed. `DrawerBody` scrolls; the header and the footer stay. In a window too low for that, everything scrolls together.
2. "New project" uses it. All of `apps/web/e2e/new-project.spec.ts` stays as it is and passes.
3. It closes by a swipe, by a press outside, by Escape and by "Cancel". While it sends, none of them closes it, and after a swipe it stands in its place again.
4. A swipe, a press outside or the Back gesture of Android can be an accident, so the text is there when it opens again. "Cancel" and Escape throw it away as before.
5. The text on a phone is 16 px in a field, so that iOS does not zoom. The keyboard of a phone does not cover the field: `Drawer.VirtualKeyboardProvider` of Base UI.
6. The focus goes into the drawer, stays there, and returns to the button.
7. The next agent finds the rule: lint refuses `dialog` and `sheet` of `packages/ui` in an app and names what to use, `docs/ui.md` has the choice in "Group things", and `docs/product/design-system.md` holds the owner's decision.

Proved by: `apps/web/e2e/drawer.spec.ts` for 1 and 3 to 6, `apps/web/e2e/state-boxes.spec.ts`, `apps/web/e2e/access.spec.ts` for the low window, `tooling/__tests__/lint-boundaries.test.ts` for 7, and pictures of both sizes in both themes.

## Areas of concern

- The keyboard of a real phone: `unproven, accepted`. Chromium on a desktop has none; the part comes from Base UI and only a phone shows it.
- One field in a panel of full height leaves room under it. The owner prefers one pattern for all such forms, and the next ones have more fields.
- `Sheet` stays for the menu of the sidebar, which is no form.
- The dashboard loads the gesture code with the two pages that have the button. The size is measured.
