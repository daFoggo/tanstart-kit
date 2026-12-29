import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

const phone = { width: 390, height: 844 }
const desktop = { width: 1280, height: 720 }

const drawer = (page: Page) => page.getByRole("dialog", { name: "New project" })
const field = (page: Page) => page.getByRole("textbox", { name: "Name" })
const opener = (page: Page) => page.getByRole("button", { name: "New project" })

const rest = (page: Page) =>
  page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          ({ timeline, effect }) =>
            timeline === document.timeline &&
            effect?.getComputedTiming().endTime !== Infinity
        )
        .map(({ finished }) => finished)
    )
  )

const edges = async (page: Page, element: Locator) => {
  await rest(page)
  const { x, y, width, height } = (await element.boundingBox()) ?? {
    x: NaN,
    y: NaN,
    width: NaN,
    height: NaN,
  }
  return [x, y, x + width, y + height].map(Math.round)
}

async function swipe(page: Page, from: Locator, by: { x: number; y: number }) {
  const box = await from.boundingBox()
  if (!box) throw new Error("Nothing to swipe")
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  const touch = await page.context().newCDPSession(page)
  const send = (type: "touchStart" | "touchMove" | "touchEnd", part: number) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [{ x: start.x + by.x * part, y: start.y + by.y * part }],
    })
  await send("touchStart", 0)
  for (const part of [0.1, 0.25, 0.5, 0.75, 1]) {
    // oxlint-disable-next-line no-await-in-loop -- a finger moves step by step
    await send("touchMove", part)
  }
  await send("touchEnd", 1)
}

const open = async (page: Page, size: { width: number; height: number }) => {
  await page.setViewportSize(size)
  await openAs(page, "lan", "/dashboard/projects")
  await opener(page).click()
  await expect(drawer(page)).toBeVisible()
}

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: phone })

  test("a form comes from the bottom and a swipe closes it without losing the text", async ({
    page,
  }) => {
    await open(page, phone)
    const [left, top = 0, right, bottom] = await edges(page, drawer(page))
    expect([left, right, bottom]).toEqual([0, phone.width, phone.height])
    expect(top).toBeGreaterThan(phone.height / 3)
    await expect(field(page)).toHaveCSS("font-size", "16px")

    await field(page).fill("Half a name")
    await swipe(page, drawer(page).getByRole("heading"), { x: 0, y: 260 })
    await expect(drawer(page)).toHaveCount(0)
    await opener(page).click()
    await expect(field(page)).toHaveValue("Half a name")

    await drawer(page).getByRole("button", { name: "Cancel" }).click()
    await expect(drawer(page)).toHaveCount(0)
    await opener(page).tap()
    await expect(field(page)).toHaveValue("")
    await expect(drawer(page)).toBeFocused()
  })

  test("a swipe while it sends leaves the form in its place", async ({
    page,
  }) => {
    await open(page, phone)
    const before = await edges(page, drawer(page))
    const release = await holdRequests(page, "**/_serverFn/**", "POST")
    await field(page).fill("broken")
    await page.getByRole("button", { name: "Create project" }).click()
    await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled()
    await swipe(page, drawer(page).getByRole("heading"), { x: 0, y: 260 })
    expect(await edges(page, drawer(page))).toEqual(before)
    await page.touchscreen.tap(200, 100)
    expect(await edges(page, drawer(page))).toEqual(before)
    release()
    await expect(drawer(page).getByRole("alert")).toBeVisible()
  })
})

test("the keyboard of a phone leaves the buttons in sight", async ({
  browser,
}) => {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: phone,
  })
  await open(page, phone)
  await field(page).tap()
  await page.evaluate(() => {
    const seen = window.visualViewport
    if (!seen) throw new Error("No visual viewport")
    Object.defineProperty(seen, "height", { get: () => 500 })
    seen.dispatchEvent(new Event("resize"))
  })
  for (const part of [
    field(page),
    page.getByRole("button", { name: "Cancel" }),
    page.getByRole("button", { name: "Create project" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one part after the other
    await expect
      .poll(async () => (await edges(page, part))[3])
      .toBeLessThanOrEqual(500)
  }
  await page.close()
})

for (const size of [phone, desktop]) {
  test(`a long form scrolls between its title and its buttons at ${size.width} px`, async ({
    page,
  }) => {
    await open(page, size)
    const body = drawer(page).locator("[data-slot=drawer-body]")
    await body.locator("[data-slot=field-group]").evaluate((fields) => {
      fields.style.minHeight = "1200px"
    })
    await rest(page)
    await body.hover()
    await page.mouse.wheel(0, 600)
    await expect
      .poll(() => body.evaluate(({ scrollTop }) => scrollTop))
      .toBeGreaterThan(300)
    for (const part of [
      drawer(page).getByRole("heading"),
      page.getByRole("button", { name: "Cancel" }),
      page.getByRole("button", { name: "Create project" }),
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one part after the other
      await expect(part).toBeInViewport({ ratio: 1 })
    }
  })

  test(`the buttons are reached in the order in which they stand at ${size.width} px`, async ({
    page,
  }) => {
    await open(page, size)
    const places: number[] = []
    for (const name of ["Cancel", "Create project"]) {
      const button = page.getByRole("button", { name })
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await page.keyboard.press("Tab")
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await expect(button).toBeFocused()
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      const [left = 0, top = 0] = await edges(page, button)
      places.push(top * size.width + left)
    }
    expect(places).toEqual(places.toSorted((one, other) => one - other))
  })
}

test("text that was thrown away does not come back while the drawer still closes", async ({
  page,
}) => {
  await open(page, desktop)
  await field(page).fill("Half a name")
  const again = await page.locator("[data-slot=drawer-trigger]").elementHandle()
  await page.getByRole("button", { name: "Cancel" }).dispatchEvent("click")
  await again?.dispatchEvent("click")
  await expect(field(page)).toHaveValue("")
  await expect(field(page)).toBeVisible()
})

test("a form stands at the right side of a wide window, and a press outside keeps the text", async ({
  page,
}) => {
  await open(page, desktop)
  const [left = 0, ...others] = await edges(page, drawer(page))
  expect(others).toEqual([0, desktop.width, desktop.height])
  expect(left).toBeGreaterThan(desktop.width / 2)

  await field(page).fill("Half a name")
  await page.mouse.click(200, 400)
  await expect(drawer(page)).toHaveCount(0)
  await expect(opener(page)).toBeFocused()
  await opener(page).click()
  await expect(field(page)).toHaveValue("Half a name")
  await page.keyboard.press("Escape")
  await expect(drawer(page)).toHaveCount(0)
  await opener(page).click()
  await expect(field(page)).toHaveValue("")
})

test("the focus stays in the drawer and goes back to its button", async ({
  page,
}) => {
  await open(page, desktop)
  await expect(field(page)).toBeFocused()
  for (const key of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab"]) {
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await page.keyboard.press(key)
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await expect(drawer(page).locator(":focus")).toHaveCount(1)
  }
  await page.keyboard.press("Escape")
  await expect(opener(page)).toBeFocused()
})

test("a window that gets narrow keeps the form and its text", async ({
  page,
}) => {
  await open(page, desktop)
  await field(page).fill("Half a name")
  await page.setViewportSize(phone)
  await expect
    .poll(() => edges(page, drawer(page)))
    .toEqual([0, expect.any(Number), phone.width, phone.height])
  await expect(field(page)).toHaveValue("Half a name")
  await expect(field(page)).toBeFocused()
})

test("a mouse that selects the text does not move the drawer", async ({
  page,
}) => {
  await open(page, desktop)
  await field(page).fill("Half a name")
  const before = await edges(page, drawer(page))
  const box = await field(page).boundingBox()
  if (!box) throw new Error("No field")
  await page.mouse.move(box.x + 15, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 250, box.y + box.height / 2, { steps: 8 })
  expect(await edges(page, drawer(page))).toEqual(before)
  await page.mouse.up()
  await expect(drawer(page)).toBeVisible()
})
