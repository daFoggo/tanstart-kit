# Spec: the docs set and the base skill

Status: approved 2026-12-24. Added by the user: only standards that were tried in this repo may enter the skill ([evidence](evidence.md)).
Lane: M. New logic is limited to one check on links; no risky path changes.

## Goal

Write the standards of this base down once, in `docs/`, so that a person can follow them and an agent can load the right part for a task. Then turn them into one project skill that follows the [Agent Skills specification](https://agentskills.io/specification).

## What we learned from the earlier projects

- `next-foundry` has numbered guides and a task index. Its skill was an unfinished draft, removed until the docs were ready.
- `wattprint-nextjs` has a finished skill: a table that sends each task to a pattern and a doc section, five rules, seven digests and evals. The table works well. The digests and links later fell behind the docs.

So we keep the table, and add a check that fails when the skill and the docs disagree about files or headings.

## Docs

`docs/project-structure.md` holds everything today. Split it by task:

| File                        | Contains                                                                                            |
| --------------------------- | --------------------------------------------------------------------------------------------------- |
| `docs/README.md`            | index: what you want to do, what to read, how to check it                                           |
| `docs/project-structure.md` | folders, import direction, files in a feature, when to move code to `packages/`                     |
| `docs/add-a-feature.md`     | the steps in order, with short code taken from `features/preferences`                               |
| `docs/data.md`              | server functions, queries, mutations, loaders, streaming, search params, errors                     |
| `docs/auth.md`              | sessions, protecting functions and pages, calling the backend, adding a provider, Keycloak settings |
| `docs/testing.md`           | what to test at which level, the fake backend, e2e, checking by hand                                |
| `docs/standards.md`         | the enforcement table, comments, decisions against, how to write docs here                          |

Rules for the set:

- Each fact lives in one file. The others link to it.
- Each guide covers only what the code does today. Guides for languages, forms, tables, security headers and deployment arrive with those features.
- TanStack API basics stay out: the skills that ship with the installed version cover them through `pnpm exec intent load`.
- Every claim about a library is checked against its current docs or the installed source while writing.

## Skill

`.claude/skills/tanstart-base/SKILL.md`, next to `verify-web` and `shadcn`:

1. **Router table:** task, pattern in this repo, doc section, and the TanStack skill to load when there is one.
2. **Rules lint cannot check**, such as permissions inside every server function.
3. **Gotchas:** facts that surprise, such as CSRF protection that disappears if `start.ts` drops it.
4. **Checklist** for adding a feature, ending with the verify command and `verify-web`.

Limits from the specification: the name equals the folder name, the description stays under 1024 characters and says when to use the skill, and the body stays under 500 lines and 5000 tokens.

No `references/` folder: the table links to `docs/`. This means the skill works only inside this repo, or in a project cloned from it. That is its purpose.

`.claude/rules/features.md` stays, because it loads by path without any skill. Its rules are the same as part 2, so the skill links to it instead of repeating them.

## Check

`docs-links.test.ts` at the root, run by `pnpm test`, fails when:

- a relative link in `docs/*.md`, `CLAUDE.md`, `README.md`, `REVIEW.md`, `.claude/rules/` or a skill of ours points to a missing file or heading;
- a skill's frontmatter breaks the limits above;
- the skill names a TanStack skill that the installed packages do not have.

It is written first and must fail on a deliberately broken link.

## Evaluation

With and without the skill, on a scratch copy of the repo:

1. Add a feature that reads and saves data for the signed-in user.
2. Add a filterable list whose filters live in the URL.
3. Add a third sign-in provider.

Each case has assertions that can be verified, such as "the server function uses `requireSession`". We also run about 20 prompts, half of which should not trigger the skill, to tune the description. If the skill does not beat the baseline on a case, we cut or change that part.

These runs start about 6 agents per round, two at a time.

## Added during the build

- `retry: false` for every query, in `router.tsx`. Writing `docs/data.md` showed that a background read waited about 7 seconds before it followed a redirect to sign-in or showed an error. The cost: a short network failure shows the error state at once, with **Try again**. A retry function that skips only redirects is worse: Query applies it to loaders too, which do not retry today.
- The skill has no gotchas, and stays although it did not beat the baseline. See the [evaluation](evidence.md#skill-evaluation).

## Areas of concern

- Lint already stops many mistakes, so the skill may add little on simple tasks. The evaluation decides.
- `CLAUDE.md`, the rule card and the skill could repeat each other. `CLAUDE.md` keeps commands and pointers only.
- The split moves headings. Links from `docs/work/` are history and are not updated.

## Not included

Syncing to `.agents/skills` for other agents, a docs website, and publishing the skill outside this repo.
