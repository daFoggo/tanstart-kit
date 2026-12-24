import type { Page } from "@playwright/test"

export function recordProblems(page: Page) {
  const problems: string[] = []
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("console", (message) => {
    if (["error", "warning"].includes(message.type())) {
      problems.push(message.text())
    }
  })
  return problems
}
