import { expect, test } from "@playwright/test"

import { signIn, vietnamese } from "./helpers/sign-in"

const languages = [
  { prefix: "", labels: undefined },
  { prefix: "/vi", labels: vietnamese },
]
const sizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]

const VISUALLY_HIDDEN = 1

const findCutContent = (hiddenWidth: number) =>
  [document.documentElement, ...document.body.querySelectorAll("*")]
    .filter(
      (element) =>
        (getComputedStyle(element).webkitLineClamp !== "none" &&
          element.scrollHeight > element.clientHeight) ||
        ((element === document.documentElement ||
          getComputedStyle(element).overflowX !== "visible") &&
          element.clientWidth > hiddenWidth &&
          element.scrollWidth > element.clientWidth &&
          !(
            window.innerWidth < 390 &&
            element.getAttribute("data-slot") === "table-container"
          ))
    )
    .map(
      (element) =>
        `${element.tagName} ${element.getAttribute("data-slot") ?? ""}: ${element.scrollWidth}x${element.scrollHeight} in ${element.clientWidth}x${element.clientHeight}`
    )

for (const { prefix, labels } of languages) {
  for (const viewport of sizes) {
    test(`nothing is cut at ${viewport.width} px${prefix && " in Vietnamese"}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      const home = `/dashboard${prefix}`
      const visit = async (path: string) => {
        await page.goto(path)
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
        expect
          .soft(await page.evaluate(findCutContent, VISUALLY_HIDDEN), path)
          .toEqual([])
        if (viewport.width !== 1280) return
        const extra = await page.evaluate(
          () =>
            document.documentElement.scrollHeight -
            document.documentElement.clientHeight
        )
        expect.soft(extra, `${path} fits one view`).toBeLessThanOrEqual(0)
      }
      await visit(`${prefix}/`)
      await visit(`${prefix}/nope`)
      await visit(`${prefix}/login`)
      await signIn(page, "admin", "password", labels)
      await expect(page).toHaveURL(new RegExp(`${home}/?$`))
      for (const path of [
        "/",
        "/projects",
        "/projects?q=nothing",
        "/account",
        "/preferences",
        "/users",
        "/nope",
      ]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await visit(home + path)
      }
      await visit(`${prefix}/`)
    })
  }
}
