# Evidence for the standards

Tried on production builds of scratch copies on 2026-12-24, unless the row names a test or an earlier review. Origin: **Start** = TanStack docs or installed skills, **ours** = a choice of this repo, **Next** = shape taken from `next-foundry`.

| Standard                                             | Origin                                | Proof                                                                                                                                                                                                           |
| ---------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Feature folders, `__tests__/`, short file names      | Next (shape only, chosen by the user) | Start has no rule on this; its import protection was extended to `features/*/server.ts` and a deliberate import fails the build                                                                                 |
| Server code behind server functions                  | Start                                 | import protection fails the build                                                                                                                                                                               |
| Middleware protects data, `beforeLoad` only the view | Start                                 | e2e `auth.spec.ts`; reviews of the auth change                                                                                                                                                                  |
| Await the main query in the loader                   | Start                                 | 0 browser calls after hydration                                                                                                                                                                                 |
| Secondary data: not awaited, `useQuery`              | Start                                 | main content after 785 ms instead of about 1600 ms; a failure stays local. **Replaces our earlier advice** (`useSuspenseQuery` in `<Suspense>`), which delayed the page and turned a failure into an error page |
| `stripSearchParams`, `loaderDeps`, fallback values   | Start                                 | without strip: 307 on each visit; bad values fall back                                                                                                                                                          |
| Calls go through Query, not direct                   | Start allows both                     | session removed: a mutation goes to `/login`, a direct call rejects with a `Response` and the page does nothing                                                                                                 |
| Queries do not retry                                 | ours                                  | e2e "a background refresh without a session opens the sign-in page" failed before, passes now                                                                                                                   |
| Return `invalidateQueries`                           | Start                                 | settles after 154 ms with new data; not returned: 1 ms, old data                                                                                                                                                |
| `notFound()` in a server function                    | Start                                 | 404 on a direct load, 404 page on navigation                                                                                                                                                                    |
| CSRF middleware in `start.ts`                        | Start                                 | cross-site POST: 403 with it, 200 without                                                                                                                                                                       |
| `pendingComponent` after one second                  | Start                                 | shown at about 1.4 s on navigation, absent from server HTML                                                                                                                                                     |
| Env read at server start                             | ours, differs from Start              | works on Node.js; a missing variable is named in the log. Not tried on an edge runtime                                                                                                                          |
| Removing the example feature                         | ours                                  | build, check, Knip and tests pass after the documented steps                                                                                                                                                    |
| `shadcn add -c packages/ui`                          | ours                                  | check and Knip pass. **Replaces** `-c apps/web`, which left an unused dependency and failed Knip                                                                                                                |
| Lint and import rules                                | ours and official plugins             | each caught a deliberate violation; see the reviews of the structure and guardrails changes                                                                                                                     |
| Adding a provider                                    | ours                                  | FastAPI and Keycloak both work; a third is an evaluation case                                                                                                                                                   |

`anno-bot-web` was used only as a list of topics. It also covers forms, tables, toasts and themes. This base has no standard for those yet, so the docs and the skill do not mention them.

## Skill evaluation

One run per case and variant on scratch copies, 2026-12-24. The variant without the skill still had `CLAUDE.md`, the rule card and the guides.

| Case              | With the skill          | Without                 |
| ----------------- | ----------------------- | ----------------------- |
| Signed-in notes   | 9 of 9, 392 s, 103k tok | 9 of 9, 257 s, 109k tok |
| URL-filtered list | 8 of 8, 189 s, 105k tok | 8 of 8, 194 s, 110k tok |
| Third provider    | 9 of 9, 165 s, 100k tok | 9 of 9, 135 s, 96k tok  |

The guides, the rule card and lint carry the result. The skill added nothing we could measure, so we cut its "Gotchas" section, which repeated the guides. It stays as a short index of tasks.

Pick-up, 20 prompts, 4 turns each: none of the 10 unrelated prompts loaded the skill, and 2 of the 10 related ones did. In two transcripts we read, the agent went to the guides and the code directly. `sdlc.json` now maps app code to the skill, so the first edit there hands it over.

The checks were run again on the copies of the list and provider cases. For the notes case they are as the run reported them.
