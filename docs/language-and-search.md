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

Format it with the locale and a fixed `timeZone`, as `lib/format-date.ts` in the dashboard does. The server and the browser must use the same zone, or the page changes after it loads. The kit shows Vietnamese time; change that one place for another country.

## Link to a page

English is at `/login`, Vietnamese at `/vi/login`; in the dashboard, `/dashboard/account` and `/dashboard/vi/account`. The URL alone decides the language.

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

## Theme

The `theme` cookie holds the choice. The server renders `class="light"` or `class="dark"` on `<html>`, so the first paint is right without a script. System sets no class, and CSS follows the OS.

Use the color tokens (`bg-background`) and Tailwind's `dark:` variant; both cover System. After `shadcn apply`, move the `.dark` block that it adds to `globals.css` into `@variant dark`. Otherwise System keeps the old dark colors, and `e2e/theme.spec.ts` fails.

## Add a language

1. Add it to `locales` in `project.inlang/settings.json` of both apps.
2. Add `messages/<locale>.json` with every key, in `packages/core` and in both apps.
3. Give it an address in `packages/core/src/request/url-patterns.ts`, before `en`: that pattern matches every address, and the first match wins.
4. With Keycloak: add it in `apps/keycloak-theme/src/login/i18n.ts`, to the languages of the realm, and add `<app>/<locale>/login` to the _Valid post logout redirect URIs_, or sign-out ends in an error.
