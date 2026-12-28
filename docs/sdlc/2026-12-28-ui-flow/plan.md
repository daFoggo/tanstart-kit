# Plan: one path for interface work

Spec: [spec.md](spec.md). Base: `7b38027`. Lane L, built inline. Budget: R1 with the verifier, at most two scoped reviews.

Standards, for every task: [features.md](../../../.claude/rules/features.md) binds no file here; [How to write here](../../standards.md#how-to-write-here), Conventional Commits, no new dependency, Node 22.

## Tasks

1. **The commit check** (4, 11). `tooling/check-sdlc.ts`, `tooling/__tests__/check-sdlc.test.ts`.
   - `problem(commit)` takes `{ files, added, message, read, before }` and returns every fault as one text. `read(path)` gives a file as the commit holds it, `before(path)` as its parent does; both `undefined` when it is missing. `added` comes from git with rename detection, so a moved page is no new page.
   - A record is judged when the commit adds it, or when its folder is dated after 2026-12-28. A commit that changes or cites an older one is not asked again.
   - A test is counted by the lines that start a `test(` or `it(`: only a commit with more of them than before owes `## Broken once`, so a rename or a move does not.
   - Order: a revert is excused from everything. `Sdlc-Lane: S` excuses only from the review itself.
   - Tests first; each refuses a mistake that `lessons.md` names.
2. **The skill** (1, 3, 8, 9). `.agents/skills/ui-flow/SKILL.md`, its link in `.claude/skills`, `tooling/__tests__/skills.test.ts` (installed, marks, words), `docs-links.test.ts` (it is one of ours).
3. **Its three moments** (2, 7, 12). `.claude/sdlc.json`: `providers`, `routes`, `skills`, `{files}`. Unit tests of the patterns and globs in `tooling/__tests__/skills.test.ts`; the plugin's own hook is run by hand, because CI has no plugin.
4. **The guides** (5, 6, 10, 11). `docs/ui.md` shorter, `docs/product/design-system.md`, `docs/sdlc/README.md` (what we ask beyond the plugin), `REVIEW.md`, `docs/README.md`, `docs/standards.md`, `README.md`, `tanstart-base`, `lessons.md`.
5. **The judges are tested** (9). Ten pairs, accepted against refused, each twice with the sides swapped. `judges.md` here. The trial of task 6 added one line to the prompt, so the ten pairs ran a second time.
6. **One trial** (13). Three versions of the overview in a copy outside the repository. `trial.md` and small pictures here. Then the skill is corrected.
7. R1 and the verifier together, fixes, scoped review, `review.md`.

## Risks

- The check refuses an honest record. Against it: a dry run over every record that exists, read by hand.
- `main` gets this rule while other branches hold records without it: only a record that a commit adds is judged, and the message says what to write.
- The skill and `tanstart-base` do not fit into one refusal of the plugin (9000 characters), so the second one is only named there.
