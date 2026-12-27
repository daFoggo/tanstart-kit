import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests, holdScripts } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { signIn, vietnamese } from "./helpers/sign-in"

async function openPreferences(page: Page, path = "/dashboard/preferences") {
  const isVietnamese = path.includes("/vi/")
  await page.goto(`${isVietnamese ? "/vi" : ""}/login?redirect=${path}`)
  await signIn(page, "an", "password", isVietnamese ? vietnamese : undefined)
  await expect(page).toHaveURL(path)
}

for (const { path, name, save, tooLong } of [
  {
    path: "/dashboard/preferences",
    name: "Display name",
    save: "Save",
    tooLong: "Use at most 50 characters",
  },
  {
    path: "/dashboard/vi/preferences",
    name: "Tên hiển thị",
    save: "Lưu",
    tooLong: "Dùng tối đa 50 ký tự",
  },
]) {
  test(`${path} explains a wrong value and follows the correction`, async ({
    page,
  }) => {
    await openPreferences(page, path)
    const input = page.getByLabel(name)
    const button = page.getByRole("button", { name: save })
    await expect(button).toBeEnabled()

    await input.fill("x".repeat(51))
    await expect(page.getByRole("alert")).toHaveCount(0)
    await button.click()
    await expect(page.getByRole("alert")).toHaveText(tooLong)
    await expect(input).toBeFocused()
    await expect(input).toHaveAccessibleDescription(tooLong)
    await input.fill("ok")
    await expect(page.getByRole("alert")).toHaveCount(0)
    await expect(input).not.toHaveAttribute("aria-invalid", "true")
  })
}

for (const { path, submit, messages } of [
  {
    path: "/login",
    submit: "Sign in",
    messages: ["Enter a valid email address", "Fill in this field"],
  },
  {
    path: "/vi/login",
    submit: "Đăng nhập",
    messages: ["Nhập địa chỉ email hợp lệ", "Hãy điền ô này"],
  },
]) {
  test(`${path} explains both fields and focuses the first`, async ({
    page,
  }) => {
    await page.goto(path)
    await page.getByRole("button", { name: submit }).click()
    await expect(page.getByRole("alert")).toHaveText(messages)
    await expect(page.getByLabel("Email")).toBeFocused()
  })
}

test("a name typed before the page is ready is the one saved", async ({
  page,
}) => {
  await openPreferences(page)
  const release = await holdScripts(page)
  await page.goto("/dashboard/preferences", { waitUntil: "commit" })
  await page.getByLabel("Display name").fill("Early")
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled()
  release()
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("Name saved")).toBeVisible()
  await page.goto("/dashboard/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Hello, Early"
  )
})

test("a save goes on until the new name has arrived", async ({ page }) => {
  await openPreferences(page)
  const save = page.getByRole("button", { name: "Save" })
  await expect(save).toBeEnabled()
  const release = await holdRequests(page, "**/_serverFn/**", "GET")
  const reload = page.waitForRequest((request) => request.method() === "GET")
  await page.getByLabel("Display name").fill("Lan")
  await save.click()
  await reload
  await expect(save).toBeDisabled()
  release()
  await expect(save).toBeEnabled()
})

test("credentials filled before the page is ready sign the user in", async ({
  page,
}) => {
  const release = await holdScripts(page)
  await page.goto("/login?redirect=/dashboard/account", { waitUntil: "commit" })
  await page.getByLabel("Email").fill("an@example.test")
  await page.getByLabel("Password", { exact: true }).fill("password")
  release()
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL("/dashboard/account")
})

test("a wrong password keeps the form and says so", async ({ page }) => {
  await page.goto("/login")
  await signIn(page, "an", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )
  await expect(page.getByLabel("Email")).toHaveValue("an@example.test")
})

for (const { path, name, save, saved, region, close } of [
  {
    path: "/dashboard/preferences",
    name: "Display name",
    save: "Save",
    saved: "Name saved",
    region: "Notifications",
    close: "Close notification",
  },
  {
    path: "/dashboard/vi/preferences",
    name: "Tên hiển thị",
    save: "Lưu",
    saved: "Đã lưu tên",
    region: "Thông báo",
    close: "Đóng thông báo",
  },
]) {
  test(`${path} confirms a save with a toast that can be closed`, async ({
    page,
  }) => {
    await openPreferences(page, path)
    const problems = recordProblems(page)
    await page.getByLabel(name).fill("An")
    await page.getByRole("button", { name: save }).click()
    const toasts = page.getByRole("region", { name: region })
    await toasts.getByRole("dialog", { name: saved }).hover()
    await toasts.getByRole("button", { name: close }).click()
    await expect(toasts.getByRole("dialog")).toHaveCount(0)
    expect(problems).toEqual([])
  })
}

test("a failed save stays next to the form, without a toast", async ({
  page,
}) => {
  await openPreferences(page)
  await page.route("**/_serverFn/**", (route) => route.abort())
  await page.getByLabel("Display name").fill("An")
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Could not save the name. Try again."
  )
  await expect(page.getByText("Name saved")).toHaveCount(0)
})

for (const { path, name, button, failure } of [
  {
    path: "/dashboard/preferences",
    name: "Display name",
    button: "Save",
    failure: "Could not save the name. Try again.",
  },
  {
    path: "/login",
    name: "Email",
    button: "Sign in",
    failure: "The email or password is wrong.",
  },
]) {
  test(`${path} replaces the message of the last failure`, async ({ page }) => {
    if (path === "/login") {
      await page.goto(path)
      await signIn(page, "an", "wrong")
    } else {
      await openPreferences(page)
      await page.route("**/_serverFn/**", (route) => route.abort())
      await page.getByLabel(name).fill("An")
      await page.getByRole("button", { name: button }).click()
    }
    await expect(page.getByText(failure)).toBeVisible()
    await page.getByLabel(name).fill("x".repeat(51))
    await page.getByRole("button", { name: button }).click()
    await expect(page.getByLabel(name)).toHaveAttribute("aria-invalid", "true")
    await expect(page.getByText(failure)).toHaveCount(0)
  })
}
