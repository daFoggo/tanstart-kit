import { expect, test } from "@playwright/test"
import type { BrowserContext, Page } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import {
  accountMenu,
  openAs,
  signIn,
  signOut,
  vietnamese,
} from "./helpers/sign-in"

const heading = (page: Page) => page.getByRole("heading", { level: 1 })

const menu = (page: Page, name: string | RegExp) =>
  page
    .getByRole("navigation", { name: /^(?:Main menu|Menu chính)$/ })
    .getByRole("link", { name, exact: true })

for (const { path, login } of [
  { path: "/dashboard", login: "/login?redirect=%2Fdashboard%2F" },
  { path: "/dashboard/", login: "/login?redirect=%2Fdashboard%2F" },
  { path: "/dashboard/vi", login: "/vi/login?redirect=%2Fdashboard%2Fvi%2F" },
]) {
  test(`${path} sends a guest to the sign-in, without a loop`, async ({
    page,
  }) => {
    const problems = recordProblems(page)
    await page.goto(path, { waitUntil: "networkidle" })
    await expect(page).toHaveURL(login)
    expect(problems).toEqual([])
  })
}

test("an unknown address is not found, for a guest too", async ({ page }) => {
  const guest = await page.goto("/dashboard/nope")
  expect(guest?.status()).toBe(404)
  await expect(heading(page)).toHaveText("Page not found")
  await openAs(page, "lan", "/dashboard/probe")
  const user = await page.goto("/dashboard/nope")
  expect(user?.status()).toBe(404)
})

test("an address that only starts like the dashboard belongs to web", async ({
  page,
}) => {
  const response = await page.goto("/dashboardx")
  expect(response?.status()).toBe(404)
  await expect(
    page.getByRole("link", { name: "Go to the home page", exact: true })
  ).toBeVisible()
})

test("one sign-in on web opens the pages of the dashboard", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await openAs(page, "lan", "/")
  await page.getByRole("link", { name: "Open dashboard" }).click()
  await expect(heading(page)).toHaveText("Hello, lan")
  await menu(page, "Probe").click()
  await expect(page).toHaveURL("/dashboard/probe")
  await expect(page).toHaveTitle("Probe")
  await expect(page.getByRole("row", { name: /^Email/ })).toContainText(
    "lan@example.test"
  )
  const response = await page.reload()
  expect(response?.status()).toBe(200)
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  await page.getByRole("button", { name: /^Account menu/ }).click()
  await page.getByRole("menuitem", { name: "Back to the website" }).click()
  await expect(page).toHaveURL("/")
  expect(problems).toEqual([])
})

for (const path of ["/dashboard/probe", "/dashboard/probe-admin"]) {
  test(`a guest who opens ${path} signs in and comes back`, async ({
    page,
  }) => {
    await page.goto(path)
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(path)}`)
    await signIn(page, "admin")
    await expect(page).toHaveURL(path)
  })
}

test("a refused sign-in keeps the language and the page", async ({ page }) => {
  await page.goto("/dashboard/vi/probe")
  await expect(page).toHaveURL("/vi/login?redirect=%2Fdashboard%2Fvi%2Fprobe")
  await signIn(page, "lan", "wrong", vietnamese)
  await expect(page.getByRole("alert")).toBeVisible()
  await signIn(page, "lan", "password", vietnamese)
  await expect(page).toHaveURL("/dashboard/vi/probe")
  await expect(heading(page)).toHaveText("Probe")
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

for (const redirect of [
  "https://evil.test/",
  "//evil.test",
  String.raw`/\evil.test`,
  "/dashboard//evil.test",
  "https://localhost:4173@evil.test/",
  "javascript:alert(1)",
  "/dashboard/login?redirect=//evil.test",
]) {
  test(`a sign-in with ${redirect} stays on this site`, async ({
    page,
    baseURL,
  }) => {
    const left: string[] = []
    page.on("request", (request) => {
      if (!request.url().startsWith(`${baseURL}/`)) left.push(request.url())
    })
    await page.goto(`/dashboard/login?${new URLSearchParams({ redirect })}`)
    await signIn(page, "lan")
    await expect(page).not.toHaveURL(/\/login/)
    expect(left).toEqual([])
  })
}

test("signing out on the dashboard signs web out", async ({ page }) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.goto("/dashboard/vi/probe")
  await signOut(page, /^Menu tài khoản/, "Đăng xuất")
  await expect(page).toHaveURL("/vi/login")
  await page.goto("/dashboard/probe")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fprobe")
})

test("signing out on web signs the dashboard out", async ({ page }) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.goto("/")
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")
  await page.goto("/dashboard/probe")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fprobe")
})

test("a sign-out that fails says so and can be tried again", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.waitForLoadState("networkidle")
  await page.route(/_serverFn/, (route) => route.abort())
  await signOut(page)
  await expect(page.getByRole("alert")).toBeVisible()
  await page.unroute(/_serverFn/)
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page).toHaveURL("/login")
})

test("the links between the apps keep the language", async ({ page }) => {
  await openAs(page, "lan", "/")
  await page.goto("/vi/")
  await page.getByRole("link", { name: "Mở bảng điều khiển" }).click()
  await expect(page).toHaveURL(/\/dashboard\/vi\/?$/)
  await page.getByRole("button", { name: /^Menu tài khoản/ }).click()
  await page.getByRole("menuitem", { name: "Về trang web" }).click()
  await expect(page).toHaveURL(/\/vi\/?$/)
})

test("the menu marks the open page and moves focus to its title", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/")
  await expect(menu(page, "Overview")).toHaveAttribute("aria-current", "page")
  await menu(page, "Probe").click()
  await expect(heading(page)).toBeFocused()
  await expect(menu(page, "Probe")).toHaveAttribute("aria-current", "page")
  await expect(menu(page, "Overview")).not.toHaveAttribute("aria-current")
})

test("a folded menu stays folded after a reload", async ({ page }) => {
  await openAs(page, "lan", "/dashboard/")
  const sidebar = page.locator("[data-slot=sidebar]")
  await expect(sidebar).toHaveAttribute("data-state", "expanded")
  await page.getByRole("button", { name: "Show or hide the menu" }).click()
  await expect(sidebar).toHaveAttribute("data-state", "collapsed")
  await page.reload({ waitUntil: "commit" })
  await expect(sidebar).toHaveAttribute("data-state", "collapsed")
  await expect(menu(page, "Probe")).toBeVisible()
})

test("the first Tab offers to skip the menu", async ({ page }) => {
  await openAs(page, "lan", "/dashboard/")
  await page.reload({ waitUntil: "networkidle" })
  await page.keyboard.press("Tab")
  const skip = page.getByRole("link", { name: "Skip to the content" })
  await expect(skip).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toBeFocused()
})

test("Back after the skip link leaves the page at once", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 320 })
  await openAs(page, "lan", "/dashboard/")
  await menu(page, "Probe").click()
  await expect(heading(page)).toBeFocused()
  await page.getByRole("row").last().scrollIntoViewIfNeeded()
  await expect(heading(page)).not.toBeInViewport()
  await page.getByRole("link", { name: "Skip to the content" }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toBeFocused()
  await expect(heading(page)).toBeInViewport()
  await page.goBack()
  await expect(page).toHaveURL(/\/dashboard\/?$/)
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test("the menu opens as a sheet and closes after a choice", async ({
    page,
  }) => {
    await openAs(page, "lan", "/dashboard/")
    const button = page.getByRole("button", { name: "Show or hide the menu" })
    await expect(button).toHaveCount(1)
    await button.click()
    const sheet = page.getByRole("dialog")
    await sheet.getByRole("link", { name: "Probe", exact: true }).click()
    await expect(page).toHaveURL("/dashboard/probe")
    await expect(sheet).toBeHidden()
    await expect(heading(page)).toBeFocused()
  })
})

test("nothing that one person typed stays for the next", async ({
  page,
  context,
}) => {
  await openAs(page, "admin", "/dashboard/probe-form")
  await expect(accountMenu(page)).toBeEnabled()
  await page.getByLabel("Display name").fill("Secret draft")
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await signOut(other)
  await expect(other).toHaveURL("/login")
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, "lan")
  await expect(heading(other)).toHaveText("Hello, lan")
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(accountMenu(page, /^Account menu of lan/)).toBeVisible()
  await expect(page.getByLabel("Display name")).toHaveValue("")
})

test("the landing follows at once when another tab signs in as someone else", async ({
  page,
  context,
}) => {
  await openAs(page, "admin", "/")
  await expect(page.getByText("You are signed in as admin")).toBeVisible()
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await signOut(other)
  await expect(other).toHaveURL("/login")
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, "lan")
  await expect(heading(other)).toHaveText("Hello, lan")
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page.getByText("You are signed in as lan")).toBeVisible()
})

test("the display name can be saved while the sign-in service is down", async ({
  page,
}) => {
  await openAs(page, "no-refresh", "/dashboard/probe-form")
  await page.getByLabel("Display name").fill("Lan")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Saved")).toBeVisible()
})

test("the dashboard follows the theme chosen on web", async ({ page }) => {
  await openAs(page, "lan", "/")
  const saved = page.waitForResponse(
    (response) => response.request().method() === "POST"
  )
  await page.getByRole("button", { name: "Dark" }).click()
  await saved
  await page.goto("/dashboard")
  await expect(page.locator("html")).toHaveClass("dark")
})

test("the overview greets while the sign-in service is down", async ({
  page,
}) => {
  await openAs(page, "no-refresh", "/dashboard/")
  await expect(heading(page)).toHaveText("Hello, no-refresh")
  await menu(page, "Probe form").click()
  await expect(page.getByLabel("Display name")).toBeEnabled()
  await menu(page, "Probe").click()
  await expect(heading(page)).toHaveText("The service is unavailable")
  await expect(accountMenu(page)).toBeVisible()
})

test("a session that the backend ended leaves the page", async ({ page }) => {
  await page.goto("/login?redirect=%2Fdashboard%2Fprobe")
  await signIn(page, "blocked")
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fprobe&error=ended"
  )
  await expect(page.getByLabel("Email")).toBeVisible()
  expect(
    (await page.context().cookies()).filter(({ name }) =>
      /^web(\.|$)/.test(name)
    )
  ).toEqual([])
})

test("a folded sidebar shows a failed sign-out in the menu", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.getByRole("button", { name: "Show or hide the menu" }).click()
  await page.waitForLoadState("networkidle")
  await page.route(/_serverFn/, (route) => route.abort())
  await signOut(page)
  const box = await page.getByRole("alert").boundingBox()
  expect(box?.width).toBeGreaterThan(180)
})

test("a session that ended in another tab leads to the sign-in", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await openAs(page, "lan", "/dashboard/probe-form")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fprobe-form")
})

test("a short failure keeps the shell", async ({ page }) => {
  await page.clock.install()
  await openAs(page, "lan", "/dashboard/")
  await page.waitForLoadState("networkidle")
  await page.clock.fastForward(31_000)
  await page.route(/_serverFn/, (route) => route.abort())
  await menu(page, "Probe").click()
  await expect(heading(page)).toHaveText("Could not reach the service")
  await expect(menu(page, "Probe")).toBeVisible()
})

test("a click that ends the session returns to the page it asked for", async ({
  page,
}) => {
  await openAs(page, "blocked", "/dashboard/probe-form")
  await expect(accountMenu(page)).toBeEnabled()
  await menu(page, "Probe").click()
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fprobe&error=ended"
  )
})

test("a click in a list keeps its search when the session is gone", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/probe?sort=-name")
  await expect(accountMenu(page)).toBeEnabled()
  await context.clearCookies()
  await page.getByRole("link", { name: "Next" }).click()
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fprobe%3Fsort%3D-name%26page%3D2"
  )
})

test("pointing at a link does not leave the page when the session is gone", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await openAs(page, "lan", "/dashboard/probe-form")
  await expect(accountMenu(page)).toBeEnabled()
  await page.getByLabel("Display name").fill("Not saved yet")
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  const asked: string[] = []
  page.on("request", (request) => asked.push(request.url()))
  await menu(page, "Probe").hover()
  await menu(page, "Probe static").focus()
  await page.clock.runFor(2000)
  expect(asked.filter((url) => url.includes("_serverFn"))).toEqual([])
  await expect(page.getByLabel("Display name")).toHaveValue("Not saved yet")
})

test("a tab follows at once when another tab signs in as someone else", async ({
  page,
  context,
}) => {
  await openAs(page, "admin", "/dashboard/probe")
  await expect(accountMenu(page)).toBeEnabled()
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await signOut(other)
  await expect(other).toHaveURL("/login")
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, "lan")
  await expect(heading(other)).toHaveText("Hello, lan")
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(accountMenu(page, /^Account menu of lan/)).toBeVisible()
  await expect(page.getByRole("main")).toContainText("lan@example.test")
  await expect(page.getByRole("main")).not.toContainText("admin")
  await expect(menu(page, "Probe admin")).toBeHidden()
})

for (const name of ["blocked", "revoked"]) {
  test(`the sign-in says that the session of ${name}@ has ended`, async ({
    page,
  }) => {
    await page.goto("/login?redirect=/dashboard/probe")
    await expect(page.getByLabel("Email")).toBeVisible()
    await expect(page.getByText("Your session has ended")).toBeHidden()
    await signIn(page, name)
    await expect(page.getByText("Your session has ended")).toBeVisible()
  })
}

test("a mistyped address keeps the menu for a signed-in person", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/")
  const response = await page.goto("/dashboard/nope")
  expect(response?.status()).toBe(404)
  await expect(heading(page)).toHaveText("Page not found")
  await expect(menu(page, "Probe")).toBeVisible()
  await expect(accountMenu(page)).toBeVisible()
  await page.getByRole("link", { name: "Go to the overview" }).click()
  await expect(heading(page)).toHaveText("Hello, lan")
})

async function switchToAn(context: BrowserContext) {
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await signOut(other)
  await expect(other).toHaveURL("/login")
  await other.goto("/login?redirect=/dashboard/probe")
  await signIn(other, `an-${Date.now()}`)
  await expect(accountMenu(other, /^Account menu of an-/)).toBeVisible()
  return other
}

test("a window of the previous person saves nothing for the next", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.getByRole("textbox", { name: "Name" }).fill("Written by Lan")
  const other = await switchToAn(context)
  await page.keyboard.press("Enter")
  await expect(accountMenu(page, /^Account menu of an-/)).toBeVisible()
  await expect(page.getByText("Item created")).toBeHidden()
  await other.goto("/dashboard/probe?q=Written+by")
  await expect(other.getByText("No items found")).toBeVisible()
})

test("a window of the previous person shows nothing of the next", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/")
  await switchToAn(context)
  await menu(page, "Probe").click()
  await expect(accountMenu(page, /^Account menu of an-/)).toBeVisible()
  await expect(accountMenu(page, /^Account menu of lan$/)).toBeHidden()
})

test("the name of the next person does not reach a window of the previous", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/probe")
  const other = await switchToAn(context)
  await other.goto("/dashboard/probe-form")
  await other.getByLabel("Display name").fill("An's own name")
  await other.getByRole("button", { name: "Save" }).click()
  await expect(other.getByText("Saved")).toBeVisible()
  const refused = page.waitForResponse(
    (answer) => "x-other-user" in answer.headers()
  )
  await menu(page, "Probe form").click()
  await refused
  await expect(accountMenu(page, /^Account menu of an-/)).toBeVisible()
})

test("a write without a session says that the session has ended", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/probe")
  await page.getByRole("textbox", { name: "Name" }).fill("Too late")
  await context.clearCookies()
  await page.keyboard.press("Enter")
  await expect(page.getByText("Your session has ended")).toBeVisible()
})

test("without a connection the sign-out names the reason", async ({
  page,
  context,
}) => {
  await openAs(page, "lan", "/dashboard/")
  await accountMenu(page).click()
  await context.setOffline(true)
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page.getByRole("menu").getByRole("alert")).toHaveText(
    "Not sent. Check your internet connection, then try again."
  )
})
