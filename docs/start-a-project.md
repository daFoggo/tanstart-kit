# Start a project from the kit

A project takes the files of the kit in one commit, without the kit's history. It works in a new repository and in one that already has files.

## Take the files

1. Start on a clean tree. On Windows, turn on Developer Mode and run `git config core.symlinks true`.
2. If the repository has a real folder at `.claude/skills/<name>` for a skill that the kit has too, delete it and commit that first. The kit puts a link there, and with both in one commit the hook fails: "is beyond a symbolic link".
3. Bring the files in, all but the kit's old records:

   ```bash
   git remote add kit https://github.com/daFoggo/tanstart-kit.git
   git fetch --no-tags kit main
   git checkout kit/main -- . ':!docs/sdlc/2*'
   git diff --cached --diff-filter=M --name-only # your files that the kit replaced
   git rev-parse --short kit/main                # for the commit message
   ```

   Put back what you need from a replaced file: `git show HEAD:<file>` prints yours. Keep [lessons.md](sdlc/lessons.md) and [debt.md](sdlc/debt.md): they are about code that you now have.

4. Rename: `name` in `package.json`, the titles of `README.md`, `CLAUDE.md` and `AGENTS.md`, the clone and deploy addresses in `README.md`, and the last rule of `CLAUDE.md` if `main` does not deploy. The Keycloak theme and its test realm are called `tanstart`; rename them only when you ship the theme.
5. Keep the checks off folders that are not part of the base: add them to `generated` in `vite.config.ts` and to `ignore` in `knip.json`.
6. Install, which also sets the hooks, then check and commit:

   ```bash
   pnpm install
   pnpm check && pnpm knip && pnpm test
   git add -A
   git commit -m "chore: start from tanstart-kit at <commit>" -m "Sdlc-Lane: S"
   ```

Put nothing else in this commit. The commit that adds `tooling/check-sdlc.ts` owes no record for new pages and tests, because the kit already has theirs, and the check cannot tell yours from the kit's. Everything after it is checked in full.

Then [remove the examples](add-a-feature.md#remove-the-examples) you do not need.

## Bring a later fix in

Take the kit's own commits, one at a time:

```bash
git fetch --no-tags kit main
git log --oneline <commit you started from>..kit/main
git cherry-pick -x <commit>
node tooling/check-sdlc.ts range HEAD~1 # no hook reads a clean pick, but CI does
```

- When Git reports a conflict for an old record that you left behind, `git rm` it.
- Most commits carry their own record and pass. One that only edits or cites an old record is refused. Give it a short record of yours, `docs/sdlc/<date>-<slug>/review.md`: name the kit's commit, and copy the rows that the check asks for from the kit's record, `git show kit/main:docs/sdlc/<folder>/review.md`. A row that is not there either you earn: take the code out, see the test fail, and write it down. The record has to be in the same commit: `git add` it, then `git cherry-pick --continue` after a conflict, or `git commit --amend` after a clean pick. Then run the range check again until it is silent: it names missing rows only once there is a record, and the hook does not see them in an amend. In the message, remove an `Sdlc-Review:` line that names a record you do not have.
