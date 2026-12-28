# Performance

What makes a page appear and answer fast, for every product on this base. Each rule names what we saw. Change one only with a new measurement.

## Rules

- **Load first, then render.** React keeps a shown `Suspense` fallback for at least [300 ms](https://react.dev/reference/react/Suspense), even when the code arrives after 5. Keycloak's 38 pages had one or two around them: with every file in the browser's cache the median was 631 ms, and 47 ms without. Lint refuses `lazy` and `Suspense`. In web and the dashboard a route splits its own code, and the router keeps the old page until the new one is ready.
- **A part that is heavy and not needed at first**, such as a chart below the text, may still wait behind a boundary: waive the lint rule with the reason. The visitor must have something to read meanwhile, and the space must be reserved.
- **Ask for the data before the page is drawn**, in the loader: [load a page](data.md#load-a-page). What is less important starts there too and nobody waits for it: [secondary data](data.md#load-secondary-data).
- **Let the browser keep files whose name holds a hash**, and never the HTML: its [nonce](operations.md#content-security-policy) is valid once. Check a new server or proxy in the network panel: the second visit loads no script.
- **Fonts are not preloaded**: [why](ui.md#fonts).
- **The dashboard loads no page before the click**: [why](apps.md#add-a-page-to-the-dashboard).
- **Look for the wait before you make files smaller.** The waits above were in no file size and on no network panel: the code was there and the page stayed empty.

## Pages of Keycloak

Every step in Keycloak is a new page load; it has no other way. What we control:

| What                                 | Where                                                                   | Guard                                                                                |
| ------------------------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The code of the page before it shows | `loadPage` in `apps/keycloak-theme/src/login/KcPage.tsx`, for all pages | `pages.test.tsx`, "shows without a wait", for each page of the installed Keycloakify |
| The browser keeps the files          | `start` does it by itself; `compose.yaml` turns it on for `start-dev`   | `keycloak-pages.spec.ts`, "the browser keeps the files of the theme"                 |

## Measure

1. Build for production. `pnpm dev` serves hundreds of files and says nothing about speed.
2. Decide what the visitor waits for, and time that: the moment the heading or the form stands in the page. First paint can come from an empty frame, and in our runs the browser often did not report it at all.
3. Measure a first visit and a second one apart. Slow the network for the first: 10 Mbit and 40 ms.
4. Take the median of at least five, both versions in turns in the same run, on a machine that does nothing else.
5. Measure every page the change reaches, not the three you know.

[The script for the Keycloak pages](sdlc/2026-12-28-keycloak-speed/proof/measure.txt) is an example. [What we measured in the apps](sdlc/2026-12-27-performance/round-2-measured.md) says what we left as it is, and why.
