# Use graphify where it beats grep

Status: lane M

The owner wants graphify used the right way in this repository: useful, cheap in time and tokens, and in line with our guides, skills and the sdlc process. The owner delegated every decision, so this spec records its own approval.

## What the measurements say

Run on commit b4f769e with graphify 0.9.133.

| Question                                     | Tool                                        | Recall | Precision |
| -------------------------------------------- | ------------------------------------------- | ------ | --------- |
| Which files does a change to a file reach?   | graph, followed from file to file           | 100%   | 99.5%     |
| Which files does a change to a symbol reach? | graph, followed from symbol to symbol (app) | 57%    | 85%       |
| Is there a call path from A to B?            | `graphify chain`                            | 18%    | 100%      |

The truth is TypeScript's `findReferences` over 170 files and 714 declarations. So the file is the unit to ask about, and a missing call path proves nothing. The shipped `impact` was then compared with the imports that TypeScript resolves in all 182 code files: 217 pairs, 0 files with a missing importer, 0 with an extra one. The generated `routeTree.gen.ts` was left out of that count, and is outside the graph. Tests that only name a file in `vi.mock` are missed.

The setup that graphify recommends (`graphify install --project`) does harm here: it adds about 0.7 s to every read and search, tells agents not to grep after `callers`, which returns nothing for `requireSession`, and `importers` mixes files of the same name (Graphify-Labs/graphify#5824), which every feature here has.

## What agents gain

Headless Claude Code with Sonnet, on copies of the repository, with answers checked against TypeScript. Three impact questions, three runs each; the last round:

| Mean per question | Without the graph | `pnpm graph` |
| ----------------- | ----------------- | ------------ |
| Cost              | $0.150            | $0.109       |
| Output tokens     | 3445              | 1939         |
| Input tokens      | 207k              | 140k         |
| Time (median)     | 26 s              | 17.5 s       |
| Correct           | 9 of 9            | 9 of 9       |

- The gain is cost and time, not correctness: agents with grep were right every time in a repository of this size.
- It took three rounds. The first (54 runs) is void: the copies did not load `CLAUDE.md`, so no arm had its instructions. In the second (45 runs) `pnpm graph` cost $0.152 against $0.171 for grep, within the noise, because agents read the script first and then rebuilt the list by searching. The command and `CLAUDE.md` now say what the list covers. The rule for the third round was set before it ran: cheaper on each of the three questions, or the line leaves `CLAUDE.md`.
- graphify's own setup, in the second round only: $0.153 and 36 s median on impact, and one wrong answer in six on the other questions (12 extra files for `queries.ts`).
- On the other questions (direct importers, who requires sign-in, a call path) `pnpm graph` gained nothing, so the guidance covers impact only.
- Limits: nine runs per arm, one model, one repository. The instructions were passed as a system prompt, and the wording changed slightly after the last round to name what the list leaves out.

## Requirements

1. `pnpm graph impact <file>` lists every file that depends on the file, direct ones first, tests apart. Proof: `tooling/__tests__/graph.test.ts`, and a comparison with TypeScript on every file.
2. Only `impact` ships. A `chain` command for call paths was built and removed in review: no measurement supported it, and it showed one of several functions with the same name without saying so.
3. The graph is never older than the code: it is rebuilt when a file under `apps`, `packages` or `tooling` is added, changed or removed. Proof: the same tests.
4. The graphify version is fixed in the repository and needs no Python on the machine, only uv. Without uv the command fails and says how to install it.
5. Nothing runs on its own: no hook, no graph in git, no model calls. `pnpm check`, `pnpm knip`, `pnpm test` and CI work without uv.
6. Agents find the command through `CLAUDE.md`, the guides, the `tanstart-base` skill and `REVIEW.md`. Proof: agents answer impact questions with it, measured against the repository without it and against graphify's own setup.

## Areas of concern

- `graph.json` has no stable contract. The fixed version guards it; an update of that version needs the comparison again.
- Impact follows imports, so it lists files that import the file for another reason. It is a list to check, not a list of breakage.
- Strings are outside the graph: routes named in a URL, message keys, CSS classes, environment variables. Grep finds those.
- The first run downloads Python and graphify, so it needs the network once.
