import { expect, test } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

for (const { path, name, save } of [
  { path: "/dashboard/probe", name: "Name", save: "Add" },
  { path: "/dashboard/probe-form", name: "Display name", save: "Save" },
]) {
  test(`${path} sends once while Enter is held down`, async ({ page }) => {
    await openAs(page, `once-${Date.now()}`, path)
    const release = await holdRequests(page, "**/_serverFn/**", "POST")
    const sent: string[] = []
    page.on("request", (request) => {
      if (request.method() === "POST") sent.push(request.url())
    })
    const field = page.getByRole("textbox", { name, exact: true })
    await field.fill("Once")
    for (let time = 1; time <= 15; time++) {
      // oxlint-disable-next-line no-await-in-loop -- a held key repeats in order
      await page.keyboard.down("Enter")
    }
    await page.keyboard.up("Enter")
    const button = page.getByRole("button", { name: save, exact: true })
    await expect(button).toBeDisabled()
    release()
    await expect(button).toBeEnabled()
    expect(sent).toHaveLength(1)
  })
}
