# Standards

## What enforces them

CI runs `pnpm check` on the whole repo. The commit hook runs the same checks on staged files and fixes what it can. The rules are in `vite.config.ts`; the import rules are in `lint-boundaries.ts`.

| Standard                                                                                                                  | Enforced by                                                              |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Import direction, file roles, no `.lazy.tsx`, `zod/mini`                                                                  | `no-restricted-imports`                                                  |
| Server code stays out of the browser                                                                                      | Start's import protection in `apps/web/vite.config.ts` (fails the build) |
| Route files export only `Route`                                                                                           | `no-restricted-exports`                                                  |
| TanStack Router and Query practices                                                                                       | their official ESLint plugins                                            |
| Rules of React and React Compiler                                                                                         | oxlint's `react` rules                                                   |
| No deprecated API from any library                                                                                        | `typescript/no-deprecated`                                               |
| Comments give a reason the code cannot show: `// why: …`, or `// shortcut: <limit>, <when to upgrade>`                    | `comments/why-only` in `lint-comments.ts`                                |
| No React effects in the app; a lint waiver needs a reason and must still be needed                                        | `no-restricted-imports`, `comments/why-only`, unused-directive reporting |
| No timers in the app: wait for the event, promise or query state                                                          | `no-restricted-globals`, `no-restricted-imports`                         |
| No `any`, `as` (except `as const`) or `!`: validate with a schema or narrow the type                                      | `typescript` rules                                                       |
| Text comes from messages, not from the JSX                                                                                | `react/jsx-no-literals`                                                  |
| Every language has every text                                                                                             | `src/__tests__/messages.test.ts`                                         |
| UI: theme colors and scale steps, no restyling of shared components from the app, accessible names, visible focus         | `outtrue` recommended rules; `packages/ui` keeps shadcn's own classes    |
| Only `console.error` in shipped code                                                                                      | `no-console`                                                             |
| No barrel files, no import cycles, kebab-case names, tests in `__tests__/`, env only through `env.ts` and `env.server.ts` | `oxc`, `import`, `unicorn`, `vitest` and `node` rules                    |

Reviewers still check three things: permissions in server functions, `stripSearchParams`, and whether a `why:` excuses a problem the change could fix.

When the same mistake happens twice, stop it with the first of these that can: a type, a lint rule whose message names the fix, a test, then a line in the docs. Show that the new check fails on the real mistake.

## Where we differ from TanStack's advice

- **Environment variables are read when the server starts**, not in each request. A missing one then fails every request at once, with its name in the log. This works on Node.js and Vercel. An edge runtime such as Cloudflare Workers has no variables at that moment, so change `env.server.ts` before you deploy there.
- **We do not use `useServerFn`.** Calls go through TanStack Query, which follows redirects. [Details](data.md#call-server-functions-through-queries).

- **The theme is in a cookie, not in `localStorage` with `ScriptOnce`.** We tried both. With `localStorage` the control shows System first and then jumps, and System is wrong without JavaScript.

## Decided against

- **TanStack Redact** (2026-12-24, version 0.5.0): six of eight open bugs we tried still happened. Before you look again, check that issues 81, 115, 119, 150 and 153 in `TanStack/redact` are closed.

- **`sonner` for toasts** (2026-12-25): its code adds a `<style>` without a nonce, which our Content Security Policy blocks. The toast in `packages/ui` runs on Base UI, which we already have.
- **A shared `DataTable`** (2026-12-25): there is one table. Extract the shared part when a second one needs the same code.

## How to write here

- Write a standard down only after it ran in this repository, and name the check that keeps it true.
- Describe what the code does today. Plans go in `docs/work/`.
- Put each fact in one guide and link to it. Leave TanStack's basics to its own skills.
