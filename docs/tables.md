# Tables

A list that the backend searches, sorts and pages. The URL holds the state, and [the route](data.md#keep-filters-in-the-url) loads the rows for it. TanStack Table 9 turns both into headers and rows:

```bash
pnpm --filter dashboard add @tanstack/react-table@9.3.8
```

A short list that is always shown whole needs none of this: use the stock `Table` alone, as [the members](auth.md#require-a-role) do.

## Build a table

The search schema holds `q`, `sort` and `page`. `sort` is an enum of the columns the backend can sort by, with `-` for descending. The page reads the rows with a query that has these values in its key.

`apps/dashboard/src/features/tasks/components/tasks-page.tsx`:

```tsx
import {
  IconArrowDown,
  IconArrowUp,
  IconChecklist,
  IconSearch,
  IconSelector,
} from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useRouterState } from "@tanstack/react-router"
import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { PageHeading } from "@workspace/core/components/page-heading"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Page } from "@workspace/ui/custom/page"
import { cn } from "@workspace/ui/lib/utils"

import { ListPages } from "@/components/list-pages"
import { PAGE_SIZE, lastPage } from "@/lib/pages"
import { formatDate } from "@/lib/format-date"
import { m } from "@/paraglide/messages"
import { tasksQuery } from "../queries"
import { tasksSortSchema } from "../schemas"
import type { Task, TasksSearch } from "../schemas"
import { NewTaskDialog } from "./new-task-dialog"
import { ClearSearch, TaskSearch } from "./task-search"

const features = tableFeatures({ rowPaginationFeature, rowSortingFeature })
const column = createColumnHelper<typeof features, Task>()
const columns = column.columns([
  column.accessor("name", {
    header: () => m.tasks_name(),
    cell: ({ getValue, row }) => (
      <Link
        to="/tasks/$taskId"
        params={{ taskId: row.original.id }}
        className="underline underline-offset-4"
      >
        {getValue()}
      </Link>
    ),
  }),
  column.accessor("created_at", {
    id: "created",
    header: () => m.tasks_created_at(),
    cell: ({ getValue }) => formatDate(getValue()),
  }),
])

export function TasksPage({ search }: { search: TasksSearch }) {
  const { data } = useSuspenseQuery(tasksQuery(search))
  const isLoading = useRouterState({ select: (state) => state.isLoading })
  const count = lastPage(data.total)
  const desc = search.sort.startsWith("-")
  const table = useTable({
    features,
    columns,
    data: data.items,
    rowCount: data.total,
    getRowId: (row) => row.id,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    sortDescFirst: false,
    state: {
      pagination: { pageIndex: search.page - 1, pageSize: PAGE_SIZE },
      sorting: [{ id: search.sort.replace("-", ""), desc }],
    },
  })

  return (
    <Page>
      <PageHeading title={m.tasks_title()}>
        <NewTaskDialog />
      </PageHeading>
      <TaskSearch search={search} />
      <div className="overflow-hidden rounded-lg border">
        {data.total === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon" aria-hidden="true">
                {search.q ? <IconSearch /> : <IconChecklist />}
              </EmptyMedia>
              <EmptyTitle>
                {search.q ? m.tasks_empty() : m.tasks_none()}
              </EmptyTitle>
              <EmptyDescription>
                {search.q
                  ? m.tasks_no_match({ q: search.q })
                  : m.tasks_none_text()}
              </EmptyDescription>
            </EmptyHeader>
            {search.q && (
              <EmptyContent>
                <ClearSearch
                  search={search}
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  {m.tasks_clear()}
                </ClearSearch>
              </EmptyContent>
            )}
          </Empty>
        )}
        {data.total > 0 && (
          <Table
            className="sm:table-fixed"
            aria-label={m.tasks_title()}
            aria-busy={isLoading}
          >
            <TableHeader>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted()
                    const next = header.column.getNextSortingOrder()
                    return (
                      <TableHead
                        key={header.id}
                        aria-sort={
                          sorted
                            ? sorted === "asc"
                              ? "ascending"
                              : "descending"
                            : undefined
                        }
                      >
                        <Link
                          className={cn(
                            buttonVariants({ variant: "ghost" }),
                            "-ml-2 h-auto min-h-8 max-w-full shrink px-2 text-left whitespace-normal"
                          )}
                          to="/tasks"
                          activeOptions={{ exact: true }}
                          search={{
                            ...search,
                            sort: tasksSortSchema.parse(
                              `${next === "desc" ? "-" : ""}${header.column.id}`
                            ),
                            page: 1,
                          }}
                        >
                          <table.FlexRender header={header} />
                          {!sorted && (
                            <IconSelector
                              aria-hidden="true"
                              data-icon="inline-end"
                            />
                          )}
                          {sorted === "asc" && (
                            <IconArrowUp
                              aria-hidden="true"
                              data-icon="inline-end"
                            />
                          )}
                          {sorted === "desc" && (
                            <IconArrowDown
                              aria-hidden="true"
                              data-icon="inline-end"
                            />
                          )}
                        </Link>
                      </TableHead>
                    )
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={
                        cell.column.id === "created"
                          ? undefined
                          : "wrap-anywhere whitespace-normal"
                      }
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <ListPages
        text={m.tasks_page({
          page: search.page,
          count,
          total: data.total,
        })}
        page={search.page}
        count={count}
      />
    </Page>
  )
}
```

- List only the features you use in `tableFeatures`. Each one adds code to the page.
- `manualPagination` and `manualSorting` say that the backend did the work. Without them, Table sorts and cuts the ten rows it has.
- Make the headers and the page controls `Link`s, not buttons. They then work before the page is interactive, and a link can be opened in a new tab.
- Set `aria-sort` on the sorted header, and show the direction with an icon as well.
- A phone has room for three short columns, because the header links wrap. Give a fourth one the class `hidden sm:table-cell`, on its `TableHead` and its `TableCell`s.
- Keep `ListPages` under the table also when nothing was found: its text tells a screen reader how many rows there are.
- A new search or sort goes back to page 1.

## Add a search box

`apps/dashboard/src/features/tasks/components/task-search.tsx`:

```tsx
import { IconSearch, IconX } from "@tabler/icons-react"
import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchForm } from "@workspace/ui/custom/form"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import type { ComponentProps } from "react"

import { m } from "@/paraglide/messages"
import { tasksSearchSchema } from "../schemas"
import type { TasksSearch } from "../schemas"

const FIELD = "tasks-search"

export function ClearSearch({
  search,
  ...props
}: Pick<ComponentProps<"a">, "className" | "children" | "aria-label"> & {
  search: TasksSearch
}) {
  return (
    <Link
      {...props}
      to="/tasks"
      search={{ ...search, q: "", page: 1 }}
      activeOptions={{ exact: true }}
      onClick={() => {
        document.getElementById(FIELD)?.focus()
      }}
    />
  )
}

export function TaskSearch({ search }: { search: TasksSearch }) {
  const navigate = useNavigate()
  const visit = useLocation({ select: ({ href }) => href })
  const q = useLocation({
    select: (location) => tasksSearchSchema.parse(location.search).q,
  })
  const [draft, setDraft] = useState({ visit, text: q })
  if (draft.visit !== visit) setDraft({ visit, text: q })

  return (
    <SearchForm
      onSubmit={(event) => {
        event.preventDefault()
        void navigate({
          to: "/tasks",
          search: { ...search, q: draft.text, page: 1 },
        })
      }}
    >
      <Input type="hidden" name="sort" value={search.sort} />
      <InputGroup className="max-w-sm">
        <InputGroupInput
          type="search"
          id={FIELD}
          name="q"
          maxLength={100}
          ref={(input) => {
            if (input && input.value !== draft.text) {
              setDraft({ visit, text: input.value })
            }
          }}
          value={draft.text}
          onChange={(event) => {
            setDraft({ visit, text: event.target.value })
          }}
          aria-label={m.tasks_search()}
          placeholder={m.tasks_search()}
        />
        <InputGroupAddon align="inline-end">
          {search.q && (
            <ClearSearch
              search={search}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-xs" })
              )}
              aria-label={m.tasks_clear()}
            >
              <IconX aria-hidden="true" />
            </ClearSearch>
          )}
          <InputGroupButton
            type="submit"
            size="icon-xs"
            aria-label={m.tasks_search()}
          >
            <IconSearch aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </SearchForm>
  )
}
```

- The box holds its own text and takes the text of the URL again when the URL changes. With only a `defaultValue`, it shows the old search after Back.
- The `ref` keeps what was typed before the page was ready.
- The form also works before that: the browser sends `q` and the hidden `sort` itself.

## Filter by a fixed choice

A row of links below the search, one for each status. Links work before the page is ready, and Back returns. Keep the row on a line of its own: beside the search it moves while the page loads, and `layout-shift.spec.ts` fails.

Change `apps/dashboard/src/features/tasks/schemas.ts`:

```diff
+export const taskStatusSchema = z.enum(["", "open", "done"])
+
 export const tasksSearchSchema = z.object({
@@
+  status: z._default(z.catch(taskStatusSchema, ""), ""),
   sort: z._default(z.catch(tasksSortSchema, "-created"), "-created"),
```

Change `apps/dashboard/src/features/tasks/server.ts`:

```diff
-export function readTasks(session: Session, { q, sort, page }: TasksSearch) {
+export function readTasks(
+  session: Session,
+  { q, status, sort, page }: TasksSearch
+) {
   const query = new URLSearchParams({
     q,
+    status,
```

Change `apps/dashboard/src/routes/_authed/tasks.index.tsx`:

```diff
-  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
+  loaderDeps: ({ search: { q, status, sort, page } }) => ({
+    q,
+    status,
+    sort,
+    page,
+  }),
```

`apps/dashboard/src/features/tasks/components/status-filter.tsx`:

```tsx
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { m } from "@/paraglide/messages"
import { taskStatusSchema } from "../schemas"
import type { TasksSearch } from "../schemas"

const texts = { "": m.tasks_all, open: m.tasks_open, done: m.tasks_done }

export function StatusFilter({ search }: { search: TasksSearch }) {
  return (
    <nav aria-label={m.tasks_status()} className="flex flex-wrap gap-1">
      {taskStatusSchema.options.map((status) => (
        <Link
          key={status}
          to="/tasks"
          search={{ ...search, status, page: 1 }}
          activeOptions={{ exact: true }}
          aria-current={search.status === status ? "true" : undefined}
          className={cn(
            buttonVariants({
              variant: search.status === status ? "secondary" : "ghost",
            })
          )}
        >
          {texts[status]()}
        </Link>
      ))}
    </nav>
  )
}
```

The hidden input keeps the status when somebody searches before the page is ready.

Change `apps/dashboard/src/features/tasks/components/task-search.tsx`:

```diff
       <Input type="hidden" name="sort" value={search.sort} />
+      <Input type="hidden" name="status" value={search.status} />
```

An empty list now has three reasons, and its button takes both filters away.

Change `apps/dashboard/src/features/tasks/components/tasks-page.tsx`:

```diff
 import { NewTaskDialog } from "./new-task-dialog"
+import { StatusFilter } from "./status-filter"
@@
   const count = lastPage(data.total)
+  const isFiltered = Boolean(search.q || search.status)
@@
       <TaskSearch search={search} />
+      <StatusFilter search={search} />
@@
-                {search.q ? <IconSearch /> : <IconChecklist />}
+                {isFiltered ? <IconSearch /> : <IconChecklist />}
@@
-                {search.q ? m.tasks_empty() : m.tasks_none()}
+                {isFiltered ? m.tasks_empty() : m.tasks_none()}
@@
-                {search.q
-                  ? m.tasks_no_match({ q: search.q })
-                  : m.tasks_none_text()}
+                {search.status
+                  ? m.tasks_no_fit()
+                  : search.q
+                    ? m.tasks_no_match({ q: search.q })
+                    : m.tasks_none_text()}
@@
-            {search.q && (
+            {isFiltered && (
@@
-                  search={search}
+                  search={{ ...search, status: "" }}
                   className={cn(buttonVariants({ variant: "outline" }))}
                 >
-                  {m.tasks_clear()}
+                  {m.tasks_show_all()}
```

Add to `apps/dashboard/messages/en.json`:

```json
{
  "tasks_all": "All",
  "tasks_done": "Done",
  "tasks_no_fit": "No task fits these filters.",
  "tasks_open": "Open",
  "tasks_show_all": "Show all",
  "tasks_status": "Status"
}
```

Add to `apps/dashboard/messages/vi.json`:

```json
{
  "tasks_all": "Tất cả",
  "tasks_done": "Đã xong",
  "tasks_no_fit": "Không có công việc nào khớp với các bộ lọc này.",
  "tasks_open": "Đang làm",
  "tasks_show_all": "Hiện tất cả",
  "tasks_status": "Trạng thái"
}
```

An empty `status` means every status, for the backend too.

## Share the pages of a list

Every list uses these two. The links appear when there is more than one page.

`apps/dashboard/src/lib/pages.ts`:

```ts
export const PAGE_SIZE = 10

export const lastPage = (total: number) =>
  Math.max(Math.ceil(total / PAGE_SIZE), 1)
```

`apps/dashboard/src/lib/__tests__/pages.test.ts`:

```ts
import { expect, test } from "vite-plus/test"

import { lastPage } from "../pages"

test.each([
  [0, 1],
  [10, 1],
  [11, 2],
])("%i rows end on page %i", (total, page) => {
  expect(lastPage(total)).toBe(page)
})
```

`apps/dashboard/src/components/list-pages.tsx`:

```tsx
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@workspace/ui/components/pagination"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"

function PageLink({
  page,
  isOff,
  children,
}: {
  page: number
  isOff: boolean
  children: ReactNode
}) {
  return (
    <PaginationItem>
      <Link
        to="."
        activeOptions={{ exact: true }}
        search={(current) => ({ ...current, page })}
        disabled={isOff}
        tabIndex={isOff ? -1 : undefined}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          isOff && "pointer-events-none opacity-50"
        )}
      >
        {children}
      </Link>
    </PaginationItem>
  )
}

export function ListPages({
  text,
  page,
  count,
}: {
  text: string
  page: number
  count: number
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <output className="text-sm text-muted-foreground tabular-nums">
        {text}
      </output>
      {count > 1 && (
        <Pagination aria-label={m.pages_label()} className="mx-0 w-auto">
          <PaginationContent className="flex-wrap">
            <PageLink page={page - 1} isOff={page <= 1}>
              <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
              {m.pages_previous()}
            </PageLink>
            <PageLink page={page + 1} isOff={page >= count}>
              {m.pages_next()}
              <IconChevronRight aria-hidden="true" data-icon="inline-end" />
            </PageLink>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  )
}
```

Add to `apps/dashboard/messages/en.json`:

```json
{
  "pages_label": "Pages",
  "pages_next": "Next",
  "pages_previous": "Previous"
}
```

Add to `apps/dashboard/messages/vi.json`:

```json
{
  "pages_label": "Các trang",
  "pages_next": "Sau",
  "pages_previous": "Trước"
}
```

## Advice for another version

Much of the advice online is for Table 8, which has other names (`useReactTable`, `getCoreRowModel`). Load `pnpm exec intent load @tanstack/react-table#getting-started` for this version.
