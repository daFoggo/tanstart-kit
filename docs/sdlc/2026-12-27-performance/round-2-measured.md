# Review of round 2, by measurement

Copied from a temp folder on 2026-12-28. The builds, runs and scripts it names were not kept.

Commit `d371bf5`. All builds and changes were made in `exp2/rv` and `exp2/out/r2v-*`; the repository is untouched. Raw runs: `data/r2/r2v-*.json`. Scripts: `scripts/r2v-*.mjs`.

**How far to trust the times.** Other work ran on this machine. For the click and tap comparisons a run counts only when a fixed loop took at most 24 ms before and after it (idle: 17 to 18). That left 5 to 9 of 11 runs per variant. Layout shift does not depend on this.

| Finding                                   | Verdict                                   | Evidence                                                                                                                                                                                                                                                                                                 | Right fix                                                                                                                                                                                       | Gain                                                                    | Now or leave                                                                                                                                                                                 |
| ----------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Long project name                      | CONFIRMED, and wider than reported        | Backend 1500 ms, two runs each. 100 characters, the limit of the app's schema: 0.201 and 0.203 at 320 px, 0.111 to 0.127 at 390. An ordinary name of 43 characters with spaces: 0.072 and 0.083 at 320, 0.073 and 0.078 at 390. 14 characters: 0.031 to 0.033 and 0.017. The fake backend sets no limit. | None that is small and complete. `line-clamp-2` works for the number, but there is no project page and the row has nothing to focus, so the full name could not be reached by touch or keyboard | clamp: 0.031 to 0.033 at 320, 0.035 to 0.036 at 390                     | **Leave.** It cuts even the 43-character name for good. The shift is the new row the person asked for, and counts only when the answer takes over 500 ms. Revisit when a project page exists |
| 2. Navigating from the phone menu, 200 ms | PARTLY                                    | Slow: confirmed. "144 on a fresh page": refuted. Same server, random order, medians: fresh 208, after 2 s 204, menu opened twice 196, whole sweep 200, menu open 2 s 224. No earlier interaction explains it; the 144 was not reproduced                                                                 | None found. `keepMounted`: click 208 to 184, tap 216 to 224. Closing in `startTransition`: click 208 to 208, tap 216 to 200. Both together: 192 and 184                                         | all inside the spread (±48 to ±520)                                     | **Leave, and record it as at or just over the target.** `requestAnimationFrame` (round 2: 24 ms) is not allowed: lint bans it by name in `vite.config.ts`. It was not measured again         |
| 3. Opening the phone menu, 136 ms         | CONFIRMED                                 | click 136 (8 runs) to 88 (5); tap 136 (8) to 96 (9)                                                                                                                                                                                                                                                      | `keepMounted`, 4 lines in vendored code                                                                                                                                                         | 48 and 40 ms; the spread was ±64 and ±16 for click, ±56 and ±80 for tap | **Leave by the owner's rule:** it meets 200 ms, and the code does not get simpler. It is safe if the owner wants it, see below                                                               |
| 4. Preferences at 200% text               | CONFIRMED, and the worse fault was missed | Preferences: page 415 px wide (English), 479 (Vietnamese) at 320 and 390 px. **New: the phone menu is 576 px wide**, so its close button and most of the theme switch are off screen, out of reach. The account menu widens the page to 548 px                                                           | the diff below, four files                                                                                                                                                                      | no page wider than the window in any of the checked states              | **Fix now**, accessibility                                                                                                                                                                   |
| 6. Alert in the dialog, 0.0128            | not measured again                        | reported number is a quarter of the target                                                                                                                                                                                                                                                               | none                                                                                                                                                                                            | -                                                                       | Leave                                                                                                                                                                                        |
| 7. Clearing a search, 112 ms              | PARTLY                                    | 10 dates cost 3.2 ms (15 runs, 4x CPU), 43.9 ms in the very first run; with one formatter 0.1 ms. That was an empty page, not the app, so 13.3 ms under the profiler is not disproved, but it is not the usual cost                                                                                      | none                                                                                                                                                                                            | the 16 ms gain of round 2 was not measured again                        | Leave: it meets the target and the fix adds code                                                                                                                                             |
| Outliers of 392 to 960 ms                 | NOT PROVEN either way                     | see below                                                                                                                                                                                                                                                                                                | -                                                                                                                                                                                               | -                                                                       | Do not call them stalls of Chromium                                                                                                                                                          |

## The outliers

- Round 2's proof does not hold. It says the handler took 1.0 to 1.7 ms, but that is the handler of `pointerdown`. The click's own work sits in the remaining time and was not saved.
- 400 clicks on an empty page in the same headless Chromium at 4x CPU: none over 200 ms. So Chromium does not stall by itself there.
- Our runs had them too, of two kinds. Navigation: 392 to 536 ms, of which 317 to 476 ms was the click handler, so script ran slowly. Two taps of 712 ms waited 509 and 620 ms before the handler began.
- Most came while the fixed loop was slow, which points to load on the machine. Four came in runs that passed the gate, so load is likely, not proven.

## `keepMounted`: what was checked

The same for click and tap, and equal to today's build unless stated:

- Focus goes to the button in the menu on opening, back to the button on Escape, and to the title after a navigation. The backdrop closes it. Scrolling is locked while open and free after.
- Closed: no navigation, dialog or link by role, nine Tabs never enter it, no duplicate id. **Different:** `getByText("Projects")` finds the hidden text (1 instead of 0), and the page keeps 170 nodes instead of 82.
- The current page is marked after a navigation. Resizing to desktop shows one menu and frees scrolling. Signing out from inside works. The HTML from the server is the same size (49,212).
- Browser tests in the copy, ports moved to 43xx, with `keepMounted` and most of the fix for finding 4 (not yet `md:min-w-56`): 285 passed.
- It is our vendored shadcn component. `docs/ui.md` allows changing `packages/ui`; a passed-through prop is fine there.

## Finding 4: what was checked

- 100% text: 50 of 50 screenshots are identical to today's build (320, 390 and 1280 px, both languages, six pages, dialog, phone menu, account menu).
- 200% text, 320 and 390 px, both languages: the same states; sign-in and landing were checked on today's build and are fine. No page is wider than the window.
- Looked at by eye. Two blemishes stay at 200%: the Vietnamese theme switch sticks out of its card by about 17 px at 320 px, still inside the window; and the second language button has no left border when it wraps.
- Menu entries are 4 px taller than their 64 px box at 200%; nothing looks cut.
- Browser tests with exactly this diff (`access`, `dashboard`, `layout`, `preferences`, `theme`): 91 passed. `vp check` on the touched folders passes.
- No test guards 200% text yet. `layout.spec.ts` is the place: set the root font size to 200% and expect no page wider than the window, with the phone menu open too.

## Diff to apply: finding 4

```diff
diff --git a/apps/dashboard/src/features/auth/components/user-menu.tsx b/apps/dashboard/src/features/auth/components/user-menu.tsx
index 6ce697b..b49a38f 100644
--- a/apps/dashboard/src/features/auth/components/user-menu.tsx
+++ b/apps/dashboard/src/features/auth/components/user-menu.tsx
@@ -49,7 +49,7 @@ export function UserMenu() {
             <SidebarUser name={user.name} detail={user.email} />
             <IconSelector aria-hidden="true" />
           </DropdownMenuTrigger>
-          <DropdownMenuContent side="top" align="start" className="min-w-56">
+          <DropdownMenuContent side="top" align="start" className="md:min-w-56">
             <DropdownMenuGroup>
               <DropdownMenuUser name={user.name} detail={user.email} />
             </DropdownMenuGroup>
diff --git a/packages/ui/src/components/button-group.tsx b/packages/ui/src/components/button-group.tsx
index db9f102..37ee31c 100644
--- a/packages/ui/src/components/button-group.tsx
+++ b/packages/ui/src/components/button-group.tsx
@@ -6,7 +6,7 @@ import { cn } from "cn"
 import { Separator } from "@workspace/ui/components/separator"

 const buttonGroupVariants = cva(
-  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-lg [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
+  "flex w-fit flex-wrap items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-lg [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
   {
     variants: {
       orientation: {
diff --git a/packages/ui/src/components/sidebar.tsx b/packages/ui/src/components/sidebar.tsx
index 1455f22..daf13d8 100644
--- a/packages/ui/src/components/sidebar.tsx
+++ b/packages/ui/src/components/sidebar.tsx
@@ -186,7 +186,7 @@ function Sidebar({
           data-sidebar="sidebar"
           data-slot="sidebar"
           data-mobile="true"
-          className="bg-sidebar p-0 text-sidebar-foreground data-[side=left]:w-(--sidebar-width) data-[side=right]:w-(--sidebar-width) [&>button]:hidden"
+          className="max-w-full bg-sidebar p-0 text-sidebar-foreground data-[side=left]:w-(--sidebar-width) data-[side=right]:w-(--sidebar-width) [&>button]:hidden"
           style={
             {
               "--sidebar-width": SIDEBAR_WIDTH_MOBILE,
diff --git a/packages/ui/src/components/toggle-group.tsx b/packages/ui/src/components/toggle-group.tsx
index 57f7b83..f312f0b 100644
--- a/packages/ui/src/components/toggle-group.tsx
+++ b/packages/ui/src/components/toggle-group.tsx
@@ -40,7 +40,7 @@ function ToggleGroup({
       data-orientation={orientation}
       style={{ "--gap": spacing } as React.CSSProperties}
       className={cn(
-        "group/toggle-group flex w-fit flex-row items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[variant=segmented]:rounded-lg data-[variant=segmented]:bg-secondary data-[variant=segmented]:p-[3px] data-[variant=segmented]:data-horizontal:h-8 data-vertical:flex-col data-vertical:items-stretch",
+        "group/toggle-group flex w-fit flex-row flex-wrap items-center gap-[--spacing(var(--gap))] rounded-lg data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[variant=segmented]:rounded-lg data-[variant=segmented]:bg-secondary data-[variant=segmented]:p-[3px] data-[variant=segmented]:data-horizontal:min-h-8 data-vertical:flex-col data-vertical:items-stretch",
         className
       )}
       {...props}
@@ -70,7 +70,7 @@ function ToggleGroupItem({
       data-size={context.size || size}
       data-spacing={context.spacing}
       className={cn(
-        "shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-l-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-r-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t data-[variant=segmented]:h-full data-[variant=segmented]:min-w-7 data-[variant=segmented]:flex-auto data-[variant=segmented]:rounded-md data-[variant=segmented]:px-2",
+        "shrink-0 group-data-[spacing=0]/toggle-group:rounded-none group-data-[spacing=0]/toggle-group:px-2 focus:z-10 focus-visible:z-10 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-end]:pr-1.5 group-data-[spacing=0]/toggle-group:has-data-[icon=inline-start]:pl-1.5 group-data-horizontal/toggle-group:data-[spacing=0]:first:rounded-l-lg group-data-vertical/toggle-group:data-[spacing=0]:first:rounded-t-lg group-data-horizontal/toggle-group:data-[spacing=0]:last:rounded-r-lg group-data-vertical/toggle-group:data-[spacing=0]:last:rounded-b-lg group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-l-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-l group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t data-[variant=segmented]:h-auto data-[variant=segmented]:min-w-7 data-[variant=segmented]:flex-auto data-[variant=segmented]:self-stretch data-[variant=segmented]:rounded-md data-[variant=segmented]:px-2",
         toggleVariants({
           variant: context.variant || variant,
           size: context.size || size,
```

## Only if the owner wants finding 3 anyway

```diff
diff --git a/packages/ui/src/components/sheet.tsx b/packages/ui/src/components/sheet.tsx
index 3d70d42..6b265c0 100644
--- a/packages/ui/src/components/sheet.tsx
+++ b/packages/ui/src/components/sheet.tsx
@@ -39,13 +39,15 @@ function SheetContent({
   children,
   side = "right",
   showCloseButton = true,
+  keepMounted = false,
   ...props
 }: SheetPrimitive.Popup.Props & {
   side?: "top" | "right" | "bottom" | "left"
   showCloseButton?: boolean
+  keepMounted?: boolean
 }) {
   return (
-    <SheetPortal>
+    <SheetPortal keepMounted={keepMounted}>
       <SheetOverlay />
       <SheetPrimitive.Popup
         data-slot="sheet-content"
diff --git a/packages/ui/src/components/sidebar.tsx b/packages/ui/src/components/sidebar.tsx
index 1455f22..12a4bb6 100644
--- a/packages/ui/src/components/sidebar.tsx
+++ b/packages/ui/src/components/sidebar.tsx
@@ -182,6 +182,7 @@ function Sidebar({
     return (
       <Sheet open={openMobile} onOpenChange={setOpenMobile} {...props}>
         <SheetContent
+          keepMounted
           dir={dir}
           data-sidebar="sidebar"
           data-slot="sidebar"
```

## Not measured

- Finding 6; the interaction gain in finding 7; `requestAnimationFrame` in finding 2; findings 5 and 8.
- `keepMounted`: hydration in development, first-load times, a real screen reader. A folded sidebar and reduced motion only through the browser tests.
- A real phone, or a browser's own text-size setting: 200% was set as the root font size.
- The full browser suite, `pnpm knip` and `pnpm test` on the diff.
- The first two runs for finding 2 (`r2v-nav-cause`, `-cause2`) had no quiet gate; they are kept but not used for the medians above.

## Skills read

`better-layout` and `better-accessibility`: the main file of each. `shadcn`: the first 150 lines. Also `docs/ui.md`, `docs/tables.md`, `.claude/rules/features.md`. Not read: `docs/data.md`.
