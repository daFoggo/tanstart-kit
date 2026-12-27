# Plan: a right answer for every error, Part A

**Goal:** requirements 1 to 6, 8 to 12 and 14 of [the spec](spec.md), with the look of today.

**Architecture:** a static page answers what fails outside the router. One serialization adapter turns every error that leaves the server into an `ApiError`. The browser's `fetch` for server functions tells our answers from foreign ones. `DefaultError`, `DefaultNotFound` and `FormError` choose the text.

**Execution:** inline, task by task. No commit: the review comes first. Record: none.

## Global constraints

- No raw HTML in the `.tsx` files that this change adds or rewrites: `Page`, `PageTitle` and the other parts of `packages/ui`. The owner's rule, given during the build. `page.tsx` is a copy from the UI work.
- Keep today's look. Requirements 7 and 13 and the frame belong to Part B.
- No React effects, timers, `as`, `!` or unexplained comments in the app (`docs/standards.md`).
- Each text in `messages/en.json` and `vi.json`, checked with `better-writing`.
- No switch that throws in the shipped code. The tests build a second app that has them.

## Review focus

- A path such as `//evil.test/` or one with quotes on the static page: its links stay on this site. Task 3.
- An answer that breaks off after its headers: treated as a lost connection. Task 2.
- A query that is cancelled: no error page, no report. Task 2.
- A 404 or 400 that only Nitro sees, asked for by a person: a page with the right text. Task 3.
- A save on a Vietnamese page after the session ended: returns to the Vietnamese page. Task 5.

## Tasks

### 1. The adapter for unknown errors (unproven, first)

- Files: `lib/api-error.ts`, `lib/log.server.ts`, `lib/__tests__/api-error.test.ts`, `lib/__tests__/log.server.test.ts`, `e2e/broken/` (new: a Vite config that adds the switches, and the switches), `playwright.config.ts`, `e2e/leaks.spec.ts` (new)
- Interfaces: `ApiError.requestId?: string`; `errorAdapter` takes any `Error` except rejected input and gives `ApiError(status, { code, fields, requestId })`, status 500 for an unknown one; `isRejectedInput(error)` moves to `api-error.ts`; `logError` writes the `requestId` on the error it logs. The adapter logs what nobody logged before, because Start serializes a loader's error before `server.ts` sees it.
- Tests, failing first: unit, no text and the same id as the log line; e2e for a server function, request middleware, a loader and `beforeLoad`, in the HTML and in the answer. Requirement 12.
- Standards: `docs/data.md`, `docs/operations.md`

### 2. The header that marks our answers (unproven, first)

- Files: `lib/server-fn-fetch.ts` (new), `start.ts`, `server.ts`, `lib/api-error.ts`, `lib/report-error.ts`, `router.tsx`, their tests, `e2e/log.spec.ts`, `e2e/connection.spec.ts` (new)
- Interfaces: `ConnectionError extends ApiError` with `wasOffline: boolean`; `fetchServerFn(url, init): Promise<Response>`; header `X-Answered-By: app`; header `X-Return-To` on `POST`; `networkMode: "always"`
- Tests, failing first: unit for 502 HTML, 502 JSON, 200 HTML, a failed and a broken connection, a cancelled call; e2e for an offline click and form, and a 502 as HTML and as JSON. Requirements 8 and 9.
- Standards: `docs/data.md`, `docs/operations.md`

### 3. The static page and the status of a crash

- Files: `lib/error-page.ts` (new), `error-handler.ts` (new), `server.ts`, `lib/log.server.ts`, `vite.config.ts`, tests, `e2e/static-error.spec.ts` (new)
- Interfaces: `errorPage({ status, request, requestId? }): Response`; `wantsPage(request): boolean`; `currentRequest` holds `renderFailed?: boolean`
- Tests, failing first: unit for language, theme, escaping, tokens equal to `globals.css`; `server.test.ts` renders a crashing route and expects 500; e2e for `/%`, middleware, root, shell, a broken configuration, and calls without `text/html`. Requirements 1, 2, 3.
- Standards: `docs/operations.md`

### 4. The page component

- Files: `components/default-error.tsx`, `default-not-found.tsx`, `error-heading.tsx` (new), messages, `e2e/errors.spec.ts`
- Tests, failing first: e2e in both languages for the text, title, focus and reference. Requirements 4, 5, 6.
- Standards: `docs/data.md`, `docs/language-and-search.md`

### 5. Forms and the way back

- Files: `components/form-error.tsx` (new), the five places that show a failed write, `lib/session.ts`, `scripts/fake-backend.ts`, tests, `e2e/new-project.spec.ts`
- Interfaces: `writeErrorText(error, fallback, unanswered?)`, `<FormError error fallback unanswered? />`. Sign-in, sign-out and the theme pass their own text for "no answer": nothing was typed that could be saved twice.
- Tests, failing first: unit for the choice; e2e for 403, 503, a connection lost after sending, and a session that ends during a write, in both languages. Requirements 10, 11.
- Standards: `docs/forms.md`, `docs/auth.md`

### 6. Guides

- Files: `docs/data.md`, `forms.md`, `operations.md`, `testing.md`, `auth.md`, `.agents/skills/verify-web/SKILL.md`. Requirement 14: the link test and the review.

## Departures found while building

- **One adapter instead of three places.** Start uses it for the HTML and for every answer of a server function, also when request middleware failed. So `errorMiddleware` stays as it was, and there is no outer middleware. The adapter also writes the log line of a loader's error, which Start serializes before `server.ts` sees it.
- **`X-Answered-By` is set in `securityMiddleware`,** not in `server.ts`. A failure before the middleware has no header and counts as foreign.
- **"Try again" on the static page is an empty `href`,** so the page holds no text from the request at all.
- **`fetchServerFn` reads a JSON answer to its end,** so that one that breaks off counts as a lost connection.
- **Sign-in, sign-out and the theme** pass their own text for "no answer": nothing there could be saved twice.
- **The adapter is in `lib/middleware.ts`,** beside the code that logs, because lint allows `.server` imports only there. `api-error.test.ts` moved into `middleware.test.ts`.
- **Requirement 3 is proved by e2e** through the real server, not by a unit test of `server.ts`.

## Risks

- Nitro and Start each answer some failures. Both paths are tested against a production build.
- A second build makes the e2e run longer. Measured in the report.
