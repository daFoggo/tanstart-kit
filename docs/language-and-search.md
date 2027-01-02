# Languages, theme and search engines

## Write text

Every text a visitor reads is a message. Add the same key to `messages/en.json` and `messages/vi.json` of the app. A text that both apps show stands once, in `packages/core/messages`, which each app reads before its own. Only a text that differs on purpose, such as `error_home`, has the same key in both apps. `pnpm test` checks all of this. Then call it:

```tsx
import { m } from "@/paraglide/messages"

;<h1>{m.home_hello({ name })}</h1>
```

`pnpm dev`, `pnpm check`, `pnpm test` and `pnpm build` compile the messages into `src/paraglide`, which git ignores. [Paraglide](https://paraglidejs.com/) documents plurals and other variants.

A server function runs at a URL without a language, so it always sees English. Return a code or `null`, and let the page choose the text.

`packages/ui/src/custom` holds no text. Give its components their text as props; the type check names each one that is missing. The stock components hold [a few English names](ui.md#add-or-change-a-shared-component), which you replace where you use them.

## Show a date

Format it with the locale and a fixed `timeZone`, in one place for the whole app. The server and the browser must use the same zone, or the page changes after it loads. This one shows Vietnamese time.

`apps/dashboard/src/lib/format-date.ts`:

```ts
import { getLocale } from "@/paraglide/runtime"

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(getLocale(), {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  })
```

`apps/dashboard/src/lib/__tests__/format-date.test.ts`:

```ts
import { expect, test } from "vite-plus/test"

import { formatDate } from "../format-date"

test("a project made early in the morning has the date of that morning", () => {
  expect(formatDate("2026-12-27T23:30:00Z")).toBe("Dec 28, 2026")
})
```

## Link to a page

English is at `/login`, Vietnamese at `/vi/login`; in the dashboard, `/dashboard/tasks` and `/dashboard/vi/tasks`. The URL alone decides the language.

- Write routes, `<Link to>` and `redirect({ to })` without `/vi`. The router's `rewrite` adds it.
- Use `localizeHref("/login")` where the router does not build the URL: a plain `<a>` or `window.location`.
- To send someone back to a page later, store `location.publicHref`. `location.href` has lost the language.
- Check an address from a visitor with `safeReturnTo` after `localizeHref`, not before: `/vi//evil.test` turns into `//evil.test`, which is another site.

## Let search engines find a page

A page is `noindex` until its route asks for more:

```tsx
export const Route = createFileRoute("/pricing")({
  head: () =>
    publicPage({
      path: "/pricing",
      title: m.pricing_title(),
      description: m.pricing_description(),
    }),
})
```

`publicPage` adds the canonical link, one `hreflang` link for each language and the Open Graph tags. Add the same path to `paths` in `routes/sitemap[.]xml.ts`. Full URLs come from `APP_URL`, so a forged `Host` header cannot change them.

`robots.txt` blocks nothing: a crawler has to open a page to read its `noindex`.

## Add or remove search engines

**Add it:** it is on for the landing page. Give another page `publicPage()`, as above.

**Remove it:** delete `apps/web/src/lib/seo.ts`, `apps/web/src/routes/robots[.]txt.ts`, `apps/web/src/routes/sitemap[.]xml.ts`, `apps/web/e2e/seo.spec.ts` and the `head` of `apps/web/src/routes/index.tsx`. Every page stays `noindex`. Build, which updates the route tree. Then delete these two sections, run `pnpm exec vp check --fix`, `pnpm check` and `pnpm test`, and delete what the tests name in the guides, `.claude/rules/features.md` and the `tanstart-base` skill.

## Theme

The `theme` cookie holds the choice. The server renders `class="light"` or `class="dark"` on `<html>`, so the first paint is right without a script. System sets no class, and CSS follows the OS.

Use the color tokens (`bg-background`) and Tailwind's `dark:` variant; both cover System. After `shadcn apply`, move the `.dark` block that it adds to `globals.css` into `@variant dark`. Otherwise System keeps the old dark colors, and `e2e/theme.spec.ts` fails.

## Add a language

1. Add it to `locales` in `project.inlang/settings.json` of both apps.
2. Add `messages/<locale>.json` with every key, in `packages/core` and in both apps.
3. Give it an address in `packages/core/src/request/url-patterns.ts`, before `en`: that pattern matches every address, and the first match wins.
4. With Keycloak: add it in `apps/keycloak-theme/src/login/i18n.ts`, to the languages of the realm, and add `<app>/<locale>/login` to the _Valid post logout redirect URIs_, or sign-out ends in an error.

## Remove the second language

1. Leave only `en` in `locales` of both `project.inlang/settings.json`.
2. Delete `messages/vi.json` in `packages/core`, `apps/web` and `apps/dashboard`, and the `vi` line in `packages/core/src/request/url-patterns.ts`.
3. Delete the `/vi` rows of `packages/core/src/request/__tests__/url-patterns.test.ts` and the test of the two links in `apps/web/src/components/__tests__/language-switch.test.tsx`. The switch hides itself with one language.
4. The browser tests open `/vi` pages: delete those cases. Then run `pnpm exec vp check --fix`, `pnpm check` and `pnpm test`, and delete what the tests name in the guides, this section included.

The Keycloak theme keeps its own Vietnamese; leave `vi` out of the languages of the realm. **Add it** again with the steps above.
