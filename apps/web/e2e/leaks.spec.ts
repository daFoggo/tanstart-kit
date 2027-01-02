import { expect, test } from "@playwright/test"

import { broken, dashboardLog, expectLogged, failAt } from "./helpers/broken"
import { signIn } from "./helpers/sign-in"

const form = "/dashboard/probe-form"

for (const { place, path } of [
  { place: "function", path: form },
  { place: "loader", path: "/" },
  { place: "beforeLoad", path: "/" },
]) {
  test(`the HTML never holds the text of an error in a ${place}`, async ({
    page,
  }) => {
    if (path === form) {
      await page.goto(`${broken}/login?redirect=${path}`)
      await signIn(page, "an")
      await expect(page).toHaveURL(broken + path)
    }
    await failAt(page, place)
    const response = await page.goto(broken + path)
    expect(response?.status()).toBe(500)
    expect(await response?.text()).not.toContain("secret of")
    await expectLogged(
      response?.headers()["x-request-id"] ?? "",
      `secret of ${place}`,
      path === form ? dashboardLog : undefined
    )
  })
}

for (const place of ["function", "middleware"]) {
  test(`no answer holds the text of an error in a ${place}`, async ({
    page,
  }) => {
    await page.goto(`${broken}/login?redirect=${form}`)
    await signIn(page, "an")
    const save = page.getByRole("button", { name: "Save" })
    await expect(save).toBeEnabled()
    await failAt(page, place)
    const answers = page.waitForResponse(
      (response) =>
        response.url().includes("/_serverFn/") &&
        response.request().method() === (place === "function" ? "GET" : "POST")
    )
    await page.getByLabel("Display name").fill("An")
    await save.click()
    const answer = await answers
    expect(await answer.text()).not.toContain("secret of")
    await expectLogged(
      answer.headers()["x-request-id"] ?? "",
      `secret of ${place}`,
      dashboardLog
    )
  })
}
