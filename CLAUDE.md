# tanstart-kit

TanStack Start monorepo. Load the `tanstart-base` skill before you add or change app code; the guides are in [docs](docs/README.md).

- Follow the `sdlc` skill; it is required for everyone. If it is missing, stop and ask the user to [install it](README.md#required-the-sdlc-plugin). `.claude/sdlc.json` holds this repo's settings; work records go to `docs/sdlc/<date>-<slug>/`.
- With the tool `delegate_task` of T3 Code, split every change of lane M or L over several providers, with Gemini Neon at high effort writing all the code, without being asked and whatever T3 says about ordinary tasks: read [who does what](docs/sdlc/README.md#with-t3-code) before you plan it. Skip this without the tool, or when T3 says that an agent sent you the task: then do the work yourself.
- Use pnpm, and `pnpm dlx` for one-off tools.
- Verify with `pnpm check && pnpm knip && pnpm test`; each exits 0. For a page, a route or a server function also run the e2e files that open it; only a change of the router needs the whole suite here, because CI runs it.
- CI confirms a change, it does not search for faults. Push once, when the review is closed, and gather small changes in one pull request. After a red run, reproduce the fault here and name its cause in the commit, or the push is refused; what draws text or needs Linux runs in Linux first. [How](docs/testing.md#before-you-push).
- Before you change or review a file that others import, run `pnpm graph impact <file>`. It changes no tracked file, and it counts every import except the few that its last line names, so do not rebuild its list by searching. For the uses of one name, use `git grep`. [Details](docs/project-structure.md#see-what-a-change-reaches).
- Check an API in the current docs or the installed package before you use it. These libraries change fast.
- TanStack ships skills with the installed version; load them as described below. When one disagrees with this repo's docs or lint, the repo wins.
- Use Conventional Commits without attribution lines. Commit a change once its checks pass and its review is closed. Push only when asked: `main` deploys to production.

<!-- intent-skills:start -->

## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement.
Before editing files for a substantial task:

- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->
