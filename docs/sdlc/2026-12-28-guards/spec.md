# Spec: guards that check what they claim

Status: approved by delegation ("xem xong check hết còn hạn chế gì cần làm gì tự giải quyết hết", 2026-12-27). Source: the reflection over all sessions since 2026-12-26 and the architecture audit, both asked for on 2026-12-28. Record: none

## Intent

The owner asked to learn from every session and to improve the codebase with it. The most common mistake was a check weaker than it claims: 10 of 36 ledger lines. Rules were off, retries hid failing tests, guides taught the way round a rule. Outcome: each of these cannot come back unseen. No change for visitors.

Out of scope: the sdlc plugin (another repository; drafts only), removing unused components (the owner asked for the full set).

## Requirements

1. A browser test that passes only on a retry makes CI fail. Proved by: `failOnFlakyTests: isCI` in the installed Playwright's types, and a throwaway test that fails once.
2. Every `createServerFn` in `apps/*/src` and `packages/*/src` uses `requireUser`, `requireSession` or `requireRole`, or stands by name on a short list of public functions in the test, each with its reason. `optionalUser` lets guests pass, so its functions stand on the list too. Proved by: `tooling/__tests__/server-functions.test.ts`, seen failing on a function without a guard.
3. The rules against raw HTML and `riskyPaths` cover every app by pattern (`apps/*`), the Keycloak theme excepted for raw HTML. Proved by: `lint-markup.test.ts` and `risky-paths.test.ts`, with a made-up third app.
4. `pnpm graph impact` does not list build output. Proved by: the list for `packages/ui/src/components/button.tsx` after a build holds no `.output` or `.vercel`.
5. The `shadcn` skill loads where `npx` is refused: its command is `pnpm dlx`. No installed skill runs `npx` while it loads. Proved by: a unit test over `.agents/skills/*/SKILL.md`, and loading the skill.
6. `pnpm add` no longer answers with advice to undo the lockfile; an edit by hand is still refused. `via` names the commands that write it: `pnpm` followed by `add`, `remove`, `update`, `install` or `dedupe` as the command itself, not anywhere in the line. Proved by: the plugin's guard run with each of them, with a `sed` on `pnpm-lock.yaml` and with an Edit; the last two are refused.
7. The missing-plugin message and `README.md` give the install for the whole machine: `agy plugin install https://github.com/daFoggo/ai-native-sdlc`, and `--scope user` for Claude Code. Proved by: `require-sdlc.test.ts`.
8. The guides agree with the code: which guard to use (one table in `docs/auth.md`, the other places link to it), where a secret goes, how to add a language, how to add a detail page, what lint says about raw HTML, and the stale statements listed in `findings.md` in this folder. For a language the steps name every place that lists languages by hand: `urlPatterns` (before `en`, which matches everything), the dashboard's `return-address.ts`, the Keycloak theme and the realms. A detail page checks its id in the server function with a strict pattern; a badly formed id is answered like a missing item, with the 404 page. The sentence that puts a class on an element around a component is gone. Proved by: reading each against the code; for the detail page, which has no example here, a throwaway route in a copy that shows the 404 page for `..` and for an unknown id.
9. Every language in `settings.json` of both apps has an address that is read back as that language. Proved by: a unit test that makes an address for each language and resolves it, seen failing with a made-up language after `en`.
10. Browser tests that need a signed-in page use one helper that waits until the page answers; three sign-in tests expect the reason in the address first. Proved by: 10 repeats of the changed files without a failure.
11. The ledger groups its lines by cause, so that a cause that returns is seen. The causes become shared slugs; the form of a line stays, because the plugin reads it, and the order of the lines stays. The place of the mistake is history and may be gone; the guard must exist. Proved by: a unit test that every guard path in `lessons.md` exists, and the plugin's own reader, which must name the causes that came back.
12. The browser tests can run in two worktrees at once: every port in the config, the helpers and the tests comes from one base, `E2E_PORT`. The runs with Keycloak and Redis keep the fixed ports, because their containers have them; the guide says so. Proved by: two runs at the same time on two bases, both green.

## Safe because

Only tests, lint settings, guides and tools change; nothing in `apps/*/src` or `packages/*/src` that ships. Proved by: the list of changed files.

## Areas of concern

- 1 can turn a release red for a test that used to pass on a retry. That is wanted.
- 5 changes a copied skill. An update brings `npx` back; the test then fails and names the fix.
- 2 reads source text, so an alias of a guard would be refused. The message says so.

## Fresh read

Understood as: existing checks become stricter, guides are corrected, the ledger is regrouped, and the test ports move to one base, without a change in shipped code. Points: 11, used: 11. Different from what the owner asked: nothing known. Added: requirement 12, because at least four sessions lost time to each other's ports.
