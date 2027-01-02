import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

export async function loadInParallel(page: Page) {
  const responses = await Promise.all(
    Array.from({ length: 5 }, () => page.request.get("/dashboard/probe"))
  )
  for (const response of responses) {
    expect(new URL(response.url()).pathname).toBe("/dashboard/probe")
    expect(response.status()).toBe(200)
  }
}
