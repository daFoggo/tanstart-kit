# Plan: forms, toasts, a server-side table and a Docker image

Spec: [spec.md](spec.md). Review base: `24472cec3c33c0de9241a4aa01ffc1c1bf28f3f5` (snapshot of `040b41d` plus the approved spec). Built inline.
Review budget: one full review and at most two scoped ones, plus the verifier.

## Constraints

- All text comes from `apps/web/messages/{en,vi}.json`. `packages/ui` takes text as props.
- No effects, timers, `as` or `any`. A waiver needs a reason on the same line.
- `.vscode/settings.json` is not part of this change.

## 1. Forms and toast

- Files: `packages/ui/src/components/{field,input,label,separator,toast}.tsx`, `apps/web/src/components/form.tsx`, `features/preferences/components/preferences-page.tsx`, `features/auth/components/password-form.tsx`, `routes/__root.tsx`, messages.
- Interfaces: `useAppForm(options)`, `form.Form`, `field.TextField({ label, ...inputProps })`, `validationLogic`; `toast.add({ type, title })`, `<Toaster label closeLabel />`.
- Tests first, `e2e/forms.spec.ts`: messages, focus and description in both languages; errors follow changes; text entered before hydration is submitted, for sign-in and for the name; toast text, region and close names; no CSP violation. `e2e/preferences.spec.ts` checks the message in place of the browser's own bubble.
- Standards: `.claude/rules/features.md`, `docs/language-and-search.md`.

## 2. Table

- Files: `packages/ui/src/components/table.tsx`, `features/projects/{schemas,server,functions,queries}.ts`, `features/projects/components/projects-page.tsx`, `routes/_authed/projects.tsx`, `scripts/fake-backend.ts`, messages.
- Interfaces: `projectsSearchSchema` (`q`, `sort`: `name | -name | owner | -owner`, `page`), `projectsQuery(search)`, backend `GET /projects?q&sort&page&page_size` → `{ items, total }`.
- Tests first, `e2e/projects.spec.ts`: rows in the first HTML and no second read; sort, page, search, Back, shared link; wrong values; page past the end in both languages; `aria-sort`; a guest goes to sign-in.
- Standards: `.claude/rules/features.md`, `docs/data.md`.

## 3. Docker

- Files: `Dockerfile`, `.dockerignore`, `scripts/check-image.sh`, `.github/workflows/ci.yml`.
- Test first: `check-image.sh` fails without an image. It checks user, health, a page, contents and the exit code.
- Standards: `docs/operations.md`.

## 4. Guides

- `docs/forms.md` and `docs/tables.md` are new; `README.md`, `docs/README.md`, `docs/data.md`, `docs/add-a-feature.md`, `docs/testing.md`, `docs/operations.md`, `docs/standards.md`, the rule card and the two project skills get the changed facts.
- Test: `docs-links.test.ts`.

## Risks

- The sign-in form changes: the whole auth e2e suite must stay green, with Keycloak.
- The language test that failed once in the trial: run the full suite under full load and look at its trace if it fails.

## Changes during the build

- **Sign out waits for JavaScript.** With heavier pages, `auth.spec.ts` failed once under load: the click came before hydration and was lost. `UserBar` now disables the button until `useHydrated()`, with a test that holds back the scripts.
- **The language test uses `/projects`.** It clicked a link on the 403 page while React replaced that page during hydration, and the click was lost (seen in 5 of 20 runs with a slowed CPU, traced). The test now waits for the page to be ready. The app still loses a click made in that short moment on an error page.
- **The Dockerfile names the Node image once, as a stage**, so Dependabot can update it. Dependabot now watches it.
