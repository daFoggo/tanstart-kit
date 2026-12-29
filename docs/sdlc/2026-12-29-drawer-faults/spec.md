# Spec: faults of the drawer that the first shop on the kit found

Status: lane M. Source: the shop that brought the drawer of `8358acb` into its dashboard, 2026-12-29. Record: none. Base: `309225e`. Budget: R1 and at most two scoped reviews.
Different from what the owner asked: nothing. Fault 1 does not show on the screen in the kit; its cause does, and that is fixed.

## Requirements

1. `useIsMobile` gives the right answer in the first render of a component that mounts in the browser. On the server and while the page hydrates it still says "wide".
2. A drawer that is mounted already open slides in like one that is opened, and its overlay fades in.
3. Nothing that Android's Back does closes a drawer with a form while the app says that it stays. `ResponsiveDrawer` needs `open` and `onOpenChange`, and refuses `defaultOpen`.
4. A drawer that opens without a trigger gives the focus to the panel on a device whose main pointer is a finger, and to its first field elsewhere.
5. With less motion the drawer fades where it is, on opening and on closing.
6. The handle has at least 3:1 on the drawer in both themes, the value of WCAG 1.4.11 for parts of a control.

Proved by: `apps/web/e2e/drawer.spec.ts` for 1 to 5, `packages/ui/src/__tests__/drawer.test.ts` with `pnpm check` for 3, `packages/ui/src/__tests__/tokens.test.ts` for 6.

## Design

- The kit has no page that mounts an open drawer. The second build of the dashboard, which only the tests use, gets one: `apps/web/e2e/broken/dashboard/mounted-drawer.tsx`.
- 2 uses `@starting-style`, because Base UI sets `data-starting-style` only on a change of `open`.
- 3 is a type and not code. Base UI takes the power from `cancel()` on purpose when the browser does not let it cancel, as a native `<dialog>` does. A drawer whose `open` stays true does not close then.
- `Drawer` itself stays as shadcn has it. Apps use `ResponsiveDrawer`.

## Areas of concern

- A real phone: `unproven, accepted`. Back is a `CloseWatcher` that the test replaces, a finger comes from Chromium.
- After a Back that cannot be cancelled, the real browser has destroyed its watcher, so a third one leaves the page: `unproven, accepted`, only a phone shows it.
- A laptop with a touch screen has a fine main pointer, so a finger there still puts the focus in the field when there is no trigger.
