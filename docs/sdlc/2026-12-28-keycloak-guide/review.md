# Review: the best way to load Keycloak's pages, and one place that says so

Base: `42476c208d896693f5cbeb85d2761d137c36a5d5`. Budget: R1, at most two scoped reviews; one round was used.

## R1, full

Snapshot: `2dfe773`. Counts: must=0 should=0 minor=4. Verdict: ship. An earlier R1 was stopped before it reported, because the owner corrected what the change is for.

1. "Measure again" led to a script with a fixed list of versions. Fixed: it links to the script for all pages.
2. The record said ten pages for the first visit; there were five. Fixed there and in the spec.
3. The test of the lint rule does not see the order of the overrides in `vite.config.ts`. Fixed in the lesson, which now names the test that keeps the pages fast; the reviewer planted the imports and saw them refused.
4. The ban does not reach `apps/keycloak-theme/src/__tests__/`. Fixed in the spec: tests are no page.

Only documents changed after R1, so there is no second round.

## Broken once

| Test                                        | Taken out                                     | Red    |
| ------------------------------------------- | --------------------------------------------- | ------ |
| `tooling/__tests__/lint-boundaries.test.ts` | the rule for the theme, before it was written | 1 of 1 |
