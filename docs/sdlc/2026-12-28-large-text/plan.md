# Plan: large text and Vietnamese sign-in texts

Spec: [spec.md](spec.md). Base: `883f449`. Lane L (shared components, both apps, the Keycloak theme), built inline.
Budget: R1 with the verifier, then at most two scoped reviews.

**Standards** for every task: `.claude/rules/features.md`, `docs/ui.md`, comments say only why.

## Seen on the unchanged code

- Requirement 1: text of the browser at 32 px, `/dashboard/account`. At 768, 1024, 1280 and 1440 px there is no navigation, no account menu and no sign-out, also after a click on the menu button. At 1600 px, where both checks agree, all work.
- Requirement 2: Preferences is up to 159 px too wide, the page with the account menu open 228 px, and the close button of the phone menu is outside the window. The 38 pages of the Keycloak theme already fit at 320 and 390 px, so their test cannot fail first.

## Tasks

1. **One width.** `packages/ui/src/hooks/use-mobile.ts` asks `(width < 48rem)`, the opposite of Tailwind's `md`, and takes the answer from the query. Test: `apps/web/e2e/layout.spec.ts`, four widths, text at 32 px.
2. **Phone menu, account menu, Preferences.**
   - `sidebar.tsx`: `max-w-full` on the sheet. `user-menu.tsx`: the minimum width counts from `md` only; below it the menu is as wide as its button.
   - `toggle-group.tsx`: only our own `segmented` variant may grow in height and break a long name. `theme-switch.tsx` wraps where the names are shown; the three icons stay in one row, seen by eye on web's first page at 320 px.
   - `packages/core/src/components/language-switch.tsx`: `flex-wrap` here, not in `button-group.tsx`, so shadcn's component stays as it is. This departs from the measured diff: a group with an input in it would have wrapped instead of shrunk.
   - Tests: `layout.spec.ts`, two widths, two languages, menus open, each control clicked; `keycloak-pages.spec.ts`, for the coordinator to run.
   - `button.tsx`: a size `wrap` for a button as wide as its card, used for "Open dashboard" and the sign-in with a provider. Every other button keeps its one line.
3. **Texts.** `i18n.vi.ts` and `i18n.ts`, the list in `review.md`. Tests: `i18n.test.ts`.

## Risks

- A wrap at normal size: 512 pictures before and after, 320 to 1280 px, both languages and themes, menus and dialog open.
- A jump while loading: the layout shift is measured before and after.
