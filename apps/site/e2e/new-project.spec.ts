import { EventEmitter, once } from "node:events"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "../../web/e2e/helpers/hold-requests"
import { openAs } from "./helpers/open-as"

const unanswered =
  "The service did not answer, so the project may already exist. Close this window and look for it in the list. Your text is kept."

const field = (page: Page) => page.getByRole("textbox", { name: "Name" })

const openDialog = (page: Page, name = "New project") =>
  page.getByRole("button", { name }).click()

async function create(page: Page, name: string) {
  await field(page).fill(name)
  await page.getByRole("button", { name: "Create project" }).click()
}

test.beforeEach(async ({ page }) => {
  await openAs(page, "member", "/examples/projects")
  await openDialog(page)
})

test("a rejected name can be corrected and sent again", async ({ page }) => {
  const answers: string[] = []
  page.on("response", async (response) => {
    if (response.url().includes("/_serverFn/")) {
      answers.push(await response.text())
    }
  })
  await create(page, "Atlas 01")
  await expect(
    page.getByText("Another project has this name. Use a different one.")
  ).toBeVisible()
  await expect(field(page)).toBeFocused()
  await expect(field(page)).toHaveValue("Atlas 01")

  await create(page, "a/b")
  await expect(
    page.getByText("This value is not accepted. Try another one.")
  ).toBeVisible()
  await expect(field(page)).toBeFocused()

  await create(page, "A new one")
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(page.getByRole("cell", { name: "A new one" })).toBeVisible()
  await expect(page.getByRole("dialog", { name: "New project" })).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("")
  await expect(
    page.getByText("This value is not accepted. Try another one.")
  ).toHaveCount(0)

  expect(answers.join()).toContain("name_taken")
  expect(answers.join()).not.toMatch(/exists|Bad:/)
})

test("a rejected name is explained in Vietnamese", async ({ page }) => {
  await page.goto("/vi/examples/projects")
  await openDialog(page, "Dự án mới")
  await page.getByRole("textbox", { name: "Tên" }).fill("Atlas 01")
  await page.getByRole("button", { name: "Tạo dự án" }).click()
  await expect(
    page.getByText("Đã có dự án khác dùng tên này. Hãy dùng tên khác.")
  ).toBeVisible()
})

test("a failure that is not about a field can be tried again", async ({
  page,
}) => {
  await page.route("**/_serverFn/**", (route) => route.abort())
  await create(page, "Another try")
  const alert = page.getByText(unanswered)
  await expect(alert).toBeVisible()
  await expect(field(page)).toHaveValue("Another try")

  await page.unroute("**/_serverFn/**")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page.getByRole("cell", { name: "Another try" })).toBeVisible()
  await expect(alert).toHaveCount(0)
})

for (const way of ["a click", "Enter"]) {
  test(`a rejected name can be sent again with ${way}`, async ({ page }) => {
    await create(page, "Atlas 01")
    await expect(
      page.getByText("Another project has this name. Use a different one.")
    ).toBeVisible()
    const again = page.waitForRequest("**/_serverFn/**")
    if (way === "Enter") await field(page).press("Enter")
    else await page.getByRole("button", { name: "Create project" }).click()
    await again
    await expect(
      page.getByText("Another project has this name. Use a different one.")
    ).toBeVisible()
    await expect(field(page)).toBeFocused()
  })
}

test("text typed while a project is saved stays", async ({ page }) => {
  const release = await holdRequests(page, "**/_serverFn/**")
  await create(page, "Alpha")
  await field(page).fill("Beta")
  release()
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(field(page)).toHaveValue("Beta")
})

test("the dialog closes when text typed while it saves is taken back", async ({
  page,
}) => {
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await create(page, "Alpha")
  await field(page).press("End")
  await field(page).press("b")
  await expect(field(page)).toHaveValue("Alphab")
  await field(page).press("Backspace")
  await expect(field(page)).toHaveValue("Alpha")
  release()
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(page.getByRole("dialog", { name: "New project" })).toHaveCount(0)
})

test("a letter typed right after Enter is not sent", async ({ page }) => {
  const sent = page.waitForRequest((request) => request.method() === "POST")
  await field(page).evaluate((input) => {
    if (!(input instanceof HTMLInputElement)) return
    const write = (value: string) => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )?.set?.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    }
    write("Alpha")
    input.form?.requestSubmit()
    write("Alphab")
  })
  expect((await sent).postData()).toMatch(/"Alpha"/)
  await expect(field(page)).toHaveValue("Alphab")
})

test("a wrong value replaces the message of the last failure", async ({
  page,
}) => {
  await page.route("**/_serverFn/**", (route) => route.abort())
  await create(page, "Alpha")
  const failure = page.getByText(unanswered)
  await expect(failure).toBeVisible()
  await create(page, " ")
  await expect(page.getByText("Fill in this field")).toBeVisible()
  await expect(failure).toHaveCount(0)
})

test("a failure still shows when the field was emptied meanwhile", async ({
  page,
}) => {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route("**/_serverFn/**", async (route) => {
    await released
    await route.abort()
  })
  await create(page, "Alpha")
  await field(page).fill("")
  gate.emit("release")
  await expect(page.getByText(unanswered)).toBeVisible()
})

for (const { path, field: name, create: label, open, messages } of [
  {
    path: "/examples/projects",
    field: "Name",
    create: "Create project",
    open: "New project",
    messages: {
      forbidden: "Your account cannot do this.",
      unavailable: unanswered,
      broken: "Could not create the project. Try again.",
    },
  },
  {
    path: "/vi/examples/projects",
    field: "Tên",
    create: "Tạo dự án",
    open: "Dự án mới",
    messages: {
      forbidden: "Tài khoản của bạn không có quyền làm việc này.",
      unavailable:
        "Dịch vụ không phản hồi nên có thể dự án đã được tạo. Hãy đóng cửa sổ này và tìm trong danh sách. Phần bạn nhập được giữ lại.",
      broken: "Không tạo được dự án. Hãy thử lại.",
    },
  },
]) {
  test(`${path} says what helps after each failed write`, async ({ page }) => {
    await page.goto(path)
    await openDialog(page, open)
    const input = page.getByRole("textbox", { name })
    const button = page.getByRole("button", { name: label })
    const alert = page.getByRole("dialog").getByRole("alert")
    const send = async (value: string) => {
      await input.fill(value)
      await button.click()
    }
    await send("forbidden")
    await expect(alert).toHaveText(messages.forbidden)
    await send("broken")
    await expect(alert).toHaveText(messages.broken)
    await send("unavailable")
    await expect(alert).toHaveText(messages.unavailable)
    await expect(input).toHaveValue("unavailable")
    await expect(button).toBeEnabled()
  })

  test(`${path} warns that a write without an answer may be saved`, async ({
    page,
  }) => {
    await page.goto(path)
    await openDialog(page, open)
    await page.route("**/_serverFn/**", async (route) => {
      if (route.request().method() === "POST") await route.fetch()
      await route.abort()
    })
    await page.getByRole("textbox", { name }).fill("Saved unseen")
    await page.getByRole("button", { name: label }).click()
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      messages.unavailable
    )
    await page.unroute("**/_serverFn/**")
    await page.goto(`${path}?q=unseen`)
    await expect(page.getByRole("cell", { name: "Saved unseen" })).toBeVisible()
  })

  test(`${path} is open again after a session that ended while saving`, async ({
    page,
  }) => {
    await page.goto(`${path}?page=2`)
    await openDialog(page, open)
    await page.getByRole("textbox", { name }).fill("signed out")
    await page.getByRole("button", { name: label }).click()
    await page.waitForEvent("load")
    await expect(page).toHaveURL(`${path}?page=2`)
    await expect(page.getByRole("button", { name: open })).toBeEnabled()
  })
}

test("a new project leads the full list, also from a search", async ({
  page,
}) => {
  await page.goto("/examples/projects?q=35&sort=name")
  await openDialog(page)
  await create(page, "Newest of all")
  await expect(page).toHaveURL("/examples/projects")
  await expect(page.locator("tbody tr")).toHaveCount(10)
  await expect(page.locator("tbody tr").first()).toContainText("Newest of all")
})

test("a project saved after Back leaves the visitor where they went", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Cancel" }).click()
  const menu = page.getByRole("navigation", { name: "Guides and examples" })
  await menu.getByRole("link", { name: "Account" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Account")
  await menu.getByRole("link", { name: "Projects" }).click()
  await openDialog(page)
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await create(page, "Late one")
  await page.goBack()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Account")
  release()
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(page).toHaveURL("/examples/account")
})

test("the dialog stays while it sends, and shows how it ended", async ({
  page,
}) => {
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await create(page, "broken")
  await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled()
  await page.keyboard.press("Escape")
  release()
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Could not create the project. Try again."
  )
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("")
})

test("the text stays while the visitor looks for the project in the list", async ({
  page,
}) => {
  await create(page, "unavailable")
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    unanswered
  )
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("unavailable")
})

test("the list shows a project whose answer got lost", async ({ page }) => {
  await page.route(/_serverFn/, async (route) => {
    if (route.request().method() === "POST") {
      await route.fetch()
      await route.abort()
    } else {
      await route.continue()
    }
  })
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill("Lost answer")
  await dialog.getByRole("button", { name: "Create project" }).click()
  await expect(dialog.getByRole("alert")).toContainText("may already exist")
  await dialog.getByRole("button", { name: "Cancel" }).click()
  await expect(page.getByRole("cell", { name: "Lost answer" })).toBeVisible()
})

test("closing after a lost answer opens the list that shows the project", async ({
  page,
}) => {
  await page.keyboard.press("Escape")
  await page.goto("/examples/projects?q=35")
  await openDialog(page)
  await create(page, "unavailable")
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    unanswered
  )
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(page).toHaveURL("/examples/projects")
  await openDialog(page)
  await expect(field(page)).toHaveValue("unavailable")
})

test("text typed while a save gets no answer is there again", async ({
  page,
}) => {
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await create(page, "unavailable")
  await field(page).fill("Typed meanwhile")
  release()
  const alert = page.getByRole("dialog").getByRole("alert")
  await expect(alert).toHaveText(unanswered)
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("Typed meanwhile")

  await field(page).fill("Changed later")
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("Changed later")

  await create(page, "broken")
  await expect(alert).toHaveText("Could not create the project. Try again.")
  await page.keyboard.press("Escape")
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("")
})

test("a project that was not sent offline keeps its text and the page", async ({
  page,
  context,
}) => {
  await page.goto("/examples/projects?q=Atlas")
  await openDialog(page)
  await context.setOffline(true)
  await create(page, "Written offline")
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Not sent. Check your internet connection, then try again."
  )
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(field(page)).toHaveCount(0)
  await openDialog(page)
  await expect(field(page)).toHaveValue("Written offline")
  await expect(page).toHaveURL("/examples/projects?q=Atlas")

  await context.setOffline(false)
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(
    page.getByRole("cell", { name: "Written offline" })
  ).toBeVisible()
})

test("a wrong value after a lost answer still keeps the text and opens the list", async ({
  page,
}) => {
  await page.goto("/examples/projects?q=35")
  await openDialog(page)
  await create(page, "unavailable")
  const alert = page.getByRole("dialog").getByRole("alert")
  await expect(alert).toHaveText(unanswered)
  const long = "x".repeat(61)
  await create(page, long)
  await expect(field(page)).toHaveAttribute("aria-invalid", "true")
  await page.getByRole("button", { name: "Cancel" }).click()
  await expect(page).toHaveURL("/examples/projects")
  await openDialog(page)
  await expect(field(page)).toHaveValue(long)
  await create(page, "Written at last")
  await expect(
    page.getByRole("cell", { name: "Written at last" })
  ).toBeVisible()
  await openDialog(page)
  await expect(field(page)).toHaveValue("")
})
