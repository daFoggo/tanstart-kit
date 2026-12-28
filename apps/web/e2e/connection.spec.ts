import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn, vietnamese } from "./helpers/sign-in"

const texts = [
  {
    path: "",
    labels: undefined,
    owner: "Owner",
    offline: "Could not reach the service",
    unavailable: "The service is unavailable",
    retry: "Try again",
    name: "Name",
    create: "Create project",
    open: "New project",
    notSent: "Not sent. Check your internet connection, then try again.",
  },
  {
    path: "/vi",
    labels: vietnamese,
    owner: "Phụ trách",
    offline: "Không kết nối được với dịch vụ",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    name: "Tên",
    create: "Tạo dự án",
    open: "Dự án mới",
    notSent: "Chưa gửi được. Hãy kiểm tra kết nối mạng rồi thử lại.",
  },
]

async function openProjects(
  page: Page,
  { path, labels, open }: (typeof texts)[0]
) {
  await page.goto(`/dashboard${path}/projects`)
  await signIn(page, `line-${Date.now()}`, "password", labels)
  await expect(page).toHaveURL(`/dashboard${path}/projects`)
  await expect(page.getByRole("button", { name: open })).toBeEnabled()
}

for (const text of texts) {
  const language = text.path || "/"

  test(`${language}: a click without a connection says so`, async ({
    page,
    context,
  }) => {
    await openProjects(page, text)
    await context.setOffline(true)
    await page.getByRole("link", { name: text.owner }).click()
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.offline)
    await expect(heading).toBeFocused()
    await expect(page).toHaveTitle(text.offline)

    await page.getByRole("button", { name: text.retry }).click()
    await expect(heading).toBeFocused()

    await context.setOffline(false)
    await page.getByRole("button", { name: text.retry }).click()
    await expect(page.getByRole("table")).toBeVisible()
  })

  test(`${language}: a form without a connection sends nothing, also later`, async ({
    page,
    context,
  }) => {
    await openProjects(page, text)
    await page.getByRole("button", { name: text.open }).click()
    await context.setOffline(true)
    const field = page.getByRole("textbox", { name: text.name })
    const create = page.getByRole("button", { name: text.create })
    await field.fill("Never sent")
    await create.click()
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      text.notSent
    )
    await expect(field).toHaveValue("Never sent")
    await expect(create).toBeEnabled()

    await context.setOffline(false)
    await page.keyboard.press("Escape")
    await page.getByRole("link", { name: text.owner }).click()
    await expect(page).toHaveURL(/sort=/)
    await page.goto(`/dashboard${text.path}/projects?q=never`)
    await expect(page.getByText("“never”")).toBeVisible()
  })

  for (const [status, contentType, body] of [
    [502, "text/html", "<h1>secret of nginx</h1>"],
    [502, "application/json", '{"message":"secret of nginx"}'],
    [200, "text/html", "<h1>secret of the wifi</h1>"],
  ] as const) {
    test(`${language}: a foreign ${status} as ${contentType} is an outage`, async ({
      page,
    }) => {
      await openProjects(page, text)
      await page.route("**/_serverFn/**", (route) =>
        route.fulfill({ status, contentType, body })
      )
      const report = page.waitForRequest("**/api/browser-errors")
      await page.getByRole("link", { name: text.owner }).click()
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toHaveText(text.unavailable)
      expect(await page.content()).not.toContain("secret of")
      const sent = (await report).postData() ?? ""
      expect(JSON.parse(sent)).toMatchObject({
        name: "ConnectionError",
        message: "Request failed: 502",
      })
      expect(sent).not.toContain("secret of")
    })
  }
}

test("the pages of the menu open without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Hello, lan")
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  const menu = page.getByRole("navigation", { name: "Main menu" })
  await menu.getByRole("link", { name: "Preferences" }).click()
  await expect(heading).toHaveText("Preferences")
  await menu.getByRole("link", { name: "Account" }).click()
  await expect(heading).toHaveText("Could not reach the service")
})

test("only the pages in the menu of this person load ahead", async ({
  page,
}) => {
  const loaded: string[] = []
  page.on("request", (request) => {
    const file = /\/assets\/(\w+)-[^/]*\.js$/.exec(request.url())?.[1]
    if (file) loaded.push(file)
  })
  await page.goto("/dashboard/preferences")
  await signIn(page, "lan")
  await expect.poll(() => loaded).toContain("projects")
  await page.waitForLoadState("networkidle")
  expect(loaded).toContain("account")
  expect(loaded).not.toContain("users")
})
