# Spec: four open faults of the base

Status: approved, by delegation: the owner is away and gave all rights for this work. Lane M, risky: `packages/auth/**` and `packages/core/**`. First of the stages that make the kit a plain base.

## Intent

> Also fix the open faults in audit findings 8, 9, 10 and 15, first and small.

The brief of the owner's agent, 2027-01-02. The findings, shortened:

> 8. "Try again" is a button that stays disabled until the page has hydrated, and the page carries two titles. [...] a browser uses the first.
> 9. The CSRF filter covers server functions only. [...] The trap is for the next project that adds an upload or webhook route.
> 10. One global stylesheet scans everything. [...] The live demo's CSS is 243,501 bytes, 34,962 gzipped.
> 11. `playwright.config.ts` lacks `--font-render-hinting=none`. [...] `cn` drops a custom text size. [...] tooling tests [...] name real example paths.

A visitor without JavaScript can try a failed page again and reads the failure in the tab. A write to a server route is refused when another site sends it, also in a route that nobody has written yet. An app no longer ships the classes of another app; the shared components that nothing uses, which are most of the CSS, leave with the stage that makes the look stock.

Out of scope: one CI job in several (finding 15 calls it worth exploring; not needed for the base), the example paths that `server-functions.test.ts` must list as long as the examples stand where they do (the stage that moves the examples).

## Requirements

1. On an error page rendered by React, "Try again" is a link to the same address. With JavaScript it retries in place as now, without a page load; a click with Ctrl, Cmd or Shift stays the browser's, and a click before the page is ready loads the page again, which is also another try. A test that waited for the enabled button waits for another sign that the page is ready. Proved by: `apps/web/e2e/no-script.spec.ts` without JavaScript on an unavailable service that works again, and `errors.spec.ts`.
2. The first `<title>` of a page that failed (not found, error) is the failure's, in web and in the dashboard, and a page that did not fail keeps its own. Not for a page that crashes while it renders on the server: its title has been sent by then; with JavaScript the newest title wins there as today. Proved by: `no-script.spec.ts`, which reads `page.title()`, and `errors.spec.ts`.
3. Every request whose method is not GET, HEAD or OPTIONS passes the CSRF check, server routes included. The report of browser errors still works. A webhook gets its exception where the app makes its start: `createAppStart(getUrlOrigin, { withoutCsrfCheck: ["/api/hooks/pay"] })` is NOT built now, because no route needs it; `docs/auth.md` says which line to change and that such a route must check a signature. Proved by: an e2e test that sends a cross-site POST to an address without a route in both apps and reads `Forbidden` in the answer (the route of the browser errors refuses by itself and proves nothing); and a short test in `tooling/__tests__/server-functions.test.ts`, or beside it, that lists the server routes with a handler for POST, PUT, PATCH, DELETE or ANY, or with `handlers` as a function, each with the reason why it needs no signed-in user, and fails for one that is not listed. Seen failing once on a new POST route.
4. Each app has `src/styles.css`, which imports `@workspace/ui/globals.css` and names its own sources: its `src`, and the `src` of `packages/core` and `packages/ui`. `globals.css` scans nothing by itself (`source(none)`). The theme of Keycloak does the same in `src/index.css`. Classes that only another app or an e2e file uses are not in an app's CSS. Proved by: a build before and after, sizes in `review.md`; a unit test or a check of the built CSS that a class used only in the dashboard is missing in web.
5. Chromium runs with `--font-render-hinting=none` in `playwright.config.ts`, and `docs/testing.md` says what is still different on Linux.
6. `docs/ui.md` says in one sentence that `cn` drops a custom text size such as `text-title` beside a text color, because it reads both as colors, and what to do. Try it first, and write what you saw.
7. `tooling/__tests__/risky-paths.test.ts` and `skills.test.ts` name no example feature: account, preferences, projects and users.
8. A log line of a failed server function or loader without a numeric status says `status: 500`; `route` and `console` lines, whose errors may be handled, get none by default. Proved by: `log.server.test.ts`.

## Design

- `packages/core/src/errors/components/default-error.tsx`: `ButtonLink` with an empty `href`. `packages/core/src/request/start-handler.server.ts`: when a match has the status `error` or holds a not-found, the `title` entries leave the `meta` of every match before the page is streamed, so that `ErrorHeading` sets the only title. A project of the kit runs both changes since 2026-12-29 (its commit `f0a49eb8`).
- `packages/auth/src/start.ts`: the filter also takes every method that can write.
- `packages/ui/components.json` and the apps' `components.json` keep pointing at `globals.css`, where `shadcn` writes the theme.
- Guides that change: `auth.md` (Keep the CSRF check, with the exception for a webhook), `ui.md`, `testing.md`, `project-structure.md`.

## Approaches considered

- **Remove the title in the browser by script**: refused, it is for people without one.
- **Sources through `@source not` in `globals.css`**: refused, each new app would need a line in the shared file.

## Safe because

`createCsrfMiddleware` reads `Sec-Fetch-Site`, then `Origin`, then `Referer`, and refuses a request without any of them (`@tanstack/start-client-core`, `createCsrfMiddleware.ts`, read). A server that calls a route of ours with POST therefore gets 403, which is why a webhook needs a named exception. No route of today is called like that: `unproven` until the whole e2e suite has run.

## Areas of concern

- A form without JavaScript posts with `Sec-Fetch-Site: same-origin` and passes.
- Dropping titles must also hold when a loader fails in the browser after the first page: `HeadContent` keeps its own title there, and `ErrorHeading` sets the newest. `errors.spec.ts` covers it today.

## Fresh read

Understood as: four small repairs of the base, each with its proof. Points: 7, used: 7. Different from the audit: the CSS gets smaller by about 1% here and by most of it later, because `packages/ui` holds nearly all of it (measured by the reader: 241,908 bytes today, 240,552 for web with its own sources, 69,140 when only the files that web imports are scanned).
