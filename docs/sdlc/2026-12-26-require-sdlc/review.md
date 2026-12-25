# Review

Base: eb88e03. Snapshot before the change: 8315b0db03fac1c8f2c25adfd2966653fe8de51f. Budget: three rounds.

## R1, full: must 1, should 0, minor 3

- Must: `claude plugin disable` writes to `.claude/settings.json`, which the hook did not read. Fixed; the test failed first.
- Minor: the hook let edits through when it could not start. Fixed with `onFailure: "block"`.
- Minor: a session started in a subfolder has no block. Fixed in the README and the spec.
- Minor: `AGENTS.md` was not in the link check. Fixed.

## R2, scoped, with requirements 5 and 6 reviewed in full: must 1, should 6, minor 3

The four R1 findings are closed. Each fix below had a test that failed first, except the CI group.

- Must: the Antigravity hook ran from `.agents/` with a path from the root, so it never blocked. Fixed.
- Should: three Antigravity edit tools were missing from the matcher. Fixed.
- Should: deleting a review counted as including one. Fixed.
- Should: the commit hook refused merges and accepted a review that was only on disk. Fixed. An amend cites the review; the message says so.
- Should: a revert passed locally and failed in CI. Fixed.
- Should: lint config, scripts, patches, hooks and CI were outside the check. Fixed.
- Should: the git half had no test. Fixed.
- Minor: Antigravity opened in a subfolder was refused with the plugin installed. Fixed.
- Minor: file names outside ASCII were not seen. Fixed.
- Minor: a cancelled run left commits unchecked. Fixed with one CI group per push.
- Also: `"allow"` skips Antigravity's own approval, so the hook answers `"ask"`.

## R3, scoped: must 0, should 0, minor 1. Verdict: ship

The ten R2 findings are closed.

- Minor: a wildcard in `Sdlc-Review:` passed the commit hook and failed in CI. Fixed; the test failed first.

## Proof

| Requirement                                    | Result                                      | Evidence                                                                                       |
| ---------------------------------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 1. The repository enables the plugin           | PASS                                        | With the plugin installed, a session here loaded `sdlc:sdlc` and its agents                    |
| 2. Claude Code refuses edits without it        | PASS                                        | `require-sdlc.test.ts`; a session in a fresh clone was refused and showed the install commands |
| 3. Edits work with it                          | PASS                                        | `require-sdlc.test.ts`; edits in this clone                                                    |
| 4. `AGENTS.md` and the README lead to the rule | PASS                                        | `docs-links.test.ts`                                                                           |
| 5. Antigravity refuses edits without it        | PASS for the command, NOT RUN live          | `require-sdlc.test.ts` runs the command from `.agents`; no live session                        |
| 6. Unreviewed code cannot be committed         | PASS for the hook script, NOT RUN on GitHub | `check-sdlc.test.ts` runs both modes in real repositories                                      |
