import { EventEmitter, once } from "node:events"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { accountMenu, signIn } from "./helpers/sign-in"

const mainMenu = (page: Page) =>
  page.getByRole("navigation", { name: "Main menu" })

test("every control shows its focus in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" })
  await page.goto("/login?redirect=/dashboard/probe")
  const outline = () =>
    page.evaluate(() => {
      const element = document.activeElement ?? document.body
      return `${element.tagName} ${getComputedStyle(element).outlineStyle}`
    })
  await page.getByLabel("Email").focus()
  expect(await outline()).toBe("INPUT solid")
  await page.getByRole("button", { name: "Sign in" }).focus()
  expect(await outline()).toBe("BUTTON solid")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  for (const link of [
    page.getByRole("link", { name: "Next" }),
    mainMenu(page).getByRole("link", { name: "Probe", exact: true }),
    page.getByRole("link", { name: "Name" }),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one element has the focus at a time
    await link.focus()
    // oxlint-disable-next-line no-await-in-loop -- one element has the focus at a time
    expect(await outline()).toBe("A solid")
  }
  await accountMenu(page).focus()
  await expect(
    mainMenu(page).getByRole("link", { name: "Probe", exact: true })
  ).toHaveCSS("outline-style", "none")
})

test("a pressed button keeps the focus while it works and after a failure", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/probe-form")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  const gate = new EventEmitter()
  const seen = once(gate, "seen")
  await page.route(/_serverFn/, async (route) => {
    await seen
    await route.abort()
  })
  const save = page.getByRole("button", { name: "Save" })
  await save.focus()
  await page.keyboard.press("Enter")
  await expect(save).toBeDisabled()
  await expect(save).toBeFocused()
  gate.emit("seen")
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(save).toBeFocused()
})

test("the menu button says whether the menu is open", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveAttribute("aria-expanded", "true")
  await button.click()
  await expect(button).toHaveAttribute("aria-expanded", "false")
})

for (const colorScheme of ["light", "dark"] as const) {
  test(`forced colors in ${colorScheme}: what is chosen stays readable, and panels have an edge`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme })
    await page.goto("/login?redirect=/dashboard/probe")
    await signIn(page, "lan")
    await expect(accountMenu(page)).toBeEnabled()
    for (const chosen of [
      mainMenu(page).getByRole("link", { name: "Probe", exact: true }),
      page.getByRole("link", { name: "English" }),
      page.getByRole("button", { name: "System" }),
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one control after the other
      const colors = await chosen.evaluate((element) => {
        const style = getComputedStyle(element)
        const probe = document.createElement("div")
        probe.style.cssText =
          "forced-color-adjust: none; background: SelectedItem; color: SelectedItemText"
        document.body.append(probe)
        const { backgroundColor, color } = getComputedStyle(probe)
        const icon = getComputedStyle(element.querySelector("svg") ?? element)
        const result = {
          isAdjusted: style.forcedColorAdjust,
          fill: style.backgroundColor === backgroundColor,
          text: style.color === color,
          icon: icon.color === color,
        }
        probe.remove()
        return result
      })
      expect(colors).toEqual({
        isAdjusted: "none",
        fill: true,
        text: true,
        icon: true,
      })
    }
    await accountMenu(page).click()
    for (const slot of ["card", "dropdown-menu-content"]) {
      // oxlint-disable-next-line no-await-in-loop -- one panel after the other
      await expect(page.locator(`[data-slot=${slot}]`).first()).toHaveCSS(
        "outline-style",
        "solid"
      )
    }
  })
}

test("one Escape closes the menu on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveCount(1)
  await expect(button).toBeEnabled()
  await button.click()
  const sheet = page.getByRole("dialog", { name: "Main menu" })
  await expect(sheet).toBeVisible()
  expect((await sheet.boundingBox())?.width).toBeCloseTo(288)
  await sheet.getByRole("link", { name: "Overview" }).focus()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
})

test("with reduced motion the menu of a phone does not move", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveCount(1)
  await expect(button).toBeEnabled()
  await page.evaluate(() => {
    const places = new Set<number>()
    const watch = () => {
      const menu = document.querySelector("[role=dialog]")
      if (menu) places.add(Math.round(menu.getBoundingClientRect().left))
      document.body.dataset.places = [...places].join()
      requestAnimationFrame(watch)
    }
    watch()
  })
  await button.click()
  const sheet = page.getByRole("dialog", { name: "Main menu" })
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(page.locator("body")).toHaveAttribute("data-places", "0")
})
