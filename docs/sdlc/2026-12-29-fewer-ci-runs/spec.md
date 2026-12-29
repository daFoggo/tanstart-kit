# Fewer runs of CI: spec

Status: lane M. Record: none

The owner, on 29/12/2026: "fix hết cụ rule vào cả kit lẫn project này đi, lồn gì chỗ nào cũng ci". On that day the shop alone had 33 runs, 332 minutes; 9 of them (98 minutes) came after a merge and mostly tested files that a green pull request already had. Two red runs in a row came from pushing a fix before the cause was known.

## Requirements

1. After a merge whose files are the same as those of a green pull request, only the records of the commits are read.
2. A change of Markdown files alone, on a commit whose own run was green, runs the checks and unit tests, not the images and the browsers.
3. Everything runs in every other case, also when GitHub does not answer or a push to `main` had no pull request.
4. `CLAUDE.md` and `docs/testing.md` say when to push, what to do after a red run, and what an agent runs of its own part.
5. After a red run the branch cannot be pushed again until a new commit names the cause. The owner: "đéo hiểu code mà cứ chạy ci liên tục".

## Different from what the owner asked

Different from what the owner asked: one green run before `main` stays, because it found a menu that broke on Linux only. The local hook that runs `verify` at the end of a turn is unchanged: it belongs to the plugin.

## Areas of concern

- A push goes out when GitHub does not answer: the hook must not hold up work offline. `git push --no-verify` passes it too, and the rules forbid that.
- The hook cannot tell a true cause from an invented one; the reviewer reads it.
- The files are compared by the id of the tree: a pull request that was behind `main` gives another tree, so everything runs again.
- The step that skips is a program in the pull request itself, as every step is: whoever may change it may also change the tests.
