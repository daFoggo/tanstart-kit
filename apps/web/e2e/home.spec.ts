import { expect, test } from "@playwright/test"

test("home renders on the server and hydrates without console errors", async ({
  page,
}) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })

  const response = await page.goto("/", { waitUntil: "networkidle" })

  // The client re-renders after a server error, so check the server HTML too.
  expect(await response?.text()).toContain("Project ready!")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Project ready!"
  )
  await expect(page.getByRole("button", { name: "Button" })).toBeVisible()
  expect(errors).toEqual([])
})

test("unknown route returns 404", async ({ page }) => {
  const response = await page.goto("/missing")
  expect(response?.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("404")
})
