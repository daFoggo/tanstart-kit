# Spec: start a project from the kit

Status: lane M
Different from what the owner asked: nothing. Added: a test that keeps the guides free of links to the kit's own records.

## Intent

The owner starts real projects from this kit. The first one took the files of `600a377` into an existing repository, without the history and without the old records. Four things stood in the way, all in the kit. The next project should start clean, and code written in a project must stay checked as before.

## Requirements

1. The commit that brings the kit in passes `check-sdlc.ts` in both modes with `Sdlc-Lane: S`: it owes no `## Screens`, `Look chosen:` or `## Broken once`. It still needs a review or a lane, and its own records and specs are still judged. The commit after it owes everything. Check: `tooling/__tests__/check-sdlc.test.ts`, and the real thing in a scratch repository.
2. `pnpm test` passes in a project that left `docs/sdlc/<date>-*` behind. Living guides link to those records by URL. Check: `tooling/__tests__/docs-links.test.ts` here, and the scratch repository.
3. A guide says what to take, leave and rename, how a later fix comes in, and what to do with a real folder that becomes a link. Check: its commands are run as written.
4. README says how to add an official skill so that the lock is right. Check: the command is run and its entry compared with a known good one.
5. Added while building, a commit of its own: "the store holds nothing readable" in `shared-sessions.server.test.ts` failed at random, because the three letters of "Lan" turn up in a base64url string. It must still fail when a name is stored in clear. Check: store the name in clear and see it fail.

## Design

The check recognizes the commit by a fact that git knows: `tooling/check-sdlc.ts` is there after it and was not there before. It then skips the two demands on whoever wrote the pages and tests.

Refused: a trailer that names the kit's commit, compared with the kit over the network. It would tell the project's files from the kit's, but the hook and CI would need the network and GitHub at every such commit.

## Areas of concern

- A project's own page or test in the same commit is not asked for. The guide says to put nothing else there.
- Deleting `tooling/check-sdlc.ts` and adding it back would excuse the second commit. The deletion is itself refused without a review or a lane, and CI fails without the file.
- A later fix comes with `git cherry-pick`. A commit of the kit that only edits or cites an old record needs a short record in the project.
