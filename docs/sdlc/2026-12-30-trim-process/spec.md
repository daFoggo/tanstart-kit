# Trim the process

Status: lane M. Base: `15220ef`.

The owner asked, after five audits: the rules and skills cost more than they give, and pages still came out unpolished.

## Requirements

1. The skills `web-design-guidelines`, `explain-interface`, `interface-review`, `break`, `state-machine`, `variant`, `vercel-cli` and `prototype` are gone, with their links, lock entries and licenses. Check: `tooling/__tests__/skills.test.ts`, `tooling/__tests__/docs-links.test.ts`.
2. Interface work goes: build, full-page pictures beside the design reference at 1440 and 390, each difference fixed or explained, then e2e tests and records. Check: reading `ui-flow`.
3. A request gets `ui-flow` when it asks to work on an interface or says one is wrong, not when it only mentions one. Check: the cases in `skills.test.ts`.
4. An app may give a plain element a look and restyle a component. Raw controls, forms, tables and images stay refused. Check: `tooling/__tests__/lint-markup.test.ts`.
5. CI builds the images only when a file that shapes them changes. Browser tests run with two workers outside CI. Check: `tooling/__tests__/ci-scope.test.ts`.
6. The commit check asks only for a record of a change with logic and for `## Screens` of a new page. Check: `tooling/__tests__/check-sdlc.test.ts`.

## Kept

- `state-boxes.spec.ts`: it forbids uneven padding, and it has found faults that the owner saw.
- "fits one view" in `layout.spec.ts` and `landing.spec.ts`: the owner decided it.
- The corner test of `access.spec.ts`, the "no two surfaces look the same" test of the tokens, the other Outtrue rules, the lint refusal of `Dialog` and `Sheet`: each answers a fault that was seen, or guards access, overflow or imports.
- No shards: the kit has one job, `check`, which branch protection requires. Setup would repeat for each shard.

## Areas of concern

- The images are now not built for a change of source only, so code that writes to disk or needs a file that the image drops is seen at the next image build.
- Skills that stay still name removed or absent skills; `docs/ui.md` says what answers there. Third-party files are unchanged.
