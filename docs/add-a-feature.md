# Add a feature

`features/preferences` is the smallest complete example, and `features/account` shows one that needs a signed-in user. Create only the files you need, in this order.

1. **`schemas.ts`**: a `zod/mini` schema for every input and every backend answer.
2. **`server.ts`**: read and write the data. Validate what comes back from cookies or the backend. See [Call the backend](auth.md#call-the-backend).
3. **`functions.ts`**: one server function per action. Use `GET` to read and `POST` to write, add `.validator(schema)` when it takes input, and add `.middleware([requireSession])` when it needs a user.
4. **`queries.ts`**: options for each read and each write. Components and loaders use these and never call a server function directly. [Why](data.md#call-server-functions-through-queries).
5. **`components/`**: the page. Read with `useSuspenseQuery`, write with `useMutation`.
6. **A route** that awaits the main query and renders the page. Put it under `routes/_authed/` when guests should sign in first.
7. **Tests** for the logic that can break. See [Testing](testing.md#what-to-test-where).

A route that shows data of the visitor also sends `private, no-store`, so that no cache serves it to someone else:

```tsx
export const Route = createFileRoute("/preferences")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: PreferencesPage,
})
```

Routes under `_authed` inherit that header.

## Check it

1. `pnpm check && pnpm knip && pnpm test`
2. `pnpm test:e2e`, because a route or a server function changed.
3. Open the page by its URL and by a link, then try one wrong input. The `verify-web` skill has the steps.

## Remove the example

Delete `features/preferences`, `routes/preferences.tsx` and `e2e/preferences.spec.ts`, then the lines about `/preferences` in `README.md`, in this guide and in the `verify-web` skill. `features/account` and `routes/_authed/account.tsx` are an example too, but the e2e tests for sign-in open that page.
