import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { examplePages } from "./helpers/example-pages"
import { holdRequests } from "./helpers/hold-requests"
import { originOf } from "./helpers/ports"
import { accountMenu, openAs } from "./helpers/sign-in"

const wordsOfStockComponents =
  /\b(?:close|toast|toggle|sidebar|displays|more|pagination|previous|next|pages?|go to|loading|breadcrumb|notifications?|search|menu (?:for|of)|cancel|open|dismiss|slide|select|clear|sign|skip|try again|not found|home)\b/i

const nameAttributes = [
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
  "title",
  "placeholder",
  "alt",
]

const findEnglish = async (root: Locator) => {
  const words = await root.evaluate((element, attributes) => {
    const found: string[] = []
    for (const one of [element, ...element.querySelectorAll("*")]) {
      if (one.closest("script, style, [lang=en]")) continue
      if (!one.closest("[aria-hidden=true]"))
        for (const name of attributes) found.push(one.getAttribute(name) ?? "")
      for (const node of one.childNodes)
        if (node instanceof Text) found.push(node.data)
    }
    return found.filter((text) => text.trim())
  }, nameAttributes)
  expect(words.length).toBeGreaterThan(0)
  return words.filter((text) => wordsOfStockComponents.test(text))
}

const openMenu = (page: Page) =>
  page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).click()

for (const { name, ...viewport } of [
  { name: "a desktop", width: 1280, height: 720 },
  { name: "a phone", width: 390, height: 844 },
]) {
  test(`a Vietnamese page has no English word on ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const look = async (screen: string, root = page.locator("html")) => {
      expect.soft(await findEnglish(root), screen).toEqual([])
    }
    const visit = async (path: string) => {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await expect(page.locator("button:disabled")).toHaveCount(0)
      await look(path)
    }

    await visit("/vi/")
    await visit("/vi/nope")
    await visit("/vi/login?error=ended")
    await visit(`${originOf("bareWeb")}/vi/login`)
    await openAs(page, "admin", "/dashboard/vi/probe-form")
    for (const path of ["/", "/nope", ...examplePages]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(`/dashboard/vi${path}`)
    }

    await visit("/vi/")
    await page.goto("/dashboard/vi/probe-form")

    if (viewport.width >= 768) {
      await openMenu(page)
      const links = page.getByRole("navigation", { name: "Menu chính" })
      for (const link of await links.getByRole("link").all()) {
        // oxlint-disable-next-line no-await-in-loop -- one pointer
        await link.hover()
        const tooltip = page.locator("[data-slot=tooltip-content][data-open]")
        // oxlint-disable-next-line no-await-in-loop -- one pointer
        await expect(tooltip).toHaveText(await link.innerText())
        // oxlint-disable-next-line no-await-in-loop -- one pointer
        await look("a tooltip of the folded menu", tooltip)
      }
      await openMenu(page)
    } else {
      await openMenu(page)
      await expect(page.getByRole("dialog")).toBeVisible()
      await look("menu")
    }
    await accountMenu(page, /^Menu tài khoản/).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await look("account menu")

    if (examplePages.some((path) => path.startsWith("/projects"))) {
      await page.goto("/dashboard/vi/projects")
      await page.getByRole("button", { name: "Dự án mới" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await look("new project")
      await page.getByRole("button", { name: "Tạo dự án" }).click()
      await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible()
      await look("new project with an error")
    }

    await page.goto("/dashboard/vi/probe-form")
    const release = await holdRequests(page, "**/_serverFn/**", "POST")
    await page.getByLabel("Display name").fill("Lan")
    const save = page.locator("form [type=submit]")
    await save.click()
    await expect(save).toHaveAttribute("aria-disabled", "true")
    await look("a button that waits", save)
    release()
    const toasts = page.locator("[data-slot=toast-viewport]")
    await expect(toasts).toContainText("Saved")
    await look("toast", toasts)
  })
}

for (const user of ["forbidden", "busy-vi", "gone", "down"]) {
  test(`the Vietnamese page for ${user} has no English word`, async ({
    page,
  }) => {
    await openAs(page, user, "/dashboard/vi/probe")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    expect(await findEnglish(page.locator("html"))).toEqual([])
  })
}
