import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

/** Five visits with the same cookie; each must stay signed in. */
export async function loadInParallel(page: Page) {
  const responses = await Promise.all(
    Array.from({ length: 5 }, () => page.request.get("/account"))
  )
  for (const response of responses) {
    expect(new URL(response.url()).pathname).toBe("/account")
  }
}
