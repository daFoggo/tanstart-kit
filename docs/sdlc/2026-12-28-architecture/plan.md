# Plan: say each fact once

Spec: `spec.md` beside this file. Base: `c32d933`. Lane L, built inline, task by task, each green before the next. Review budget: three rounds.

Standards for every task: `CLAUDE.md`, `.claude/rules/features.md`, `docs/project-structure.md`. Nothing changes for a visitor. No abstraction that the spec does not name.

The "before" of 3, 4 and 11 is kept outside the repo: both builds, 108 pictures with the links and titles of each page, the sizes, and the answers without a provider.

## 1. Shared texts (requirement 3)

- New `packages/core/messages/{en,vi}.json` with the keys that both apps have and that say the same. `pathPattern` in both `project.inlang/settings.json` becomes a list, the shared file first.
- `tooling/__tests__/messages.test.ts` holds the whole check for every app it finds: each folder has a file for each language with the same keys and no empty text; no key is in the shared file and in an app; a key in two apps is one of `error_home`, `error_bad_url_text`, and those differ. The two `src/__tests__/messages.test.ts` go.
- Try: compile from an empty output; a changed shared text through `pnpm build` twice; the same in an open development server; the sizes. Drop the task if one fails.

## 2. The check for a provider (requirement 4)

- `packages/auth/src/instance.server.ts` throws when its record is empty; the check in `env.server.ts` goes. The line names `apps/web/.env.example`. Each `src/env.server.ts` imports the file, so that the server entry fails and every request has its line in the log (added after R1).
- Test: new `packages/auth/src/__tests__/instance.server.test.ts`: refuses none, accepts each and both. Then the built apps without variables: 500 each time, no exit.

## 3. The base path (requirement 5)

- `reportError` in core makes the address from `import.meta.env.BASE_URL`, with one slash, and both apps use it. With one address left for each app, `createErrorReporter` and the parameter of `createErrorWatcher` have no second caller and go, as does the `lib/report-error.ts` of the dashboard. `error-page.ts` and `routes/login.tsx` use `BASE_URL`.
- Then try without `basepath` in `router.tsx`. Tried: 285 browser tests pass and every link is the same, so it goes. Start sets it from `base`.
- Test: `report-error.test.ts` for `/` and `/dashboard`; the links recorded for each page.

## 4. The dialog (requirement 1)

- `const empty: NewProject`, the only list of fields. Kept value, snapshot and defaults are whole values; `deepEqual` from the router compares.
- Test: text typed and taken back while it sends, in `apps/web/e2e/new-project.spec.ts`. Trial with a second field in a copy.

## 5. Defaults of the lists (requirement 2)

- `projectsSearchSchema.parse({})` and `usersSearchSchema.parse({})`. Unit tests in each feature.

## 6. Smaller moves (requirements 6, 8, 9)

- `apps/dashboard/src/lib/format-date.ts` with its test.
- `title` and `noscript` in `STRUCTURE` of `tooling/lint-markup.ts`, the test first; the two wrappers go.
- No default for `counter`.

## 7. Tests of the form code (requirement 7)

- `form.test.ts` becomes `packages/core/src/form/__tests__/create-app-form.test.ts`; `failure-text.test.ts` gets 502, 524, 413, 504 and 429.
- Each app keeps one test, through what it renders, that each message is in its place. `writeErrorText` is private again.

## 8. Guides (requirement 10)

`docs/auth.md`, `docs/language-and-search.md`, `docs/apps.md`, `docs/data.md`, the skill `tanstart-base`; a search for the old names.

## Risks

- 1: a key in both files has no defined winner, hence the test. The task cache must see a file outside the app.
- 2: a throw at import must stay an answer with 500 and not end the process.
- 3: `BASE_URL` in the code that Nitro bundles.
- 4: a comparison by reference would keep the dialog open.
