# Plan: Keycloak pages and a roomier landing

Spec: [spec.md](spec.md). Built inline, tests first.

| Step                                                     | Files                                                                                  | Proved by                                                | Standards                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------- |
| 1. The guard over all page ids                           | `apps/keycloak-theme/src/login/__tests__/pages.test.tsx`                               | 47 red before the build                                  | `docs/testing.md`               |
| 2. Way back, title, wide buttons, destructive look, gaps | `template.tsx`, `classes.ts`, `index.css`, `KcPage.tsx`                                | step 1                                                   | `docs/ui.md`                    |
| 3. Nine pages of our own and their texts                 | `pages/*.tsx`, `i18n.ts`                                                               | step 1, and what they send compared with the stock pages | `docs/auth.md`                  |
| 4. Landing: three versions, votes                        | outside the repository                                                                 | `ui-flow`, Compare                                       | `docs/product/design-system.md` |
| 5. The winner                                            | `page.tsx`, `frame.tsx`, `card.tsx` in `packages/ui`, `entry-page.tsx`, `template.tsx` | `landing.spec.ts`, `layout.spec.ts`                      | `docs/ui.md`                    |
| 6. The words                                             | `docs/auth.md`, `docs/product/design-system.md`, `lessons.md`                          | `docs-links.test.ts`                                     |                                 |

Risks: `session_code` of the sign-out (compared, and a real sign-out); a page that Keycloakify adds later (the test reads its list); the dashboard, which uses the same `Frame` and `Card` (their default size does not change).
