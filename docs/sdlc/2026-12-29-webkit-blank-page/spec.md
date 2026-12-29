# Spec: a page left while it starts does not blank the next one

Status: lane M (only the reviewer reads it). Source: a project built on the kit, where pages stayed blank in WebKit. Record: [TanStack/router#9082](https://github.com/TanStack/router/issues/9082). Base: `2c71c51`.
Different from what the owner asked: the patch files have no version in their name, as the one that was here; the ten leaves are ten small tests, because lint refuses `await` in a loop.

## Intent

In WebKit, a page that is left while it is still starting can kill the next one: a blank page. WebKit runs promise callbacks of the old page after the first inline script of the next page, with `window` already the next page ([WebKit 335145](https://bugs.webkit.org/show_bug.cgi?id=335145)). `hydrateStart` ends with `.finally(() => window.$_TSR?.h())`, which then marks or deletes the `$_TSR` of the new page. No release has the fix; [TanStack/router#9083](https://github.com/TanStack/router/pull/9083) is open.

## Requirements

1. In WebKit, a page that is left at once by `location.assign` does not harm the next one. Proved by: `apps/web/e2e/leave-early.spec.ts`, red without the patches and with either one alone.
2. The patches change what the pull request changes in `react-start-client` and `router-core`, and nothing else. Proved by: reading its diff beside `patches/`.
3. Whoever upgrades the router learns when to drop the patches, and that [TanStack/router#9390](https://github.com/TanStack/router/pull/9390) rewrites the same cleanup. Proved by: `pnpm-workspace.yaml` and `docs/operations.md#router-patch`.
4. Only this test runs in WebKit, the run with Redis starts no WebKit, and CI installs the browser in the job that runs the test. Proved by: `playwright test --list`, `.github/workflows/ci.yml`.

## Design

Two pnpm patches beside the one for `react-router`. `react-start-client` keeps the `$_TSR` it started with; `router-core` deletes `$_TSR` only when it is still its own. A second Playwright project, `webkit`, matches the one file, which the Chromium project ignores.

The pull request also changes `RouterClient` of `react-router`, and the packages for Solid and Vue. They are left out: Start hydrates through `hydrateStart`, and nothing here renders `RouterClient`.

## Areas of concern

- The fault depends on timing. Without the patches about half to two thirds of the leaves die on the machine that measured it, so ten leaves miss it about once in a thousand runs or less.
- unproven, accepted: that the test also turns red on the Linux build of WebKit in CI. It was seen red on Windows only; CI runs it with the patches in place.
- unproven, accepted: real Safari. The tests run Playwright's build of WebKit.
