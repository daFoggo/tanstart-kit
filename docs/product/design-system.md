# The look of this base

Plain shadcn: the components as `shadcn` writes them (`base-nova`, neutral, Tabler icons), put together as in its own [blocks](https://ui.shadcn.com/blocks). The owner wants the base to be basic and to do no more: "không cần gì nhiều".

A product that starts from this base writes its own look here: what its owner decided, and why. Name the tokens, do not copy their values.

## What differs from shadcn

Only values that miss [WCAG 2.2](https://www.w3.org/TR/WCAG22/) where the components use them. Everything else in `globals.css` has the stock value; `packages/ui/src/__tests__/tokens.test.ts` measures every pair.

| Token                         | Theme | Why the stock value fails                                          |
| ----------------------------- | ----- | ------------------------------------------------------------------ |
| `--muted-foreground`          | light | 4.34:1 on `muted`, which needs 4.5:1                               |
| `--destructive`               | light | 3.99:1 and 3.31:1 on its own 10 % and 20 % tints, which need 4.5:1 |
| `--destructive`               | dark  | 3.83:1 on its 30 % tint on a card, which needs 4.5:1               |
| `--ring` and `--sidebar-ring` | light | 2.59:1 on the page and 2.48:1 on the sidebar, which need 3:1       |

The border of a stock field has 1.25:1 and stays: its label and its place name the field too, and someone who asks the system for more contrast gets 3:1.

## Which block a page follows

| Page                                           | Follows                                                                 |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| The dashboard: sidebar, header with breadcrumb | `sidebar-07`, without its team switcher and its rail                    |
| The sign-in and the pages of Keycloak          | `login-01`                                                              |
| The lists                                      | the table in `dashboard-01`                                             |
| A form that creates something                  | the stock `Dialog`; a question with two answers the stock `AlertDialog` |
| Nothing to show, an error, no access           | the stock `Empty`                                                       |

The language and the theme stand in the footer of the sidebar, hidden when it is folded, and at the top right of the landing and the sign-in.

## Refused

- Variants, colors, shadows and radii of our own on a shared component.
- A tray: a grey surface that holds cards. No border in a border, no card in a card.
- A border that looks heavy.
- Decoration that nobody asked for.
