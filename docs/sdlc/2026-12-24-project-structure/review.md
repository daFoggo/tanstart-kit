# Review

Budget: one full round and up to two scoped rounds.

- Base: `35a229283e234ba70606797a6d97320222b44960`
- Snapshot at R1: `746d012ed89128acc021407c5029a72496de7e3b`

## R1, full (Opus)

No server code or visitor data leaks. Seven findings, all fixed in one pass:

| #   | Severity | Finding                                                                | Fix                                        |
| --- | -------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| 1   | Should   | `components/form/x.tsx` could not import from its own feature          | `featureSubfolder` layer                   |
| 2   | Should   | No allowed place to read a secret from the environment                 | `env.server.ts` may read `process.env`     |
| 3   | Minor    | `lib/*.server.ts` could not use server APIs or other server files      | Override with the `server` role            |
| 4   | Minor    | `index.ts` with named re-exports passed lint                           | `no-restricted-exports` on `index.*`       |
| 5   | Minor    | Default exports in routes passed; files with a `-` prefix were refused | `restrictDefaultExports`; exempt `-` files |
| 6   | Minor    | `zod/v4` bypassed the `zod/mini` rule                                  | Restricted too                             |
| 7   | Minor    | A name of only spaces failed on the server with a misleading message   | `pattern` on the input, covered by e2e     |

Each lint fix was checked with a good and a bad sample file.

## R2, scoped (sdlc:reviewer)

Verdict: ship. All seven findings are closed. The base and snapshot IDs were swapped when the package was made, so it held the whole change instead of only the fixes; they are correct above.

One minor finding, fixed after the round: tests in `src/__tests__/` and `lib/**/__tests__/` could not import `*.server.ts` files. They now have the `server` role.

## Verification

`pnpm check`, `pnpm knip`, `pnpm test` (6 tests), `pnpm test:e2e` (5 tests) and `pnpm build` pass. Each lint rule and Start's import protection was checked with a deliberate violation.
