# Review: the examples live in the website

The app side of stage 6 of [the plan](../2027-01-02-plain-base/plan.md), requirements 8, 13 (live), 14, 15 and 16 of [the spec](../2027-01-02-plain-base/spec.md).

- Lane: L, spec approved.
- Base: `fd55074`
- Status: in work

## Screens

| Page                                                      | Who opens it and why                                          | Beside what                                       | Differences kept, and why                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `apps/site/src/routes/-site-nav.tsx`                      | everyone on a guide or an example: the sidebar with both      | the sidebars of ui.shadcn.com and supabase.com/ui | none                                                                                   |
| `apps/site/src/routes/examples.tsx`                       | the frame around each example                                 | ui.shadcn.com/docs/components                     | no border around the preview: the example has its own, and a card in a card is refused |
| `apps/site/src/routes/examples/_authed/account.tsx`       | a developer who shows data of the signed-in person            | the same                                          | the same                                                                               |
| `apps/site/src/routes/examples/_authed/preferences.tsx`   | a developer who builds a form                                 | the same                                          | the same                                                                               |
| `apps/site/src/routes/examples/_authed/projects.tsx`      | a developer who builds a list with search, pages and a dialog | ui.shadcn.com data table                          | the same                                                                               |
| `apps/site/src/routes/examples/_authed/users.tsx`         | a developer who needs a page for one role                     | ui.shadcn.com data table                          | the same                                                                               |
| `apps/site/src/routes/examples/_authed/errors.index.tsx`  | a developer who wants to see each failure before writing one  | ui.shadcn.com/docs/components                     | the same                                                                               |
| `apps/site/src/routes/examples/_authed/errors.$fault.tsx` | the same developer, after a click on one failure              | the error page of the site                        | none                                                                                   |
| `apps/site/src/routes/examples/sign-in.tsx`               | a developer who wants the real form without a provider        | supabase.com/ui password auth                     | the sample person stands beside the form                                               |
| `apps/site/src/routes/login.ts`                           | nobody sees it: it signs in and goes on                       |                                                   |                                                                                        |
