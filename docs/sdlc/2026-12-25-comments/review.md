# Review: comments

Base `a7ae089`. Rounds used: 1 of 3.

## R1, full (Opus): must=0 should=0 minor=3, verdict ship

1. Sign-in's page load lost its privacy reason. Fixed: `docs/auth.md` says it.
2. A `why:` with its link on the second line is refused, and the message did not say so. Fixed in the message and in `docs/standards.md`.
3. The reason for port 4173 was gone. Fixed: `docs/testing.md` says it.

## Checks

- Lines that a `why:` explained were broken on purpose, in batches. Tests were added for the breaks that nothing caught.
- `pnpm check`, `pnpm knip`, `pnpm test`: pass. `pnpm test:e2e`: 108 passed.
- Not run here: the Keycloak e2e tests and the image check. CI runs them.
