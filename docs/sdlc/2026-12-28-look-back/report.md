# Look back: 2026-12-27 18:00 to 2026-12-28 11:15

Status: lane S. It changes records, the debt list and one setting, and no logic. Base: `37975ef`.

Asked by the owner on 2026-12-28: "với cả quy trình này thì fable đánh giá như nào? chất lượng tốt nhất chưa và tối ưu về thời gian, hiệu năng, chi phí chưa? và trong quy trình sdlc trước đó nữa", and "reflect, correct, improve,.... lại toàn bộ những cái đã làm từ đêm qua đến giờ theo đúng quy trình".

Read: the transcripts of the coordinator and of five workers (six fresh agents, one part each), `git log d371bf5..37975ef`, the six records of 2026-12-28, `lessons.md`, `debt.md`. Times are local. The transcripts are not in the repository, so what rests on them alone is marked "transcript".

## What the night gave

Six changes reached `main` between 02:34 and 10:57: guards, outages, architecture, silent faults, large text, ui-flow. A seventh, the pages of Keycloak, is not committed.

| Change        | Worker, from start to report           | R1: must, should, minor | Found after the review closed                      |
| ------------- | -------------------------------------- | ----------------------- | -------------------------------------------------- |
| guards        | built by the coordinator               | 1, 0, 5                 | 2 of 285 browser tests red in a helper R1 had read |
| outages       | 19 min                                 | 0, 0, 1                 | audit: 3 minor, one a change of code               |
| architecture  | 44 min                                 | 0, 1, 1                 | audit: 3 minor                                     |
| silent faults | 48 min                                 | 0, 2, 0                 | audit: 5 minor                                     |
| large text    | 2 h 26 min, 85 of them one verifier    | 0, 0, 1                 | the proof named pictures older than the last fixes |
| ui-flow       | 47 min of work, and 2 h 28 min waiting | 0, 3, 2                 | the browser run is from before the fixes of R1     |

The times are the first and the last line of each worker's transcript. For ui-flow they are its two parts of work: 6 minutes until the owner stopped it, and 41 from the word to go on until its report.

## The earlier judgement, checked

The report of a fresh Fable agent (`f2`, in the coordinator's session) made these claims. Each was checked here.

| Claim                                                                             | Holds                  | Checked by                                                                                                                                |
| --------------------------------------------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| No real page had gone through ui-flow                                             | yes, on `main`         | `git grep "Look chosen"`: no `review.md` but that of ui-flow has it. The change `keycloak-pages` is the first real run, and not committed |
| Judges: 10 and 9 of 10 with the taste, 6 of 10 without                            | yes                    | `2026-12-28-ui-flow/judges.md`. The taste was written after the accepted version, as that file says                                       |
| The merged version won by two criteria to one                                     | yes                    | `trial.md`                                                                                                                                |
| The comparison took about 10 minutes                                              | about; 12 measured     | transcript: the builders start 10:30, the last vote 10:42                                                                                 |
| One screen costs 1.4 million tokens, 762,000 of them the test of the judges       | the sum is right       | `trial.md`. It adds the size of each agent at its end. The same 21 agents were billed about 4.4 million, most of it cached (transcript)   |
| The skill has 693 words                                                           | yes                    | `wc -w .agents/skills/ui-flow/SKILL.md` at `37975ef`                                                                                      |
| Spec to plan took 8.4 hours                                                       | the number, not more   | the plugin's `metrics.mjs` prints it. It holds the wait in the queue and 2 h 28 min of waiting; the work took 47 minutes                  |
| R1 found a Must in five changes                                                   | yes, and in three more | the `review.md` of theme-i18n-seo, observability and guards have one too                                                                  |
| Three audits after a closed review: 11 minor, no must, no should                  | yes                    | the `review.md` of outages, architecture and silent faults: 3, 3 and 5                                                                    |
| `check-weaker-than-claim` is 16 of 51 lessons, 9 lessons have no guard            | yes                    | counted in `lessons.md` at `37975ef`                                                                                                      |
| 27 changes and 60 commits on five dates; 6 of the 14 commits of 12-28 are records | yes                    | `git log`: `0d47620`, `177b051`, `b7efd8b`, `7b38027`, `d4c8537`, `37975ef`                                                               |
| `metrics.mjs` prints 0 hours for all but one change                               | yes                    | run here: 13 rows of 0, 13 empty, one 8.4                                                                                                 |
| 75,960 words of records against 14,236 of guides                                  | yes, now 78,116        | `wc -w`; the guides, `CLAUDE.md` and `AGENTS.md` have 14,273                                                                              |
| The plugin's skill has 4,022 words                                                | yes                    | `wc -w` on version 0.13.0                                                                                                                 |
| `d4c8537` rewrote three old records against the rule of `docs/sdlc/README.md`     | yes                    | the commit changes three `review.md` of 12-27                                                                                             |
| `## Broken once` exists only since `53f59aa`                                      | yes                    | `git log -S`                                                                                                                              |

## Measured here for the first time

Tokens, from the `usage` of every answer in the transcripts of the project since 2026-12-27 18:00, each answer counted once. Prices are not in the repository, so no sum of money.

|                                                     | Written to the cache | Read from the cache | Output      |
| --------------------------------------------------- | -------------------- | ------------------- | ----------- |
| All sessions and their agents                       | 17.8 million         | 220.9 million       | 1.9 million |
| The coordinator's own turns                         | 2.7 million          | 90.8 million        | 0.4 million |
| The coordinator's 48 agents                         | 9.2 million          | 63.2 million        | 0.9 million |
| The five workers with their reviewers and verifiers | 5.8 million          | 66.8 million        | 0.6 million |

The coordinator's part holds the 13 agents of the first look back, the guards change, the three audits and the pages of Keycloak. Its context was cut six times in ten hours.

## The judgement

**ui-flow.**

- Quality: not proved. One trial on a page that does not ship, and one real run, the change `keycloak-pages`, whose record is not written. Its comparison of the landing (three versions, four judges) gave 8 of 8 for A. Its audit of the interface found 3 Must, 6 Should and 6 Minor on the Keycloak pages (transcript), two of the Must in code that two closed reviews had passed. So the audit stage earns its place; the vote added one thing, a title on one line at 320 px.
- Time: the comparison takes 12 minutes. The time was lost before it: the work began with the test of the judges, the owner saw pictures of the old interface and stopped it.
- Cost: about 4.4 million tokens for one screen, as much as the smallest change of the night used in all (outages, 4.6 million). The test of the judges is the larger half, and it ran twice because one line of the prompt changed.
- Not measured: whether the owner would pick the version the judges pick. They have not judged one yet.

**sdlc.**

- Quality: the fresh reader of a spec and R1 found the real faults, in 2 to 5 minutes each. The three audits after a closed review found no Must and no Should: that was the test the first look back set for the stop rule, and the rule passed it. What still gets through is of one kind: a record that says more than was run. It came back seven times on 12-28.
- Time: four of five workers needed under 50 minutes of work. Lost: 2 h 28 min waiting for an answer, 85 minutes in one verifier, 22 minutes in a script that waited for the wrong build.
- Cost: seven tenths of all tokens went through the coordinator's session, three tenths into building and reviewing the five changes.
- Not measured: money; how many faults a user met on production; time per stage, because `metrics.mjs` counts commits and each change is one commit.

## What was found, and what became of it

Fixed in this commit:

| Finding                                                                                                                                                    | Change                                                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A guide edited by a script was never checked until the end of the turn; three times the stop check was red for it                                          | `.claude/sdlc.json`: every Markdown file is checked for its format after an edit. Seen red here twice: after an edit by a script, and on this report when it was written |
| The measurements of the second performance round, with what to fix and what to leave, were only in a temp folder; the record said "round 2 measures again" | `2026-12-27-performance/round-2-measured.md`, and the sentence                                                                                                           |
| `old-interface-judged.md` named two folders of pictures that do not exist; the taste guide links to it as its evidence                                     | the sentence says they were not kept                                                                                                                                     |
| Three faults that workers found outside their change stood in no list                                                                                      | `debt.md`, each with its trigger                                                                                                                                         |
| Two corrections by the owner had no lesson (below)                                                                                                         | `lessons.md`                                                                                                                                                             |

## Corrections by the owner

From the transcript, in their words, with what would have prevented each.

| When  | The owner                                                                  | What had happened                                                                                                      | Would have prevented it                                             |
| ----- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 01:01 | "sao lafm quái gì lâu thế nhỉ, đến đâu r"                                  | audits ran for 21 hours without a line on progress or a rule for stopping                                              | a stop rule at the start; now in the brief of each worker           |
| 01:58 | "ủa thế những cái liên quan imrprovde codebase architecture … thì đâu rồi" | the list of work for the night was written from memory and left the architecture work out                              | write the list from the owner's messages, line by line. New lesson  |
| 01:59 | "ko reload plugin cho m được, nên … start các session khác"                | the plan updated the plugin and would have gone on with the old one                                                    | a new session for each change; done since                           |
| 07:51 | "mày làm cái đéo gì thế", "sao m lại chụp sưae giao diện cũ"               | the ui-flow worker began with pictures of the refused interface for the test of the judges, and said nothing about why | begin with the part the owner can use, and say what a step is for   |
| 10:20 | "làm nốt cho xong triệt để đi"                                             | the coordinator had twice proposed a smaller plan and waited two and a half hours                                      | answer in words, then go on with what was asked. New lesson         |
| 10:38 | "sao cứ mỗi lần prompt ui keycloak là nó đẻ ra mấy cái ui kiểu này"        | the theme recolored the stock pages; its review said "looks like `/login`: PASS" without a look at each page           | the change `keycloak-pages`: a test over every page and a look      |
| 10:42 | "tuân thủ quy trình của ui-flow"                                           | the coordinator had begun to read code for it                                                                          | nothing more: `.claude/sdlc.json` refuses the first edit without it |

Waits for the coordinator:

- `daFoggo/keycloak-pages`: 24 paths, no commit, and its spec cites a `review.md` that is not there. The audit's two Must in code on `main` (the names of two passkeys cannot be seen, a long e-mail is cut at 320 px) belong to it.
- `lessons.md` line 55 names `packages/auth/src/**tests**/auth.server.test.ts`: the formatter made `__tests__` bold. The file is append only while others write to it.
- Left running or lying: the worktrees `landing-trial/a`, `b`, `c`, the servers on 5310 and 5321 to 5323, the container `kc-speed`, seven scratch folders in the temp folder.
- The overview that the owner agreed to at 11:05 is in no branch (another session builds it).
- Lines 3b, 7 and 8 of the goal file: the final report to the owner was never sent.

Waits for the owner:

- 36 unused components in `packages/ui`: keep or delete.
- The address of the real backend for production; sign-in there cannot be tried without it.
- `main` needs no review and administrators pass the required check: keep it so?
- Node, decided by the owner on 2026-12-28 ("node 26 … dùng được thì dùng luôn"): the machine runs Node 26, CI and production ran 22. The path of Node 22 was typed into about 150 commands, while two verifiers and every verify at a stop ran on 26. A first try, an upper bound that refused 26, stopped the stop check of every running session and is gone. Now the repository asks for Node 26 in `.nvmrc`, both Dockerfiles, `@types/node` and `engines`. On Node 26.15.1 here, `pnpm check`, `pnpm knip` and `pnpm test` exit 0, and the browser tests pass, 301 of 301 without a retry. The first pull request failed at both places that were not proved: `node:26-alpine` ships no corepack, and Vercel reads `engines` from the package.json of each app, not from the root, so it installed on 22. Now both Dockerfiles install corepack 0.37.0 first, and `apps/web` and `apps/dashboard` name `26.x` themselves. Built here on 2026-12-28: the web and dashboard images pass `tooling/check-image.sh`, and the Keycloak theme image builds. The test of the URL patterns uses Node's own `URLPattern`, and `urlpattern-polyfill` is gone. Not proved here: that Vercel takes `26.x` from the app; the preview of the pull request shows it.
- The plugin: `metrics.mjs` prints only zeros here. Its `ROADMAP.md` holds that already.

Decided by the owner's word of 2026-12-28, "m cứ xem hướng nào tốt nhất … mà sửa", and made in the commit after this one: the skill `ui-flow` sends the owner the sheets of the three versions without waiting for them, tests a judge again only for a new model or new criteria, and takes its floor from `docs/ui.md`, where it now stands once. The audit after a closed review is no longer run, except for a change on a risky path; the audit of an interface stays.

Rejected:

| Finding                                                                                               | Why                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Two sentences in closed records of 12-28 that say more than was shown (below)                         | `docs/sdlc/README.md`: records of older changes stay as they are. This change corrects only a sentence that sends the reader to something that is not there (two, above); a judgement stays, and is named here |
| `tooling/check-sdlc.ts` can be passed by a made-up revert line, a made-up commit id, or "x" in a cell | it finds what was forgotten, not what was invented; `Sdlc-Lane: S` passes it as easily. Its guide says so: "The check sees words, not truth"                                                                   |
| The snapshot ids in the records are on no branch                                                      | they served the review of that hour; keeping them would mean a branch for each round                                                                                                                           |
| A row for `data-user` in "Add an app"                                                                 | the copy of the dashboard has it, and `docs/auth.md` says that a layout with personal data needs it                                                                                                            |
| A guard for `check-weaker-than-claim` beyond `## Broken once`                                         | that table is one day old; count the kind again after five changes                                                                                                                                             |

The two sentences: `2026-12-28-outages/spec.md` says two test files prove the paused process, and its review says one kind only; `2026-12-28-architecture/spec.md` says a forgotten field is a type error, which holds for required fields. Two more deviations are disclosed in their own record and stay: the browser run of ui-flow is from before the fixes of R1, and its verifier ran on Node 26.

## Not checked

- One unit test failed once and passed on the next run with the same tree: the `beforeAll` of `packages/core/src/__tests__/redis.server.test.ts` ran into its 10 seconds while other sessions used the machine. Cause not seen.

- It changes no code, so no browser test ran. `pnpm check`, `pnpm knip` and `pnpm test` each exit 0 on the final tree, on Node 22.24.0.
- The pictures, and the ends of long commands and answers, which the extract cut.
- The plugin's repository and the worktree `keycloak-pages`, beyond its status and its record.
- Sessions of other projects, and Antigravity.
