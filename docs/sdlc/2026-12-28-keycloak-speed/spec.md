# Spec: Keycloak's pages appear at once, and the way to keep it so

Status: approved by delegation on 2026-12-28. Source: conversation, 2026-12-28. Base: `7caa0bd`.
Lane: M with a saved spec, `apps/keycloak-theme/**` is a risky path. Budget: R1 with the verifier, at most two scoped reviews.

## Intent

The owner, testing by hand: changing between Keycloak's pages is slow; is that how it must be, or does its documentation show a way? Then: "research how to optimize it in the best and most generic way, so that it scales, because our project is a base", and "note such knowledge in the project's documents, skills and so on".

**Cause, measured.** Each step in Keycloak is a full page load; that is how it works. Two things on top make it slow:

1. React keeps a shown `Suspense` fallback for at least 300 ms ([documented](https://react.dev/reference/react/Suspense): it reveals suspended content at most once every 300 ms). The theme has up to two nested boundaries with an empty fallback: `kc.gen.tsx`, and `DefaultPage` of Keycloakify for the stock pages. The four pages with profile fields (`register`, `login-update-profile`, `idp-review-user-profile`, `update-email`) wait a second time inside the latter, because the fields are `lazy` too. The visitor looks at an empty page while the code has long arrived.
2. The local Keycloak runs `start-dev`, which turns the theme caches off, so the browser loads about 700 kB again for each page.

All 38 pages, production build, files from the browser's cache, both languages, median of 6 loads. The time ends in the first frame after `#root h1` or `#root form` is in the document; the script is `proof/measure.txt`:

| Version                           | Fastest | Median | Slowest |
| --------------------------------- | ------- | ------ | ------- |
| today                             | 620 ms  | 631 ms | 947 ms  |
| load the page's code, then render | 46 ms   | 47 ms  | 53 ms   |

## Requirements

1. **No page of the theme waits for React.** The code of the page is loaded before the first render, for every page id in one place, without `Suspense` or `lazy`. Proved by: a unit test over all page ids and both languages with timers stopped, which fails while a boundary holds content back; and the measurement above on the final code.
2. **A new page needs one file.** A file in `pages/` with the name of the page id replaces the stock page; the code lists nothing by hand. The stock file is the id in PascalCase, which holds for all 38 ids. The comparison with the stock page keeps its list `REPLACED`, because each row names the states to compare; a new test fails while a file in `pages/` is in neither `REPLACED` nor `NOT_COMPARED`. The one exception is `login-recovery-authn-code-config`, whose confirmation stands inside the form on our page. Proved by: that test, red without a row; and the tests over the page ids of the installed version.
3. **It does not come back, in any app.** Lint refuses `lazy` and `Suspense` from React and `DefaultPage` of Keycloakify, in `importRules` of `tooling/lint-boundaries.ts`, so every app gets it and no other ban is lost. No app uses them today. Proved by: `vp check` red on each in the theme and in web, once, with the older ban on `useEffect` still red beside them.
4. **The browser keeps the files of the theme**, on the local Keycloak too. Proved by: a browser test on the real Keycloak: the script of the page is sent with a `max-age` above zero.
5. **Nothing else changes**: what each page shows and sends, languages, theme, right after the start and with a failed language file. Proved by: the existing unit tests and the browser suite with a real Keycloak.
6. **The knowledge is where the next person looks**: one guide, `docs/performance.md`, holds the rules for every product on this base and how to measure. The rule about waiting and the way to measure are new and live there; fonts, preloading and secondary data stay in their guides, and it links to them; `docs/auth.md` says how to add a page and gets a new sentence for production: `start`, never `start-dev`; the rule card and the skill `tanstart-base` point there. Proved by: `docs-links.test.ts`, and a fresh reader who follows them to add a page.

## Design

`KcPage.tsx` gets `loadPage(pageId)`: two `import.meta.glob` maps, ours and `keycloakify/login/pages`, ours first. `main.tsx` awaits it, then renders `KcPage` with the page as a prop. `UserProfileFormFields` becomes a plain import: 27 kB, cached, and it saves the third wait. `kc.gen.tsx` is generated and stays; only its type is used. A return to its component shows an empty page, because `KcPage.tsx` has no default export any more: the browser tests turn red.

An id with neither file throws an error that names the id.

`compose.yaml`: `start-dev` with `--spi-theme--static-max-age=2592000 --spi-theme--cache-themes=true --spi-theme--cache-templates=true`. The theme reaches Keycloak only inside a new image, so a cache never hides a change: file names carry a hash of their content.

**Approaches.**

- Render in `startTransition` without a boundary: as fast (47 ms), but React documents transitions for updates, not for the first render.
- Load the page's code first (picked): as fast, and no rule of React is involved.
- One bundle with all pages: no wait either, but each new page makes every page heavier.
- A single-page flow without page loads: Keycloak does not offer it.
- `modulepreload` for the next page: it saves nothing once the files are in the cache, and did not remove the wait.

**Safe because** the same page components get the same props; only the moment of loading changes. The unit tests compare what the pages send with the stock pages.

**Who could abuse it.** The page id comes from the server, not from the address. It only picks a key of two fixed maps.

## Areas of concern

- `import.meta.glob` reads `node_modules/keycloakify/login/pages`. A version of Keycloakify that moves this folder makes the maps empty: the unit tests then fail on every stock page.
- Production: Keycloak's own source has the caches on by default (`cacheThemes`, `cacheTemplates` true, `staticMaxAge` 2592000 in 26.8.4); its guide only says to turn them on again. The guide of this repository does not say so yet; requirement 6 adds it.
- Not measured: a real phone, Firefox and Safari, a slow server.
- On the first visit nothing is cached: at 10 Mbit and 40 ms `register` went from 1196 to 488 ms in the trial.

Different from what the owner asked: nothing left out. Added: a lint rule and a test, because a new page would bring the wait back unseen.

## Fresh read

Understood as: load the code of the current page first, then render once without `Suspense` or `lazy`; find a page by its file name, ours first; let the local Keycloak cache the theme; lint blocks a return, and a new guide records the rules.

Points: 6, used: 6. Two false sentences (the guide did not say `start` yet; two boundaries, not three, and four pages with fields), and four open ones: how the lint rule joins the shared one, what happens to the list `REPLACED`, how the time is defined, and which rules move to the new guide.
