# Review: the board and the shared components

Base: `ef62711`. Snapshot: 17a4d09b665e1b671f8a3e717acf4ad30c41f30f (for the next round: review-package.mjs ef62711 --since 17a4d09b665e1b671f8a3e717acf4ad30c41f30f)

## R1, full: 0 must, 4 should, 4 minor

| #   | Level  | Finding                                                    | Status                                                 |
| --- | ------ | ---------------------------------------------------------- | ------------------------------------------------------ |
| 1   | Should | `team-access.tsx`: Undo restores the whole old list        | fixed                                                  |
| 2   | Should | `overlay-actions.tsx`: a project can be renamed to nothing | fixed                                                  |
| 3   | Should | `.vscode/settings.json` is in the package                  | Ruling: not part of this change, never staged. No cost |
| 4   | Should | No test opens `/board` or proves the nonce wiring          | fixed                                                  |
| 5   | Minor  | `chart.tsx`: `theme` colors ignore the system dark mode    | fixed                                                  |
| 6   | Minor  | `calendar.tsx`: `data-day` depends on the machine's locale | fixed                                                  |
| 7   | Minor  | `plan-usage.tsx`: a calm notice has `role="alert"`         | fixed                                                  |
| 8   | Minor  | `docs/ui.md`: count of disabled rules is out of date       | fixed                                                  |

## UI skills, each run in full on the running app

| #   | Process                            | Finding                                                                           | Status |
| --- | ---------------------------------- | --------------------------------------------------------------------------------- | ------ |
| 9   | `/interface-review`                | Slider showed no focus                                                            | fixed  |
| 10  | `/interface-review`                | "Copy link" of a file was only in a context menu                                  | fixed  |
| 11  | `/interface-review`                | Movement ignored reduced motion                                                   | fixed  |
| 12  | `/interface-review`                | Chart had no name                                                                 | fixed  |
| 13  | `/interface-review`                | File names in the upload list were cut                                            | fixed  |
| 14  | `/interface-review`                | Tables scrolled without a cue                                                     | fixed  |
| 15  | `/interface-review`                | Selected toggles looked almost like the others                                    | fixed  |
| 16  | `/interface-review`                | Time zone field had no button                                                     | fixed  |
| 17  | `/interface-review`                | Placeholder of the command search was 3.69:1                                      | fixed  |
| 18  | `/interface-review`                | Delete dialog stayed open after the answer                                        | fixed  |
| 19  | `/interface-review`                | Focus was lost after Clear, Retry, Remove and an invalid code                     | fixed  |
| 20  | `/interface-review`                | Status text was not announced                                                     | fixed  |
| 21  | `/interface-review`                | `/board` had the title of every other page                                        | fixed  |
| 22  | `/break` on `Item`                 | A long word pushed the row out of its box                                         | fixed  |
| 23  | `/state-machine` on `ProjectsPage` | A long name pushed the owner off the table                                        | fixed  |
| 24  | `/viewport-audit`                  | Inbox names were cut at 320 px. No page scrolls sideways in 12 widths × 12 routes | fixed  |

## R2, scoped: findings 1 to 24 closed, 1 new should

| #   | Level  | Finding                                               | Status |
| --- | ------ | ----------------------------------------------------- | ------ |
| 25  | Should | `team-access.tsx`: a second click on Undo adds a copy | fixed  |

`board.spec.ts` failed on the old code for 1, 2, 10, 11 and 25, and passes now. The verifier passed all five requirements on the production build.

Not checked: screen readers, touch devices, Safari and Firefox.

## R3, scoped: finding 25 closed. Verdict: ship

## Afterwards

The board was a demo and was removed on 2026-12-25 with its tests. The shared components and their fixes stay in `packages/ui`. To see it again: `git show fd3d81d:apps/web/src/features/board/components/board-page.tsx`.
