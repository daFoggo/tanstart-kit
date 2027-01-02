# Add a feature

Pages for signed-in visitors live in `apps/dashboard`, public ones in `apps/web`. In the dashboard, `features/preferences` is the smallest complete example, `features/account` shows one that needs a signed-in user, and `features/projects` shows a [table](tables.md) and a form whose [fields the backend can reject](forms.md#show-what-the-backend-rejects). The overview is a placeholder: replace it with what your users look at first. Create only the files you need, in this order.

1. **`schemas.ts`**: a `zod/mini` schema for every input and every backend answer.
2. **`server.ts`**: read and write the data. Validate what comes back from cookies or the backend. See [Call the backend](auth.md#call-the-backend).
3. **`functions.ts`**: one server function per action. Use `GET` to read and `POST` to write, add `.validator(schema)` when it takes input, and give it [the right guard](auth.md#protect-data) when it needs a user.
4. **`queries.ts`**: options for each read and each write. Components and loaders use these and never call a server function directly. [Why](data.md#call-server-functions-through-queries).
5. **`components/`**: the page, or its parts when the page combines features: then the page itself lives in its route, as the overview does. Read with `useSuspenseQuery`, write with `useMutation`, from a [form](forms.md).
6. **A route** that awaits the main query and renders the page. Put it under `routes/_authed/` when guests should sign in first, and [add it to the menu](apps.md#add-a-page-to-the-dashboard).
7. **Tests** for the logic that can break, and a line for the page in the list of `apps/web/e2e/layout.spec.ts`, which measures that nothing is cut. See [Testing](testing.md#what-to-test-where).

A route that shows data of the visitor also sends `private, no-store`, so that no cache serves it to someone else:

```tsx
export const Route = createFileRoute("/me")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: MyPage,
})
```

Routes under `_authed` inherit that header.

A cookie that belongs to one person, such as the display name, needs its name in `personalCookies` in `packages/auth/src/personal-cookies.ts`. Sign-in and sign-out then clear it, so that the next person does not see it. Set it with `path: "/"`, without a `domain`, and without `__Host-` or `__Secure-` in its name: otherwise the browser keeps it.

## Add a detail page

Name the two routes `tasks.index.tsx` and `tasks.$taskId.tsx`. With `tasks.tsx` beside `tasks.$taskId.tsx`, the list becomes the frame of the detail page, and `/tasks/7` shows the list.

The id ends up in a path of the backend, where `..` would reach another address. So check it in the server function, not only in the route, and answer a wrong one like a missing one:

```ts
const taskIdSchema = z.string().check(z.regex(/^[\w-]+$/))

export const getTask = createServerFn({ method: "GET" })
  .validator(z.string())
  .middleware([requireSession])
  .handler(({ data, context }) => {
    const id = taskIdSchema.safeParse(data)
    if (!id.success) throw notFound()
    return readTask(context.session, id.data)
  })
```

A 404 of the backend shows the same page by itself.

## Check it

1. `pnpm check && pnpm knip && pnpm test`
2. The e2e files that open the new page or call the new function: `pnpm --filter web exec playwright test <file>`.
3. Open the page by its URL and by a link, then try one wrong input. The `verify-web` skill has the steps.

## Remove the examples

1. Delete the feature folder, its route and its e2e file:
   - the form: `features/preferences`, `routes/_authed/preferences.tsx`, `apps/web/e2e/preferences.spec.ts`, and its cookie in `packages/auth/src/personal-cookies.ts`: the list stays, empty
   - the table: `features/projects`, `routes/_authed/projects.tsx`, `apps/web/e2e/projects.spec.ts`, `apps/web/e2e/new-project.spec.ts`, and in `apps/web/e2e/drawer.spec.ts` every test but those of "a drawer that is mounted open"
   - with either: `apps/web/e2e/examples.spec.ts`, or only its tests of what you delete
2. Search the repository for `preferences` or `projects`, outside `docs/sdlc`, and remove or change what is left: messages, the sidebar, the overview, the fake backend, these guides and the `verify-web` skill.
3. Run `pnpm dev` or a build, which updates `routeTree.gen.ts`.
4. Run `pnpm check` and `pnpm knip`, and remove the imports and packages they name.
5. Run `pnpm test`. After removing the table it names `@tanstack/react-table`: delete the "Show a table" row in the `tanstart-base` skill, and `docs/tables.md` with the links to it. It also names the lines of [debt.md](sdlc/debt.md) about files that are gone: delete those lines.
6. Run `pnpm test:e2e`.

The account and users pages are examples too, and go the same way: `features/account` with `routes/_authed/account.tsx`, and `features/users` with `routes/_authed/users.tsx` and `apps/web/e2e/users.spec.ts`. An example that you keep may open the account page in its own tests. The tests of the base open the [pages for tests](testing.md#what-to-test-where), so they stay.
