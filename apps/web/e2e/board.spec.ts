import { expect, test } from "@playwright/test"

import { recordProblems } from "./problems"

test.beforeEach(async ({ page }) => {
  await page.goto("/board", { waitUntil: "networkidle" })
  await expect(page.locator("main")).not.toHaveAttribute("inert")
})

test("undo puts back one person and keeps later changes", async ({ page }) => {
  const remove = async (name: string) => {
    await page.getByRole("button", { name: `Manage ${name}` }).click()
    await page.getByRole("menuitem", { name: "Remove access" }).click()
  }
  await remove("Mai Trần")
  await expect(
    page.getByRole("heading", { name: "People with access" })
  ).toBeFocused()
  await remove("Jonas Weber")
  // why: the older message lies behind the newer one until the pointer is over them
  await page.getByText("Jonas Weber no longer has access").hover()
  await page
    .getByRole("dialog")
    .filter({ hasText: "Mai Trần" })
    .getByRole("button", { name: "Undo" })
    .dblclick()
  await expect(
    page.getByRole("button", { name: "Manage Mai Trần" })
  ).toHaveCount(1)
  await expect(
    page.getByRole("button", { name: "Manage Jonas Weber" })
  ).toHaveCount(0)
})

test("a project keeps its name until the new one is valid", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Rename project" }).click()
  const name = page.getByLabel("Project name")
  await name.fill("   ")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(name).toBeVisible()
  await name.fill(" Orion ")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(name).toBeHidden()
  await expect(page.getByRole("heading", { name: "Orion" })).toBeVisible()
  await page.getByRole("button", { name: "Delete project" }).click()
  const confirm = page.getByRole("alertdialog")
  await confirm.getByRole("button", { name: "Delete project" }).click()
  await expect(confirm).toBeHidden()
})

test("the keyboard reaches the actions of a file", async ({ page }) => {
  await page.getByRole("tab", { name: "Grid" }).click()
  await page.getByRole("button", { name: "Actions for Q2 forecast" }).focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")
  await expect(page.getByText("Link copied")).toBeVisible()
})

test("nothing slides when the system asks for less motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.getByRole("button", { name: "Share" }).click()
  const moving = await page.getByRole("dialog").evaluate((dialog) =>
    dialog
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.transitionProperty)
      .filter((property) => property !== "opacity")
  )
  expect(moving).toEqual([])
})

for (const path of ["/board", "/vi/board"]) {
  for (const width of [320, 640, 768, 1280]) {
    test(`${path} fits at ${width}px`, async ({ page }) => {
      const problems = recordProblems(page)
      await page.setViewportSize({ width, height: 900 })
      await page.goto(path, { waitUntil: "networkidle" })
      const result = await page.evaluate(() => ({
        sideways:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        cut: [...document.querySelectorAll("[data-slot=item-title]")]
          .filter((title) => {
            const row = title.closest("[data-slot=item]")
            return (
              row !== null &&
              title.getBoundingClientRect().right >
                row.getBoundingClientRect().right
            )
          })
          .map((title) => title.textContent),
      }))
      expect(result).toEqual({ sideways: 0, cut: [] })
      // why: Recharts measures its box once before the layout is ready
      expect(
        problems.filter((text) => !text.includes("of chart should be greater"))
      ).toEqual([])
    })
  }
}

test("each skill can be taken off the board and put back", async ({ page }) => {
  const background = () =>
    page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const styled = await background()
  await page.getByRole("button", { name: "better-colors" }).click()
  await expect.poll(background).not.toBe(styled)
  await page.getByRole("button", { name: "After", exact: true }).click()
  await expect.poll(background).toBe(styled)
  await page.getByRole("button", { name: "Before", exact: true }).click()
  await expect(page.getByRole("button", { name: "better-ui" })).toHaveAttribute(
    "aria-pressed",
    "false"
  )
})
