# Spec: the best way to load Keycloak's pages, and one place that says so

Status: lane M, approved by delegation on 2026-12-28 ("handle it by the process"). Source: conversation, 2026-12-28. Base: `42476c2`. Budget: R1, at most two scoped reviews.

## Intent

The owner found the change between Keycloak's pages slow, and asked for the best and most generic cure for all of those pages, noted in documents and skills. The cure works. Its record went too far: a guide `docs/performance.md` for every product, and a ban on `lazy` and `Suspense` in every app. The owner did not ask for either. They then asked why the theme gives up `lazy` and `Suspense`, and for research into the best practice, TanStack Start included.

## What the sources say

- **Keycloak:** each step is a new page load. Its one advice on speed is to [keep the theme caches on in production](https://www.keycloak.org/ui-customization/themes).
- **Keycloakify:** the starter uses `lazy` in `Suspense`. The reason its author gives is size only: [a visitor should not download all pages](https://github.com/keycloakify/keycloakify/issues/758). `loadPage` keeps that, one file for each page.
- **React:** suspended content is revealed [at most once every 300 ms](https://react.dev/reference/react/Suspense). In an empty page that wait shows nothing.
- **TanStack Router and Start 1.17x:** routes are split, and the router waits for `loadRouteChunk` before it shows the match (`load-client.ts` of `@tanstack/router-core`). `lazyRouteComponent` marks a loaded file so that it renders "without suspending". So web and the dashboard already do what `loadPage` does, and need no change.

## Approaches

Measured in `proof/variants.txt`, median:

| Way                                            | Next visit | First visit | Cost                                                                                        |
| ---------------------------------------------- | ---------- | ----------- | ------------------------------------------------------------------------------------------- |
| `lazy` in `Suspense`, as in the starter        | 633 ms     | 876 ms      | the empty page                                                                              |
| **`loadPage`, then render: picked, stays**     | 32 ms      | 452 ms      | none                                                                                        |
| `lazy` in `startTransition`                    | 32 ms      | 450 ms      | React describes transitions for updates, not for the first render                           |
| all pages in one file                          | 32 ms      | 378 ms      | 188 kB more, unpacked, for each visitor, and more with each page                            |
| `loadPage` and a `modulepreload` for each page | 32 ms      | 404 ms      | a list of files in Keycloak's template to keep right, for about 50 ms once for each visitor |

Not tried: prerendering the next page. A Keycloak page belongs to one sign-in and is sent `no-store`, and most steps are a form that is sent.

## Requirements

1. `docs/performance.md` is gone, and nothing outside the old records in `docs/sdlc/` points to it. Proved by: `docs-links.test.ts` and `git grep`.
2. `docs/auth.md` says what keeps every page of Keycloak fast, why, that a new page gets it by itself, what guards it and how to measure it. The skill `tanstart-base` leads there. Proved by: `docs-links.test.ts` and review against the two proof files.
3. Lint refuses `lazy`, `Suspense` and `DefaultPage` in `apps/keycloak-theme/src` only, except its top-level tests; no other ban is lost there or in the apps. Proved by: `tooling/__tests__/lint-boundaries.test.ts`, and an import planted in web and in the theme.

## Areas of concern

- The code of the theme does not change.
- The first visit was measured on five pages, the next visit on ten.
- Not measured: a real phone, Firefox, Safari. The measurement uses a small server, not Keycloak.

Different from what the owner asked: nothing left out. Added: the test that keeps the ban out of the apps. No fresh reader read this spec: no risky path changes.
