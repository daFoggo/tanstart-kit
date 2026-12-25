import { EventEmitter, once } from "node:events"

import type { Page } from "@playwright/test"

export async function holdRequests(page: Page, url: string) {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route(url, async (route) => {
    await released
    await route.continue()
  })
  return () => gate.emit("release")
}

export const holdScripts = (page: Page) => holdRequests(page, "**/assets/*.js")
