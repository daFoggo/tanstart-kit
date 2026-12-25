# Every shadcn component, and a board that uses them

Source: the user, 2026-12-25: install all shadcn components, build a board with many different designs using the UI skills, audit it with the same skills, and put all of it on `main`.

## Requirements

| #   | Requirement                                                                                                                                    | Check                                          |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1   | All shadcn components except `sonner` (see `docs/standards.md`) are in `packages/ui`, and files this repository had changed keep their changes | `git diff`, `pnpm check`                       |
| 2   | `/board` shows 17 designs that use them, in every language, light and dark                                                                     | open the page                                  |
| 3   | Components look the same under the production content security policy as in development                                                        | production build of `/board`: no blocked style |
| 4   | Scripts stay limited to the nonce. Only `style` attributes are allowed inline                                                                  | `apps/web/e2e/security.spec.ts`                |
| 5   | Text reaches 4.5:1, focus is visible, nothing overflows from 320 px                                                                            | measured on `/board`                           |

## Design

- Server-rendered `style="…"` attributes are blocked by `style-src` with a nonce, which breaks checkboxes, progress bars, sliders and charts. The policy gains `style-src-attr 'unsafe-inline'`.
- `<style>` elements keep needing the nonce. `NonceProvider` in `packages/ui` hands it to Base UI, the chart and the code input.
- The rules that shadcn's own source breaks are off for `packages/ui/src/{components,hooks,lib}` only.

## Areas of concern

- `style-src-attr 'unsafe-inline'` lets injected HTML carry styles. Is any user-controlled HTML rendered?
- `useRouter().options.ssr?.nonce` on the client: does hydration keep the nonce?
- The board is a public route in production. Should search engines see it?
- The added packages: are they loaded on pages other than `/board`?
