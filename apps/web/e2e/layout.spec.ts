import { expect, test } from "@playwright/test"

import { examplePages } from "./helpers/example-pages"
import { findTooWide, setLargeText } from "./helpers/large-text"
import { accountMenu, openAs, signIn, vietnamese } from "./helpers/sign-in"

const languages = [
  { prefix: "", labels: undefined },
  { prefix: "/vi", labels: vietnamese },
]
const sizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]

const VISUALLY_HIDDEN = 1

const findCutContent = (hiddenWidth: number) =>
  [document.documentElement, ...document.body.querySelectorAll("*")]
    .filter(
      (element) =>
        (getComputedStyle(element).webkitLineClamp !== "none" &&
          element.scrollHeight > element.clientHeight) ||
        ((element === document.documentElement ||
          getComputedStyle(element).overflowX !== "visible") &&
          element.clientWidth > hiddenWidth &&
          element.scrollWidth > element.clientWidth &&
          !(
            window.innerWidth < 390 &&
            element.getAttribute("data-slot") === "table-container"
          ))
    )
    .map(
      (element) =>
        `${element.tagName} ${element.getAttribute("data-slot") ?? ""}: ${element.scrollWidth}x${element.scrollHeight} in ${element.clientWidth}x${element.clientHeight}`
    )

for (const { prefix, labels } of languages) {
  for (const viewport of sizes) {
    test(`nothing is cut at ${viewport.width} px${prefix && " in Vietnamese"}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      const home = `/dashboard${prefix}`
      const visit = async (path: string) => {
        await page.goto(path)
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
        expect
          .soft(await page.evaluate(findCutContent, VISUALLY_HIDDEN), path)
          .toEqual([])
        if (viewport.width !== 1280) return
        const extra = await page.evaluate(
          () =>
            document.documentElement.scrollHeight -
            document.documentElement.clientHeight
        )
        expect.soft(extra, `${path} fits one view`).toBeLessThanOrEqual(0)
      }
      await visit(`${prefix}/`)
      await visit(`${prefix}/nope`)
      await visit(`${prefix}/login`)
      await signIn(page, "admin", "password", labels)
      await expect(page).toHaveURL(new RegExp(`${home}/?$`))
      for (const path of [
        "/",
        "/probe",
        "/probe?q=nothing",
        "/probe-form",
        "/probe-admin",
        "/nope",
        ...examplePages,
      ]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await visit(home + path)
      }
      await visit(`${prefix}/`)
    })
  }
}

test("a wide table scrolls beside the menu and does not widen the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await openAs(page, "lan", "/dashboard/probe")
  const table = page.getByRole("table", { name: "Items" })
  await table.evaluate((element) => {
    element.style.minWidth = "1200px"
  })
  const frame = table.locator("..")
  expect(await frame.evaluate((element) => element.scrollWidth)).toBe(1200)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    768
  )
})

for (const width of [768, 1024, 1280, 1440]) {
  test(`the menu opens with large text at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await setLargeText(page)
    await openAs(page, "ada", "/dashboard/probe")
    await page.getByRole("button", { name: "Show or hide the menu" }).click()
    await page.getByRole("link", { name: "Probe form" }).click()
    await expect(page).toHaveURL("/dashboard/probe-form")
    await expect(page.getByRole("dialog")).toBeHidden()
    await page.getByRole("button", { name: "Show or hide the menu" }).click()
    await accountMenu(page).click()
    await page.getByRole("menuitem", { name: "Sign out" }).click()
    await expect(page).toHaveURL("/login")
  })
}

const menuTexts = {
  "": {
    toggle: "Show or hide the menu",
    dark: "Dark",
    account: /^Account menu/,
    signOut: "Sign out",
  },
  "/vi": {
    toggle: "Ẩn hoặc hiện menu",
    dark: "Tối",
    account: /^Menu tài khoản/,
    signOut: "Đăng xuất",
  },
}

for (const prefix of ["", "/vi"] as const) {
  for (const width of [320, 390]) {
    test(`large text fits ${width} px${prefix && " in Vietnamese"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 })
      await setLargeText(page)
      const texts = menuTexts[prefix]
      const home = `/dashboard${prefix}`
      const expectFits = async (what: string) => {
        expect.soft(await findTooWide(page), what).toEqual([])
      }
      for (const path of ["/", "/nope", "/login"]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await page.goto(prefix + path)
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await expectFits(prefix + path)
      }
      await openAs(page, "admin", `${home}/probe`)
      for (const path of [
        "/",
        "/probe-admin",
        "/nope",
        "/probe",
        ...examplePages,
      ]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await page.goto(home + path)
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await expectFits(home + path)
      }
      await page.goto(`${prefix}/`)
      await expectFits("the first page, signed in")
      await page.goto(`${home}/probe-form`)
      await expectFits(`${home}/probe-form`)
      for (const name of ["English", "Tiếng Việt"]) {
        // oxlint-disable-next-line no-await-in-loop -- the page scrolls to one after the other
        await page.getByRole("link", { name }).scrollIntoViewIfNeeded()
        // oxlint-disable-next-line no-await-in-loop -- the page scrolls to one after the other
        await expect(page.getByRole("link", { name })).toBeInViewport({
          ratio: 1,
        })
      }

      const menu = page.getByRole("dialog")
      const open = page.getByRole("button", { name: texts.toggle })
      await open.click()
      await expect(menu).toBeInViewport({ ratio: 1 })
      for (const theme of await menu
        .getByRole("group")
        .getByRole("button")
        .all()) {
        // oxlint-disable-next-line no-await-in-loop -- one after the other
        await expect(theme).toBeInViewport({ ratio: 1 })
      }
      const close = menu.getByRole("button", { name: texts.toggle })
      await expect(close).toBeInViewport({ ratio: 1 })
      await close.click()
      await expect(menu).toBeHidden()

      await open.click()
      await menu.getByRole("button", { name: texts.dark }).click()
      await expect(page.locator("html")).toHaveClass(/dark/)
      await menu.getByRole("button", { name: texts.account }).click()
      await expect(page.getByRole("menu")).toBeInViewport({ ratio: 1 })
      await expectFits("the account menu")
      await page.keyboard.press("Escape")
      await expect(page.getByRole("menu")).toBeHidden()

      const other = menu.getByRole("link", { name: prefix ? /^EN/ : /^VI/ })
      await expect(other).toBeInViewport({ ratio: 1 })
      await other.click()
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        prefix ? "en" : "vi"
      )
      const switched = menuTexts[prefix ? "" : "/vi"]
      await page.getByRole("button", { name: switched.toggle }).click()
      await accountMenu(page, switched.account).click()
      await page.getByRole("menuitem", { name: switched.signOut }).click()
      await expect(page).toHaveURL(/\/login$/)
    })
  }
}

for (const path of [
  "/probe-form",
  ...examplePages.filter((page) => page === "/preferences"),
]) {
  test(`${path}: a theme that was not saved says so below the whole row`, async ({
    page,
  }) => {
    await openAs(page, "ada", `/dashboard${path}`)
    await page.route("**/_serverFn/**", (route) => route.abort())
    const row = page.getByRole("main").locator("[data-slot=field]", {
      has: page.getByRole("button", { name: "Dark" }),
    })
    await row.getByRole("button", { name: "Dark" }).click()
    const alert = row.getByRole("alert")
    await expect(alert).toBeVisible()
    const [all, choices, message] = await Promise.all(
      [row, row.locator("[data-slot=toggle-group]"), alert].map((part) =>
        part.evaluate((element) => element.getBoundingClientRect().toJSON())
      )
    )
    expect(message.top).toBeGreaterThanOrEqual(choices.bottom)
    expect(message.width).toBe(all.width)
  })
}

test("one Escape closes the menu of a phone while a link has the focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "ada", "/dashboard/probe")
  await page.getByRole("button", { name: "Show or hide the menu" }).click()
  const menu = page.getByRole("dialog")
  await expect(menu).toBeVisible()
  const link = menu.getByRole("link", { name: "Probe form" })
  await page.keyboard.press("Tab")
  await link.focus()
  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
})

test("the menu that large text opens shows no tooltip over its names", async ({
  page,
  context,
  baseURL,
}) => {
  await context.addCookies([
    { name: "sidebar_state", value: "false", url: baseURL ?? "" },
  ])
  await setLargeText(page)
  await openAs(page, "ada", "/dashboard/probe")
  await page.getByRole("button", { name: "Show or hide the menu" }).click()
  const link = page
    .getByRole("dialog")
    .getByRole("link", { name: "Probe form" })
  await link.hover()
  await link.focus()
  await page.keyboard.press("Shift")
  await expect(page.locator("[data-slot=tooltip-content]")).toHaveCount(0)
})
