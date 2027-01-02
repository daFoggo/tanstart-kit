# Testing

Write the failing test first for new logic and for every bug. Copy, configuration and styling need none.

## What to test where

| What                                         | Where                                | Run             |
| -------------------------------------------- | ------------------------------------ | --------------- |
| Schemas, parsing, calculations               | `__tests__/<file>.test.ts` beside it | `pnpm test`     |
| Session and provider logic                   | `__tests__/` in `packages/auth/src/` | `pnpm test`     |
| Pages, redirects, cookies, two users at once | `apps/web/e2e/`                      | `pnpm test:e2e` |
| The dashboard, through web's address         | `apps/web/e2e/dashboard.spec.ts`     | `pnpm test:e2e` |
| Lint rules, links in these guides            | `tooling/__tests__/`                 | `pnpm test`     |

E2E tests run against the production server on port 4173 and start their own fake backend on 4174 and the dashboard on 4183. Pass a name to run one file: `pnpm --filter web exec playwright test auth`. To run in two worktrees at once, give one of them other ports: `E2E_PORT=5173`; every other port follows from it, in `e2e/helpers/ports.ts`.

The e2e servers run a build of the dashboard that has pages for the tests, made with `apps/dashboard/e2e/vite.config.ts`: `/dashboard/probe`, `probe-form`, `probe-static` and `probe-admin`, in `apps/dashboard/e2e/pages/`, with their menu entries. A test of the base opens one of these, or a page that every app built on it keeps. The normal build has none of them, which `e2e/probe.spec.ts` checks. After you change a route of the dashboard, build once with that config: it rewrites `apps/dashboard/e2e/routeTree.gen.ts`, which is tracked because the types of the test pages come from it.

Open a page of the dashboard with `openAs(page, name, path)`: it waits until the page answers clicks. A test that needs a retry fails CI.

`setLargeText(page)` sets the text size of the browser to 32 px, as a person does in its settings. A size in CSS does not do the same: it leaves the widths of `md:` and the like as they are.

Wait for something visible, never for a fixed time. A page is ready for input when its submit button is enabled.

Three more servers only fail. Port 4176 runs a second build, made with `e2e/broken/vite.config.ts`, in which the cookie `fail=<place>` makes that place throw; `e2e/broken/fail-at.ts` lists the places. Its log is `apps/web/.output/broken/error.log`. The app itself has no such switch. Port 4177 runs the normal build without a valid `SESSION_SECRET`, and 4186 a dashboard like the first.

The tests run in Chromium. Two files run in WebKit: `e2e/leave-early.spec.ts` for [a page left while it starts](operations.md#router-patch), a fault that only WebKit has, and `e2e/submit-once.spec.ts` for [a key held down](forms.md#build-a-form), which runs in both browsers.

Ports 4178 and 4188 run web and the dashboard with `APP_URL` alone, as a project without sign-in does.

Playwright stops when one of these ports is taken, so that it never tests an old build. End the other process first.

## Before you push

A run of CI is slow, so it comes last. Commit, then try the commit as CI does:

```sh
pnpm rehearse            # what the job `checks` runs, and the e2e files you changed, three times each
pnpm rehearse layout     # also every e2e file with such a name: name those that open what you changed
```

`tooling/rehearse.ts` runs the last commit, without what is not in it, in the Playwright image, with the Node of `.nvmrc` and without your `.env.local`; it needs Docker. The images, the whole browser suite and the files that need Keycloak or Redis stay for CI.

`tooling/check-push.ts` refuses a push:

- of code that was not rehearsed as it is pushed; guides and records may still change. When Docker cannot run: `REHEARSE_SKIP="<why>"`, 20 characters or more;
- after a red run, until a new commit has the line `CI-Cause: <what was wrong, and how you saw it here>`.

A test that fails only sometimes has a cause: find it, do not run CI again in the hope that it passes. Often it measured once while the page still moved. Wait for the end of the movement, or ask again until it holds:

```ts
await expect.poll(async () => (await menu.boundingBox())?.width).toBe(288) // not: expect((await menu.boundingBox())?.width).toBe(288) on a menu that still grows
```

`tooling/ci-scope.ts` leaves out what CI need not test: nothing runs again after a merge whose files a green pull request already had, and a change of Markdown files alone, on a commit that was green, skips the images and the browsers. The images are built only when the Dockerfile, the lockfile or another file that shapes them changes. Here the browser tests run with two workers; Chromium runs with `--font-render-hinting=none`, so that text is measured without the rounding of Linux.

Several branches that belong together: join them here, run their tests, then open one pull request. An agent that builds one part of a change runs the tests of that part and does not push.

## The fake backend

`pnpm --filter web dev:api` starts a fake backend. Any email signs in with the password `password`, and these behave differently:

| Email                     | Behavior                                                                      |
| ------------------------- | ----------------------------------------------------------------------------- |
| `short@example.test`      | the access token is about to expire, so each request refreshes it             |
| `revoked@example.test`    | the same, and the backend refuses the refresh                                 |
| `growing@example.test`    | the same as `short@`, and each refresh returns a token 3000 characters longer |
| `blocked@example.test`    | the backend refuses the access token                                          |
| `forbidden@example.test`  | the backend answers 403                                                       |
| `down@example.test`       | the backend answers 500                                                       |
| `gone@example.test`       | the backend answers 404                                                       |
| `no-refresh@example.test` | the access token has expired and the refresh answers 503                      |
| `busy…@example.test`      | the backend answers 503 once for each account, then works                     |
| `admin@example.test`      | has the role `admin`                                                          |

The test pages ask it for `/probe`, which answers as the table says, and for `/probe/items`. A new item is kept for the account that made it. A name that exists gets 409 with a `code`, and a name with a `/` gets a 422. The names `signed out`, `forbidden`, `broken` and `unavailable` get 401, 403, 500 and 503.

A new feature [adds its endpoints](#give-the-fake-backend-its-data).

## Test a feature

The tests of [the example](add-a-feature.md). First what can break without a browser:

`apps/dashboard/src/features/tasks/__tests__/schemas.test.ts`:

```ts
import { expect, test } from "vite-plus/test"

import { taskIdSchema, tasksSearchSchema } from "../schemas"

test.each([
  [{}, { q: "", sort: "-created", page: 1 }],
  [
    { q: 35, sort: "name", page: 2 },
    { q: "35", sort: "name", page: 2 },
  ],
  [
    { q: ["a"], sort: "hack", page: -1 },
    { q: "a", sort: "-created", page: 1 },
  ],
])("the address %j lists %j", (search, expected) => {
  expect(tasksSearchSchema.parse(search)).toMatchObject(expected)
})

test.each(["..", "7/../8", "a%2Fb", ""])("%j is not an id", (id) => {
  expect(taskIdSchema.safeParse(id).success).toBe(false)
})
```

Then the pages, as a visitor uses them: the address, a refused write, a failed write, a session that ends, a missing task, a part that fails, a person without the role.

`apps/web/e2e/tasks.spec.ts`:

```ts
import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { openAs, signIn } from "./helpers/sign-in"

const tasks = "/dashboard/tasks"
const unanswered =
  "The service did not answer, so the task may already exist. Close this window and look for it in the list. Your text is kept."

const rows = (page: Page) => page.locator("tbody tr")
const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const field = (page: Page) => page.getByRole("textbox", { name: "Name" })

const openDialog = (page: Page) =>
  page.getByRole("button", { name: "New task" }).click()

async function create(page: Page, name: string) {
  await field(page).fill(name)
  await page.getByRole("button", { name: "Create task" }).click()
}

async function rename(page: Page, name: string) {
  await field(page).fill(name)
  await page.getByRole("button", { name: "Rename", exact: true }).click()
}

test("a guest signs in and returns to the same rows", async ({ page }) => {
  const address = `${tasks}?sort=name&page=2`
  await page.goto(address)
  await signIn(page, "an")
  await expect(page).toHaveURL(address)
  await expect(rows(page).first()).toContainText("Task 11")
})

test("search, sort and page are in the URL, and Back returns", async ({
  page,
}) => {
  await openAs(page, "an", tasks)
  const problems = recordProblems(page)
  const name = page.getByRole("columnheader", { name: "Name" })
  await name.getByRole("link").click()
  await expect(page).toHaveURL(`${tasks}?sort=name`)
  await expect(name).toHaveAttribute("aria-sort", "ascending")
  await page.getByRole("link", { name: "Next" }).click()
  await expect(page).toHaveURL(`${tasks}?sort=name&page=2`)
  await expect(page.getByText("Page 2 of 3, 25 tasks")).toBeVisible()

  const box = page.getByRole("searchbox")
  await box.fill("task 2")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(6)
  await expect(box).toBeFocused()
  await page.goBack()
  await expect(page).toHaveURL(`${tasks}?sort=name&page=2`)
  await expect(box).toHaveValue("")
  expect(problems).toEqual([])
})

test("a wrong address leads to rows that exist", async ({ page }) => {
  await openAs(page, "an", tasks)
  await page.goto(`${tasks}?sort=hack&page=-1`)
  await expect(page).toHaveURL(tasks)
  await page.goto(`${tasks}?page=99`)
  await expect(page).toHaveURL(`${tasks}?page=3`)
  await page.goto(`${tasks}?q=zzz&sort=name`)
  await expect(page.getByText("No task name contains “zzz”.")).toBeVisible()
  await page.getByRole("link", { name: "Clear search" }).first().click()
  await expect(page).toHaveURL(`${tasks}?sort=name`)
})

test("a status stays while searching, and one click shows all again", async ({
  page,
}) => {
  await openAs(page, "an", tasks)
  const status = page.getByRole("navigation", { name: "Status" })
  const done = status.getByRole("link", { name: "Done" })
  await done.click()
  await expect(page).toHaveURL(`${tasks}?status=done`)
  await expect(done).toHaveAttribute("aria-current", /./)
  await expect(rows(page)).toHaveCount(5)
  const box = page.getByRole("searchbox")
  await box.fill("task 01")
  await box.press("Enter")
  await expect(page.getByText("No task fits these filters.")).toBeVisible()
  await page.getByRole("link", { name: "Show all" }).click()
  await expect(page).toHaveURL(tasks)
  await expect(rows(page)).toHaveCount(10)
})

test("a refused name can be corrected and sent again", async ({ page }, {
  testId,
}) => {
  await openAs(page, `maker-${testId}-${Date.now()}`, tasks)
  await openDialog(page)
  await create(page, "Task 01")
  await expect(field(page)).toHaveAccessibleDescription(
    "Another task has this name. Use a different one."
  )
  await expect(field(page)).toBeFocused()
  await create(page, "a/b")
  await expect(field(page)).toHaveAccessibleDescription(
    "This value is not accepted. Try another one."
  )
  await create(page, "A new one")
  await expect(page.getByText("Task created")).toBeVisible()
  await expect(page.getByRole("dialog", { name: "New task" })).toHaveCount(0)
  await expect(rows(page).first()).toContainText("A new one")
})

test("each failed write says what helps and keeps the text", async ({
  page,
  context,
}) => {
  await openAs(page, "an", tasks)
  await openDialog(page)
  const alert = page.getByRole("dialog").getByRole("alert")
  for (const [name, text] of [
    ["forbidden", "Your account cannot do this."],
    ["broken", "Could not create the task. Try again."],
    ["unavailable", unanswered],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await create(page, name)
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await expect(alert).toHaveText(text)
  }
  await create(page, "")
  await expect(field(page)).toHaveAccessibleDescription(/./)
  await expect(alert.filter({ hasText: unanswered })).toBeVisible()
  await field(page).fill("unavailable")
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("unavailable")

  await context.setOffline(true)
  await create(page, "Written offline")
  await expect(alert).toHaveText(
    "Not sent. Check your internet connection, then try again."
  )
  await expect(field(page)).toHaveValue("Written offline")
})

test("a session that ends while saving returns to the page", async ({
  page,
}) => {
  await openAs(page, "an", `${tasks}?page=2`)
  await openDialog(page)
  await create(page, "signed out")
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible()
  await signIn(page, "an")
  await expect(page).toHaveURL(`${tasks}?page=2`)
})

test("a task opens from the list and can be renamed", async ({ page }, {
  testId,
}) => {
  await openAs(page, `renamer-${testId}-${Date.now()}`, tasks)
  await page.getByRole("link", { name: "Task 01" }).click()
  await expect(page).toHaveURL(`${tasks}/1`)
  await expect(heading(page)).toHaveText("Task 01")
  await expect(heading(page)).toBeFocused()

  await rename(page, "Task 02")
  await expect(field(page)).toHaveAccessibleDescription(
    "Another task has this name. Use a different one."
  )
  await rename(page, "broken")
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Could not rename the task. Try again."
  )
  await rename(page, "Renamed")
  await expect(page.getByText("Task renamed")).toBeVisible()
  await expect(heading(page)).toHaveText("Renamed")

  await page.getByRole("link", { name: "Task 02" }).click()
  await expect(heading(page)).toHaveText("Task 02")
  await expect(heading(page)).toBeFocused()
  await expect(field(page)).toHaveValue("Task 02")
})

test("a task that does not exist, or has a wrong id, is not found", async ({
  page,
}) => {
  await openAs(page, "an", tasks)
  for (const id of ["999", "a%2Fb"]) {
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    const response = await page.goto(`${tasks}/${id}`)
    expect(response?.status()).toBe(404)
    // oxlint-disable-next-line no-await-in-loop -- one page after the other
    await expect(heading(page)).toHaveText("Page not found")
  }
})

test("the task stays when the list beside it fails", async ({ page }) => {
  await openAs(page, "no-tasks-list", `${tasks}/1`)
  await expect(heading(page)).toHaveText("Task 01")
  const main = page.getByRole("main")
  await expect(main.getByRole("alert")).toHaveText("Could not load the tasks.")
  const retry = main.getByRole("button", { name: "Try again" })
  const answered = page.waitForResponse(/_serverFn/)
  await retry.click()
  await answered
  await expect(retry).toBeEnabled()
  await expect(retry).toBeFocused()
})

test("only an admin sees the members", async ({ page }) => {
  const members = "/dashboard/members"
  const link = page
    .getByRole("navigation", { name: "Main menu" })
    .getByRole("link", { name: "Members" })
  await openAs(page, "admin", members)
  await expect(link).toBeVisible()
  await expect(rows(page).first()).toContainText("admin")

  await page.context().clearCookies()
  await openAs(page, "lan", tasks)
  await expect(link).toHaveCount(0)
  const response = await page.goto(members)
  expect(response?.status()).toBe(403)
  await expect(page.getByRole("main")).toContainText("the role admin")
})

test("the pages are there in Vietnamese", async ({ page }) => {
  await openAs(page, "admin", "/dashboard/vi/tasks")
  await expect(heading(page)).toHaveText("Công việc")
  await page.getByRole("link", { name: "Sau" }).click()
  await expect(page).toHaveURL("/dashboard/vi/tasks?page=2")
  await page.goto("/dashboard/vi/members")
  await expect(heading(page)).toHaveText("Thành viên")
})
```

- Add the page, without `/dashboard`, to the array of `for (const path of [` that follows `openAs(page, "admin", …)` in `layout.spec.ts` (there are two, the second for large text), `layout-shift.spec.ts`, `state-boxes.spec.ts` and `own-language.spec.ts`, each in `apps/web/e2e/`. They measure that nothing is cut, moves, overlaps or stays English.
- A test that writes signs in under a name of its own, such as `maker-${testId}-${Date.now()}`: the tests run at the same time against one backend.

### Give the fake backend its data

Change `apps/web/scripts/fake-backend.ts`:

```diff
+const tasks = Array.from({ length: 25 }, (_, index) => ({
+  id: String(index + 1),
+  name: `Task ${String(index + 1).padStart(2, "0")}`,
+  created_at: new Date(Date.UTC(2026, 10, 30 - index, 9)).toISOString(),
+  status: index % 5 === 4 ? "done" : "open",
+}))
+const ownTasks = new Map<string, typeof tasks>()
+const members = [
+  { id: "1", name: "Lan", roles: ["admin"] },
+  { id: "2", name: "Minh", roles: [] },
+]
+
+const tasksOf = (account: Account) => ownTasks.get(account.id) ?? tasks
+
+function listTasks(account: Account, params: URLSearchParams) {
+  const size = Number(params.get("page_size"))
+  const start = (Number(params.get("page")) - 1) * size
+  const sort = params.get("sort") ?? "name"
+  const key = sort.endsWith("created") ? "created_at" : "name"
+  const q = (params.get("q") ?? "").toLowerCase()
+  const wanted = params.get("status")
+  const found = tasksOf(account)
+    .filter(({ name }) => name.toLowerCase().includes(q))
+    .filter(({ status }) => !wanted || status === wanted)
+    .toSorted((a, b) => a[key].localeCompare(b[key]))
+  if (sort.startsWith("-")) found.reverse()
+  return { items: found.slice(start, start + size), total: found.length }
+}
+
+function saveTask(
+  account: Account,
+  name: string,
+  task: Omit<(typeof tasks)[number], "name"> = {
+    id: randomUUID(),
+    created_at: new Date().toISOString(),
+    status: "open",
+  }
+): [number, object] {
+  const refused = refusal(name)
+  if (refused) return refused
+  const others = tasksOf(account).filter(({ id }) => id !== task.id)
+  if (others.some((other) => other.name === name)) {
+    return [409, { detail: `${name} exists.`, code: "name_taken" }]
+  }
+  const saved = { ...task, name }
+  ownTasks.set(account.id, [...others, saved])
+  return [200, saved]
+}
+
+async function answerTasks(
+  request: IncomingMessage,
+  url: URL
+): Promise<[number, object]> {
+  const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
+  const account = await findAccount(token)
+  if (!account) return denied("Invalid token.")
+  const [, id] = url.pathname.split("/tasks/")
+  if (!id && request.method === "GET") {
+    return account.email?.startsWith("no-tasks-list@")
+      ? [503, { status: 503, detail: "Busy." }]
+      : [200, listTasks(account, url.searchParams)]
+  }
+  const task = tasksOf(account).find((one) => one.id === id)
+  if (id && !task) return [404, { status: 404, detail: "No such task." }]
+  if (request.method === "GET" && task) return [200, task]
+  return saveTask(account, String((await readBody(request)).get("name")), task)
+}
+
 const denied = (detail: string): [number, object] => [
@@
+  if (/\/tasks(\/|$)/.test(url.pathname)) return answerTasks(request, url)
   switch (`${request.method} ${url.pathname}`) {
@@
+    case "GET /api/v1/members": {
+      const token = request.headers.authorization?.replace("Bearer ", "") ?? ""
+      const account = await findAccount(token)
+      if (!account) return denied("Invalid token.")
+      return account.roles?.includes("admin")
+        ? [200, members]
+        : [403, { status: 403, detail: "Not allowed." }]
+    }
     default:
```

What a person writes is kept for that account. `no-tasks-list@example.test` gets no list, which shows how the page of one task lives without it. `refusal` is what [the names above](#the-fake-backend) get.

## Keycloak

The test realm accepts redirects to ports 3000 and 4173 only, so leave `E2E_PORT` unset for these tests.

`docker compose up -d --wait` starts a local one with [our theme](auth.md#its-pages) and a mailbox: user `lan`, password `password`. The first start builds the theme. `E2E_KEYCLOAK=1 pnpm test:e2e` includes its tests, and CI always does.

## Two servers with Redis

`docker compose up -d --wait` also starts a Redis. Leave `E2E_PORT` unset here too. `E2E_REDIS=1 pnpm --filter web test:e2e` runs only `e2e/redis.spec.ts`, against two servers on ports 4173 and 4175 and a Keycloak realm that takes each refresh token once. It is a run of its own, because it uses up the shared limit of browser errors.
