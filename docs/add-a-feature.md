# Add a feature

Pages for signed-in visitors live in `apps/dashboard`, public ones in `apps/web`. These guides build one example in the dashboard, `tasks`: a list, a dialog that creates a task and a page for one task. Replace the word with yours and leave out what you do not need. A path above a block is where the whole block goes. "Change" shows the lines to add, with `+`, between lines that are there. Pages of this kind run on [the website of the kit](https://tanstart-kit.vercel.app). [Standards](standards.md) lists what lint refuses, such as comments and `as`.

| File of `apps/dashboard/src`                                                   | What it does                              | Shown in                                                         |
| ------------------------------------------------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------- |
| `features/tasks/schemas.ts`, `server.ts`, `functions.ts`, `queries.ts`         | the data                                  | [the data](#write-the-data)                                      |
| `routes/_authed/tasks.index.tsx`                                               | the address of the list, with its filters | [Keep filters in the URL](data.md#keep-filters-in-the-url)       |
| `features/tasks/components/tasks-page.tsx`, `task-search.tsx`                  | the list                                  | [Tables](tables.md)                                              |
| `components/list-pages.tsx`, `lib/pages.ts`                                    | the pages of any list                     | [Share the pages of a list](tables.md#share-the-pages-of-a-list) |
| `lib/format-date.ts`                                                           | a date                                    | [Show a date](language-and-search.md#show-a-date)                |
| `features/tasks/components/new-task-dialog.tsx`                                | a form in a dialog                        | [In a dialog](forms.md#in-a-dialog)                              |
| `features/tasks/components/rename-task-form.tsx`                               | a form on a page                          | [Build a form](forms.md#build-a-form)                            |
| `routes/_authed/tasks.$taskId.tsx`, `features/tasks/components/task-page.tsx`  | the page of one task                      | [Add a detail page](#add-a-detail-page)                          |
| `features/tasks/components/newest-tasks.tsx`                                   | data that the page does not wait for      | [Load secondary data](data.md#load-secondary-data)               |
| `features/members`, `routes/_authed/members.tsx`, `components/role-badges.tsx` | a page for one role                       | [Require a role](auth.md#require-a-role)                         |

## Write the data

Every input and every answer of the backend has a schema. Create only what you use, or `pnpm knip` names it.

`apps/dashboard/src/features/tasks/schemas.ts`:

```ts
import { z } from "zod/mini"

export const tasksSortSchema = z.enum(["name", "-name", "created", "-created"])

export const tasksSearchSchema = z.object({
  q: z._default(
    z.catch(z.coerce.string<string>().check(z.trim(), z.maxLength(100)), ""),
    ""
  ),
  sort: z._default(z.catch(tasksSortSchema, "-created"), "-created"),
  page: z._default(z.catch(z.int().check(z.positive()), 1), 1),
})

export const tasksSearchDefaults = tasksSearchSchema.parse({})

export type TasksSearch = z.output<typeof tasksSearchSchema>

export const taskIdSchema = z.string().check(z.regex(/^[\w-]+$/))

export const taskSchema = z.object({
  id: taskIdSchema,
  name: z.string(),
  created_at: z.iso.datetime({ offset: true }),
})

export type Task = z.output<typeof taskSchema>

export const tasksSchema = z.object({
  items: z.array(taskSchema),
  total: z.int().check(z.nonnegative()),
})

export const newTaskSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(100)),
})

export type NewTask = z.output<typeof newTaskSchema>

export const renamedTaskSchema = z.extend(newTaskSchema, { id: taskIdSchema })

export type RenamedTask = z.output<typeof renamedTaskSchema>
```

`server.ts` reads and writes. It never reaches the browser. [Call the backend](auth.md#call-the-backend) says what `api` does, also when it fails.

`apps/dashboard/src/features/tasks/server.ts`:

```ts
import { api } from "@workspace/core/request/api"

import { PAGE_SIZE } from "@/lib/pages"
import { taskSchema, tasksSchema } from "./schemas"
import type { NewTask, RenamedTask, TasksSearch } from "./schemas"

type Session = { accessToken: string }

export function readTasks(session: Session, { q, sort, page }: TasksSearch) {
  const query = new URLSearchParams({
    q,
    sort,
    page: String(page),
    page_size: String(PAGE_SIZE),
  })
  return api(session, `/tasks?${query.toString()}`, tasksSchema)
}

export const readTask = (session: Session, id: string) =>
  api(session, `/tasks/${id}`, taskSchema)

export const writeTask = (session: Session, task: NewTask) =>
  api(session, "/tasks", taskSchema, { method: "POST", json: task })

export const writeTaskName = (session: Session, { id, name }: RenamedTask) =>
  api(session, `/tasks/${id}`, taskSchema, { method: "PATCH", json: { name } })
```

Each action is one server function, `GET` to read and `POST` to write, with [the right guard](auth.md#protect-data) and a validator when it takes input.

`apps/dashboard/src/features/tasks/functions.ts`:

```ts
import { notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import { requireSession } from "@workspace/auth/session"
import { z } from "zod/mini"

import {
  newTaskSchema,
  renamedTaskSchema,
  taskIdSchema,
  tasksSearchSchema,
} from "./schemas"
import { readTask, readTasks, writeTask, writeTaskName } from "./server"

export const getTasks = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(tasksSearchSchema)
  .handler(({ context, data }) => readTasks(context.session, data))

export const getTask = createServerFn({ method: "GET" })
  .middleware([requireSession])
  .validator(z.string())
  .handler(({ context, data }) => {
    const id = taskIdSchema.safeParse(data)
    if (!id.success) throw notFound()
    return readTask(context.session, id.data)
  })

export const createTask = createServerFn({ method: "POST" })
  .middleware([requireSession])
  .validator(newTaskSchema)
  .handler(({ context, data }) => writeTask(context.session, data))

export const renameTask = createServerFn({ method: "POST" })
  .middleware([requireSession])
  .validator(renamedTaskSchema)
  .handler(({ context, data }) => writeTaskName(context.session, data))
```

The id ends up in a path of the backend, where `..` would reach another address. So `getTask` checks it, not only the route, and answers a wrong one like a missing one. A 404 of the backend shows the same page by itself.

Loaders and components use the options in `queries.ts`. [Why](data.md#call-server-functions-through-queries), and [what a write does with the lists](data.md#write).

`apps/dashboard/src/features/tasks/queries.ts`:

```ts
import { mutationOptions, queryOptions } from "@tanstack/react-query"
import { isRedirect } from "@tanstack/react-router"

import { createTask, getTask, getTasks, renameTask } from "./functions"
import { tasksSearchDefaults } from "./schemas"
import type { NewTask, RenamedTask, TasksSearch } from "./schemas"

export const tasksQuery = (search: TasksSearch) =>
  queryOptions({
    queryKey: ["tasks", "list", search],
    queryFn: () => getTasks({ data: search }),
  })

export const newestTasksQuery = tasksQuery(tasksSearchDefaults)

export const taskQuery = (id: string) =>
  queryOptions({
    queryKey: ["tasks", "one", id],
    queryFn: () => getTask({ data: id }),
  })

export const createTaskMutation = mutationOptions({
  mutationFn: (task: NewTask) => createTask({ data: task }),
  onSettled: (_data, error, _task, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: ["tasks", "list"] }),
})

export const renameTaskMutation = mutationOptions({
  mutationFn: (task: RenamedTask) => renameTask({ data: task }),
  onSettled: (_data, error, _task, _onMutateResult, { client }) =>
    isRedirect(error)
      ? undefined
      : client.invalidateQueries({ queryKey: ["tasks"] }),
})
```

## Write the texts

[Every text is a message](language-and-search.md#write-text), in each language.

Add to `apps/dashboard/messages/en.json`:

```json
{
  "tasks_cancel": "Cancel",
  "tasks_clear": "Clear search",
  "tasks_create": "Create task",
  "tasks_create_failed": "Could not create the task. Try again.",
  "tasks_create_unanswered": "The service did not answer, so the task may already exist. Close this window and look for it in the list. Your text is kept.",
  "tasks_created": "Task created",
  "tasks_created_at": "Created",
  "tasks_created_on": "Created on {date}",
  "tasks_empty": "No tasks found",
  "tasks_load_failed": "Could not load the tasks.",
  "tasks_name": "Name",
  "tasks_name_taken": "Another task has this name. Use a different one.",
  "tasks_new": "New task",
  "tasks_newest": "Newest tasks",
  "tasks_no_match": "No task name contains “{q}”.",
  "tasks_none": "No tasks yet",
  "tasks_none_text": "Create a task to start the list.",
  "tasks_one": "Task",
  "tasks_page": [
    {
      "declarations": [
        "input page",
        "input count",
        "input total",
        "local n = total: plural"
      ],
      "selectors": ["n"],
      "match": {
        "n=one": "Page {page} of {count}, {total} task",
        "n=other": "Page {page} of {count}, {total} tasks"
      }
    }
  ],
  "tasks_rename": "Rename",
  "tasks_rename_failed": "Could not rename the task. Try again.",
  "tasks_renamed": "Task renamed",
  "tasks_search": "Search",
  "tasks_title": "Tasks"
}
```

Add to `apps/dashboard/messages/vi.json`:

```json
{
  "tasks_cancel": "Huỷ",
  "tasks_clear": "Xoá tìm kiếm",
  "tasks_create": "Tạo công việc",
  "tasks_create_failed": "Không tạo được công việc. Hãy thử lại.",
  "tasks_create_unanswered": "Dịch vụ không phản hồi nên có thể công việc đã được tạo. Hãy đóng cửa sổ này và tìm trong danh sách. Phần bạn nhập được giữ lại.",
  "tasks_created": "Đã tạo công việc",
  "tasks_created_at": "Ngày tạo",
  "tasks_created_on": "Tạo ngày {date}",
  "tasks_empty": "Không tìm thấy công việc nào",
  "tasks_load_failed": "Không tải được danh sách công việc.",
  "tasks_name": "Tên",
  "tasks_name_taken": "Đã có công việc khác dùng tên này. Hãy dùng tên khác.",
  "tasks_new": "Công việc mới",
  "tasks_newest": "Công việc mới nhất",
  "tasks_no_match": "Không có công việc nào có tên chứa “{q}”.",
  "tasks_none": "Chưa có công việc nào",
  "tasks_none_text": "Tạo một công việc để bắt đầu danh sách.",
  "tasks_one": "Công việc",
  "tasks_page": "Trang {page} / {count}, {total} công việc",
  "tasks_rename": "Đổi tên",
  "tasks_rename_failed": "Không đổi được tên công việc. Hãy thử lại.",
  "tasks_renamed": "Đã đổi tên công việc",
  "tasks_search": "Tìm kiếm",
  "tasks_title": "Công việc"
}
```

## Write the page

1. [The route and its filters](data.md#keep-filters-in-the-url), then [the table](tables.md) and [the dialog](forms.md#in-a-dialog). Under `routes/_authed/` guests sign in first. A page that [combines two features](project-structure.md#the-app) stands in its route.
2. The entry in the menu. It also gives the page its name in the breadcrumb:

Change `apps/dashboard/src/lib/menu.ts`:

```diff
+import { IconChecklist } from "@tabler/icons-react"
 import { linkOptions } from "@tanstack/react-router"
@@
+  {
+    link: linkOptions({
+      to: "/tasks",
+      activeOptions: { includeSearch: false },
+    }),
+    title: m.tasks_title,
+    Icon: IconChecklist,
+  },
 ]

 export const menuFor = (roles: string[]) =>
```

A page under another page of the menu, such as `/tasks/costs`: give the parent `activeOptions: { exact: true, includeSearch: false }`, or both entries are marked, and put the entry of the child after it, because the breadcrumb takes the last entry that fits. An `exact` entry is not marked on its detail pages, such as `/tasks/7`. To keep that, give the other page an address beside it, such as `/task-costs`.

Routes under `_authed` send `private, no-store`, so that no cache serves the page to someone else. A route outside it that shows data of the visitor needs the line itself: `headers: () => ({ "Cache-Control": "private, no-store" }),`.

Give a cookie that belongs to one person a name that starts with `personal-`. That is the rule: sign-in and sign-out clear every such cookie, so that the next person does not see it. Write it as `packages/core/src/theme/theme.server.ts` writes the theme: with `path: "/"`, without a `domain`, and without `__Host-` or `__Secure-` in its name. Otherwise the browser keeps it.

## Add a detail page

Name the two routes `tasks.index.tsx` and `tasks.$taskId.tsx`. With `tasks.tsx` beside `tasks.$taskId.tsx`, the list becomes the frame of the detail page, and `/tasks/7` shows the list.

`apps/dashboard/src/routes/_authed/tasks.$taskId.tsx`:

```tsx
import { createFileRoute } from "@tanstack/react-router"

import { TaskPage } from "@/features/tasks/components/task-page"
import { newestTasksQuery, taskQuery } from "@/features/tasks/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/tasks/$taskId")({
  loader: async ({ context, params }) => {
    context.queryClient.query(newestTasksQuery).catch(() => {})
    await context.queryClient.query(taskQuery(params.taskId))
  },
  head: () => ({ meta: [{ title: m.tasks_one() }] }),
  component: Task,
})

function Task() {
  const { taskId } = Route.useParams()

  return <TaskPage key={taskId} id={taskId} />
}
```

The `key` makes a new page of each task. Without it, a link from one task to the next keeps the text of the form and does not move the focus to the heading.

`apps/dashboard/src/features/tasks/components/task-page.tsx`:

```tsx
import { useSuspenseQuery } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/custom/page"

import { formatDate } from "@/lib/format-date"
import { m } from "@/paraglide/messages"
import { taskQuery } from "../queries"
import { NewestTasks } from "./newest-tasks"
import { RenameTaskForm } from "./rename-task-form"

export function TaskPage({ id }: { id: string }) {
  const { data: task } = useSuspenseQuery(taskQuery(id))

  return (
    <Page>
      <PageHeading
        title={task.name}
        lead={m.tasks_created_on({ date: formatDate(task.created_at) })}
      />
      <RenameTaskForm task={task} />
      <NewestTasks />
    </Page>
  )
}
```

## Check it

1. Build once, which writes the route trees: `pnpm --filter dashboard build`, then `pnpm --filter dashboard exec vp build --config e2e/vite.config.ts`. A route of another app needs the build of that app, such as `pnpm --filter web build`.
2. Write [the tests](testing.md#test-a-feature), and add the page to [the four specs that measure every page](testing.md#test-a-feature).
3. `pnpm check && pnpm knip && pnpm test`
4. The e2e files that open the new page or call the new function: `pnpm --filter web exec playwright test <file>`.
5. Open the page by its URL and by a link, then try one wrong input. The `verify-web` skill has the steps. Add a row to its feature map.
