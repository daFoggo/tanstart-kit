# Performance and pattern audit

Status: scope set by the owner on 2026-12-27; starts when the interface change is pushed and deployed. Its requirement 9 is round 2 of the codebase audit (task 10 of the interface plan), so the two do not run side by side.

**Goal:** everything that makes the site slow, jumpy or wasteful is measured, and what matters is fixed. The owner asked for all of web performance, layout shifts included, and for a check that the code follows the patterns of this repository.

## Requirements

Each number is measured on a production build, three runs or more, median and spread, at 390 px (slow 4G, 4x CPU) and 1280 px, with a cold and a warm cache. Pages: landing, sign-in, overview, projects, account, preferences, users, 404, and the Keycloak sign-in.

1. **Loading.** TTFB, FCP, LCP with its element and phases, Speed Index, TBT. Lighthouse in all categories.
2. **Layout stability.** CLS for loading and for the whole visit. Each shift is named with its element and cause: fonts, hydration, theme and language on the first paint, scrollbars, skeletons and pending states, late data, alerts, toasts, dialogs and menus, folding the sidebar, changing pages, sorting and searching.
3. **Response.** INP for each control, long tasks, the time until a control works after the first paint, dropped frames in every animation.
4. **JavaScript and CSS.** Bytes per route, sent and unpacked; unused code; duplicate packages; what the code of all pages costs after the first paint; hydration time; renders without a change.
5. **Fonts and images.** Format, subsets (Vietnamese included), preload, swap and its shift.
6. **Network.** Number and order of requests, waterfalls, HTTP version, TCP and TLS connections and their reuse, compression, cache headers, early hints, preloads that nobody uses.
7. **Server.** Time per route and server function, streaming, calls to the backend in a row that could run side by side, calls made twice, Redis round trips, cold start and region on Vercel, the cost of forwarding `/dashboard`.
8. **Browser.** Console errors and warnings, hydration mismatches, memory after 50 page changes, listeners and detached nodes, back/forward cache.
9. **Patterns.** The code against `CLAUDE.md`, `docs/` and `.claude/rules/`: loaders, queries, server functions, composition, package limits.

## Where it is measured

| What                                       | Where                                                                                                                                                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the pages with data                        | the production builds that `apps/web/playwright.config.ts` starts, with a delay of 150 ms added to every answer of the fake backend, and again with 1500 ms for pending states                                      |
| landing, sign-in, 404 of web               | the same, and the deployed site                                                                                                                                                                                     |
| compression, HTTP version, TLS, cold start | the deployed site only. The Node server sends plain HTTP/1.1 without compression, because a proxy or Vercel stands in front; the guide must say so. A gain that only compression on Node would bring does not count |
| forwarding `/dashboard` and its cold start | the deployed site, up to the redirect of a guest. It has no real backend, so nobody can sign in there                                                                                                               |
| Redis round trips                          | counted locally in a container; their time on Vercel from a guest's request                                                                                                                                         |
| Keycloak sign-in                           | bytes, layout shift and response only. The local one runs `start-dev`, so its cache headers and times say nothing                                                                                                   |

Always the same states: a guest and a signed-in visitor on the landing, both 404 pages, `user@example.test` with the full list, `admin@example.test` on Users; English everywhere, Vietnamese on landing, sign-in and projects. 1280 px runs without throttling.

## When it is good enough

At 390 px, throttled, the median: LCP at most 2.5 s, CLS at most 0.05 for the whole visit, INP at most 200 ms, TBT at most 200 ms; Lighthouse 95 or more in each category; no console error and no hydration mismatch. A number that meets its target is changed only when the fix makes the code simpler.

A speed change stays when the median gains more than the spread of the runs. A fault in correctness, security or a rule of this repository is fixed without any gain in speed.

## Not to be undone for speed

- `private, no-store` on personal pages: another person must not see them, also through Back.
- `defaultPreload: false` in the dashboard: a preload lost unsaved text.
- The code of all pages after the first one: it carries the message for a lost connection. Its cost is measured; loading less of it is open.
- No font preload: it was tried, and the first text came a quarter of a second later (`docs/ui.md`).

## How

Three rounds. Gemini Neon measures and reports and changes nothing. A fresh Claude Opus 5.6 reviewer tries to disprove each finding. The coordinator fixes, measures the same way again, and records before and after.

## Out of scope

Paid services, and a look other than the settled one.

## Fresh read

Understood as: measure loading, layout shift, response, size, network, server and memory of nine pages on production builds, at two widths, in three rounds; fix what a measurement shows, with numbers before and after; check the code against the rules.

Points: 11, used: 11.

Added to the request: the targets, the fixed delay of the backend, and the list of choices that stay. The owner asked for "everything about web performance"; the numbers are the coordinator's. Real production has no backend, so its signed-in pages cannot be measured there.
