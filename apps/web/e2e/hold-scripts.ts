import { EventEmitter, once } from "node:events"

import type { Page } from "@playwright/test"

export async function holdScripts(page: Page) {
  const gate = new EventEmitter()
  const released = once(gate, "release")
  await page.route("**/assets/*.js", async (route) => {
    await released
    await route.continue()
  })
  return () => gate.emit("release")
}
