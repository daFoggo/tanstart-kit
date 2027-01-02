# Review: four open faults of the base

Base cf97c0f

This file is the builder's record. The review and the verifier are run by the parent thread and are not in it.

## Broken once

The new browser tests first ran on the unchanged source: 14 failed, 28 passed.

| Test                                                              | What was taken out                                                     | What went red                                                                                   |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `no-script.spec.ts`, missing page and dashboard missing page      | the fix (base)                                                         | the title was `TanStack Start Starter`, not `Page not found`                                    |
| `no-script.spec.ts`, unavailable page                             | the fix (base)                                                         | the title was `Account`, not `The service is unavailable`                                       |
| `no-script.spec.ts`, missing or broken page, and unavailable page | `match.status === "error"` in `start-handler.server.ts`                | `TanStack Start Starter` for `Something went wrong`; `Account` for `The service is unavailable` |
| `no-script.spec.ts`, `/missing`                                   | `match._notFound` (the first version of the fix)                       | the title was the app's                                                                         |
| `errors.spec.ts`, link instead of button                          | the fix (base)                                                         | no link `Try again`                                                                             |
| `errors.spec.ts`, click with Ctrl                                 | the line that leaves a modified click to the browser                   | both languages of "works again after another try"                                               |
| `errors.spec.ts`, retry without a page load                       | `event.preventDefault()`                                               | the mark on `window` was gone, both languages                                                   |
| `security.spec.ts`, write from another site                       | the fix (base)                                                         | 404, not 403, in both apps                                                                      |
| `styles.spec.ts`                                                  | the fix (base)                                                         | web's CSS held `.justify-items-start`                                                           |
| `server-functions.test.ts`, server routes that write              | a new route with a `POST` handler; again with `handlers` as a function | `apps/web/src/routes/api/x.ts` was not in the list                                              |
| `log.server.test.ts`, status 500                                  | the fix (base)                                                         | the line had no `status`                                                                        |

## Measured

CSS after `vite build`, bytes raw and gzip at level 9:

| App            | Before         | After          |
| -------------- | -------------- | -------------- |
| web            | 243501 / 35108 | 242160 / 34777 |
| dashboard      | 243531 / 35117 | 242598 / 34874 |
| keycloak-theme | 252451 / 36735 | 251709 / 36532 |

`cn`, tried with the installed version: `cn("text-title", "text-muted-foreground")` gives `text-muted-foreground`, the other order gives `text-title`, and `cn("text-(length:--text-title)", "text-muted-foreground")` keeps both.

The whole e2e suite (`E2E_PORT=5300`, without Keycloak and Redis): 362 passed.
