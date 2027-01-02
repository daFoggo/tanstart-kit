# Review: the site with the documentation, and the reset

Status: waits for review

Stage 5 of [the plan](../2027-01-02-plain-base/plan.md), requirements 10, 13, 17 and 18 of [the spec](../2027-01-02-plain-base/spec.md). Base: `d088349`. Built by Claude Opus 5.6.

## What was built

- `apps/site`: a start page and the guides of `docs/`, in an English and a Vietnamese frame. `guides.ts`, a Vite plugin, turns each guide into data with `marked` and shiki; the page builds React elements from it, so no HTML is trusted. Each guide is a module of its own. The texts for the search load when the search opens.
- `pnpm reset-project` and `reset.yml`, which runs it on every pull request.
- CI runs the e2e suite of every app that has one. The run with Redis is for web only.
- `tooling/heading-slug.ts`: the site and `docs-links.test.ts` make the addresses of headings with one function.

Decided on the way:

- The canonical address of a `/vi` guide is the English page, without `hreflang`: only its frame is translated, and [Google treats such a page as a duplicate](https://developers.google.com/search/docs/specialty/international/localized-versions). The start page is translated, so it has both.
- On Vercel the site takes the address of the deployment and ignores `APP_URL`; without the System Environment Variables it does not start, because a guessed address would refuse every write.
- Left out: reports of browser errors, `/api/health`, compressed files. Nobody asked, and each costs the base a name of the site.
- `url-patterns.test.ts` no longer wants exactly two apps, as that number differs before and after the reset.

## Screens

| Page                                     | Who opens it and why                                                    | States seen                                                                     | Sizes and themes                                                 | Put beside                                                          | Differences kept                                                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `apps/site/src/routes/index.tsx`         | someone who heard of the kit: what it is, what is in it, how to start   | both languages, search open, menu open, copied                                  | 1440 and 390 px, light and dark; 320 px and text at 200% by test | the first pages of ui.shadcn.com/docs, supabase.com/docs            | commands on the first page; no pictures or logos                                                                     |
| `apps/site/src/routes/docs.tsx`          | the frame around each guide: sidebar from 768 px, in a sheet below that | current guide, 404 inside it, menu open                                         | the same                                                         | the same sites, their sidebars and menus                            | sheet over part of the page as in the kit, where both fill the screen                                                |
| `apps/site/src/routes/docs.{-$name}.tsx` | someone who builds with the kit and looks something up                  | long guide, tables, code, first and last guide, unknown name, link to a heading | the same                                                         | ui.shadcn.com/docs/theming, supabase.com guides on auth and backups | text 608 px at 16/28 px, between shadcn (614 at 14) and Supabase (720 at 15); contents fold into a box below 1280 px |

The indigo button and the switches of language and theme come from `packages/ui` of today; stage 4 makes them neutral.

## Proof

By the builder, on Windows and Node 26. No reviewer and no verifier has read it yet.

| Req. | Result                   | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10   | PASS                     | two clones of this tree: `pnpm reset-project` from Git Bash, and `pnpm -w reset-project` from PowerShell in `docs/`. `git status` lists only `apps/site/`, `reset.yml`, `package.json` (1 line less) and `pnpm-lock.yaml` (92 lines less, none new). Then `install --frozen-lockfile`, `check`, `knip`, `test` and `build` exit 0 in both, and the commit that the script proposes passes the hooks. With uncommitted work, and with a program in the folder (PowerShell), it refused and changed nothing |
| 13   | PASS here, NOT RUN live  | `apps/site/e2e/site.spec.ts`, 61 passed: every guide, every link inside the site, search and focus by keyboard, copy, phone menu, 404, both languages, widths from 320 px and text at 200%, canonical, sitemap, theme. The live address changes in stage 6                                                                                                                                                                                                                                                |
| 17   | PASS                     | the same file: all scripts that `/docs/auth` loads, and its HTML, hold the titles of the sidebar and no description or heading of another guide                                                                                                                                                                                                                                                                                                                                                           |
| 18   | PASS here, NOT RUN in CI | `guides.test.ts` refuses seven kinds of Markdown and passes all 15 guides; the e2e run of each app is in the job `check`                                                                                                                                                                                                                                                                                                                                                                                  |

| Command                                               | Result                                                                        |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| `pnpm check`, `pnpm knip`, `pnpm test` with the site  | exit 0 each                                                                   |
| `pnpm --filter web test:e2e landing`                  | 13 passed                                                                     |
| `NITRO_PRESET=vercel pnpm --filter site build`        | exit 0; the function has 2.4 MB, 0.6 MB as gzip                               |
| what the browser loads for `/docs/auth`, gzip         | scripts 212 kB, styles 36 kB, HTML 29 kB; the search adds 61 kB when it opens |
| contrast of code colours on the page, `/vi/docs/data` | at least 5.2 in light and 7.5 in dark                                         |

## Broken once

| Test                                          | Taken out or put in                                                    | Red  |
| --------------------------------------------- | ---------------------------------------------------------------------- | ---- |
| `apps/site/__tests__/guides.test.ts`          | HTML in `docs/ui.md`: "docs/ui.md: the site cannot show this Markdown" | 1    |
| `apps/site/__tests__/base.test.ts`            | the name of the folder in `docs/ui.md`; in `packages/ui`               | 1; 1 |
| `apps/site/e2e/site.spec.ts`, same link twice | before the fix the second click moved neither page nor focus           | 1    |

Both unit tests ran again although only a guide or a file of another package had changed: the cache of `vp run` sees what they read.

## When stage 4 (`feat/stock-look`) is merged

- `components/csp` and `components/page` are `custom/csp` and `custom/page` there: `__root.tsx`, `guide-page.tsx`, `start-page.tsx`. `Page` has other default classes: look at the three pages again.
- It deletes `command` and `kbd`: add them back with `pnpm dlx shadcn@latest add command kbd -c packages/ui`.
- Its lint no longer forbids `sheet`: remove the waiver in `site-header.tsx`.

## Not proven

- `ci.yml` and `reset.yml` have not run on GitHub.
- The site has not run on Vercel. Its address there was tried with Vercel's variables on a local server.
- The whole e2e suite of web did not run again; no file of `apps/web` changed.
- No screen reader was used; names, roles and focus are checked in Chromium only.
- The scripts of a page are mostly React, the router and the shared components, as in web. Nobody made them smaller.
