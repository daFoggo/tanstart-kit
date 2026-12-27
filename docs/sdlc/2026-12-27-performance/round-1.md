# Performance, round 1

Measured by Gemini 4 Neon (17 findings, 11 pattern notes), checked by two fresh Claude Opus 5.6 reviewers: one built each proposed fix and measured it, one read the code and the libraries. Date: 2026-12-27, commit `3df655a`.

## Numbers

390 px, slow 4G, 4x CPU, cold cache, median. The signed-in pages ran behind a proxy with HTTP/2, TLS and Brotli, five runs; the landing gave 1132 ms through it and 1076 to 1112 ms on the deployed site, so the proxy is a fair stand-in.

| Page              | LCP (target 2500 ms) | CLS (0.05) | TBT (200 ms) | Controls work after |
| ----------------- | -------------------- | ---------- | ------------ | ------------------- |
| landing, deployed | 1076                 | 0.003      | 39           | 2502 (proxy)        |
| sign-in, deployed | 1180                 | 0          | 37           | not measured        |
| 404, deployed     | 980                  | 0          | 24           | not measured        |
| overview          | 1588                 | 0.0001     | 133          | 3246                |
| projects          | 1828                 | 0.0001     | 137          | 3582                |
| account           | 1584                 | 0          | 115          | 3209                |
| preferences       | 1524                 | 0          | 144          | 3255                |
| users             | 1628                 | 0          | 140          | 3263                |

- Lighthouse: performance 97 to 100, accessibility and best practices 100, search 100 on the public pages. The other pages score 54 for search, because they ask not to be indexed.
- INP: at most 112 ms on every control but one. Opening the menu on a phone takes 184 ms (±40, nine runs), just under the target of 200.
- CLS of a whole visit: at most 0.042, when a project with a long name is created. Sorting with a backend of 1500 ms gives 0.025.
- Memory: 52 page changes leave no extra node or listener. Redis: none for a guest, one read for a signed-in page.

Every target is met.

## Fixed

| Finding                                                                                            | Change                                                                                     | Seen                                                                                      |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| The language links differ between server and browser for `?redirect=/a`, `?q=a%20b` and `#content` | `core/components/language-switch.tsx` takes the query as the router writes it, and no hash | three tests in `apps/web/src/components/__tests__/language-switch.test.tsx` failed before |
| `apps/web` ships a toast that it never shows                                                       | removed with its two texts; `docs/forms.md` says so                                        | the reviewer measured 34 KB less JavaScript, 11 KB less with Brotli; no change in LCP     |
| The sign-in form sends `value`                                                                     | sends `submitted.current`, as `docs/forms.md` asks                                         | no input is known that failed                                                             |
| The answer with the state of the sidebar lacks `private, no-store`                                 | one line, as the rule card asks                                                            | no test: every page that uses it had the header already                                   |
| `docs/data.md` asked for a `pendingComponent` that would do harm                                   | the guide says when not to                                                                 | the reviewer saw the table replaced and the focus lost on a slow sort                     |
| The dashboard's API routes were no risky paths                                                     | `.claude/sdlc.json`                                                                        | a line in `risky-paths.test.ts` failed before                                             |
| `check-sdlc.ts` crashed when the base commit is gone                                               | says which commit is missing; still refuses                                                | a test failed before                                                                      |
| The static error page named the font Inter                                                         | `sans-serif`: the page loads no font                                                       |                                                                                           |

## Left as it is

- **CSS, 35 KB with Brotli.** Half of it belongs to 37 components of `packages/ui` that no app uses yet. Without them LCP drops by 160 to 258 ms, the largest gain found. The way there is a list of files that Tailwind must skip, and a component used later stays without style until someone removes its line. LCP meets its target without it.
- **The code of all pages after the first one.** Removing it gains nothing above the spread, and Preferences then goes blank offline.
- **The two redirects of a guest at `/dashboard`** (0.66 s). `/dashboard/login` is the settled place that knows the address of the sign-in.
- **The region of the functions, `iad1`.** From Vietnam it costs about 0.25 s per page. The right region is the one next to the backend, and there is no backend yet.
- **The list after a new project** loads twice from a sorted view, and the table moves by 0.034. `docs/data.md` needs the first load, and the reviewer's fix did not remove the shift.
- **A fallback font with the size of Geist** brings the landing from 0.003 to 0.
- **Preferences at 390 px** wraps while it loads, 0.0065. Fixed column widths changed nothing for the tables.
- **The new project form loaded on demand** saves 88 ms, but the button then fails offline.
- **The label of the account menu** contains the visible name. Lighthouse wants the whole text; without the label the button loses its purpose.
- **`robots.txt` and `sitemap.xml` without a cache**: only crawlers wait.
- **`themeQuery`, `CLIENT SETINFO`, the sidebar constant, `formatDate`**: the cost is not there, or the fix breaks more.
- **The overview asks for the name and then the projects.** Both at once was tried and taken back: the name comes from a cookie, so the first page gains nothing, and two requests at once can refresh a session twice, which signs a person out on several instances without Redis (`docs/auth.md`).
- **Vendored shadcn code** (`packages/ui`): the pattern notes break no rule of this repository.

## Wrong in the first report

- The deployed TTFB of 34 ms is an empty `103` answer. The real headers arrive about 350 ms after the start.
- Interactions were single runs, not three.
- "61 to 71% unused JavaScript" is too high; Lighthouse's own bytes give 45% for the landing.

## Not measured

Real phones, Safari, Firefox, the gain of another region, the time of Redis on Vercel, signed-in pages in production (no backend), Speed Index with compression, renders without a change.

## How the workers worked

- **Gemini 4 Neon, high (measured):** read `tanstart-base`, `better-motion`, `better-layout`, `vercel-composition-patterns`, `redis-core`, `redis-connections`, `vercel-cli`, `web-design-guidelines`, `verify-web` and `ponytail-audit` in full, three TanStack skills in part. Its first script saved medians only, so nobody can compute them again from the runs.
- **Claude Opus 5.6 (tried each fix):** loaded no skill. Built every fix in a copy outside the repository.
- **Claude Opus 5.6 (code, round 2 of the codebase audit):** found no must. Not read: most unused components of `packages/ui`, the wording of `i18n.vi.ts`, the router patch, half of the browser tests.
