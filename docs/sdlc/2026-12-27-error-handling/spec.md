# Spec: a right answer for every error, at every level

Status: approved by delegation on 2026-12-27: the owner told the coordinator to follow the loop and go on with its own proposals. Source: conversation, 2026-12-27. Record: none. Base: the commit that holds the new UI. The UI rebuild of 2026-12-27 was rejected by the owner; where this spec names it (the frame, `Empty`, `FailureAlert`), it means the UI that is approved next. Only requirements 7 and 13 depend on it.
Lane: L. It changes the server entry, the router, the global middleware and the forms. Review budget: R1, then up to two scoped rounds.
Evidence: [the research and the audit](../2026-12-27-apps-and-errors/research-errors.md), a production build in which each failure was provoked.

## Intent

In the owner's words: a researched, standard UI for error handling, "for every kind of error and at every level", and to find out whether one error page is enough or each level needs its own mechanism. Built with shadcn and the project's skills.

The answer of the research: one page component for root, layout and page, one static page for failures outside the router, and messages in place for forms and fields. The outcome: no failure ends in raw JSON, an empty page or a button that does nothing. Each one says what happened and what to do next.

## Requirements

**Outside the router**

1. A page request gets an HTML page, not JSON, for: a malformed URL (`/%`, status 400), a failure in request middleware, a crash of the root or the shell, and a broken configuration (500). It has a heading, one sentence, a "Try again" or home link, the language of the URL and the theme of the `theme` cookie, or of the system without one. It works without JavaScript and has its own Content Security Policy. Proved by: e2e for `/%`; a run with switches that throw for the others.
2. A request that does not accept `text/html`, such as a server function, `/api/*` or a missing file, keeps its JSON or its plain status. Proved by: e2e.
3. A page that crashes while the server renders it answers 500, not 200. Proved by: a test that renders a crashing route through the server entry.

**The page component**

4. `DefaultError` tells four cases apart: no access (403), no connection, unavailable (429, 502, 503, 504), and everything else. `DefaultNotFound` covers 404. Text and offers are those of the research's table. Proved by: e2e in both languages.
5. After a navigation in the browser the focus moves to the heading, and again when a retry fails. On a page load it stays where the browser puts it. The tab has the title of the error. Proved by: e2e.
6. A failure that the server logged as status 500 or higher and that shows "Something went wrong" also shows a reference: the `requestId` of its log line. This holds for a server function, a backend answer, a loader and the static page of `server.ts`. A crash in the browser, a failure that only Nitro sees, and the other cases show none. Proved by: e2e that reads the page and the server log.
7. A failure in a page keeps the header, the navigation and the footer. A crash of the header or the footer in the browser shows our page, not the box of the router. Proved by: e2e for the first, a component test for the second.

**Connection**

8. Offline, a click on a link shows the "no connection" page, and a form shows its message, keeps the text and enables its button. Nothing is sent later without the user. One exception: a page whose code is not loaded and that awaits no data gets the offline page of the browser. Proved by: e2e.
9. An answer that our server did not write, such as the 502 of a proxy or the 200 of a wifi sign-in page, becomes an error: with its own status from 400 up, else 502. Its body reaches neither the page nor the log. The failure itself is still reported to the log, as is a connection that fails while the browser is online, because no server line exists for them. Proved by: unit test, e2e with a 502 as HTML and as JSON, and the two tests of `log.spec.ts` that expect such a report, adapted to the new name.

**Forms**

10. A failed write says what helps: no access (another try will not), offline (not sent; only when the browser was offline before sending), no answer or a lost connection (it may have been saved, check first; the text is still there), or the form's own text. Field errors stay as they are. Proved by: unit test of the choice, e2e for 403, 503 and a connection lost after sending.
11. After a session ends during a write, sign-in returns to the page the visitor was on. Reads keep the behaviour of today. Proved by: e2e.

**Leaks**

12. The text of an unexpected server error never reaches the browser, in the HTML or in an answer, whether a server function, request middleware, a loader or `beforeLoad` threw it. The log keeps it. Rejected input still reaches its form. Proved by: unit test, and e2e for each of the four.

**Look**

13. The pages use the frame and components of the UI rebuild: `Empty` for the page component, `Alert` for a form. The static page uses the same tokens, light and dark, without the app's script. Proved by: the loop below.
14. The guides say which level handles what, and the feature map lists each case. Proved by: the link test and the review.

## Two parts

The new UI is not designed yet, so this is built as two changes, each with its own review.

- **Part A, now, on the shared store:** requirements 1 to 6, 8 to 12 and 14, with the look that the pages and forms have today. The static page uses today's tokens.
- **Part B, with the new UI:** requirements 7 and 13, and "How the UI is made". On 2026-12-27 the owner decided that there is no header and no footer, only centred pages. So the frame in this spec is dropped: requirement 7 becomes "a failure in a page shows our centred page, with a way on".

## Design

- **`lib/error-page.ts`**: a pure function of status, language, theme and an optional reference that returns the static page. `server.ts` uses it for what `fetch` throws, and a Nitro `errorHandler` for what fails before our code. Both are needed: each sees failures that the other does not.
- **`server.ts`** remembers on the current request that React failed while rendering, and then sets 500. It also puts a header of our own on every answer.
- **`start.ts`** gets `serverFns.fetch`. An answer without that header is foreign. A failed connection becomes a `ConnectionError`, a small subclass of `ApiError` with status 0, or the status of the foreign answer, and with a mark for "was already offline". `reportError` skips every `ApiError` except this class when it was online.
- **The return address.** The same `fetch` sends the path and query of the page in a header, for writes (`POST`) only. `requireSession` passes it through `safeReturnTo` into its redirect. No `Referer`.
- **`router.tsx`** sets `networkMode: "always"` for queries and mutations.
- **Leaks.** `errorMiddleware` logs an unknown error, then throws `ApiError(500)` with the `requestId`. An outer request middleware does the same when request middleware fails on a server function. A serialization adapter for any other `Error` sends only the reference, which covers loaders in the HTML. All of them tell rejected input apart as the log does today. `ApiError` gets an optional `requestId`, filled in where the server logs it.
- **The frame** (header, navigation, footer) is in the root `component`, not in the shell. The shell keeps the document, the skip link, the toaster and the scripts. A root failure therefore shows our page without the frame.
- **`components/form-error.tsx`** only chooses the text of a failed write and renders the `FailureAlert` of the UI rebuild. The forms use it.
- **No `errorComponent` per route.** The default gives every route its own boundary and keeps the healthy parents.

## How the UI is made

1. Build with `shadcn`, from `packages/ui`; `better-writing` for every text, in both languages.
2. Audit each error in the running app with `better-interface`, `better-accessibility` and `web-design-guidelines`.
3. Improve with the skill that owns the finding, and look again, at most three passes.
4. `verify-web` at 320, 768 and 1440 px, light and dark, by keyboard.

`review.md` records which skill was loaded, what it found and what changed.

## Approaches considered

| Choice                       | Picked                                         | Instead of                      | Why                                                                                              |
| ---------------------------- | ---------------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------ |
| Pages                        | one component, set once                        | one per route or layout         | nothing here needs another text, and a coming router change treats declared handlers differently |
| A failed part of a page      | `useQuery` with `isError`, when a page has one | a boundary for each section now | a trial made the whole page a 500 and logged two React errors                                    |
| A failed write               | text next to the form                          | a toast                         | it disappears                                                                                    |
| After the connection returns | the visitor tries again                        | resuming by itself              | a form must not be sent later unseen                                                             |

## Safe because

- **The fallbacks, the 500 for a render crash, the connection handling and the focus work.** Tried on 2026-12-27 in a production build, before and after.
- **Not tried yet**, each `unproven` until its test runs: the reference on the page, `FormError`, the generic 500 and the adapter for unknown errors, the header that marks our answers, the frame in the root component, the focus of the not-found page, the return address after a failed write. The adapter and the header are built and tested first, because the rest leans on them.
- **Who could abuse it.** The static page shows no text from the request except the address of its own link, which is escaped. The return address comes from a header that a visitor can set for their own request only, and goes through `safeReturnTo`.

## Areas of concern

- The right status for a render crash is only possible before the first bytes are sent.
- A crash of the shell in the browser shows the router's own plain English box. No option replaces it, so the shell holds almost nothing.
- On Vercel the platform may answer some cases before our code. `unproven`; a preview settles it.
- TanStack/router#9281, which our patch waits for, changes how load errors reach a handler.

## Out of scope

Error tracking services, automatic retries, a page for planned maintenance, an error boundary for each section.

## Fresh read

Understood as: one error component for root, layout and page, one static page for what fails outside the router, and messages in the form for writes. Server functions get their own browser `fetch`, and the text of unknown errors stays on the server.

Points: 10, used: 10. The largest: the UI rebuild had put the header in the shell, where a crash shows an unstyled box; request middleware and loaders would still have leaked error texts; "not sent" could have been untrue; and a proxy outage would have vanished from the log.

Different from what the user asked: nothing. Added: no leak of error texts, and the return to the page after a session ends.
