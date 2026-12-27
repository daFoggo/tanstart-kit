# Audit round 2: interface, features and flows

Tree: `6981c9a`, development servers. Five fresh Claude Opus 5.6 reviewers at high effort, who did not see each other's findings: the look (L), the counter-argument (C), break and access (B), features and flows (F), and, asked for by the owner, every interface rule and every corner radius (R, S and M). Raw counts: must 2, should 22, minor 23. Several found the same thing; the tables hold them merged.

## Must

| #   | Finding                                                                                                                       | From | Fix                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------- |
| 1   | In forced colors the chosen menu item, language and theme cannot be read. The fix of round 1 caused it                        | B1   | those items keep the system colors we name for them        |
| 2   | Someone else signs in in a second tab: the first shows the new person, with the unsaved text and the name of the previous one | F1   | the content is keyed by the user, so it starts again empty |

## Should

| #   | Finding                                                                                                       | From           | Fix                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------- |
| 3   | The search field has a radius of 10 px, 4 px inside a corner of 18                                            | R1, L6         | `InputGroup` `variant="panel"`, 14 px                                                     |
| 4   | The sidebar button, the buttons inside a field and the menu items have a radius that fits no neighbour        | R2, R3, R5     | 8 px, 6 px and 6 px                                                                       |
| 5   | The focus ring of a table is cut at the corners of the card                                                   | R4             | the table takes the radius of the corners it touches                                      |
| 6   | Closing the dialog while it sends hides a failure                                                             | F2             | it stays open until the answer is there                                                   |
| 7   | "Check before you try again" stands over the list it means, and closing loses the text                        | C2             | the text says what to do, and closing keeps the draft                                     |
| 8   | The first visit to a page without a connection shows the browser's error page, or says that the fault is ours | F3             | the code of all pages loads after the first page; a failed import counts as no connection |
| 9   | After a successful retry on the overview the focus is lost and nothing is announced                           | B2             | the title of the list gets the focus                                                      |
| 10  | On a phone a hidden tooltip takes the first Escape                                                            | B3             | no tooltip where the label is visible                                                     |
| 11  | Menus, dialogs, cards and frames have no edge in forced colors                                                | L5, S6         | one outline rule in `globals.css`                                                         |
| 12  | The whole password field turns grey while its button waits for the page                                       | L1             | the look follows the input                                                                |
| 13  | Menu items have no pointer cursor                                                                             | L2             | they have                                                                                 |
| 14  | The phone menu ignores its own width                                                                          | L3             | the width applies                                                                         |
| 15  | The switches in Preferences are icons and codes without words                                                 | L4             | names beside them                                                                         |
| 16  | An unanswered change of the display name says "may already be saved", where trying again is harmless          | C1             | its own text                                                                              |
| 17  | "Name taken" and "not accepted" do not say what to do                                                         | C3             | they do                                                                                   |
| 18  | The language setting does not say how long it lasts                                                           | C6             | it does                                                                                   |
| 19  | The guide does not say when a page uses a table, a setting row or its own route                               | C5, part of C4 | `docs/ui.md`, `docs/add-a-feature.md`                                                     |
| 20  | Numbers in tables do not line up                                                                              | S7             | tabular figures                                                                           |

## Minor

| #   | Finding                                                                                      | From       | Fix                                                  |
| --- | -------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------- |
| 21  | The page links stand under a list of one page                                                | C8, L10    | shown with more than one page; the count stays       |
| 22  | The sentence under "Users" repeats the title                                                 | C7, L12    | deleted                                              |
| 23  | The sign-in stands lower than the landing                                                    | L7         | same place                                           |
| 24  | The account menu does not separate name and email                                            | L8         | the email is muted; one separator                    |
| 25  | Failures stand in three different places                                                     | L9, B5     | above the button; in the sidebar over the full width |
| 26  | The error reference breaks over two lines                                                    | L11        | smaller type                                         |
| 27  | A long menu does not show that it scrolls, and scrolling goes on in the page                 | B4, M5     | a fade and a thin bar; contained                     |
| 28  | Menu items lose their outline in forced colors                                               | B6         | they keep it                                         |
| 29  | The display name cannot be saved while the sign-in service is down, although it needs none   | F4         | `requireUser`                                        |
| 30  | The landing shows the previous person for up to 30 s                                         | F5         | read again on every focus                            |
| 31  | "Your session has ended" is not marked as a note                                             | F6         | `role="note"`                                        |
| 32  | Sort icons miss their slot, the dialog grows too much, tap flash and font smoothing are left | M1, M2, M3 | set                                                  |

## Rulings

1. **C4, Account stays in the main menu.** The owner settled the layout. The coordinator asks at the end whether it should move. Cost if wrong: one menu entry more than needed.
2. **R7, an item of 8 px in a toggle of 10 px stays.** The gap is 2 px, and this is the geometry of shadcn. Cost if wrong: nobody will see it.
3. **M3, no `theme-color`.** The meta tag needs a color value, a second copy of a token. Cost if wrong: the bar of a phone browser has its own grey.
4. **M4, the scrolling table keeps its `tabindex`.** Not every browser lets the keyboard reach a scrolling area by itself, and the reviewer could not show a harm. Cost if wrong: one extra Tab stop.
5. **M6, "Something went wrong" and "The email or password is wrong." stay.** The first is a title with a sentence that helps below it, the second must not say which one is wrong. Cost if wrong: a slightly vague title.
6. **M7, no second way to create a project on the empty overview.** "All projects" stands right above. Cost if wrong: one click more.
7. **B7, no menu without JavaScript below 768 px.** All pages have an address, and the shell needs JavaScript for more than the menu. Cost if wrong: a person without JavaScript on a phone moves by address.

## After the fixes

All findings are fixed except the rulings. Seen by eye while checking, and fixed too:

- On a phone the hint of a setting was cut after two lines, and at 320 px its column was 29 px wide. The control now goes below the text. `layout.spec.ts` measured only widths; it now finds cut lines as well, and four sizes failed before the fix.
- The search field was 1 px narrower than the card below it on each side.
- The text for a refused value blamed the service, although the form itself uses it too: "This value is not accepted. Try another one."

Seen by hand (Playwright pictures of the development server): projects, preferences and the account menu in light, dark and real forced colors at 1280 px; preferences at 390 and 320 px. **Not seen by eye:** reduced motion, browser zoom, a production build.
