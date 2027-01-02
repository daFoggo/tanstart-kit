import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "../../web/e2e/helpers/hold-requests"
import { findTooWide, setLargeText } from "../../web/e2e/helpers/large-text"
import { openAs } from "./helpers/open-as"

const dialog = (page: Page) => page.getByRole("dialog", { name: "New project" })
const field = (page: Page) => page.getByRole("textbox", { name: "Name" })
const opener = (page: Page) => page.getByRole("button", { name: "New project" })
const pressOutside = (page: Page) => page.mouse.click(5, 300)

test.beforeEach(async ({ page }) => {
  await openAs(page, "member", "/examples/projects")
})

for (const size of [
  { width: 390, height: 844 },
  { width: 1280, height: 720 },
]) {
  test(`a press outside keeps the text, Escape and Cancel throw it away at ${size.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await opener(page).click()
    await expect(field(page)).toBeFocused()
    await field(page).fill("Half a name")
    await pressOutside(page)
    await expect(dialog(page)).toHaveCount(0)
    await expect(opener(page)).toBeFocused()
    await opener(page).click()
    await expect(field(page)).toHaveValue("Half a name")
    await page.keyboard.press("Escape")

    for (const leave of [
      () => page.keyboard.press("Escape"),
      () => page.getByRole("button", { name: "Cancel" }).click(),
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await opener(page).click()
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await field(page).fill("Half a name")
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await leave()
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await expect(dialog(page)).toHaveCount(0)
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await expect(opener(page)).toBeFocused()
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await opener(page).click()
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await expect(field(page)).toHaveValue("")
      // oxlint-disable-next-line no-await-in-loop -- one way out after the other
      await page.keyboard.press("Escape")
    }
  })

  test(`a long form is reached to its last button at ${size.width} px`, async ({
    page,
  }) => {
    await page.setViewportSize(size)
    await opener(page).click()
    await dialog(page)
      .locator("[data-slot=field-group]")
      .evaluate((fields) => {
        fields.style.minHeight = "1200px"
      })
    const box = await dialog(page).boundingBox()
    expect(box?.y).toBeGreaterThanOrEqual(0)
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(size.height)
    await dialog(page).hover()
    await page.mouse.wheel(0, 1200)
    await expect(page.getByRole("button", { name: "Cancel" })).toBeInViewport({
      ratio: 1,
    })
  })
}

test("text that was thrown away does not come back while the dialog still closes", async ({
  page,
}) => {
  await opener(page).click()
  await field(page).fill("Half a name")
  const again = await page.locator("[data-slot=dialog-trigger]").elementHandle()
  await page.getByRole("button", { name: "Cancel" }).dispatchEvent("click")
  await again?.dispatchEvent("click")
  await expect(field(page)).toHaveValue("")
  await expect(field(page)).toBeVisible()
})

test("a field on a phone has 16 px, or iOS zooms the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await opener(page).click()
  await expect(field(page)).toHaveCSS("font-size", "16px")
})

test("a press outside does not close a form that sends", async ({ page }) => {
  await opener(page).click()
  const release = await holdRequests(page, "**/_serverFn/**", "POST")
  await field(page).fill("broken")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page.getByRole("button", { name: "Cancel" })).toBeDisabled()
  await pressOutside(page)
  release()
  await expect(dialog(page).getByRole("alert")).toBeVisible()
  await expect(field(page)).toHaveValue("broken")
})

test("the focus stays in the dialog", async ({ page }) => {
  await opener(page).click()
  await expect(field(page)).toBeFocused()
  for (const key of ["Tab", "Tab", "Tab", "Tab", "Shift+Tab"]) {
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await page.keyboard.press(key)
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await expect(dialog(page).locator(":focus")).toHaveCount(1)
  }
})

test("with less motion the dialog fades in its place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.evaluate(() => {
    const places = new Set<string>()
    const watch = () => {
      const box = document
        .querySelector("[data-slot=dialog-content]")
        ?.getBoundingClientRect()
      if (box) places.add(`${Math.round(box.top)} ${Math.round(box.width)}`)
      document.body.dataset.places = [...places].join()
      requestAnimationFrame(watch)
    }
    watch()
  })
  await opener(page).click()
  await expect(field(page)).toBeFocused()
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        ({ playState, timeline }) =>
          playState === "finished" || timeline !== document.timeline
      )
  )
  const places = await page.locator("body").getAttribute("data-places")
  expect(places?.split(",")).toHaveLength(1)
})

test("large text fits the dialog at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await setLargeText(page)
  await page.goto("/examples/projects")
  await opener(page).click()
  await expect(field(page)).toBeFocused()
  expect(await findTooWide(page)).toEqual([])
})
