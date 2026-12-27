# Audit round 1: interface, features and flows

Tree: `411236c`, development servers. Four fresh Claude Opus 5.6 reviewers at high effort, who did not see each other's findings: the look (L), the counter-argument (C), break and access (B), features and flows (F). Raw counts: must 3, should 25, minor 21. Several found the same thing; merged they are 3 must, 21 should and 17 minor.

## Must

| #   | Finding                                                                                                                                                     | From   | Fix                                                                                  |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------ |
| 1   | After an ended session, pointing at a link or moving the focus over it opens the sign-in and loses unsaved text                                             | B1, F6 | the dashboard does not load a page before the click                                  |
| 2   | "This may already be saved. Check before you try again" leads to a list that does not show the saved project, for 30 s. The display name has the same fault | F1     | both writes read again after a failure too                                           |
| 3   | In forced colors most controls show no focus                                                                                                                | B2     | an outline for that mode wherever a ring marks the focus; a test over all components |

## Should

| #   | Finding                                                                                                                           | From     | Fix                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------- |
| 4   | A second tab shows and acts for the previous person for up to 30 s                                                                | F2       | the user is read again on every focus; another user empties the rest of the cache                     |
| 5   | A session that the service ended leads to a sign-in without a word                                                                | F3       | the sign-in says that the session has ended                                                           |
| 6   | Back after signing in, or `/login` while signed in, shows an empty form                                                           | C4, F4   | the sign-in replaces its entry; a signed-in visitor goes on to the return address                     |
| 7   | The focus falls to the page when a pressed button disables itself                                                                 | B3, F5   | pending buttons keep the focus; the failure of the overview stays while it tries again                |
| 8   | Search, sort and page changes are silent for a screen reader                                                                      | B4       | the line with the count is a status and always there                                                  |
| 9   | The chosen theme barely differs in dark                                                                                           | B5, L-M2 | a border that reaches 3:1                                                                             |
| 10  | The dialog is cut on a short viewport                                                                                             | B6       | a maximum height, and it scrolls                                                                      |
| 11  | The sidebar button does not say whether the menu is open                                                                          | B7       | `aria-expanded`                                                                                       |
| 12  | The sidebar has another tone than the content                                                                                     | L1       | the same token value in both themes                                                                   |
| 13  | The search field looks disabled in light                                                                                          | L2       | the fill of a card                                                                                    |
| 14  | In dark a card sinks into its frame                                                                                               | L3       | the tray is darker than the card                                                                      |
| 15  | A mistyped dashboard address loses the shell                                                                                      | L4       | the 404 keeps the shell for a signed-in person                                                        |
| 16  | A search without a result has no icon and no way on; the empty overview is a bare line; the guide calls the landing a `StatePage` | L5       | icon and "Clear search"; `Empty`; spec and guide corrected                                            |
| 17  | The bar with "Save" dominates Preferences                                                                                         | L6       | the button stands below its field                                                                     |
| 18  | "All projects" looks like text; on a phone two of three sort links have no icon                                                   | L7       | a chevron; the icons are back, with a shorter Vietnamese heading                                      |
| 19  | The sign-in jumps when it fails                                                                                                   | L8       | a fixed distance from the top                                                                         |
| 20  | "Home" names two places                                                                                                           | L9, C5   | the dashboard says "overview"                                                                         |
| 21  | The sign-in never says which product it is                                                                                        | L10      | the name of the app under the title                                                                   |
| 22  | The guides lead the author of a third page into mistakes                                                                          | C1       | `PageHeading` in the guide and in the lint hint; links between the two recipes; wrong lines corrected |
| 23  | The second list copies the first                                                                                                  | C2       | `TablePages` decides about its links; one function for the last page                                  |
| 24  | "Name saved", and after a sign-out it is gone without a warning                                                                   | C3       | the hint says it                                                                                      |

## Minor

| #   | Finding                                                                  | From     | Fix                                                       |
| --- | ------------------------------------------------------------------------ | -------- | --------------------------------------------------------- |
| 25  | Account shows the key `password`                                         | C6, L-M7 | a text for a password, the name of the provider otherwise |
| 26  | The overview offers a retry after a refusal                              | C7       | no button for a 403                                       |
| 27  | Texts that both apps share have drifted                                  | C8       | made equal; a test keeps them so                          |
| 28  | Each form repeats the same precaution, and the sign-in forgot it         | C9       | codebase audit, with the form module                      |
| 29  | A project name cannot be changed, and the dialog does not say so         | C10      | ruling 1                                                  |
| 30  | The footer of a frame misses the text edge                               | L-M1     | the same padding as the header                            |
| 31  | Table rows react to the pointer but do nothing                           | L-M3     | no hover on a row                                         |
| 32  | Missing values are as loud as real ones                                  | L-M4     | muted                                                     |
| 33  | "Try again" stands twice on the overview; the failure looks like a field | L-M5     | shorter text; a red tint                                  |
| 34  | The error reference is hard to copy                                      | L-M6     | mono, on its own line                                     |
| 35  | The folded sidebar is 2 px off                                           | L-M8     | the button has the size of the icons                      |
| 36  | Vietnamese tone marks follow two rules                                   | L-M9     | "Tuỳ chọn"                                                |
| 37  | An unnamed image on error pages                                          | B8       | hidden from the accessibility tree                        |
| 38  | Right-to-left names are scrambled inside a sentence                      | B9       | ruling 2                                                  |
| 39  | The initial of a name can be half a character                            | B10      | the first whole character                                 |
| 40  | A table that scrolls is an unnamed stop                                  | B11      | a named group                                             |
| 41  | On a phone, Tab runs upwards in the dialog                               | B12      | the order of the markup                                   |
| 42  | A test looks for a cookie name that does not exist                       | F7       | the real name                                             |

The finding about the numbers of the spec (F8) was fixed in `61cb4c4`, before the report arrived.

## Rulings

1. **29, no hint.** Projects are the example of a list and a form. Whether a name can change is a rule of the real backend, and a sentence about a missing feature would have to be deleted in the first product. Cost if wrong: a person learns late that a typing error stays.
2. **38, no isolation.** The apps speak English and Vietnamese. An Arabic name in a sentence moves a closing mark; no letter is lost. Cost if wrong: one misplaced mark; `bdi` or isolates in the messages would fix it when a right-to-left language arrives.

## Coverage

Free memory was 0.1 to 0.4 GB, so the Orca browser stopped drawing after a few minutes. L judged printed pages, the others text, measurements and the accessibility tree. **Nobody looked at** overview, account, users, the menu, the sheet and the dialog in dark, at 200% zoom by eye, at real forced colors, a production build, Keycloak or Redis. Round 2 starts there.

## After the fixes

All findings are fixed except 28 (codebase audit) and the two rulings. Seen while fixing:

- A guest on an unknown dashboard address got a 500 in the first version of fix 15, because the query held a redirect that cannot be sent with the page. The query is removed first.
- "Clear search", "Previous" and the sort links were marked as the open page, so they looked chosen. They now compare the whole address (`projects.spec.ts`, "only the menu marks the page that is open").

Checks: `pnpm check`, `pnpm knip` and all unit tests pass (ui 54, core 119, auth 83, dashboard 40, web 49, tooling 209). Browser tests: 265 passed, 0 failed. Seen by hand: projects, overview, account and 404 at 390 px, dark, Vietnamese; the dialog at 390 px; the ended session, the failed overview and the account menu at 1280 px, dark; projects, the empty search and preferences at 1280 px, light.
