import { expect, test } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

declare global {
  interface PerformanceEntry {
    value?: number
    sources?: {
      node: Node | null
      previousRect: DOMRect
      currentRect: DOMRect
    }[]
  }
}

const LIMIT = 0.001

const whenAllHtmlIsPainted = async () => {
  for (let frames = 0; frames < 2;) {
    // oxlint-disable-next-line no-await-in-loop -- one frame after the other
    await new Promise(requestAnimationFrame)
    if (document.readyState !== "loading") frames += 1
  }
  return performance.now()
}

const collectShifts = async (since: number) => {
  const shifts: { value: number; moved: string[] }[] = []
  new PerformanceObserver((list) => {
    for (const { startTime, value = 0, sources = [] } of list.getEntries()) {
      if (startTime < since) continue
      const moved = sources.map(({ node, previousRect, currentRect }) => {
        const element = node instanceof Element ? node : node?.parentElement
        const [from, to] = [previousRect, currentRect].map(
          ({ x, y, width, height }) =>
            [x, y, width, height].map(Math.round).join(" ")
        )
        return `${element?.tagName} ${element?.getAttribute("data-slot") ?? ""}: ${from} -> ${to}`
      })
      shifts.push({ value, moved })
    }
  }).observe({ type: "layout-shift", buffered: true })
  await document.fonts.ready
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  })
  return shifts
}

for (const { width, prefix } of [
  { width: 390, prefix: "/vi" },
  { width: 1440, prefix: "" },
]) {
  test(`nothing moves when fonts and scripts come late at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    const visit = async (path: string) => {
      const release = await holdRequests(page, "**/*.{js,woff2}")
      await page.goto(path, { waitUntil: "commit" })
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      const since = await page.evaluate(whenAllHtmlIsPainted)
      release()
      await page.waitForLoadState("networkidle")
      await expect(page.locator("button:disabled")).toHaveCount(0)
      const shifts = await page.evaluate(collectShifts, since)
      const total = shifts.reduce((sum, { value }) => sum + value, 0)
      expect
        .soft(total, `${path} ${JSON.stringify(shifts, null, 2)}`)
        .toBeLessThanOrEqual(LIMIT)
    }
    const home = `/dashboard${prefix}`
    await visit(`${prefix}/`)
    await visit(`${prefix}/login`)
    await openAs(page, "admin", `${home}/account`)
    for (const path of [
      "/",
      "/projects",
      "/account",
      "/preferences",
      "/users",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(home + path)
    }
    await visit(`${prefix}/`)
  })
}
