# Spec: forms, toasts, a server-side table and a Docker image

Status: approved 2026-12-25. Source: conversation, step 3 of the base audit. Record: none. Base: `040b41d`
Lane: L. It changes the sign-in form, adds two libraries and a way to deploy.

## Intent

The owner wants the base to cover TanStack Form with toasts, TanStack Table 9, Docker, and the docs for them, each researched in the current docs and tried first. Apps built on the base then copy a proven pattern instead of inventing one. "Tried" below means a production build of a scratch copy on 2026-12-25, tested with Playwright or Docker.

## Requirements

**Forms**

1. Sign-in and display name use one shared form. Errors appear on the first submit, then follow each change. Proved by: e2e.
2. After a failed submit, focus is on the first wrong field, and a screen reader gets its message. Proved by: e2e checks focus and the accessible description.
3. Error messages are in the page's language. Proved by: e2e in both languages.
4. Text entered before the page is interactive, by hand or by a password manager, is submitted. Proved by: e2e holds back the scripts, fills the form, then releases them.
5. The server still validates every value itself. Proved by: the existing e2e and unit tests.

**Toast**

6. A saved name shows a toast in the page's language. A failure stays next to the form, because a toast disappears. Proved by: e2e.
7. The toast causes no CSP violation, and its close button and region have translated names. Proved by: e2e reads the console and the names.

**Table**

8. A signed-in user sees a list with 10 rows per page, sorted by the backend. Search, sort and page are in the URL, so a reload, Back and a shared link show the same rows. Proved by: e2e.
9. The first HTML already has the rows, and the browser does not read them again. Proved by: e2e.
10. A wrong value in the URL falls back to its default, and a page past the end opens the last page. Proved by: e2e.
11. Sort and page controls are links, and the sorted column has `aria-sort` and a visible arrow. Proved by: e2e.

**Docker**

12. `docker build -t web .` works from a clean clone and needs no secret. Proved by: a CI step.
13. The container runs as a normal user with a read-only disk and no capabilities, reports healthy, serves a page, and exits with code 0 on `docker stop`. Proved by: the same CI step.
14. The image contains no `.env` file, source code or package manager store. Proved by: the same CI step.

**Docs**

15. The guides and the `tanstart-base` skill describe forms, toasts, tables and Docker, and only what the code does. Proved by: the link test and the review.

## Design

- **Form:** `src/components/form.tsx` exports `useAppForm`, made with `createFormHook`, with a `TextField` and a `Form`. It validates with the zod schema that the server function uses. One zod setting there turns error codes into Paraglide messages, so schemas hold no text.
- **Early text:** `TextField` compares the input with the form state when it mounts, and takes the input's value if they differ.
- **Toast:** the shadcn `toast` in `packages/ui`, with `<Toaster />` in the root route. Its labels come in as props.
- **Table:** a sample feature, `features/projects`, at `/projects` behind sign-in. It follows "Keep filters in the URL" in `docs/data.md`. Table 9 gets only the sorting and pagination features, both manual. The fake backend gets a `GET /projects` endpoint.
- **Docker:** a two-stage `Dockerfile` with a pinned Node image, and a `.dockerignore` that allows only what the build needs. Runtime settings come from the environment.
- **shadcn files:** `field`, `input`, `label`, `separator`, `table` and `toast`. Our lint rejects four lines in them. Two get fixed, and the others get an inline waiver with a reason.
- **Standards:** `.claude/rules/features.md`, `docs/standards.md`, `docs/data.md`, `docs/language-and-search.md`.

## Approaches considered

| Choice      | Picked                               | Instead of                             | Why                                                                                                                                          |
| ----------- | ------------------------------------ | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Form submit | `react-form` with a Query mutation   | `react-form-start`                     | that package serves forms posted without JavaScript. Our submit buttons wait for JavaScript, and Query already owns pending and error states |
| Error text  | one zod setting                      | a message in each schema               | tried without it: `zod/mini` shows only "Invalid input"                                                                                      |
| Toast       | shadcn on Base UI, already installed | `sonner`                               | `sonner` adds a `<style>` without a nonce, which our CSP blocks. This was read in its code, not run                                          |
| Table state | the URL                              | Table's own state                      | it is the rule in `docs/data.md`, and Back works                                                                                             |
| Table code  | one page                             | a shared `DataTable`                   | there is one table. Extract it when a second one needs the same code                                                                         |
| Image       | Nitro's Node output                  | installing packages in the final image | the output already holds what it needs                                                                                                       |

## Safe because

- **The browser is not trusted.** The server functions keep their own validators and `requireSession`, so the new forms and URL values add no new way in. The existing sign-in e2e passed on the trial.
- **Passwords stay out of the URL.** The form keeps `method="post"`, so a submit before JavaScript loads cannot put them there.
- **The image was run**, read-only and without capabilities: healthy, user 1000, pages served, stopped in 1 s with code 0, no `.env` file inside.

## Areas of concern

- **Every page gets heavier.** Tried: the main script grows by 13 kB gzipped (149 to 163), mostly the toast. The form adds 16 kB and the table 11 kB, only on pages that use them.
- **The early text bug is in the plain documented pattern.** Without the fix, the field shows the typed text and the old value is saved. Tried both ways.
- **`/projects` works only with the fake backend.** A real backend needs its own endpoint and schema. No page links to it.
- **`VITE_APP_TITLE` is fixed at build time**, so an image for another title is another build.
- **One existing language test failed once** in a full parallel run of the trial. It then passed 12 of 12 there and 12 of 12 on the current base. The cause is not known. The build runs it again under full load.
- **The image is 242 MB.** The app is a small part of it; the rest is the Node base image.

## Out of scope

Publishing the image to a registry, a compose file for production, row selection, column filters, virtual rows, file uploads, multi-step forms.

## Open questions carried forward

None.
