import { expect, test } from "@playwright/test"

for (let time = 1; time <= 10; time++) {
  test(`a page left while it starts does not blank the next one, time ${time}`, async ({
    page,
  }) => {
    await page.goto("/login")
    await page.evaluate(() => location.assign("/login?redirect=/"))
    await page.waitForURL("/login?redirect=/")
    await expect(
      page.getByRole("button", { name: "Sign in", exact: true })
    ).toBeEnabled()
  })
}
