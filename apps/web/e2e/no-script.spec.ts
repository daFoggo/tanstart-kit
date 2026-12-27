import { expect, test } from "@playwright/test"

test.use({ javaScriptEnabled: false })

test("the sign-in says that it needs JavaScript", async ({ page }) => {
  await page.goto("/login")
  const note = page.locator("noscript").getByRole("note")
  await expect(note).toBeVisible()
  await expect(note).toContainText("Signing in needs JavaScript.")
})
