# Plan: close the known limits of the base

Spec: [spec.md](spec.md). Base: `a561bcf` (snapshot over `0e10cb8`). Build: inline. Every task starts with its failing test.

## 1. One error type

- `src/lib/api-error.ts` (new, replaces `forbidden.ts`): `ApiError(status, { code?, fields?, cause? })` and `apiErrorAdapter`. The message is `Request failed: <status>`, so it can never hold the backend's text.
- `src/lib/api.server.ts`: `api(session | null, ...)`. It reads `code`, `errors[].field` and `detail[].loc`, keeps short identifiers only, and turns a 404 on a GET into `notFound()` with one log line.
- Callers: `start.ts`, `server.ts` (the page gets the error's own status), `session.ts`, `log.server.ts`, `default-error.tsx`.
- Tests: `api.server.test.ts`, `api-error.test.ts`, `log.server.test.ts`, `session.test.ts`, `server.test.ts`.
- Standards: `.claude/rules/features.md`.

## 2. Error and not-found pages

- `default-error.tsx`: 403, unavailable (429, 502, 503, 504), other. `default-not-found.tsx`: heading, text, link home.
- Tests: `e2e/errors.spec.ts` in both languages, with `gone@` and `busy…@` in the fake backend.

## 3. Rejected fields

- `src/components/form.tsx`: `fieldErrors(error, { field: { code: message } })` returns the messages, or `undefined` when no field of the form is at fault.
- `features/projects`: `createProject` with a schema, a server function, mutation options and `new-project-form.tsx`. The fake backend answers 409 with a `code`, and 422 in the other format.
- Tests: `form.test.ts`, `e2e/new-project.spec.ts`.
- Standards: `docs/forms.md`, `.claude/rules/features.md`.

## 4. Search box and sign-in buttons

- `projects-page.tsx`: the box is state tied to the URL (lint refuses the private history key). Tests: `e2e/projects.spec.ts`.
- `fastapi({ url, name })`, and `login-page.tsx` names the buttons when there are two. Test: `login-page.test.tsx`.

## 5. Router patch

- `patches/`, `pnpm-workspace.yaml`, `.dockerignore`. Test: `e2e/errors.spec.ts` checks that the server's element is still in the page.
- Prove on a scratch copy that pnpm stops when the router version changes.

## 6. Example removal and guides

- Do the steps of "Remove the examples" on a scratch copy, then run the checks. Correct the steps.
- Update `data.md`, `auth.md`, `forms.md`, `tables.md`, `operations.md`, `testing.md`, the rule card, `tanstart-base` and `verify-web`.

## Risks

- A new list row changes other tests: the fake backend keeps created projects per account, and the tests use their own account.
- The patch changes who catches a failed load: `onCatch` on a route no longer runs for it. Nothing here uses it; the guide says so.

## Changed after the review

- "Try again" is disabled until the page is ready.
- The shared `TextField` has no `onBlur`: it removed the message and moved the button away from under a click.
- The shared `Form` clears the last answer of the backend before each attempt, and each form resets its mutation in `onSubmitCapture`.
- `fieldErrors` skips a field that the backend did not name.
