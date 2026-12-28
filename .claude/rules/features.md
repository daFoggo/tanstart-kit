---
paths:
  - "apps/*/src/features/**"
  - "apps/*/src/routes/**"
---

# Features and routes: rules lint cannot check

Details: [add a feature](../../docs/add-a-feature.md), [data](../../docs/data.md), [sign-in](../../docs/auth.md).

- Give every server function that needs a user [the right guard](../../docs/auth.md#protect-data): `requireSession` when it calls the backend, `requireUser` when it does not. Anyone can call it directly; `beforeLoad` only controls what the user sees.
- Validate the input of every server function with `.validator(schema)`. Treat cookies and headers as input too.
- Send `Cache-Control: private, no-store` with any response that depends on the visitor.
- Give search params with defaults `stripSearchParams`, or every visit redirects.
- Start secondary queries in the loader without awaiting them, with `.catch(() => {})`, and read them with `useQuery`. `useSuspenseQuery` there turns one failure into an error page. The overview awaits its secondary query on purpose, [so that a refused session still redirects](../../docs/data.md#load-secondary-data).
- Do not make the visitor look at a fallback: [load first, then render](../../docs/performance.md).
- Call server functions through the options in `queries.ts`. A direct call from a component loses the redirect to sign-in.
- Return codes from server functions, never text: they do not know the visitor's language.
- Give a public page `publicPage()` and a line in the sitemap. Every other page stays `noindex`.
- Keep a button that needs JavaScript disabled until `useHydrated()` is true.
- Confirm with a toast, but show a failure next to the form, and a rejected value at its field with `fieldErrors`.
- Decide by the `status` and `code` of an `ApiError`. Never show or log a sentence from the backend.
- Return the `invalidateQueries` promise from a mutation's `onSettled`, except when the error is a redirect.
