# Review: the examples live in the website

Status: R2 closed; waits for the merge of the guides

The app side of stage 6 of [the plan](../2027-01-02-plain-base/plan.md), requirements 8, 13 (live), 14, 15 and 16 of [the spec](../2027-01-02-plain-base/spec.md). Base: `fd55074`. Built by Claude Opus 5.6.

## What was built

- Account, preferences, projects and users left `apps/dashboard` for `apps/site`, with their tests. Sign-in and errors are new. Each is a page under `/examples`, in English and Vietnamese, with the tabs "Preview" and "Code". The code is the files that run, whole, coloured by the build and loaded when the tab opens.
- `src/lib/sample.server.ts` is the backend of the examples, and `src/server.ts` sends the calls for the address `http://sample.invalid` there. Guards, session and server functions are the real ones. Nothing in `packages/`, web or the dashboard knows of it.
- `/login` signs a visitor in as a sample person and returns. Without cookies the second pass answers 400 and says why. Examples and `/login` are `noindex`.
- What a visitor writes is in the cookie `sample-projects`: at most 20 names of 60 characters, checked on each read, removed when it has another shape.
- The dashboard has one menu entry and a start page that says that nothing is here yet. The fake backend lost what only examples asked for.
- A server function that answers guests says so beside itself, `// open to guests: <reason>`. The list in `server-functions.test.ts` is gone.
- `to-vercel.ts` and `apps/web/vercel.json`: the Vercel project of web builds the site. `pnpm reset-project` removes the file too.

Decided on the way:

- The secret of the site is in its code and is named public. No other app uses it, so a cookie of the site is worth nothing there. The cookie has the same name, `web`: on `localhost` the site and a product replace each other's session, and the person signs in again.
- The site removes `KEYCLOAK_*`, `REDIS_URL` and `WEB_ORIGIN` from its environment: the Vercel project still has them for web.
- No border around a preview: each example has its own, and the look refuses a card in a card.
- The stock `Tabs` do not tell Base UI that they are vertical, so Up and Down did nothing in the list of files. The site adds the two keys; the stock file stays stock.
- Two old faults, which were in `debt.md`, are repaired in the site: a display name that is saved late is no longer shown to the next person, and a wrong value after a lost answer keeps the text of the dialog.

Tests that left with what they tested: the overview with its newest projects, which no longer exists; the preferences that changed theme and language for both apps, which `theme.spec.ts` and `language.spec.ts` of web now test at the sidebar.

## Screens

| Page                                                      | Who opens it and why                                          | Beside what                                       | Differences kept, and why                                 |
| --------------------------------------------------------- | ------------------------------------------------------------- | ------------------------------------------------- | --------------------------------------------------------- |
| `apps/site/src/routes/-site-nav.tsx`                      | everyone on a guide or an example: the sidebar with both      | the sidebars of ui.shadcn.com and supabase.com/ui | none                                                      |
| `apps/site/src/routes/examples.tsx`                       | the frame around each example                                 | ui.shadcn.com/docs/components                     | none                                                      |
| `apps/site/src/routes/examples/_authed/account.tsx`       | a developer who shows data of the signed-in person            | ui.shadcn.com/docs/components/tabs                | no border around the preview, files in a list at the side |
| `apps/site/src/routes/examples/_authed/preferences.tsx`   | a developer who builds a form                                 | the same                                          | the same                                                  |
| `apps/site/src/routes/examples/_authed/projects.tsx`      | a developer who builds a list with search, pages and a dialog | ui.shadcn.com data table                          | the same                                                  |
| `apps/site/src/routes/examples/_authed/users.tsx`         | a developer who needs a page for one role                     | ui.shadcn.com data table                          | the same                                                  |
| `apps/site/src/routes/examples/_authed/errors.index.tsx`  | a developer who wants to see each failure before writing one  | ui.shadcn.com/docs/components/tabs                | the same                                                  |
| `apps/site/src/routes/examples/_authed/errors.$fault.tsx` | the same developer, after a click on one failure              | the error page of the site                        | none                                                      |
| `apps/site/src/routes/examples/sign-in.tsx`               | a developer who wants the real form without a provider        | supabase.com/ui password auth                     | the sample people stand beside the form                   |
| `apps/site/src/routes/login.ts`                           | nobody sees it: it signs in and goes on                       |                                                   |                                                           |
| `apps/dashboard/src/routes/_authed/index.tsx`             | the first person in a new project                             | ui.shadcn.com empty                               | the whole page instead of a box                           |

Pictures at 1440 and 390 px, light and dark: preview, code, dialog, refusal, empty, menu, each error.

## Proof

| Requirement                                                             | Result         | Evidence                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 8, 14: examples for everybody, code beside them                         | PASS           | `pnpm --filter site test:e2e`: 248 passed. Each file under "Code" is compared with the file on disk, and its source is not in the first load                                                                                                                                                                       |
| 15: real guards, sessions and functions; visitors do not see each other | PASS           | `pnpm --filter site test:e2e`: 248 passed, with two browsers, 403 for the other role, reset, cookies off, a crawler                                                                                                                                                                                                |
| 15: no process keeps anything                                           | PASS           | `node apps/site/to-vercel.ts`, then `functions/__server.func/index.mjs` in a new `node` process for each request, used by Chromium over https: the project was there after a reload, the second browser showed 35 projects and not the new one, the form signed in, the errors answered 404, 500, 503 and then 200 |
| 16: the address                                                         | PASS here      | `vercel build` with a made-up project file: the site is in `apps/web/.vercel/output`. Under the production and a preview address: nonce, sitemap, writes; a POST from another site gets 403                                                                                                                        |
| 16: live                                                                | NOT RUN        | needs the deployment                                                                                                                                                                                                                                                                                               |
| 8: the base has no example                                              | PASS           | `pnpm --filter web exec playwright test --project=chromium`: 293 passed, 6 failed on what had moved (the pager and a class of the test page); `theme`, `connection`, `styles` and `language` again after the fix: 64 passed                                                                                        |
| 13: reset                                                               | PASS           | in a clone: only `apps/site`, `apps/web/vercel.json`, `package.json` and the lockfile change, the lockfile by lost lines only; check, knip and build pass; web in Chromium: 299 passed                                                                                                                             |
| Guides                                                                  | FAIL, expected | `docs-links.test.ts`: 5 guides name files that moved, 10 after the reset. The branch of the guides mends them                                                                                                                                                                                                      |
| Large text, keyboard, Vietnamese                                        | PASS           | every example at 320 and 390 px with text at 200%, in both languages; no English word outside `lang="en"`                                                                                                                                                                                                          |

Not run: the Keycloak, Redis and WebKit files. `reset.spec.ts` runs in CI and is red until the guides are merged.

The start file of the site has 623 kB, 204 kB as gzip.

## R1

Two readers, at `6bb10db`. Each test named here failed on the code of that commit, if nothing else is said. `pnpm --filter site test:e2e` after the fixes: 258 passed, 1 skipped.

| #   | Finding                                                                        | What was done                                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | the person changes in a second tab                                             | fixed as in the dashboard: the page loads again when the id differs. Test: unsaved text of the first person is gone                                                                                                                                            |
| 2   | a reset whose answer is lost                                                   | fixed: everything is read again after a failure too, except when the error is a redirect. Same test as 3, with the answer cut off                                                                                                                              |
| 3   | "Page 5 of 4" after a reset                                                    | fixed: the loaders run again, unless a read has just failed: they would put an error page over what the person typed                                                                                                                                           |
| 4   | the removed name stays in the field                                            | fixed: the form counts as untouched after a save, and after the field is left without a change. TanStack Form marks a field as touched when it is left, so the first half alone still failed. Text typed meanwhile and the focus stay, which passed before too |
| 5   | "Code" before the page is ready                                                | fixed: disabled until then                                                                                                                                                                                                                                     |
| 6   | the answer for a guest without `Cache-Control`                                 | real: a direct request got none. Fixed. The original in the dashboard had it too                                                                                                                                                                               |
| 7   | "Try again" for the code                                                       | fixed: each failure is announced, the button waits with the focus, then the first file gets it. The focus was lost at the press already, because TanStack Query drops the error when a new try starts                                                          |
| 8   | variables of another app                                                       | the test server now has all of them. The test passed at once; it failed when the site kept `REDIS_URL` and `KEYCLOAK_*`                                                                                                                                        |
| 9   | old error in the sample menu                                                   | fixed on close. Not a fault before a new try: `mutate` starts without the old error, so the message is new each time                                                                                                                                           |
| 10  | `lang="en"` over a Vietnamese name                                             | fixed: it stands on each file name. No test                                                                                                                                                                                                                    |
| 11  | no connection, but the person is known                                         | fixed as in the dashboard. Test: the page of the errors opens                                                                                                                                                                                                  |
| 12  | README, "Deploy"                                                               | says that `apps/web` publishes the website of the kit until it is removed                                                                                                                                                                                      |
| 13  | names that fail                                                                | the page names "broken" and "forbidden". The log line of `/examples/errors/down` stays: the page teaches that its reference is found in the log. The line holds nothing that a visitor wrote, and any address that is not found writes one as well             |
| 14  | Vercel skips projects that did not change                                      | no change here: the skip comes before `ignoreCommand` is read. The coordinator turns the setting off at landing                                                                                                                                                |
| 15  | arrow keys at the ends, order of the files, empty `redirect=`, `&` in the link | fixed. No test                                                                                                                                                                                                                                                 |
| 15  | unused names in the fake backend                                               | not a fault: `docs/testing.md` and the skill `verify-web` on `feat/guides-alone` tell people to use them                                                                                                                                                       |
| 15  | `VERCEL_URL` beside `VERCEL_BRANCH_URL`                                        | accepted: only a client without `Sec-Fetch-Site` is refused, under one of two preview addresses                                                                                                                                                                |

## R2

Scoped, at `95be979`: the 15 points of R1 and the new one below, 16 in all, are closed.

| #   | Finding                                                                                                                                                                                  | What was done                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 16  | an untouched name field takes over the name that was read, and the fix of point 4 made it untouched too early: after a save whose read failed, and when the field was left during a save | fixed: untouched only when no save runs and the last read did not fail. Found on the way: after the failed read, typing the old name again and leaving the field lost it at the next read; the same rule covers it. Three tests, each failed before |

`pnpm --filter site exec playwright test preferences.spec.ts examples.spec.ts` after the fix: 53 passed.
