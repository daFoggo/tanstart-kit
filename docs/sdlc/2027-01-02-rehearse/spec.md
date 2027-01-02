# Spec: try a commit as CI does before it is pushed, and a faster CI

Status: lane M

## Intent

> speed up the way from a local change to a merge and stop silly red CI runs

The owner's order of 2027-01-02, passed on by the main agent.

The owner's words that `delegated` in `.claude/sdlc.json` rests on, 2027-01-02, chat, passed on by the main agent:

> nghiên cứu xong thì cứ chủ động đề xuất xử lý loop đến hết triệt để các project luôn nhá. t sẽ treo máy nên m tự động làm tới hết, ko cần hỏi xin gì cả t cấp all quyền

> tất cả xong thì cứ chủ động commit push all lên ko bỏ sót gì cả, ko cần chờ hỏi

Earlier words of 2026-12-28 and 2026-12-29 said the same. In a sister project, most red jobs came from a Linux that differs from the machine, from a test that measured once while the page still moved, or from a commit that was never tried as it was pushed. After this change one command tries the committed tree in CI's browser image, a push of untried code is refused, and CI runs its slow parts side by side.

Out of scope: dropping tests, paid runners, changes to app source.

## Requirements

1. `pnpm rehearse [names]` runs the last commit in the Playwright image of `ci.yml` (else of the installed Playwright) with the Node of `.nvmrc`, runs the `pnpm` steps of the job `checks` and the named or changed e2e files three times, and records the tree it tried when all passed. Proved by: one real run; `rehearse.test.ts`.
2. It names no app. E2E files that need Keycloak or Redis are left to CI and listed. Proved by: `rehearse.test.ts`.
3. The pre-push hook refuses code whose tree was not rehearsed; Markdown changed afterwards is fine; `REHEARSE_SKIP` with a reason lets a push through. The `CI-Cause` rule stays. Proved by: `check-push.test.ts`, and a refused and an allowed push to a bare repository.
4. CI runs `checks`, `images` and three browser legs (two shards and Redis) side by side; the job `check` is red when any other is red or cancelled. Proved by: `ci-scope.test.ts`, actionlint, shard counts.
5. Agents build alone unless there are independent parts; `.claude/sdlc.json` is set for sdlc 0.15.0. Proved by: reading, the plugin's doctor.

## Design

The rehearsal reads `ci.yml`, so no second copy of the commands can drift. The tree is recorded in the common git folder, so every worktree sees it. Keycloak and Redis are not started: their compose ports are fixed and would collide with another project on the same machine.

## Areas of concern

- Docker here has 4 GB; a run that builds every server of an app is the heaviest case.
- A rehearsal does not check which e2e files were named; CI still runs them all.
