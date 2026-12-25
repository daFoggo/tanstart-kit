import { EventEmitter, once } from "node:events"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdScripts } from "./hold-scripts"
import { recordProblems } from "./problems"
import { signIn } from "./sign-in"

async function open(page: Page, path: string) {
  await page.goto(path)
  await signIn(page, "an")
  await expect(page).toHaveURL(path)
  // why: a search sent before hydration loads a new document, which loses the focus
  await expect(page.getByRole("button", { name: "Sign out" })).toBeEnabled()
}

const rows = (page: Page) => page.locator("tbody tr")

test("a guest signs in and returns to the same rows", async ({ page }) => {
  await open(page, "/projects?sort=-name&page=2")
  await expect(rows(page)).toHaveCount(10)
  await expect(rows(page).first()).toContainText("Project 25")
})

test("the first HTML has the rows and the browser does not read them again", async ({
  page,
}) => {
  await open(page, "/projects")
  const calls: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/_serverFn/")) calls.push(request.url())
  })
  const problems = recordProblems(page)
  const response = await page.reload({ waitUntil: "networkidle" })
  expect(await response?.text()).toContain("Project 10")
  await expect(rows(page)).toHaveCount(10)
  expect(calls).toEqual([])
  expect(problems).toEqual([])
})

test("sort, page and search are in the URL, and Back returns", async ({
  page,
}) => {
  await open(page, "/projects")
  const name = page.getByRole("columnheader", { name: "Name" })
  const owner = page.getByRole("columnheader", { name: "Owner" })
  await expect(name).toHaveAttribute("aria-sort", "ascending")
  await expect(owner).not.toHaveAttribute("aria-sort")

  await owner.getByRole("link").click()
  await expect(page).toHaveURL("/projects?sort=owner")
  await expect(owner).toHaveAttribute("aria-sort", "ascending")
  await owner.getByRole("link").click()
  await expect(page).toHaveURL("/projects?sort=-owner")
  await expect(owner).toHaveAttribute("aria-sort", "descending")
  await expect(rows(page).first()).toContainText("Chi")

  await page.getByRole("link", { name: "Next" }).click()
  await expect(page).toHaveURL("/projects?sort=-owner&page=2")
  await expect(page.getByText("Page 2 of 4")).toBeVisible()

  await page.getByRole("searchbox").fill("project 3")
  await page.getByRole("button", { name: "Search" }).click()
  await expect(rows(page)).toHaveCount(6)
  await expect(page.getByText("Page 1 of 1")).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/projects?sort=-owner&page=2")
  await expect(page.getByRole("searchbox")).toHaveValue("")
  await expect(rows(page)).toHaveCount(10)
})

test("a search for a number finds it, also from a typed URL", async ({
  page,
}) => {
  await open(page, "/projects")
  await page.getByRole("searchbox").fill("35")
  await page.getByRole("button", { name: "Search" }).click()
  await expect(rows(page)).toHaveCount(1)

  await expect(page.getByRole("searchbox")).toHaveValue("35")

  await page.goto("/projects?q=35")
  await expect(page.getByRole("searchbox")).toHaveValue("35")
  await expect(rows(page)).toHaveCount(1)
})

test("wrong values in the URL fall back", async ({ page }) => {
  await open(page, "/projects")
  await page.goto("/projects?sort=hack&page=-1")
  await expect(page).toHaveURL("/projects")
  await expect(rows(page).first()).toContainText("Project 01")

  await page.goto("/projects?page=99")
  await expect(page).toHaveURL("/projects?page=4")
  await page.goto("/vi/projects?page=99")
  await expect(page).toHaveURL("/vi/projects?page=4")
  await expect(page.getByText("Trang 4 / 4")).toBeVisible()
})

test("no match says so, and a sort still starts ascending", async ({
  page,
}) => {
  await open(page, "/projects")
  await page.goto("/projects?q=zzz")
  await expect(page.getByText("No projects found")).toBeVisible()
  await page
    .getByRole("columnheader", { name: "Owner" })
    .getByRole("link")
    .click()
  await expect(page).toHaveURL("/projects?q=zzz&sort=owner")
})

test("a search from the keyboard keeps the focus", async ({ page }) => {
  await open(page, "/projects")
  const box = page.getByRole("searchbox")
  await box.fill(" project 3 ")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(6)
  await expect(box).toHaveValue("project 3")
  await expect(box).toBeFocused()

  await box.fill("35")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(1)
  await page.goBack()
  await expect(rows(page)).toHaveCount(6)
  await expect(box).toHaveValue("project 3")
})

test("a search before the page is ready keeps the sort", async ({ page }) => {
  await open(page, "/projects?sort=-owner")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  await page.getByRole("searchbox").fill("project 3")
  await page.getByRole("searchbox").press("Enter")
  await expect(page).toHaveURL(/sort=-owner/)
  release()
  await expect(rows(page)).toHaveCount(6)
})

test("text that was not sent goes away with the list it was for", async ({
  page,
}) => {
  await open(page, "/projects")
  const box = page.getByRole("searchbox")
  await box.fill("unsent")
  await page.getByRole("link", { name: "Owner" }).click()
  await expect(page).toHaveURL("/projects?sort=owner")
  await expect(box).toHaveValue("")

  await box.fill("unsent")
  await page.goBack()
  await expect(page).toHaveURL("/projects")
  await expect(box).toHaveValue("")
  await page.goForward()
  await expect(page).toHaveURL("/projects?sort=owner")
  await expect(box).toHaveValue("")
})

test("text typed while the results load stays", async ({ page }) => {
  await open(page, "/projects")
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route("**/_serverFn/**", async (route) => {
    await released
    await route.continue()
  })
  const box = page.getByRole("searchbox")
  await box.fill("3")
  await box.press("Enter")
  await expect(page).toHaveURL(/q=%223%22/)
  await box.pressSequentially("5")
  gate.emit("release")
  await expect(rows(page).first()).toContainText("Project 03")
  await expect(box).toHaveValue("35")
})

test("text typed before the page is ready stays", async ({ page }) => {
  await open(page, "/projects")
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  const box = page.getByRole("searchbox")
  await box.fill("project 3")
  release()
  await expect(page.getByRole("button", { name: "Sign out" })).toBeEnabled()
  await expect(box).toHaveValue("project 3")
  await box.press("Enter")
  await expect(rows(page)).toHaveCount(6)
})
