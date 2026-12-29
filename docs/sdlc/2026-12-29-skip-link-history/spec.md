# Spec: the skip link leaves the history alone

Status: lane M (only the reviewer reads it). Source: a project built on the kit, where `history.length` went from 3 to 4 after the skip link. Record: none. Base: `e4e779e`.
Different from what the owner asked: nothing.

## Intent

`SkipLink` was a plain `<a href="#content">`. The browser's own jump adds a history entry without the index that TanStack Router keeps in `history.state`, so the router reads it as index 0. The first Back then only takes `#content` off the address. When `useBlocker` blocks that Back, the address and the page on the screen no longer agree, or the router reloads.

## Requirements

1. The skip link adds no history entry: one Back leaves the page. Proved by: `apps/web/e2e/dashboard.spec.ts`, "Back after the skip link leaves the page at once".
2. The focus arrives at the main area, and a page that was scrolled down shows its start. Proved by: the same test, and "the first Tab offers to skip the menu".
3. Without JavaScript the link still works: it keeps its `href`.

## Design

A click handler in `packages/ui/src/components/page.tsx` stops the jump, scrolls to `#content` and focuses it. A `Link` of the router with a hash is not used: `packages/ui` does not know the router, and a navigation could itself be blocked.

The same pattern elsewhere: none. `git grep` over `apps` and `packages` finds no other `href` that starts with `#`, no `location.hash`, `pushState` or `replaceState`. `apps/web` has no skip link.

## Areas of concern

- No page of the kit uses `useBlocker`, so the blocked Back of the report is not tested here; the test covers its cause, the extra entry.
- Before React has started, a press still makes the browser's own jump.
