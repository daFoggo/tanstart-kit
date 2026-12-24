# Agent guardrails

Lane M. Some edited files are under `riskyPaths`, but only their comments and one local variable name change.

**Goal:** turn coding standards for agents into checks that cannot be skipped. Sources: Lauren Tan's talk and her `pstack` plugin (MIT, 3f7f415), kept only where this repo had a gap.

## Requirements

1. A comment is allowed only as `why: <reason>`, `shortcut: <limit>`, a tool directive, or a lint suppression with `-- <reason>`. Consecutive `//` lines on their own continue a `why:`.
2. The app imports no React effect and uses no timer. Aliases such as `React.useEffect` and `window.setTimeout` are caught too.
3. No `any`, no type assertion except `as const`, no non-null assertion.
4. Only `console.error` in shipped code. Scripts may log.
5. Only errors are thrown, plus the router's redirect and not-found objects.
6. A lint suppression that suppresses nothing fails the check.
7. Every message says what to do instead. Existing code passes with no rule loosened.
8. Facts removed from comments that a reader needs are in `docs/project-structure.md`.
9. A `verify-web` skill says how to launch and drive the app, with a feature map.
10. CI keeps Playwright traces when it fails.

## Areas of concern

- The rule runs through oxlint's JS plugins, which are alpha.
- Lint cannot judge whether a `why:` is a good reason. `REVIEW.md` covers that.
- `packages/auth` may use timers: it needs one for cache expiry.
- Comments in CSS, YAML and generated files are out of scope.
