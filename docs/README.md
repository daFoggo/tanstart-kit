# Guides

These guides hold for every product built on this base. The reasons for what one product chose, such as its brand color, its typeface or its tone, go in [`docs/product/`](product/design-system.md). The values stay in the code.

Each fact lives in one guide. The code wins when a guide disagrees with it: fix the guide in the same change.

| To do this                                                                  | Read                                                                | Check with                               |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------- |
| Take the files of the kit into a new or an existing repository              | [Start a project](start-a-project.md)                               | `pnpm check`, `pnpm test`                |
| Find where code belongs                                                     | [Project structure](project-structure.md)                           | `pnpm check`                             |
| See what a change reaches                                                   | [Project structure](project-structure.md#see-what-a-change-reaches) | `pnpm graph impact <file>`               |
| Add a page, a list or a form, from its data to its tests                    | [Add a feature](add-a-feature.md)                                   | the steps at its end                     |
| Build, change or review what users see                                      | [User interface](ui.md)                                             | the steps for your task                  |
| Read, write, filter or stream data                                          | [Data](data.md)                                                     | `pnpm test`, then the page               |
| Build a form, confirm with a toast                                          | [Forms and toasts](forms.md)                                        | `pnpm test:e2e`                          |
| Show a list that the backend sorts and pages                                | [Tables](tables.md)                                                 | `pnpm test:e2e`                          |
| Protect data, call the backend, add a sign-in provider                      | [Sign-in](auth.md)                                                  | `pnpm test:e2e`                          |
| Run or extend the second app, link between the apps                         | [Two apps, one sign-in](apps.md)                                    | `pnpm test:e2e`                          |
| Keep something in Redis, set one up for production                          | [Redis](redis.md)                                                   | `E2E_REDIS=1 pnpm --filter web test:e2e` |
| Read the log, load a script or style, run the Docker image, update packages | [Operations](operations.md)                                         | `pnpm test:e2e`                          |
| Write text, link pages, get a page into search results, change the theme    | [Languages, theme and search engines](language-and-search.md)       | `pnpm test`, `pnpm test:e2e`             |
| Decide what to test, and run it                                             | [Testing](testing.md)                                               | `pnpm test`, `pnpm test:e2e`             |
| Know what lint enforces and what we refused                                 | [Standards](standards.md)                                           | `pnpm check`                             |

For how TanStack itself works, load its own guidance for the installed version: `pnpm exec intent list`, then `pnpm exec intent load <id>`.
