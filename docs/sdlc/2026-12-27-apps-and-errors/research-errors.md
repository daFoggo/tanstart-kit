# Research: error handling at every level

Date: 2026-12-27. Code: `de0d10b`. Installed: react-router 1.172.1 (with our patch), router-core 1.173.1, start-server-core 1.170.1, react-query 5.108.9, nitro 3.0.261221-rc.

Marks: **[D]** documented or read in installed source. **[M]** measured here. **[O]** opinion.

## Recommendation

One error page is not enough, but the app does not need a different page for each level. It needs **one page component, one static fallback, and messages in place for forms**. [O]

| Level                                                              | Mechanism                                                      | Needed now?                                |
| ------------------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------------ |
| No router: bad URL, broken configuration, middleware or root crash | a static HTML page made on the server                          | **yes, missing**                           |
| Root, layout, page                                                 | `DefaultError` and `DefaultNotFound`, set once in `router.tsx` | yes, exists, improve                       |
| Section or widget                                                  | `useQuery` and `isError`, with a small `SectionError`          | with the first secondary query, not before |
| Form                                                               | `role="alert"` next to the form, text chosen by status         | yes, exists, improve                       |
| Field                                                              | `fieldErrors` in `form.tsx`                                    | yes, exists, keep                          |
| Toast                                                              | success only                                                   | yes, exists, keep                          |

Do not add an `errorComponent` to each route or layout. The default already gives every route its own boundary and keeps the healthy parents. [M]

Fix these first. Each was seen in a production build with today's error handling. The crashes were injected. [M]

1. **Raw JSON instead of a page** for `/%`, a middleware failure, a crash in the root, and a broken configuration.
2. **A page that crashes while the server renders it answers 200** with an empty body. The error page appears only when JavaScript runs.
3. **Offline, a click does nothing** and a form stays disabled. There is no message.
4. **The text of unexpected server errors reaches the browser**, in the HTML and in the server function's answer.
5. **The error page is silent for screen readers** after a navigation: the focus does not move to it.

Fixes 1, 2, 3 and 5 were tried in this worktree and worked. Fix 4 was not tried.

## What to build

### Components and files

| File                                           | Change                                                                                                                                                                                           | Props or shape                                        | Tried?                   |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- | ------------------------ |
| `src/lib/error-page.ts` (new)                  | Pure function that returns a static page: heading, one sentence, a "Try again" link to the same URL, a home link, the reference. No script, no router, no `env`. Language from the `/vi` prefix. | `errorPage({ status, locale, requestId? }): Response` | shape only               |
| `src/server.ts`                                | Catch what `fetch` throws. Answer with `errorPage` when `Accept` has `text/html`; otherwise throw again.                                                                                         |                                                       | [M] works                |
| `src/error-handler.ts` (new), `vite.config.ts` | Nitro `errorHandler`, for failures before our code runs. Same function.                                                                                                                          | `(error, event) => Response or undefined`             | [M] works                |
| `src/server.ts`, `log.server.ts`               | Remember on the current request that React failed while rendering, then set status 500.                                                                                                          | `renderFailed` in `currentRequest`                    | [M] works                |
| `src/start.ts`                                 | `serverFns.fetch`: a failed connection becomes `ApiError(0)`. An answer that is not from Start becomes `ApiError(status)`.                                                                       |                                                       | [M] works                |
| `src/router.tsx`                               | `networkMode: "always"` for queries and mutations                                                                                                                                                |                                                       | [M] works                |
| `default-error.tsx`                            | Focus the heading when the page appears in the browser, and again when a retry fails. Own `<title>`. Text for "offline". Reference.                                                              | keeps `ErrorComponentProps`                           | [M] except the reference |
| `default-not-found.tsx`                        | Same focus and title.                                                                                                                                                                            |                                                       | not tried                |
| `components/form-error.tsx` (new)              | One place that turns a failed write into text.                                                                                                                                                   | `{ error: unknown; fallback: string }`                | not tried                |
| `lib/middleware.ts`, `api-error.ts`            | `errorMiddleware` turns an unknown error into `ApiError(500)` with a `requestId`, after logging it.                                                                                              | `ApiError.requestId?`                                 | not tried                |

Notes:

- Both server hooks are needed. Nitro's `errorHandler` got `/%` and the broken configuration, but **not** middleware or root crashes: those become JSON inside the app's service first. [M]
- Paraglide messages can be imported in the Nitro handler; the build and the Vietnamese text worked. [M]
- The error handler also receives missing files such as `/assets/old.js`. Answer HTML only when `Accept` has `text/html`. [M]
- The fallback needs its own CSP. Ours is not set on this path. [M: no CSP header on the JSON answers]
- Tell rejected input apart in `errorMiddleware`, as `isRejectedInput` in `log.server.ts` does, or its log rules change. [O]
- `networkMode: "always"` has a cost: after the connection returns, the page waits for **Try again**. Today the paused load continues by itself. A form is also no longer sent later without the user. [M] I prefer both. [O]

### Messages

Existing keys stay. New or changed text [O]:

| Key                     | English                                                                        | Vietnamese                                                                  |
| ----------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `error_text`            | The problem is on our side. Wait a moment, then try again.                     | Lỗi thuộc về hệ thống. Hãy đợi một lát rồi thử lại.                         |
| `error_reference`       | Reference: {id}                                                                | Mã tham chiếu: {id}                                                         |
| `error_offline_title`   | Could not reach the service                                                    | Không kết nối được với dịch vụ                                              |
| `error_offline_text`    | Check your internet connection, then try again.                                | Kiểm tra kết nối mạng rồi thử lại.                                          |
| `error_bad_url_text`    | Check the web address, or go to the home page.                                 | Kiểm tra lại địa chỉ trang hoặc về trang chủ.                               |
| `form_forbidden`        | Your account cannot do this.                                                   | Tài khoản của bạn không được làm việc này.                                  |
| `form_unavailable`      | The service did not answer, so this may not be saved. Your text is still here. | Dịch vụ không phản hồi nên có thể chưa lưu được. Nội dung bạn nhập vẫn còn. |
| `form_offline`          | Not sent. Check your internet connection, then try again.                      | Chưa gửi được. Kiểm tra kết nối mạng rồi thử lại.                           |
| `error_section` (later) | Could not load this part.                                                      | Không tải được phần này.                                                    |

A native speaker should read the Vietnamese.

### Which page for which failure

| Failure                                               | Page or message                          | Offer           |
| ----------------------------------------------------- | ---------------------------------------- | --------------- |
| 403                                                   | no access (exists)                       | home            |
| 404, unknown URL                                      | not found (exists)                       | home            |
| no connection                                         | could not reach the service              | try again       |
| 429, 502, 503, 504, timeout                           | unavailable (exists)                     | try again       |
| everything else, including 400, 409 and 422 on a read | something went wrong, with the reference | try again, home |

A 400, 409 or 422 on a read is our bug. The user cannot correct it, so it needs no page of its own. [O]

### Order of work

1. Static fallback in both places. Status 500 for a render crash.
2. `serverFns.fetch` and `networkMode`. Unknown errors to `ApiError(500)`.
3. `DefaultError`: focus, title, text, home link, reference. The same for `DefaultNotFound`.
4. `FormError`, used by the forms.
5. After a 401 on a write, go back to the page after sign-in.
6. e2e for each: `/%`, middleware failure, render crash status, offline click, offline form, focus.

### Not recommended [O]

- **An `errorComponent` per route or layout.** Nothing here needs different text.
- **A section boundary now.** No page has a secondary query except the theme. A trial with `CatchBoundary` and `QueryErrorResetBoundary` worked: the rest of the page stayed and retry loaded the data. When the section failed on the server, the browser also reported React error #419 twice, and the trial's status rule made the whole page a 500. [M] So `useQuery` with `isError`, as `docs/data.md` says, is better for data.
- **A page for a crash in the shell in the browser.** The router shows its own unstyled English box, and no option replaces it. Keep the shell small instead.
- **An error toast.** It disappears; `docs/forms.md` already says no.
- **`pendingComponent` everywhere, automatic retries, `Retry-After`.** No case here needs them.

## 1. How TanStack handles errors

Router docs were read at [`f440836`](https://github.com/TanStack/router/tree/f440836dd1b2a7e142c5458235070a7a371e05dc) (2026-12-26). Source means the installed package.

| Topic                                     | Fact                                                                                                                                                                                                                                                                          |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultErrorComponent`, `errorComponent` | The router wraps each match in a boundary that uses the route's component, or else the default. [D: `react-router/src/Match.tsx`] So one default protects every level. A route's own component replaces only that text.                                                       |
| `CatchBoundary`                           | An ordinary React boundary with `getResetKey`, `errorComponent` and `onCatch`. It can wrap a section. React boundaries do not run on the server. [D: `CatchBoundary.tsx`]                                                                                                     |
| `notFoundComponent`                       | `fuzzy` (default) picks the nearest parent that has children; `root` always uses the root. Leaf routes cannot catch an unknown path. [D: [guide](https://tanstack.com/router/latest/docs/guide/not-found-errors)] With our default, `/x/missing` kept the layout of `/x`. [M] |
| `pendingComponent`                        | Shown while a loader runs, after `pendingMs`. It is not an error state.                                                                                                                                                                                                       |
| `defaultOnCatch`                          | Runs when a boundary catches. [D: [options](https://tanstack.com/router/latest/docs/api/router/RouterOptionsType)] With our patch a failed loader does not reach a boundary, so it does not run. [D: `patches/`, `docs/data.md`] `createErrorWatcher` covers this. [M]        |
| `reset` or `router.invalidate()`          | `reset` only renders again. After a failed load use `invalidate()`, which does both. [D: [guide](https://tanstack.com/router/latest/docs/guide/data-loading#handling-errors)] We use the right one.                                                                           |
| `useQueryErrorResetBoundary`              | Tells Query that a failed query may run again on the next render. [D: [Query guide](https://tanstack.com/query/latest/docs/framework/react/guides/suspense)] We call it before `invalidate()`. Right.                                                                         |
| `throwOnError`                            | Suspense queries throw only when they have no data. A failed refetch keeps the old data. [D: same guide] Confirmed. [M]                                                                                                                                                       |
| `beforeLoad`, loader, render              | `beforeLoad` runs in order from the root, loaders in parallel. [D: [guide](https://tanstack.com/router/latest/docs/guide/data-loading)] A failed `beforeLoad` or loader gives 500 and the error page from the server. A failed render gives 200 and no content. [M]           |
| Streaming                                 | The status is sent before late parts. A late failure can only change that part, in the browser. [M: `/x/stream` gave 200]                                                                                                                                                     |
| Root route                                | A failed root loader shows `DefaultError` inside the shell. A crash of the root component or shell on the server escapes as an exception. [M] The comparable Next.js file is `global-error`.                                                                                  |
| Request middleware                        | For a page, Start throws the error on. For a server function, it serializes it and answers. [D: `createStartHandler.ts`, the `catch` after `executeMiddleware`]                                                                                                               |
| Server functions                          | The error is serialized. An answer that Start did not write becomes `new Error(<body text>)`. [D: `serverFnFetcher.ts` line 332] So a proxy's HTML page becomes our error message. [M]                                                                                        |
| Server routes                             | A thrown error gives JSON with 500. [M] That suits an API.                                                                                                                                                                                                                    |
| Missing chunk                             | The router reloads the page once per error message, remembered in `sessionStorage`, then throws to the boundary. [D: `lazyRouteComponent.tsx`] Vite also sends [`vite:preloadError`](https://vite.dev/guide/build#load-error-handling); we do not need it. [O]                |

**Watch [PR #9281](https://github.com/TanStack/router/pull/9281)** (open, updated 2026-12-26), which our patch waits for. A failed load will be shown by the nearest route that _declares_ a handler, and `onCaughtError` will no longer run for load errors. Our single default and `createErrorWatcher` fit that. Many route-level components would need another look.

## 2. Audit of today's app

Method: a production build on Windows, Chromium through Playwright, one browser context per case. The fake backend got extra accounts and names that force a status. Extra routes under `/x` and switches in the root and in `sessionMiddleware` threw on purpose. "Hard" is a page load, "soft" a click. Everything was removed afterwards.

"Page" means the error page; "layout" means the user bar or `/x` navigation.

| Case                                                                     | HTTP                                 | What the user sees                                                      | Next step offered   | Layout kept  | Logged                  | Verdict                        |
| ------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------- | ------------------- | ------------ | ----------------------- | ------------------------------ |
| Read 400, 409, 422                                                       | same status                          | "Something went wrong", no explanation                                  | Try again           | yes          | yes                     | improve text                   |
| Read 401                                                                 | 200 after redirect                   | sign-in, returns to the page                                            | sign in             | no           | no                      | good                           |
| Read 403                                                                 | 403                                  | "You do not have access"                                                | home                | yes          | yes                     | good                           |
| Read 404                                                                 | 404                                  | "Page not found"                                                        | home                | yes          | yes, short              | good                           |
| Read 429, 502, 503, 504                                                  | same status                          | "The service is unavailable"                                            | Try again           | yes          | yes                     | good                           |
| Read 500                                                                 | 500                                  | "Something went wrong"                                                  | Try again           | yes          | yes                     | improve text                   |
| Read timeout                                                             | 503 after 10.0 s                     | "The service is unavailable"                                            | Try again           | yes          | yes, with cause         | good                           |
| Write 400, 404, 409, 422 without a known field, 429, 500, 503            | function 200                         | alert "Could not create the project. Try again." Text stays             | try again           | yes          | yes                     | good for 500, vague for others |
| Write 403                                                                | function 200                         | same alert, but another try cannot help                                 | wrong advice        | yes          | yes                     | **fix**                        |
| Write 401                                                                | function 200                         | sign-in; typed text and return address are gone                         | sign in             | no           | no                      | **fix** the address            |
| Write timeout                                                            | function 200                         | same alert after 10 s; the backend may have saved it                    | may create it twice | yes          | yes                     | **fix** text                   |
| Offline click                                                            | none                                 | **nothing**; the URL changes, the old page stays. Continues when online | none                | old page     | no                      | **fix first**                  |
| Offline click to a page whose code is not loaded and that awaits no data | none                                 | the router reloads, so the browser's own offline page                   | the browser's       | no           | no                      | accept                         |
| Offline form                                                             | none                                 | **nothing**; button stays disabled. Sent when online                    | none                | yes          | no                      | **fix first**                  |
| Connection fails while "online"                                          | none                                 | "Something went wrong"                                                  | Try again           | no           | yes, browser            | wrong text                     |
| Proxy answers 502 with HTML                                              | 502                                  | "Something went wrong"; the proxy's HTML goes to our log                | Try again           | no           | yes, browser            | **fix**                        |
| Render crash, hard                                                       | **200**                              | nothing until JavaScript runs, then the page                            | Try again           | only with JS | yes                     | **fix first**                  |
| Render crash, soft                                                       | none                                 | "Something went wrong"                                                  | Try again           | yes          | yes                     | good                           |
| Crash in a nested component                                              | none                                 | the whole page is replaced; the parent layout stays                     | Try again works     | yes          | yes                     | accept                         |
| Error in a click handler                                                 | none                                 | nothing                                                                 | none                | yes          | yes                     | accept; handle it in the code  |
| Loader or `beforeLoad` failure                                           | 500                                  | "Something went wrong"                                                  | Try again           | parents yes  | yes                     | good                           |
| Sign-in check of `_authed` fails                                         | 500 on a function                    | "Something went wrong"                                                  | Try again           | no user bar  | yes                     | accept                         |
| Root loader failure                                                      | 500                                  | page inside the shell, with footer                                      | Try again           | shell        | yes                     | good                           |
| Root component crash, hard                                               | 500                                  | **raw JSON**                                                            | none                | no           | yes                     | **fix first**                  |
| Root component crash, soft (seen only in the trial build)                | none                                 | page inside the shell                                                   | Try again           | shell        | yes                     | good                           |
| Shell crash, hard                                                        | 500                                  | **raw JSON**                                                            | none                | no           | yes                     | **fix first**                  |
| Shell crash, soft                                                        | none                                 | unstyled "Something went wrong! Show Error" in English                  | shows the message   | no           | yes                     | accept, keep the shell small   |
| Secondary query failure                                                  | 200                                  | its own text                                                            | up to the section   | yes          | yes                     | good                           |
| Suspense query that fails late                                           | 200                                  | the whole page is replaced                                              | Try again           | yes          | yes                     | avoid, as `docs/data.md` says  |
| Background refetch failure                                               | function 200                         | old data stays; no sign unless the component shows it                   | none                | yes          | yes                     | accept                         |
| Middleware throws, page                                                  | 500                                  | **raw JSON**                                                            | none                | no           | yes                     | **fix first**                  |
| Middleware throws, function                                              | 500                                  | "Something went wrong"                                                  | Try again           | no           | yes, twice              | good                           |
| Server route throws                                                      | 500                                  | JSON                                                                    | n/a                 | n/a          | yes                     | good for an API                |
| Missing chunk, soft                                                      | 404 for the file                     | one automatic reload, then the page                                     | Try again works     | yes          | yes                     | good                           |
| Missing chunk, first load                                                | 200                                  | a readable page is replaced by the error page                           | Try again           | n/a          | yes                     | accept                         |
| Missing entry script                                                     | 200                                  | the page, with its buttons disabled for ever                            | none                | yes          | no                      | accept                         |
| `/%`, `/%E0%A4%A`                                                        | 400                                  | **raw JSON**                                                            | none                | no           | **no**                  | **fix first**                  |
| Broken configuration                                                     | 500 on every URL, also `/api/health` | **raw JSON**                                                            | none                | no           | yes, names the variable | **fix the page**               |

More findings:

- **The server starts with a broken configuration** and listens. `/api/health` answers 500, so a health check stops the release. [M] That is enough. [O]
- **Backend sentences do not leak**, because `ApiError` never holds them. [D: `api-error.ts`] But `throw new Error("boom loader")` was in the HTML, and `boom fn` in a function's answer. No stack was in the HTML. [M] Next.js replaces such messages with a generic one and an id, "to prevent leaking sensitive details" ([error.js](https://nextjs.org/docs/app/api-reference/file-conventions/error)). [D]
- **Focus after a soft error** stayed on the old link or fell back to `body`. No live region had text. [M]
- **A retry that fails again looks as if nothing happened**: same text, same focus. [M]
- **The tab says "Account"** while the page says "Something went wrong". [M]

Trial of the fixes, same method [M]:

| Fix                                 | Before                 | After                                                                                     |
| ----------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------- |
| Render crash, hard                  | 200                    | 500; the browser still shows the page with its layout                                     |
| Middleware, root, shell crash, hard | JSON                   | HTML with the request id; a call without `text/html` still gets JSON                      |
| `/%`, broken configuration          | JSON                   | HTML, 400 and 500                                                                         |
| Offline click                       | nothing                | "The service is unavailable" with the focus on the heading                                |
| Offline form                        | disabled, silent       | alert, text kept, button active                                                           |
| Proxy 502, connection failure       | "Something went wrong" | "The service is unavailable"; no proxy HTML in the log                                    |
| Focus, soft                         | old link or `body`     | the heading, also after a failed retry                                                    |
| Title                               | "Account"              | the error's title. The document then has more than one `<title>`; Chromium uses the first |

One limit: the status is right only when the crash happens before the first bytes are sent.

## 3. What good error UI does

| Practice                                                                                                                                 | Source                                                                                                                                              | Here                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Plain language, say what happened, offer a way out, do not blame                                                                         | [NN/g, error messages](https://www.nngroup.com/articles/error-message-guidelines/) (2023-05-14)                                                     | add `error_text`; "Something went wrong" alone is too vague |
| Put the message next to its cause, keep what the user typed                                                                              | same                                                                                                                                                | forms already do                                            |
| Codes only for diagnosis                                                                                                                 | same                                                                                                                                                | show a reference, never "500"                               |
| One page for all unexpected problems. No jargon, no red warning text. The heading is also the title. Say what happened to the answers    | [GOV.UK, problem with the service](https://design-system.service.gov.uk/patterns/problem-with-the-service-pages/)                                   | supports one page component                                 |
| "Unavailable" is a different page                                                                                                        | [GOV.UK, service unavailable](https://design-system.service.gov.uk/patterns/service-unavailable-pages/) uses it for a planned closure               | ours is for a temporary failure, so "try again" is right    |
| Not found: tell the user to check the address                                                                                            | [GOV.UK, page not found](https://design-system.service.gov.uk/patterns/page-not-found-pages/)                                                       | our text is enough                                          |
| Tell the user the connection state and what still works; avoid the word "offline"                                                        | [web.dev, offline UX](https://web.dev/articles/offline-ux-design-guidelines) (2016-11-10)                                                           | text above avoids it                                        |
| A message that appears without a change of context needs a role; `alert` for errors                                                      | [WCAG 2.2, 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [ARIA19](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19) | form errors: `role="alert"`                                 |
| `alert` is "only necessary where a change of context does not take place"                                                                | same page                                                                                                                                           | a new error page: move the focus to the heading, no `alert` |
| Expected errors are values shown in place; uncaught ones go to nested boundaries; `global-error` replaces the root with its own `<html>` | [Next.js, error handling](https://nextjs.org/docs/app/getting-started/error-handling) (2026-10-15)                                                  | same three groups as our table                              |
| An id that matches the server log                                                                                                        | [Next.js `error.digest`](https://nextjs.org/docs/app/api-reference/file-conventions/error)                                                          | we already have `requestId` in the log; show it             |
| Do not remove a whole list because a refetch failed                                                                                      | [TkDodo](https://tkdodo.eu/blog/react-query-error-handling) (a Query maintainer's blog)                                                             | already so                                                  |

Focus on a page load: leave it alone, because the browser reads the new page. Move it only when the error replaces content in the browser. [O]

Show the reference only for unexpected errors. For a 403, a 404 or a lost connection it helps nobody. On a soft navigation the id must come with the error, because the browser code never sees the function's response headers in the component. [O]

## Not checked

- Only Chromium, no real screen reader, no Firefox or Safari. Their messages for a failed chunk differ; the router matches all three by text. [D: `router-core/src/utils.ts` line 511]
- Vercel and the Docker image. On Vercel the platform may answer some of these cases before our code.
- A real deploy that removes files. The missing chunk was simulated by a 404 for its URL.
- Vietnamese was not repeated for each case; both languages use the same components.
- Whether a stack trace can appear in a server function's answer beyond the one payload that was read.
- The exact fix for the return address after a 401 on a write. `requireSession` redirects to `/login` without one. The function does not know the page; the `Referer` header with `safeReturnTo` is one option.
