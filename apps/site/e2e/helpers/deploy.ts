import { EventEmitter, once } from "node:events"

import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

export async function replaceFiles(page: Page) {
  let isOld = true
  const gate = new EventEmitter()
  let released: Promise<unknown> | undefined
  page.on("request", (request) => {
    if (request.isNavigationRequest()) isOld = false
  })
  await page.route("**/assets/*.js", async (route) => {
    await released
    await (isOld
      ? route.fulfill({ status: 404, body: "Not found" })
      : route.continue())
  })
  return {
    hold() {
      released = once(gate, "release")
      return () => gate.emit("release")
    },
    async expectNoReload() {
      await page.evaluate(async () => {
        await fetch("/robots.txt", { cache: "no-store" })
      })
      expect(isOld).toBe(true)
    },
  }
}
