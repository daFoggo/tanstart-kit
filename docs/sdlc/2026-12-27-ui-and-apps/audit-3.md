# Audit round 3: interface, features and flows

Tree: `a2e73ab`, development servers. Two fresh Claude Opus 5.6 reviewers at high effort: the look and every corner (L), and flows with access (F). The verifier (V) used production builds of the same commit.

| #   | Finding                                                                                                   | From   | Fix                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| 1   | **Must.** What one person typed is saved in the account of the person who signed in from a second window  | F1     | each call names the user on the screen; `requireUser` refuses another one, the page reloads |
| 2   | Should. With reduced motion the menu of a phone still jumps 40 px                                         | L1     | the offsets apply only without reduced motion                                               |
| 3   | Should. "Look for it in the list" is untrue when the list is searched, sorted or on another page          | F2     | closing the dialog opens the list without search                                            |
| 4   | A session that is gone while the dialog is open: the sign-in does not say why                             | V (T6) | a write without a session always says that it has ended                                     |
| 5   | A focused button has two outlines                                                                         | L2     | only the ring stays                                                                         |
| 6   | In forced colors the tooltip has no edge and the menu no divider                                          | L3     | both have                                                                                   |
| 7   | The search field is 3 px from the side of its frame and 4 px from the top                                 | L4     | 3 px on both                                                                                |
| 8   | Keycloak: the label of a wrong field stays black, English capitals differ from ours, a link is 18 px high | L5-L7  | as on our sign-in                                                                           |
| 9   | Without JavaScript the sign-in is dead and does not say why                                               | F4     | it says so                                                                                  |
| 10  | Without a connection, sign-out and theme only say "Try again"                                             | F6     | they name the connection                                                                    |

Each has a browser test that failed on the old code, except 5, 6, 7 and the first and last part of 8, which were looked at in the running pages. The test for 2 first looked for the wrong element; it was corrected and then seen to fail with the old class (-40 px).

## Rulings

- F3, the unsaved display name is lost when the language changes: stays. A browser question on leaving, for one short field, is worse than typing it again. Cost if wrong: one retyped name.
- F5, error pages are sent with two `<title>` elements: stays. The status is right, and so is the tab once JavaScript runs. Cost if wrong: a wrong tab title for a moment, or without JavaScript.
- L, the pressed theme item has 8 px where 7 would be parallel: ruled in round 2.
