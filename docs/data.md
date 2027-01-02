# Data

Loaders run in the browser too, not only on the server. Anything secret goes in `server.ts`, behind a server function.

## Call server functions through queries

Components use the options in `queries.ts` with `useQuery`, `useSuspenseQuery` or `useMutation`. The router then follows a `redirect()` that the server function throws, such as the one to `/login` when the session has ended. Called directly from a component, the same redirect is lost and the user sees nothing.

## Load a page

Await what the page cannot do without in the loader, with `context.queryClient.query(options)`, and read it with `useSuspenseQuery(options)`. The browser gets it with the HTML and does not ask again.

While a loader runs, the dashboard keeps the page and shows a progress bar at the top. A `pendingComponent` replaces the page after one second. Do not give one to a route with `loaderDeps`: it also appears on a slow sort or search, and the search text, the focus and an open dialog are lost.

## Load secondary data

Start the query without awaiting it, and read it with `useQuery`:

```tsx
loader: async ({ context }) => {
  context.queryClient.query(statsQuery).catch(() => {})
  await context.queryClient.query(itemsQuery)
},
```

The component shows its own state for `isPending` and `isError`. The page appears without waiting, the result streams into the same response, and a failure stays in that part of the page. With `useSuspenseQuery` here, one failure replaces the whole page with the error screen.

One exception: when the backend of the secondary data is the first to hear that a session is over, await the query and rethrow only a redirect, as the overview does. A stream that has started can no longer send the visitor to the sign-in or remove the cookie. The page then waits for that data.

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
- Take the defaults from the schema with `parse({})`, as `features/users/schemas.ts` in the dashboard does. Do not list them a second time.
- `stripSearchParams` keeps defaults out of the URL. Without it, every visit to `/items` redirects to `/items?q=&page=1`.
- `loaderDeps` picks the fields the query uses. The same values go into the query key.

For a list with sorting and pages, see [Tables](tables.md).

## Write

Return the `invalidateQueries` promise from the mutation's `onSettled`, except when the error is a redirect. A write without an answer may have been saved, so the list must be read again after a failure too. The mutation then stays pending until the new data has arrived, so the button does not become active over old data.

For the form around it, see [Forms and toasts](forms.md).

## Errors

| Case                                   | Do this                                                        | The user gets                                               |
| -------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------- |
| The thing does not exist               | nothing: `api()` throws when a read gets a 404                 | the 404 page, with status 404                               |
| The visitor must go elsewhere          | `throw redirect()` in the server function                      | the other page                                              |
| The backend fails while the page loads | nothing: `api()` throws                                        | the error page with **Try again**, and the backend's status |
| The user may not do this               | nothing: `api()` and `requireRole` throw                       | the page without access, with 403                           |
| The connection fails                   | nothing: `fetchServerFn` throws a `ConnectionError`            | the page that says to check the connection                  |
| A component crashes                    | nothing                                                        | the error page, and status 500 when the server renders it   |
| The backend rejects a field            | show it [at the field](forms.md#show-what-the-backend-rejects) | the form, with the field to correct                         |
| A write fails otherwise                | show [`FormError`](forms.md#show-a-failed-write)               | the form, with what they typed                              |

Queries do not retry by themselves (`router.tsx`). The user gets the error at once, and stale data loads again when the window regains focus. Queries and mutations also run without a connection (`networkMode: "always"`): they fail at once instead of waiting unseen, and nothing is sent later without the user.

Data that does not come from `api()` needs its own `throw notFound()` in the server function.

An `ApiError` from `@workspace/core/errors/api-error` is the same on the server and in the browser: `status`, and `code` and `fields` when the backend names them. It never holds the backend's sentences, which can contain personal data and are in one language. Turn `status` and `code` into a message in the component. Any other error that the server throws arrives as an `ApiError` with status 500 and the `requestId` of its line in the log: `errorAdapter` in `packages/core/src/request/middleware.ts` leaves its text on the server. Rejected input is the exception, so that a form can show it. The adapter only sees an `Error`, so never throw a plain string or object in a loader; lint refuses it.

A `ConnectionError` is the `ApiError` of the browser, made in `packages/core/src/request/server-fn-fetch.ts`. Its status is 0 when the connection failed. An answer without our `X-Answered-By` header came from a proxy or a wifi sign-in page: it keeps its own status from 400 up and otherwise gets 502, and its text goes nowhere. Our own 413 for a [body that is too big](operations.md#limits-on-a-request-body) has no such header either, so it arrives the same way.

### Which level shows what

| Level                                                                                      | Mechanism                                                                  |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| Outside the router: a malformed URL, a broken configuration, a crash of middleware or root | the [static page](operations.md#the-static-error-page)                     |
| Root, layout, page                                                                         | `DefaultError` and `DefaultNotFound`, set once in `router.tsx`             |
| A secondary part of a page                                                                 | `useQuery` with `isError`, see [Load secondary data](#load-secondary-data) |
| A form                                                                                     | [`FormError`](forms.md#show-a-failed-write) next to it                     |
| A field                                                                                    | [`fieldErrors`](forms.md#show-what-the-backend-rejects)                    |

Do not give a route its own `errorComponent`: the default already protects every route by itself and keeps the healthy layouts around it.

`DefaultError` shows "no access" for 403, "could not reach the service" for 0 and "unavailable" for 429, 502, 503 and 504. For everything else it says that the problem is ours and, from status 500 up, shows the `requestId` as a reference. After a navigation or another try, `ErrorHeading` moves the focus to the heading. On a page load it does not.

**Try again** is a link to the same address, so it works without JavaScript; with it, it retries in place. A page that failed in its loader or was not found has one title, the failure's. A page that crashes while it renders on the server has sent its own title by then.

A failed loader shows the route's `errorComponent` but does not call its `onCatch`, because of our [patch](operations.md#router-patch).

The server writes each of these failures to its [log](operations.md#error-log).
