# What the reflection and the audits found, and what happens to it

Twelve read-only agents read all 71 Claude sessions and 7 Gemini sessions since 2026-12-26 and the whole repository. This is the list to work from. "Skip" has its reason.

## Stale statements in the guides (requirement 8)

| Where                                                                                                                         | Fault                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `.claude/rules/features.md`, `docs/auth.md`, `docs/add-a-feature.md`, `docs/apps.md`, `.agents/skills/tanstart-base/SKILL.md` | `requireSession` for every function with a user; `requireUser` is right when the backend is not called                  |
| `README.md`, `docs/project-structure.md`, `apps/web/.env.example`                                                             | secrets are checked in `packages/auth` and `packages/core`, not in web's `env.server.ts`                                |
| `docs/language-and-search.md`                                                                                                 | "Add a language" names two of the places                                                                                |
| `docs/ui.md`                                                                                                                  | "put the class on an element around it" teaches the way round the lint rule; the two rules against raw HTML are missing |
| `docs/project-structure.md`, `README.md`                                                                                      | `packages/core` also holds `form/` and `redis.server.ts`                                                                |
| `docs/testing.md`                                                                                                             | a third failing server on 4186; "the API" is "the backend" elsewhere                                                    |
| `docs/standards.md`, `docs/operations.md`, `docs/ui.md`                                                                       | settings and lint of web only; the dashboard has them too                                                               |
| `docs/redis.md`                                                                                                               | the dashboard counts browser errors under its own name                                                                  |
| `docs/auth.md`                                                                                                                | the example `readProfile` is `readAccount`                                                                              |
| `docs/add-a-feature.md`                                                                                                       | the page list in `apps/web/e2e/layout.spec.ts`; "Remove the examples" leaves out four test files                        |
| `docs/auth.md`, `docs/apps.md`                                                                                                | an app "with its own sign-in" is offered, and the code has no place for it                                              |

## Causes that came back

1. A check weaker than it claims: 10 ledger lines.
2. A fix that broke something else, found only by the next full round: at least 10 findings. From now on a scoped review follows each fix pass.
3. Whose session is it: 7 reports, 3 of them must-fix. Requirement 2.
4. The states of a write found one by one: about 8 reports. Goes to `2026-12-28-ui-flow`.
5. A wide interface build before one agreed screen: five starts in two hours. Goes to `2026-12-28-ui-flow`.
6. New scope inside an open change: 21 hours in one piece. These changes are small and ship one by one.

## Skip

- A glossary and decision records: the words are in good shape.
- A shared `DataTable`, a paging module, one form ritual in core: one user each, or no design that is ready.
- Nesting the saved session: signs everybody out, for a field that nobody needs yet.
- Deleting 36 unused components: the owner asked for the full set on 2026-12-25. Their choice.
