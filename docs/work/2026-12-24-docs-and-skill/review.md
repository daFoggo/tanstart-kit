# Review: the docs set and the base skill

Base: `9dd029a`. Budget: three rounds.

## R1 (full): must 0, should 3, minor 1

1. **Should: `retry: false` is not in the spec.** Kept, and added to the spec.
   Ruling: skip the retry only for redirects. Rejected, because a default `retry` function also applies to loaders (`queryClient.ts:623` turns retries off only when nothing is set), so a page with an error would wait about 7 seconds. Cost if wrong: short network failures show an error that a retry would have hidden.
2. **Should: "Add a provider" is incomplete.** Fixed: the file name, the environment check, `.env.example`, and the limit of one password form.
3. **Should: `.vscode/settings.json`.** Not part of this change. The editor or the user wrote it, so it stays in the working tree and out of the commit.
4. **Minor: `docs/testing.md` names a spec file that "Remove the example" deletes.** Fixed: it names `auth`.

## R2 (scoped): ship, nothing open

Rounds used: 2 of 3. Snapshots: R1 `52ebef5`, R2 `256fc2c`.

## Checks

`pnpm check`, `pnpm knip` and `pnpm test` pass (132 tests). `pnpm test:e2e`: 16 passed, 17 s. Both e2e and the full tests ran before the review fixes, which changed only documents. `pnpm check` and the link test ran again after them.
