# Start a project from the kit

A project takes the files of the kit in one commit, without the kit's history. It works in a new repository and in one that already has files.

## Take the files

1. For a new project, run `git init` in an empty folder. In a repository that you have, start on a clean tree. On Windows, turn on Developer Mode and run `git config core.symlinks true`.
2. If the repository has a real folder at `.claude/skills/<name>` for a skill that the kit has too, delete it and commit that first. The kit puts a link there, and with both in one commit the hook fails: "is beyond a symbolic link". If you have an app called `site`, rename it first too: the kit brings its own, and step 6 deletes it.
3. Bring the files in, all but the kit's old records:

   ```bash
   git remote add kit https://github.com/daFoggo/tanstart-kit.git
   git fetch --no-tags kit main
   git checkout kit/main -- . ':!docs/sdlc/2*'
   git diff --cached --diff-filter=M --name-only # your files that the kit replaced
   git rev-parse --short kit/main                # for the commit message
   ```

   Put back what you need from a replaced file: `git show HEAD:<file>` prints yours. Keep [lessons.md](sdlc/lessons.md) and [debt.md](sdlc/debt.md): they are about code that you now have.

4. Rename: `name` in `package.json`, the titles of `README.md`, `CLAUDE.md` and `AGENTS.md`, and the last rule of `CLAUDE.md` if `main` does not deploy. Give the apps their name: `VITE_APP_TITLE` in `apps/web/.env.example`, which the `.env.local` of both apps are copied from, and later in the settings of each deployment. Change the clone and deploy addresses in `README.md` later, when you have them. On GitHub, turn on **Private vulnerability reporting** in the settings of the repository, because `SECURITY.md` sends people there; elsewhere, write your own way into it. The Keycloak theme and its test realm are called `tanstart`; rename them only when you ship the theme. Empty `delegated` in `.claude/sdlc.json`: what an agent may approve or merge alone is for the owner of the new project to say.
5. Keep the checks off folders that are not part of the base: add them to `generated` in `vite.config.ts` and to `ignore` in `knip.json`.
6. Install, which also sets the hooks. Then remove the website of the kit, which shows these guides and the examples and deletes itself with one command, check and commit:

   ```bash
   git config core.symlinks true && git checkout -- .claude/skills # in a clone on Windows, or two tests fail
   pnpm install
   pnpm reset-project --force # the files are not committed yet
   pnpm check && pnpm knip && pnpm test
   git add -A
   git commit -m "chore: start from tanstart-kit at <commit>" -m "Sdlc-Lane: S"
   ```

   The install ends with a list of packages that wait for `pnpm approve`, because they bring skills for agents. Nothing in the kit needs that: leave it.

Put nothing else in this commit. The commit that adds `tooling/check-sdlc.ts` owes no record for new pages, because the kit already has theirs, and the check cannot tell yours from the kit's. Everything after it is checked in full.

What is left is the base: sign-in, the dashboard with its menu and an empty overview, errors, languages and the theme. Replace the overview with what your users look at first, and [add your first feature](add-a-feature.md).

## Bring a later fix in

Take the kit's own commits, one at a time:

```bash
git fetch --no-tags kit main
git log --oneline <commit you started from>..kit/main
git cherry-pick -x <commit>
node tooling/check-sdlc.ts range HEAD~1 # no hook reads a clean pick, but CI does
```

- When Git reports a conflict for an old record that you left behind, or for a file of the website that you removed, `git rm` it.
- Most commits carry their own record and pass. One that only edits or cites an old record is refused. Give it a short record of yours, `docs/sdlc/<date>-<slug>/review.md`, that names the kit's commit: `git add` it, then `git cherry-pick --continue` after a conflict, or `git commit --amend` after a clean pick. In the message, remove an `Sdlc-Review:` line that names a record you do not have.
