# Review

Base: `869fb2ce5f5be9a4e3933af53b84b45658fffd62`. Budget: three rounds, one used.

## R1, full

Verdict: ship. Must 0, should 0, minor 0.

Ruling: R1 said that `language.spec.ts` covers the HTML check of the deleted `home.spec.ts`. It did not, because it read the page after hydration. The check is now in `language.spec.ts`, for both languages.

## Evidence

| Check                              | Before | After                                             |
| ---------------------------------- | ------ | ------------------------------------------------- |
| Tests in `tooling/` (was the root) | 44     | 44                                                |
| Tests in `packages/auth`           | 38     | 38                                                |
| E2e tests                          | 108    | 107: two duplicates removed, one theme test added |

- Failed before the fix, pass now: the theme before hydration, the slash in a backend URL, "Guest" in the name field.
- `@workspace/ui/lib/highlighter`: TypeScript could not find it before, and does now.
- A misplaced test in `packages/auth` and a comment without a reason still fail lint. commitlint still refuses a bad message.

Not run here, CI does: the image check and the Keycloak tests, because Docker was not running.
