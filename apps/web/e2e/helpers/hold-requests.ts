import { EventEmitter, once } from "node:events"

import type { Page } from "@playwright/test"

export async function holdRequests(page: Page, url: string, method?: string) {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route(url, async (route) => {
    if (!method || route.request().method() === method) await released
    await route.continue()
  })
  return () => gate.emit("release")
}

export const holdScripts = (page: Page) => holdRequests(page, "**/assets/*.js")
