import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { broken, dashboardLog, expectLogged, failAt } from "./helpers/broken"
import { holdScripts } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { accountMenu, signIn, vietnamese } from "./helpers/sign-in"

test("shows a refused permission, and the way home", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/account")
  await signIn(page, "forbidden")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("You do not have access")

  const response = await page.goto("/dashboard/account")
  expect(response?.status()).toBe(403)
  expect(await response?.text()).toContain("You do not have access")
  await expect(page.getByRole("link", { name: "Try again" })).toHaveCount(0)
  await expect(accountMenu(page)).toBeVisible()

  await page.getByRole("link", { name: "Go to the overview" }).click()
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await expect(heading).toHaveText("Hello, forbidden")
})

test("offers another try when the backend is down", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/account")
  await signIn(page, "down")
  await expect(page.getByRole("link", { name: "Try again" })).toBeVisible()

  const response = await page.goto("/dashboard/account")
  expect(response?.status()).toBe(500)
  await expect(page.getByRole("link", { name: "Try again" })).toBeVisible()
})

const languages = [
  {
    path: "",
    lang: "en",
    unavailable: "The service is unavailable",
    retry: "Try again",
    missing: "Page not found",
    home: "Go to the home page",
    labels: undefined,
  },
  {
    path: "/vi",
    lang: "vi",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    missing: "Không tìm thấy trang",
    home: "Về trang chủ",
    labels: vietnamese,
  },
]
for (const text of languages) {
  const name = text.path || "/"

  test(`${name}: an unavailable service works again after another try`, async ({
    page,
  }) => {
    await page.goto(
      `${text.path}/login?redirect=/dashboard${text.path}/account`
    )
    const answer = page.waitForResponse(`**/dashboard${text.path}/account`)
    const user = `busy-${Date.now()}`
    await signIn(page, user, "password", text.labels)
    expect((await answer).status()).toBe(503)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.unavailable)

    const retry = page.getByRole("link", { name: text.retry })
    const menu = accountMenu(page, /^(Account menu|Menu tài khoản)/)
    await expect(menu).toBeEnabled()
    for (const init of [{ altKey: true }, { button: 1 }]) {
      // oxlint-disable-next-line no-await-in-loop -- one click after the other
      const isLeftToBrowser = await retry.evaluate((link, options) => {
        let isLeft = false
        window.addEventListener(
          "click",
          (event) => {
            isLeft = !event.defaultPrevented
            event.preventDefault()
          },
          { once: true }
        )
        link.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            ...options,
          })
        )
        return isLeft
      }, init)
      expect(isLeftToBrowser, JSON.stringify(init)).toBe(true)
    }
    const opened = page.context().waitForEvent("page")
    await retry.click({ modifiers: ["ControlOrMeta"] })
    await (await opened).close()
    await expect(heading).toHaveText(text.unavailable)

    await page.evaluate(() => Reflect.set(window, "stayed", true))
    await retry.click()
    await expect(page.getByRole("main")).toContainText(`${user}@example.test`)
    expect(await page.evaluate(() => Reflect.get(window, "stayed"))).toBe(true)
  })

  test(`${name}: a missing page leads home`, async ({ page }) => {
    const response = await page.goto(`${text.path}/missing`)
    expect(response?.status()).toBe(404)
    await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.missing)
    await page.getByRole("link", { name: text.home }).click()
    await expect(page).toHaveURL(`${text.path}/`)
  })
}

test("a thing that the backend does not have is a missing page", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/account")
  const answer = page.waitForResponse("**/dashboard/account")
  await signIn(page, "gone")
  expect((await answer).status()).toBe(404)
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Page not found")

  await page.getByRole("link", { name: "Go to the overview" }).click()
  await expect(heading).toHaveText("Hello, gone")
  await page.goBack()
  await expect(page).toHaveURL("/dashboard/account")
  await expect(heading).toHaveText("Page not found")
})

for (const [user, role, name] of [
  ["down", "link", "Try again"],
  ["forbidden", "link", "Go to the overview"],
  ["gone", "link", "Go to the overview"],
] as const) {
  test(`the browser keeps the page the server sent to ${user}@`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=/dashboard/account")
    await signIn(page, user)
    const control = page.getByRole(role, { name })
    await expect(control).toBeVisible()

    const problems = recordProblems(page)
    const release = await holdScripts(page)
    await page.reload({ waitUntil: "commit" })
    const sent = await control.elementHandle()
    release()
    await expect(accountMenu(page)).toBeEnabled()
    expect(await sent?.evaluate((element) => element.isConnected)).toBe(true)
    expect(problems.filter((text) => !text.includes("status of"))).toEqual([])
  })
}

const unexpected = [
  {
    path: "",
    title: "Something went wrong",
    text: "The problem is on our side. Wait a moment, then try again.",
    reference: /Reference:\s+([\w-]+)/,
    retry: "Try again",
    home: "Go to the overview",
  },
  {
    path: "/vi",
    title: "Đã có lỗi xảy ra",
    text: "Đây là lỗi của hệ thống. Hãy đợi một lát rồi thử lại.",
    reference: /Mã tham chiếu:\s+([\w-]+)/,
    retry: "Thử lại",
    home: "Về trang Tổng quan",
  },
]
for (const text of unexpected) {
  test(`${text.path || "/"}: an unexpected failure names its line in the log`, async ({
    page,
  }) => {
    const problems = recordProblems(page)
    const address = `${broken}/dashboard${text.path}/preferences`
    await page.goto(
      `${broken}${text.path}/login?redirect=/dashboard${text.path}/preferences`
    )
    await signIn(page, "an", "password", text.path ? vietnamese : undefined)
    await expect(page).toHaveURL(address)
    await failAt(page, "function")
    const response = await page.goto(address)
    const main = page.getByRole("main")
    const retry = page.getByRole("link", { name: text.retry })
    const readReference = async () =>
      text.reference.exec(await main.innerText())?.[1] ?? ""
    await expect(
      accountMenu(page, /^(Account menu|Menu tài khoản)/)
    ).toBeEnabled()
    await expect(page).toHaveTitle(text.title)
    await expect(main).toContainText(text.text)
    await expect(page.getByRole("link", { name: text.home })).toBeVisible()
    await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused()
    const first = await readReference()
    expect(first).toBe(response?.headers()["x-request-id"])
    await expectLogged(first, "secret of function", dashboardLog)

    await retry.click()
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
    await expect.poll(readReference).not.toBe(first)
    await expectLogged(
      await readReference(),
      "secret of function",
      dashboardLog
    )
    expect(problems.filter((line) => !line.includes("status of"))).toEqual([])
  })
}

for (const { name, place, message } of [
  { name: "down", place: "", message: "Request failed: 500" },
  { name: "an", place: "loader", message: "secret of loader" },
]) {
  test(`the reference of ${place || "a backend answer"} is in the log`, async ({
    page,
  }) => {
    await page.goto(`${broken}/login?redirect=/dashboard/account`)
    await signIn(page, name)
    await expect(page).toHaveURL(`${broken}/dashboard/account`)
    if (place) await failAt(page, place)
    const response = await page.goto(
      broken + (place ? "/" : "/dashboard/account"),
      { waitUntil: "networkidle" }
    )
    const id = response?.headers()["x-request-id"] ?? ""
    expect(await response?.text()).toContain(id)
    await expect(page.getByRole("link", { name: "Try again" })).toBeVisible()
    await expect(page.getByText(`Reference: ${id}`)).toBeVisible()
    await expectLogged(id, message, place ? undefined : dashboardLog)
  })
}

const hideActivationByPlaywright = (page: Page) =>
  page.addInitScript(() =>
    Object.defineProperty(navigator, "userActivation", {
      value: { hasBeenActive: false },
    })
  )

test("a page that crashes on the server answers 500, without a reference", async ({
  page,
}) => {
  await failAt(page, "render")
  await hideActivationByPlaywright(page)
  const response = await page.goto(broken)
  expect(response?.status()).toBe(500)
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Something went wrong")
  await expect(heading).not.toBeFocused()
  await expect(page.getByText("Reference:")).toHaveCount(0)
})

for (const [user, title] of [
  ["forbidden", "You do not have access"],
  ["gone", "Page not found"],
  ["busy", "The service is unavailable"],
] as const) {
  test(`${user}@ gets a title, the focus and no reference`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=/dashboard/account")
    const account = user === "busy" ? `busy-title-${Date.now()}` : user
    await signIn(page, account)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(title)
    await expect(page).toHaveTitle(title)
    await expect(heading).not.toBeFocused()
    await expect(page.getByText("Reference:")).toHaveCount(0)
    if (user === "busy") return

    await expect(accountMenu(page)).toBeEnabled()
    await page.getByRole("link", { name: "Go to the overview" }).click()
    await expect(heading).toHaveText(`Hello, ${user}`)
    await expect(page).toHaveTitle("Overview")
    await page.goBack()
    await expect(heading).toHaveText(title)
    await expect(heading).toBeFocused()
    await expect(page).toHaveTitle(title)
  })
}
