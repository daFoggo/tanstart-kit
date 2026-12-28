# Spec: one path for interface work, from idea to review

Status: approved by the owner's words of 2026-12-28: "m tự tạo ra nhiều bản, rồi đánh giá xem bản nào tốt hơn, hoặc thậm chí kết hợp để lấy những điểm nào tốt nhất"; how to judge is left to the agent. Source: the owner's question below. Record: none

## Intent

"trong dự án có rất nhiều các nhóm skills khác nhau, nhưng t ko biết làm sao để biến nó thành 1 quy trình chuẩn chỉ để enforce từ ngay lúc brainstorm, implement đến khi review được, tức trong cả 1 vòng đời"

On 2026-12-27 the interface was started five times in two hours. The skills were loaded each time. What was missing: one real screen that the owner agreed to before the wide build, and a measured audit. Outcome: each stage names one to three skills and leaves something that can be checked.

Out of scope: a machine that judges beauty. New lint rules for look.

## Requirements

1. A skill of this repository, `ui-flow`, holds the stages: direction, spec, compare, build, audit, close. For each: the skills to load, what to hand over, and when to stop. The audit of a new screen is one fresh agent with `better-interface`, which loads its topic skills in its own context, not in the builder's; a change to an existing screen gets the topic skills that fit, at most three. Under 700 words. No stage depends on a skill that only a person can start; where one helps, it is marked with its slash as something to ask the owner for. Proved by: a unit test that every skill it names is installed and that the marks match `disable-model-invocation`.
2. The skill arrives at three moments. (a) With the request: `routes` in `sdlc.json` matches words for interface work in English and Vietnamese and delivers `@ui-new`, whose provider is `ui-flow`, so that direction and spec are covered. (b) Before the first edit of a screen: `skills` maps every `components/` folder and every page route of the apps, `packages/core` and `packages/ui`, and the Keycloak pages. (c) At the commit, requirement 4. Proved by: the plugin's prompt hook run with six real requests of the owner, four about the interface and two not, and `suggest` for one path of each folder.
3. Small change (text, spacing, one colour): look at it before and after; nothing to hand over. The skill says where small ends: no new screen, no new component, no new state.
4. A commit that adds a page needs a review record, in the commit or cited, whose section `## Screens` names the route file in a row: who opens it and why, the states seen, the sizes and themes seen, what was measured. And a line `Look chosen: <base>, <votes>, <what was taken from the others>`, or `Look chosen: existing pattern, <the page it follows>` for a page that repeats an agreed one. The owner is shown the result with its address and pictures, and nothing waits for them. A page is an added `.tsx` file in `apps/*/src/routes` whose name does not start with `_`, `__` or `$`; a rename is not an addition. `Sdlc-Lane: S` does not excuse a new page; a revert does. Proved by: `tooling/check-sdlc.ts` and its tests; seen refusing a page without it.
5. `REVIEW.md` lists the skill among those of ours that are reviewed. `docs/ui.md` sends to the skill instead of repeating the stages, and does not depend on commands that an agent cannot start. It gets shorter, not longer.
6. `docs/ui.md`, step 1 of "Build a screen", is the one list of states, and gains those of a write: sending, closed while sending, no answer, refused, session ended, another person signed in, with links to `forms.md` and `auth.md` for what to do. The skill links to it. Proved by: reading.
7. A request to reflect or to draw lessons delivers `reflect`, when it is installed on the machine. Proved by: the prompt hook with the owner's words of 2026-12-28.

8. The compare stage, for a new look or a new kind of page, on one real screen:
   1. Three versions, each by a fresh agent, from more than one provider when there is one. Same brief: the user's job, the real data, `docs/product/design-system.md`. Each gets a different position on one named axis (structure, density or emphasis), so that they differ on purpose.
   2. A floor that a machine measures and that never trades against taste: lint, contrast, keyboard, nothing cut or shifting at 320 to 1440 px, both themes and languages, every state present. A version that fails is repaired once or dropped.
   3. Judges who built none of them compare the pictures in pairs, without names, each pair twice with the sides swapped. A judge names the winner for each criterion with what they see in the picture as the reason: is the main job clear within a few seconds, order and grouping, one system (spacing, sizes, radii), calm (nothing that could go), fit with the owner's references. A judge whose answer changes with the sides counts as a tie. No marks from 1 to 10.
   4. The most wins is the base. At most two ideas come over from the others, each redone in the base's own system. The result meets the base again in the same way and must win; if not, the base stays.
   5. At most two rounds. No clear winner: the simplest version.
9. The judges are tested before they are trusted. Pictures of versions that the owner refused and accepted on 2026-12-27 are paired; a judge prompt is used only when it prefers the accepted one in at least 8 of 10 pairs. The result, also a bad one, stands in this folder.
10. `docs/product/design-system.md` holds the owner's taste as decided so far: references, colour, borders, frames, what they refused and why. Each later correction by the owner goes there, and into lint or a test when it can be measured.

11. `tooling/check-sdlc.ts` also refuses mistakes that were made again and again without a guard. It reads the review record and the spec beside it:
    1. (`check-weaker-than-claim`) a commit that adds a test needs in its record a section `## Broken once`, with a row for each new guard: the test, what was taken out of the code, what turned red. The section `## Proof` names the commit or snapshot that its evidence was made on, because a table once gave older pictures as those of the final code.
    2. (`claim-not-tried`) a row of `## Proof` with `PASS` and an empty evidence cell, or one without a command, a test or a picture in it, is refused; so is a spec that still says `unproven` without `unproven, accepted` when its record is committed.
    3. (`owner-need-missed`) a new `spec.md` holds the line "Different from what the owner asked:".
       Records that are committed already are not judged again. Each check is seen refusing a mistake that `lessons.md` names, and its path goes to the newest line of that kind there. The template of the plugin is not changed; if a check asks for more than the plugin's own words, `docs/sdlc` says so in one place.
12. The check after an edit in `.claude/sdlc.json` uses `{files}`, so that one tool call with many files runs it once. Proved by: the plugin's hook run with two files.
13. The compare stage is tried once before anybody relies on it: three versions of one real screen, outside the repository, with the brief, the floor and the judges of requirement 8. Nothing of it ships. The pictures, the votes and what it cost (time, number of agents) stand in this folder, small enough for git, and the skill is corrected by what the trial showed.

## Approaches considered

- Make agents load all interface skills. Refused: they were loaded on 2026-12-27, about 47,000 words, and were lost at each compaction.
- Only guides. Refused: the guide already said "settle the direction first" and was not followed.
- Chosen: one short router, a gate at the first edit, evidence at the commit.

## Areas of concern

- The commit check sees that a line exists, not that it is true.
- 8: mixing the best parts can end patched together, which the owner refused on 2026-12-27. Hence one base, at most two parts, and a second comparison.
- 9: the set is small and from one day; it shows that a judge is bad, not that it is good. The accepted versions are also later ones, so a judge may only see that they are more finished.
- 11: a check of a record sees words, not truth: somebody can invent a row. The reviewer still reads it. It must not refuse the honest record of a change without tests.
- One more record can become paper. So it is asked for new pages only.
- 2 (a) matches words, so it will sometimes deliver the skill for nothing. It costs under 700 words once per session.

## Fresh read

Understood as: a short skill gives interface work six stages; the plugin asks for it, and the commit check refuses a new page without a table of screens and the owner's agreement. Points: 13, used: 13. Different from what the owner asked: nothing known. Added: requirement 7, from their request to bring back `reflect`.

After this read the owner replaced the stop for their yes by a comparison of several versions (requirements 8 to 10 and the line in 4). These have no second read; R1 gets them.

Added on 2026-12-28 by the coordinator: requirements 11 (the hook of the plugin asks for these guards), 12 and 13. No second read; R1 gets them.
