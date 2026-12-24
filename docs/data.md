# Data

Loaders run in the browser too, not only on the server. Anything secret goes in `server.ts`, behind a server function.

## Call server functions through queries

Components use the options in `queries.ts` with `useQuery`, `useSuspenseQuery` or `useMutation`. The router then follows a `redirect()` that the server function throws, such as the one to `/login` when the session has ended. Called directly from a component, the same redirect is lost and the user sees nothing.

## Load a page

Await what the page cannot do without in the loader, with `context.queryClient.query(options)`, and read it with `useSuspenseQuery(options)`. The browser gets it with the HTML and does not ask again.

When a loader can take longer than a second, give the route a `pendingComponent`. The router shows it after one second on a navigation in the browser.

## Load secondary data

Start the query without awaiting it, and read it with `useQuery`:

```tsx
loader: async ({ context }) => {
  context.queryClient.query(statsQuery).catch(() => {})
  await context.queryClient.query(itemsQuery)
},
```

The component shows its own state for `isPending` and `isError`. The page appears without waiting, the result streams into the same response, and a failure stays in that part of the page. With `useSuspenseQuery` here, one failure replaces the whole page with the error screen.

## Keep filters in the URL

```tsx
export const Route = createFileRoute("/items")({
  validateSearch: itemsSearchSchema,
  search: { middlewares: [stripSearchParams(itemsSearchDefaults)] },
  loaderDeps: ({ search: { q, page } }) => ({ q, page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.query(itemsQuery(deps))
  },
  component: ItemsPage,
})
```

- In the schema, wrap each field as `z._default(z.catch(schema, value), value)`, so a hand-edited URL falls back instead of failing.
- `stripSearchParams` keeps defaults out of the URL. Without it, every visit to `/items` redirects to `/items?q=&page=1`.
- `loaderDeps` picks the fields the query uses. The same values go into the query key.

For a list with sorting and pages, see [Tables](tables.md).

## Write

Return the `invalidateQueries` promise from the mutation's `onSuccess`. The mutation then stays pending until the new data has arrived, so the button does not become active over old data.

For the form around it, see [Forms and toasts](forms.md).

## Errors

| Case                                   | Do this                                        | The user gets                     |
| -------------------------------------- | ---------------------------------------------- | --------------------------------- |
| The thing does not exist               | `throw notFound()` in the server function      | the 404 page, with status 404     |
| The visitor must go elsewhere          | `throw redirect()` in the server function      | the other page                    |
| The backend fails while the page loads | nothing: `api()` throws                        | the error page with **Try again** |
| The user may not do this               | nothing: `api()` and `requireRole` throw       | the page without access, with 403 |
| A write fails                          | show a message when the mutation has `isError` | the form, with what they typed    |

Queries do not retry by themselves (`router.tsx`). The user gets the error at once, and stale data loads again when the window regains focus.

In the browser, an `ApiError` arrives as a plain `Error`: it keeps the message and loses the status. Decide by status in `server.ts`. Only `ForbiddenError` keeps its type, through the adapter in `src/start.ts`.

The server writes each of these failures to its [log](operations.md#error-log).
