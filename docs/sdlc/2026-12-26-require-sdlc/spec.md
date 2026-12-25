# Require the sdlc plugin in every clone

Status: lane M

The owner wants a repository that uses sdlc to require it from everyone who clones it, not only on the owner's machine.

## Requirements

1. `.claude/settings.json` declares the marketplace and enables `sdlc@ai-native-sdlc`.
2. Claude Code refuses `Edit`, `Write` and `NotebookEdit` while the plugin is missing or turned off for the clone, and shows the install commands. Proof: `tooling/__tests__/require-sdlc.test.ts`, and a session in a fresh clone.
3. Edits work as before when the plugin is installed for the clone, for the user, or for the main checkout of a worktree. Proof: the same tests.
4. `AGENTS.md` leads Codex and Antigravity to the rule, and the README gives the install commands for each tool.
5. Antigravity refuses its five file edit tools the same way, through `.agents/hooks.json`.
6. A commit that changes code, lint rules, hooks or CI without a review record is refused by the commit hook and by CI, whatever tool made it. `Sdlc-Lane: S` and `Sdlc-Review: <path>` are the ways out; merges, reverts and Dependabot's action updates pass. Proof: `tooling/__tests__/check-sdlc.test.ts`.

## Areas of concern

- Shell commands can still write files without the plugin. The hook covers the edit tools only.
- Codex has no block at edit time, only the written rule and the commit check.
- `Sdlc-Lane: S` rests on the author's word. A reviewer has to notice a false one.
- CI checks the commits of one push. After a red push to `main`, a later clean push turns green without checking the earlier commits again.
- An author name can be faked, so anyone could pose as Dependabot for a change to `.github/workflows/` only.
- Any message with `This reverts commit <sha>` passes; the check does not compare the content.
- Not proven: a live Antigravity session, and the CI step on GitHub.
- Code written while resolving a merge is checked by neither the hook nor CI.
- After a force push to `main`, the CI step may stop with a git error, because the old commit is gone. It fails closed.
- A session started in a subfolder runs none of the repository's hooks. The README says to start at the root.
- Unproven, accepted: in a Claude Code cloud session the plugin comes from the user's claude.ai account, so the hook may refuse every edit there. It cannot be tested from this machine.
