# Comments that cannot be checked go

Status: lane M

The owner: "no-comment" was asked for, yet `why:` ended up everywhere. What is it good for?

A comment does not stop anyone from breaking the line under it, and `why:` let any excuse through.

## Requirements

1. Lint refuses a comment unless it is a tool directive, a `shortcut:`, or a `why:` with an `https://` source.
2. Every removed `why:` about behavior has a test that fails when the line under it is broken, or a clearer name, or the guide says it.
3. The guides describe the new rule.
4. No behavior changes. Only comments, names and tests do.

## Areas of concern

- `packages/ui` has the rule off, because shadcn's copies stay as upstream writes them.
- Reasons for single lint settings in `vite.config.ts` are gone without a replacement.
- The Keycloak e2e tests need Docker, so they run on CI only.
