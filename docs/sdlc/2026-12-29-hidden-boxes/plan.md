# Plan: hidden boxes, three guards, T3 Code

Spec: [spec.md](spec.md). Record: none

## Global constraints

- pnpm only. No type assertions, no comments except `why:` with a source, no fixed waits in end-to-end tests (`tooling/__tests__/e2e-clock.test.ts`).
- `ui-flow` stays under 700 words. Guides link to old records by URL.
- No push.

## Tasks

### 1. Guards (Gemini Neon through Antigravity, own worktree)

- Files: `tooling/check-sdlc.ts`, `tooling/__tests__/check-sdlc.test.ts`, `tooling/__tests__/docs-links.test.ts`, `docs/sdlc/README.md` (only the table "What we ask beyond the plugin"), and the one repeated sentence in `docs/apps.md` or `docs/auth.md`
- Test that proves it: the old cases of requirements 5 to 7, failing first
- Standards: `docs/standards.md`

### 2. X-ray, test and fixes (main agent)

- Files: `apps/web/e2e/helpers/x-ray.css`, `apps/web/e2e/state-boxes.spec.ts`, `apps/web/e2e/helpers/state-boxes.ts`, `apps/web/e2e/layout-shift.spec.ts` (its fixed wait), `input-group.tsx`, `pagination.tsx`, `frame.tsx` and `button.tsx` in `packages/ui/src/components`, `apps/dashboard/src/components/table-pages.tsx`, `newest-projects.tsx` and `projects-page.tsx` of the projects, `docs/ui.md`, `docs/product/design-system.md`, `.agents/skills/ui-flow/SKILL.md`
- Test that proves it: `state-boxes.spec.ts`, red on the two faults first
- Standards: `.claude/rules/features.md`, `docs/ui.md`

### 3. T3 rule (main agent)

- Files: `CLAUDE.md`, `docs/sdlc/README.md` (a section of its own)
- Test that proves it: fresh sessions with a stand-in for the T3 server, with the rule and without it

### 4. Audit of the pages with the x-ray (Gemini and Claude, pictures only)

- Input: the pictures of task 2 after the fixes. Each finding is fixed or ruled.

### 5. Verifier, R1 by two readers, lessons, commit

## Risks

- Tasks 1 and 3 both edit `docs/sdlc/README.md`, in different sections.
- `InputGroup` `variant="panel"` is used only by the project search: checked with `pnpm graph impact`.

## Review focus

- A measurement that passes because it finds no control: each has to count what it looked at.
- A commit in the middle of a range, a commit that brings the kit into a project, and Windows line ends in the new checks.
