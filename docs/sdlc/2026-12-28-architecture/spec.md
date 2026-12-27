# Spec: say each fact once

Status: approved by delegation (owner, 2026-12-28: "cứ đề xuất mà làm đến khi xong tất cả mọi thứ"). Source: whole-repository audit of 2026-12-28 with the `codebase-design` words (deep module, seam, deletion test). Record: none

## Intent

The owner asked to improve the architecture of the codebase. The audit found the shape sound. What costs people time is a fact that stands in several places, where forgetting one place gives no error. Outcome: a person who copies the example feature, adds a form field, a language text, a sign-in provider or an app changes fewer places, and a forgotten one is a type error or a red test.

Out of scope: a shared `DataTable`, a paging module, a new shape of the saved session (signs everybody out), a second sign-in on one host, deleting unused components (the owner decides), any new look.

## Requirements

1. The dialog for a new project holds its whole form value: the kept text, the snapshot at submit, the defaults and the comparison before closing no longer name `name`. One empty value, typed as `NewProject`, is the only list of fields besides the visible ones, so a forgotten field is a type error. The comparison is by content, not by object: send "Alpha", type "b", delete it, and the dialog still closes when the answer comes, as today. A second field added to the form keeps its text in both promises: "Your text is kept" after an unanswered save, and text typed while it sends. Proved by: the existing browser tests of the dialog, a new one for text that is typed and taken back while it sends, and a trial in a copy with a second field, where both promises are tested on the second field.
2. The default filters of projects and users come from their schema, `schema.parse({})`. Proved by: unit tests that the defaults are what an empty address gives, and the browser tests of the lists.
3. Texts that both apps share and that say the same stand once, in `packages/core/messages/<locale>.json`; each app's `project.inlang/settings.json` names that file before its own. Texts that differ on purpose stay in the apps only. No key stands in the shared file and in an app. Proved by: a unit test over the files; a compile from an empty output; a changed shared text reaches `pnpm build` despite the task cache, and an open development server; the size of each app's first script does not grow (measured before and after).
   If one of these cannot be made to work, the requirement is dropped with the reason, and the two copies with their test stay.
4. The check that at least one sign-in provider is set reads the record of providers in `packages/auth/src/instance.server.ts` instead of naming each. The check for a half-set Keycloak stays where it is. With no provider the app behaves as today: it starts, answers every request that reaches it with 500, `/api/health` too, and the log says why. (Corrected in the build: a static file gets 200 and a malformed URL 400, before and after.) It must not exit. The line points to `.env.example` for what to set, so that it names no provider either. Proved by: a unit test, and one request to the built app without the variables, before and after.
5. The dashboard takes its base path from Vite's `import.meta.env.BASE_URL` where code repeats it: the address for browser errors, the error page, the sign-in route. `apps/dashboard/src/lib/report-error.ts` goes if nothing else is in it. `basepath` in `router.tsx` goes only if the browser tests pass without it; otherwise it stays, with the reason in the record. Return addresses and `url-patterns.ts` stay as they are. Proved by: the browser tests of errors, sign-in and language, and a unit test of the address for `/` and for `/dashboard`.
6. `formatDate` moves to `apps/dashboard/src/lib`, with its test. The guides point there. Proved by: `pnpm check`, and a search for the old path.
7. The tests of the shared form code stand beside it in `packages/core`. `failure-text.test.ts` in core already tests most of it: only `form.test.ts` moves, and from `form-error.test.ts` the statuses that core lacks. Exports of web that only tests used go. That each app puts each message in its place stays tested in both, `invalid` and `forbidden` too: today only web's unit tests see web's, and only browser tests see the dashboard's. The default of `unanswered` in `FormError` stays in both apps: it is the safe answer for a new form. Proved by: a fault in `create-app-form.ts` and in `failure-text.ts` turns a test in core red, and two swapped messages turn one red in each app.
8. `<title>` and `<noscript>` are allowed as tags in the apps, because they draw nothing, and their two wrapper components go. Proved by: `lint-markup.test.ts`.
9. `createBrowserErrorHandler` has no default counter: both callers pass one. Proved by: types.
10. The guides and `tanstart-base` teach the new way where they taught the old one: how to add a provider (`docs/auth.md`), where a text goes and how to add a language (`docs/language-and-search.md`, the skill), what the dashboard sets for its base (`docs/apps.md`), the defaults of a list (`docs/data.md`). Proved by: reading each against the code; a search for the old names.
11. Nothing changes for a visitor. Proved by: the whole browser suite, and pictures of every page in both languages and themes, equal before and after.

## Safe because

Every step moves or removes code behind an interface that has tests. 3 was `unproven` until the compile, the cache and the hot reload had been tried; all three work.

## Areas of concern

- 3: the Paraglide plugin reads several files in order; which wins for a key in both is not something to depend on, hence the test.
- 4 touches start-up of sign-in, a risky path: R1 and the verifier.
- 5: web's base is `/`, the dashboard's `/dashboard` without a slash at the end; joining must give exactly one slash.
- The rule for one focus ring in forced colours (audit A3 no. 6) is left out: an earlier fix for forced colours broke texts, and today's classes work.

## Fresh read

Understood as: remove facts that stand in several places, in the project dialog, the list defaults, the shared texts, the provider check, the base path, a date helper, the form tests and two wrappers; visitors see no change. Points: 8, used: 8. Different from what the owner asked: nothing known; they asked for the architecture to be improved, and this takes the audit's findings, without the ones it calls speculative. Added: requirement 10, from the read.
