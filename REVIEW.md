# Review instructions

Read the spec and the [guide](docs/README.md) for the area first. Report a concrete failure, its impact and the smallest fix.

When the change alters what a shared file exports or does, run `pnpm graph impact <file>` and check the direct dependents that the diff leaves out.

## Must fix

- A server function reads or writes protected data without checking permissions, or accepts input it does not validate.
- One visitor's data can reach another: a shared `QueryClient`, module-level state, a cacheable personal response.
- A failure looks like valid empty data, or a write can lose data.
- A rule card in `.claude/rules/` is broken.

## Should fix

- Risky logic has no test that fails when it breaks.
- A `why:`, a `shortcut:` or a lint waiver excuses a problem the change could fix.

## Do not report

- Formatting, types, import boundaries, file names: `pnpm check` enforces them.
- Generated or vendored files: `routeTree.gen.ts`, `pnpm-lock.yaml`, `.agents/skills/` except `tanstart-base`, `verify-web` and `ui-flow`.

Report at most five minor findings; summarize the rest as a count.
