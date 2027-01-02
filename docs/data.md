# Data

Loaders run in the browser too, not only on the server. Anything secret goes in `server.ts`, behind a server function.

## Call server functions through queries

Components use the options in `queries.ts` with `useQuery`, `useSuspenseQuery` or `useMutation`. The router then follows a `redirect()` that the server function throws, such as the one to `/login` when the session has ended. Called directly from a component, the same redirect is lost and the user sees nothing.

## Load a page

Await what the page cannot do without in the loader, with `context.queryClient.query(options)`, and read it with `useSuspenseQuery(options)`, as [the page of one task](add-a-feature.md#add-a-detail-page) does. The browser gets it with the HTML and does not ask again.

While a loader runs, the dashboard keeps the page and shows a progress bar at the top. A `pendingComponent` replaces the page after one second. Do not give one to a route with `loaderDeps`: it also appears on a slow sort or search, and the search text, the focus and an open dialog are lost.

## Load secondary data

Start the query in the loader without awaiting it, as [the page of one task](add-a-feature.md#add-a-detail-page) does with its newest tasks: `context.queryClient.query(options).catch(() => {})`. Read it with `useQuery`:

`apps/dashboard/src/features/tasks/components/newest-tasks.tsx`:

```tsx
import { useQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { useRef } from "react"

import { m } from "@/paraglide/messages"
import { newestTasksQuery } from "../queries"

export function NewestTasks() {
  const { data, errorUpdateCount, isFetching, refetch } =
    useQuery(newestTasksQuery)
  const hydrated = useHydrated()
  const title = useRef<HTMLHeadingElement>(null)

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) title.current?.focus()
  }

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>
          <h2 ref={title} tabIndex={-1} className="outline-none">
            {m.tasks_newest()}
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data?.items.length === 0 && (
          <p className="text-muted-foreground">{m.tasks_none()}</p>
        )}
        {data && data.items.length > 0 && (
          <ul className="grid gap-2">
            {data.items.slice(0, 5).map(({ id, name }) => (
              <li key={id} className="wrap-anywhere">
                <Link
                  to="/tasks/$taskId"
                  params={{ taskId: id }}
                  className="underline underline-offset-4"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!data && errorUpdateCount === 0 && (
          <Skeleton className="h-38 w-full" />
        )}
        {!data && errorUpdateCount > 0 && (
          <div className="grid justify-items-start gap-4">
            <FailureAlert key={errorUpdateCount}>
              {m.tasks_load_failed()}
            </FailureAlert>
            <Button
              variant="outline"
              disabled={!hydrated || isFetching}
              focusableWhenDisabled={isFetching}
              onClick={() => {
                void retry()
              }}
            >
              {isFetching && (
                <Spinner aria-hidden="true" data-icon="inline-start" />
              )}
              {m.error_retry()}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
```

- The page appears without waiting, the result streams into the same response, and a failure stays in that part of the page. With `useSuspenseQuery` here, one failure replaces the whole page with the error screen.
- `errorUpdateCount` keeps the failure and its button in place during another try. With `isError` both vanish, and the focus with them.
- After a try that worked the button is gone, so the focus goes to the heading.

One exception: when the backend of the secondary data is the first to hear that a session is over, await the query and rethrow only a redirect. A stream that has started can no longer send the visitor to the sign-in or remove the cookie. The page then waits for that data.

```ts
try {
  await context.queryClient.query(newestTasksQuery)
} catch (error) {
  if (isRedirect(error)) throw error
}
```

## Keep filters in the URL

`apps/dashboard/src/routes/_authed/tasks.index.tsx`:

```tsx
import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router"

import { TasksPage } from "@/features/tasks/components/tasks-page"
import { tasksQuery } from "@/features/tasks/queries"
import {
  tasksSearchDefaults,
  tasksSearchSchema,
} from "@/features/tasks/schemas"
import { lastPage } from "@/lib/pages"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/tasks/")({
  validateSearch: tasksSearchSchema,
  search: { middlewares: [stripSearchParams(tasksSearchDefaults)] },
  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
  loader: async ({ context, deps }) => {
    const { total } = await context.queryClient.query(tasksQuery(deps))
    const last = lastPage(total)
    if (deps.page > last) {
      throw redirect({ to: "/tasks", search: { ...deps, page: last } })
    }
  },
  head: () => ({ meta: [{ title: m.tasks_title() }] }),
  component: Tasks,
})

function Tasks() {
  return <TasksPage search={Route.useLoaderDeps()} />
}
```

- In [the schema](add-a-feature.md#write-the-data), wrap each field as `z._default(z.catch(schema, value), value)`, so a hand-edited URL falls back instead of failing.
- A text field needs `z.coerce.string<string>()`, because the router reads `?q=35` as a number.
- Take the defaults from the schema with `parse({})`. Do not list them a second time.
- `stripSearchParams` keeps defaults out of the URL. Without it, every visit to `/tasks` redirects to `/tasks?q=&sort=-created&page=1`.
- `loaderDeps` picks the fields the query uses. The same values go into the query key.
- A `page` past the end leads to the last page. Only the answer says which one that is, so the loader redirects.

## Write

Return the `invalidateQueries` promise from the mutation's `onSettled`, except when the error is a redirect. A write without an answer may have been saved, so the list must be read again after a failure too. The mutation then stays pending until the new data has arrived, so the button does not become active over old data. The two mutations in [`queries.ts`](add-a-feature.md#write-the-data) do this.

An edit overwrites what somebody else saved since the page was read, and nobody notices. Where that matters, send the version that was read, such as the `updated_at` of the backend, and let the backend answer an older one with 409 and a `code` of its own. Give [`FormError`](forms.md#show-a-failed-write) a `fallback` for that code: somebody changed this meanwhile, load the page again.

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

| Level                                                                                      | Mechanism                                                                           |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Outside the router: a malformed URL, a broken configuration, a crash of middleware or root | the [static page](operations.md#the-static-error-page)                              |
| Root, layout, page                                                                         | `DefaultError` and `DefaultNotFound`, set once in `router.tsx`                      |
| A secondary part of a page                                                                 | `useQuery` with `errorUpdateCount`, see [Load secondary data](#load-secondary-data) |
| A form                                                                                     | [`FormError`](forms.md#show-a-failed-write) next to it                              |
| A field                                                                                    | [`fieldErrors`](forms.md#show-what-the-backend-rejects)                             |

Do not give a route its own `errorComponent`: the default already protects every route by itself and keeps the healthy layouts around it.

`DefaultError` shows "no access" for 403, "could not reach the service" for 0 and "unavailable" for 429, 502, 503 and 504, and for a script that is gone because a new version was deployed. For everything else it says that the problem is ours and, from status 500 up, shows the `requestId` as a reference. After a navigation or another try, `ErrorHeading` moves the focus to the heading. On a page load it does not.

**Try again** is a link to the same address, so it works without JavaScript; with it, it retries in place. Only when a script is gone does it load the page again, which brings the new version. Code that you load with your own `import()` needs the same after a second failure: `isFileMissing` from `@workspace/core/errors/missing-file` tells it. Reload only when the person is still where the failure shows, or what they typed meanwhile is lost. A page that failed in its loader or was not found has one title, the failure's. A page that crashes while it renders on the server has sent its own title by then.

A failed loader shows the route's `errorComponent` but does not call its `onCatch`, because of our [patch](operations.md#router-patch).

The server writes each of these failures to its [log](operations.md#error-log).
