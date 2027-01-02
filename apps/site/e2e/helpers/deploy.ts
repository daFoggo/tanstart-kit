import type { Page } from "@playwright/test"

export async function replaceFiles(page: Page) {
  let isOld = true
  page.on("request", (request) => {
    if (request.isNavigationRequest()) isOld = false
  })
  await page.route("**/assets/*.js", (route) =>
    isOld ? route.fulfill({ status: 404, body: "Not found" }) : route.continue()
  )
}
