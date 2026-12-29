# The look of this product

What the owner decided, and why. The values are in `packages/ui/src/styles/globals.css`; this page names them. Each correction by the owner goes here, and into lint or a test when it can be measured.

## In one line

Plain, basic and coherent: "clean, minimal, modern", and "not makeshift and patched together".

## Decided

| Topic              | Decision                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Color              | Indigo (`primary`, `accent`) on neutral greys. Indigo marks the main action, the chosen item and the focus. What the pointer is over is grey (`muted`)                                                                                                                                                                         |
| Borders            | Hairlines. A border that looks heavy is a fault                                                                                                                                                                                                                                                                                |
| Sizes              | Spacing, radius and shadow of shadcn `base-nova`, unchanged                                                                                                                                                                                                                                                                    |
| Groups             | Things that belong together sit in a tray, `Frame`, with panels inside. The radii are concentric: the inner one is the outer one minus the gap                                                                                                                                                                                 |
| Hidden boxes       | A control whose background shows only in a state lines up by its text or icon with the text near it, and the background hangs over. Beside a visible surface it lines up by its box. At rest the eye sees only the text, and an indented word looks like a mistake. Chosen by the agent on 2026-12-29, for the owner to change |
| Dashboard          | The standard shadcn sidebar on one surface with the content. No header, no footer                                                                                                                                                                                                                                              |
| One view           | Each screen fits a window of 1280 x 720 by its design, not by hiding what is too much                                                                                                                                                                                                                                          |
| Language and theme | Two controls that look different from each other. They stand in the footer of the sidebar (hidden when it is folded), on the landing, on the sign-in and in Preferences                                                                                                                                                        |
| Controls           | A pointer cursor on everything that can be clicked                                                                                                                                                                                                                                                                             |
| Entry pages        | Landing, sign-in and the pages of Keycloak share one roomy tray, `Page size="md"` with `Frame size="lg"`, in the middle of the window. Its height follows the content: no cramped little block. One full-width main action under the text                                                                                      |
| The way back       | One ghost button with a chevron above the tray. Never a link with "«" beside the main action, never "Click here"                                                                                                                                                                                                               |
| Windows            | A form that creates or changes something opens in a drawer, not in a plain dialog: from the bottom on a phone, where it can be swiped away, and at the right side of a wide window. A question with two answers stays a small dialog in the middle                                                                             |
| Forms              | Check early, and say what is wrong and how to correct it                                                                                                                                                                                                                                                                       |
| Components         | Only shadcn components in the apps, through `packages/ui`                                                                                                                                                                                                                                                                      |

## References

[hairlineui.com](https://hairlineui.com), [interfaces.dev](https://interfaces.dev) and [loading.dev](https://loading.dev). Study how they wrap and separate groups. Do not copy them.

## Refused

- Pages about the code: "Working examples to build from", "Search, sort and page are in the URL". A page is for the person who opens it.
- Two pages that look the same, as the session page and the role page did. If two pages answer one question, they are one page.
- Decoration that nobody asked for.
- Wrong corner radii, and controls of different sizes side by side.
- A header and a footer that repeat the same menu.

What was wrong with the first interface, page by page: [old-interface-judged.md](https://github.com/daFoggo/tanstart-kit/blob/600a377/docs/sdlc/2026-12-28-ui-flow/old-interface-judged.md).
