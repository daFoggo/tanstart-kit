# Review: a Keycloak login theme

Base: `61cb4c4`; R1 ran on `411236c`. Budget: R1 and up to two scoped rounds. Snapshots: R1 `c4d113d53e150e45b9f495bbb1a0428b460ffa75`, R2 `e838bf4ab830e430cacf207d3556e7aecb93f1db`.

## R1, full: must 0, should 2, minor 2

| Finding                                                                                   | Outcome                                                                         |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Should: a Vietnamese page could first appear in English on a slow line                    | fixed in `KcPage.tsx`; the test holds the Vietnamese file back and failed first |
| Should: the translation taken from Keycloak had no licence line                           | fixed in `i18n.vi.ts`                                                           |
| Minor: one Vietnamese text showed `{2,choice,…}`, and the placeholder test did not see it | fixed; the test compares every `{…}` and failed first                           |
| Minor: the link `#continue` on the front-channel logout page had no style                 | fixed in `index.css`                                                            |
| Must, found by the first image build: the Dockerfile named an Alpine package not existing | fixed: `openjdk21-jdk`; proved by `docker compose build --no-cache`             |

## R2, scoped: must 0, should 0, minor 1. Verdict: ship

| Finding                                                             | Outcome                                                           |
| ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Minor: the page stayed blank when the Vietnamese file does not load | fixed: English takes over; `no-translation.test.tsx` failed first |

## Verifier: S5 failed

`code.ftl` showed a field without an accessible name. Fixed in `repair-markup.ts`: the instruction above the field is its name. The test of all 38 pages now asks every control for a name; it failed on this page only.

## R3, scoped: must 0, should 0, minor 0. Verdict: ship

No finding is open and none was ruled out or deferred.

## Proof

By the verifier, in a real browser against the image that `compose.yaml` builds. S5 was checked again after its fix, in the preview.

Where a row names "later", the evidence was added on 2026-12-28, because the row had none that can be opened: the browser suite with a real Keycloak on `a8bba82`, 313 passed, or the unit tests on `7b38027`.

| Requirement                            | Result  | Evidence                                                                                                                                                                                        |
| -------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 every page in our frame              | PASS    | all 38 pages, no PatternFly stylesheet; later `pages.test.tsx` and the other theme tests, 51 passed                                                                                             |
| 2 looks like `/login`                  | PASS    | same computed styles of field and focus, light and dark; later `keycloak-pages.spec.ts`, "fields and buttons look as on our own page", light and dark                                           |
| 3 English and Vietnamese               | PASS    | "Tên người dùng hoặc mật khẩu không hợp lệ.", tied to its field; later `keycloak-pages.spec.ts`, "the server's message is in Vietnamese and tied to its field"                                  |
| 4 language and theme come along        | PASS    | dark kept on the next page; `system` follows the device again                                                                                                                                   |
| 5 320 px, zoom, focus, names, contrast | PASS    | failed first on one name; now 424 controls, all named; the names are held by `pages.test.tsx`, the widths by `keycloak-pages.spec.ts`, both later; the zoom and contrast readings were not kept |
| 6 no other host                        | PASS    | only the app and Keycloak; later `keycloak-pages.spec.ts`, "loads our stylesheet and nothing from elsewhere"                                                                                    |
| 7 sign-out                             | PASS    | no question with one client, a question with two; later `keycloak-pages.spec.ts`, both cases                                                                                                    |
| 8 sign-out while Keycloak is down      | PASS    | a proxy refused the revocation, then dropped every connection: `/login`, no cookie                                                                                                              |
| 9 thirty minutes                       | PASS    | `Max-Age=1800`; nobody waited out a real sign-in                                                                                                                                                |
| 10 expired sign-in                     | PASS    | starts again and lands on `/dashboard/projects?page=2&sort=-name`; without the cookie `/`                                                                                                       |
| 11 signs nobody out                    | PASS    | sessions made by the base still work; `git diff 61cb4c4 eb1e655` does not touch `session.ts`; later `session.test.ts`, 14 passed                                                                |
| 12 Docker build                        | PASS    | `--no-cache`, 66 s; `docker compose up -d --wait` healthy                                                                                                                                       |
| 13 development realms                  | PASS    | registration and reset by mail, lockout, password rules, exact addresses; lockout was not tried on `tanstart-once`                                                                              |
| 14 docs                                | PASS    | read; [docs/auth.md](../../auth.md)                                                                                                                                                             |
| CI                                     | NOT RUN | nothing was pushed                                                                                                                                                                              |
| A screen reader                        | NOT RUN | names and roles were read from the accessibility tree                                                                                                                                           |

e2e against that image: 261 of 261, and 6 of 6 with `E2E_REDIS=1`. After the last fix the 13 Keycloak tests ran again and passed. The images of web and dashboard build and pass `tooling/check-image.sh`.

## Merge of `6981c9a`

The first interface audit changed the sign-in and the shared look. Merged and checked again: the name of the realm moved below the title, as on `/login`, and the theme's own focus rings got an outline for forced colors. After signing out on purpose, `/login` shows no "session ended" (`keycloak-pages.spec.ts`). `pnpm check`, `pnpm knip` and `pnpm test` pass; e2e 279 of 279 against the rebuilt image, and 6 of 6 with `E2E_REDIS=1`. This merge had no review round of its own.
