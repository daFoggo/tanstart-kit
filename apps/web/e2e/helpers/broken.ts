import { expect } from "@playwright/test"
import type { Page } from "@playwright/test"

import { readLog } from "./server-log"

export const broken = "http://localhost:4176"

export const dashboardLog = "../dashboard/.output/broken/error.log"

export const failAt = (page: Page, place: string) =>
  page.context().addCookies([{ name: "fail", value: place, url: broken }])

export async function expectLogged(
  id: string,
  message: string | RegExp,
  file = ".output/broken/error.log"
) {
  await expect
    .poll(async () =>
      (await readLog(file))
        .filter(({ requestId }) => requestId === id)
        .map((line) => line.message)
    )
    .toContainEqual(expect.stringMatching(message))
}
