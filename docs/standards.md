# Standards

## What enforces them

CI runs `pnpm check` on the whole repo. The commit hook runs the same checks on staged files and fixes what it can. The rules are in `vite.config.ts`; our own are in `tooling/lint-*.ts`.

| Standard                                                                                                                                                                                                                                                                    | Enforced by                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Import direction, file roles, no `.lazy.tsx`, `zod/mini`                                                                                                                                                                                                                    | `no-restricted-imports`                                                                   |
| Server code stays out of the browser                                                                                                                                                                                                                                        | Start's import protection in each app's `vite.config.ts` (fails the build)                |
| Route files export only `Route`                                                                                                                                                                                                                                             | `no-restricted-exports`                                                                   |
| TanStack Router and Query practices                                                                                                                                                                                                                                         | their official ESLint plugins                                                             |
| Rules of React and React Compiler                                                                                                                                                                                                                                           | oxlint's `react` rules                                                                    |
| No deprecated API from any library                                                                                                                                                                                                                                          | `typescript/no-deprecated`                                                                |
| No comments, except a fault outside this repo with its source on the same line (`// why: <reason>, https://…`), a known limit (`// shortcut: <limit>, <when to upgrade>`) and [a server function that answers guests](auth.md#protect-data) (`// open to guests: <reason>`) | `comments/why-only` in `tooling/lint-comments.ts`                                         |
| No React effects in the app; a lint waiver needs a reason and must still be needed                                                                                                                                                                                          | `no-restricted-imports`, `comments/why-only`, unused-directive reporting                  |
| No `lazy` or `Suspense` in the Keycloak theme, which has no loader                                                                                                                                                                                                          | `no-restricted-imports`; [why](auth.md#keep-keycloaks-pages-fast)                         |
| No timers in the app: wait for the event, promise or query state                                                                                                                                                                                                            | `no-restricted-globals`, `no-restricted-imports`                                          |
| No `any`, `as` (except `as const`) or `!`: validate with a schema or narrow the type                                                                                                                                                                                        | `typescript` rules                                                                        |
| Text comes from messages, not from the JSX                                                                                                                                                                                                                                  | `react/jsx-no-literals`                                                                   |
| Every language has every text                                                                                                                                                                                                                                               | `tooling/__tests__/messages.test.ts`                                                      |
| UI: theme colors and scale steps, no raw HTML through `dangerouslySetInnerHTML` outside the Keycloak theme, accessible names, visible focus                                                                                                                                 | `outtrue`, `react/no-danger`, `no-restricted-imports`; [fixes](ui.md#when-lint-stops-you) |
| No raw control, form, table or image where `packages/ui` has a component                                                                                                                                                                                                    | `markup/components-only` in `tooling/lint-markup.ts`                                      |
| A change with new logic has a record, and a new page its row in `## Screens`                                                                                                                                                                                                | `tooling/check-sdlc.ts`; [what it asks](sdlc/README.md#what-we-ask-beyond-the-plugin)     |
| Only `console.error` in shipped code                                                                                                                                                                                                                                        | `no-console`                                                                              |
| No barrel files, no import cycles, kebab-case names, tests in `__tests__/`, env only through `env.ts` and `env.server.ts`                                                                                                                                                   | `oxc`, `import`, `unicorn`, `vitest` and `node` rules                                     |

Reviewers check what lint cannot: the [rule card](../.claude/rules/features.md), and whether a `why:`, a `shortcut:` or a lint waiver excuses a problem the change could fix.

A comment cannot stop anyone from breaking the line under it, and nobody updates it. When a line looks strange but matters, write a test that fails without it. Remove the line once to see the test fail.

When the same mistake happens twice, stop it with the first of these that can: a type, a lint rule whose message names the fix, a test, then a line in the docs. Show that the new check fails on the real mistake.

## Where we differ from TanStack's advice

- **Environment variables are read when the server starts**, not in each request. A missing one then fails every request at once, with its name in the log. This works on Node.js and Vercel. An edge runtime such as Cloudflare Workers has no variables at that moment, so change `env.server.ts` before you deploy there.
- **We do not use `useServerFn`.** Calls go through TanStack Query, which follows redirects. [Details](data.md#call-server-functions-through-queries).
- **The theme is in a cookie, not in `localStorage` with `ScriptOnce`.** We tried both. With `localStorage` the control shows System first and then jumps, and System is wrong without JavaScript.

## Decided against

- **TanStack Redact** (2026-12-24, version 0.5.0): six of eight open bugs we tried still happened. Before you look again, check that issues 81, 115, 119, 150 and 153 in `TanStack/redact` are closed.
- **`sonner` for toasts** (2026-12-25): its code adds a `<style>` without a nonce, which our Content Security Policy blocks. The toast in `packages/ui` runs on Base UI, which we already have.
- **A shared `DataTable`** (2026-12-25): lists share [their pages](tables.md#share-the-pages-of-a-list) and nothing more. Their columns, sorting and search differ, and a component for both would take more props than it saves lines.

- **graphify's own setup for agents** (2026-12-26, version 0.9.133): `graphify install` adds hooks that slow every read and search by 0.7 s and tells agents to trust answers that are wrong here: `callers requireSession` finds none, and `importers` mixes up files of the same name (Graphify-Labs/graphify#5824). [`pnpm graph`](project-structure.md#see-what-a-change-reaches) uses the part that we measured. After a new `VERSION` in `tooling/graph.ts`, compare the direct files of `impact` with `git grep` on a few shared files.

## How to write here

- Write a standard down only after it ran in this repository, and name the check that keeps it true.
- Describe what the code does today. Plans go in `docs/sdlc/`.
- Code of a guide is a whole file, as it stands in the app, with its path above it. After you change a block, prove all of them in a copy that you throw away: commit there, without the website and without features of your own, then `node tooling/guide-code.ts` writes the files and builds the dashboard, and the checks and `tasks.spec.ts` follow.
- Put each fact in one guide and link to it. Leave TanStack's basics to its own skills.
