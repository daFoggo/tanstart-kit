import { EventEmitter, once } from "node:events"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn } from "./sign-in"

const field = (page: Page) => page.getByRole("textbox", { name: "Name" })

async function create(page: Page, name: string) {
  await field(page).fill(name)
  await page.getByRole("button", { name: "Create project" }).click()
}

test.beforeEach(async ({ page }, { testId }) => {
  await page.goto("/projects")
  await signIn(page, `maker-${testId}-${Date.now()}`)
  await expect(page).toHaveURL("/projects")
})

test("a rejected name can be corrected and sent again", async ({ page }) => {
  const answers: string[] = []
  page.on("response", async (response) => {
    if (response.url().includes("/_serverFn/")) {
      answers.push(await response.text())
    }
  })
  await create(page, "Project 01")
  await expect(page.getByText("Another project has this name")).toBeVisible()
  await expect(field(page)).toBeFocused()
  await expect(field(page)).toHaveValue("Project 01")

  await create(page, "a/b")
  await expect(page.getByText("Check this value")).toBeVisible()
  await expect(field(page)).toBeFocused()

  await create(page, "A new one")
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(page.getByRole("cell", { name: "A new one" })).toBeVisible()
  await expect(field(page)).toHaveValue("")
  await expect(page.getByText("Check this value")).toHaveCount(0)

  expect(answers.join()).toContain("name_taken")
  expect(answers.join()).not.toMatch(/exists|Bad:/)
})

test("a rejected name is explained in Vietnamese", async ({ page }) => {
  await page.goto("/vi/projects")
  await page.getByRole("textbox", { name: "Tên" }).fill("Project 01")
  await page.getByRole("button", { name: "Tạo dự án" }).click()
  await expect(page.getByText("Đã có dự án khác dùng tên này")).toBeVisible()
})

test("a failure that is not about a field can be tried again", async ({
  page,
}) => {
  await page.route("**/_serverFn/**", (route) => route.abort())
  await create(page, "Another try")
  const alert = page.getByText("Could not create the project. Try again.")
  await expect(alert).toBeVisible()
  await expect(field(page)).toHaveValue("Another try")

  await page.unroute("**/_serverFn/**")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page.getByRole("cell", { name: "Another try" })).toBeVisible()
  await expect(alert).toHaveCount(0)
})

for (const way of ["a click", "Enter"]) {
  test(`a rejected name can be sent again with ${way}`, async ({ page }) => {
    await create(page, "Project 01")
    await expect(page.getByText("Another project has this name")).toBeVisible()
    const again = page.waitForRequest("**/_serverFn/**", { timeout: 5000 })
    if (way === "Enter") await field(page).press("Enter")
    else await page.getByRole("button", { name: "Create project" }).click()
    await again
    await expect(page.getByText("Another project has this name")).toBeVisible()
    await expect(field(page)).toBeFocused()
  })
}

test("text typed while a project is saved stays", async ({ page }) => {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route("**/_serverFn/**", async (route) => {
    await released
    await route.continue()
  })
  await create(page, "Alpha")
  await field(page).fill("Beta")
  gate.emit("release")
  await expect(page.getByText("Project created")).toBeVisible()
  await expect(field(page)).toHaveValue("Beta")
})

test("a wrong value replaces the message of the last failure", async ({
  page,
}) => {
  await page.route("**/_serverFn/**", (route) => route.abort())
  await create(page, "Alpha")
  const failure = page.getByText("Could not create the project. Try again.")
  await expect(failure).toBeVisible()
  await create(page, " ")
  await expect(page.getByText("Fill in this field")).toBeVisible()
  await expect(failure).toHaveCount(0)
})

test("a failure still shows when the field was emptied meanwhile", async ({
  page,
}) => {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route("**/_serverFn/**", async (route) => {
    await released
    await route.abort()
  })
  await create(page, "Alpha")
  await field(page).fill("")
  gate.emit("release")
  await expect(
    page.getByText("Could not create the project. Try again.")
  ).toBeVisible()
})
