import type { Page } from "@playwright/test"

// why: only the setting of the browser changes `rem` in media queries, a size in CSS does not, https://www.w3.org/TR/mediaqueries-5/#units
export async function setLargeText(page: Page) {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send("Page.enable")
  await devtools.send("Page.setFontSizes", {
    fontSizes: { standard: 32, fixed: 26 },
  })
}

export const findTooWide = (page: Page) =>
  page.evaluate(() => [
    ...(document.documentElement.scrollWidth > window.innerWidth
      ? [`the page: ${document.documentElement.scrollWidth}`]
      : []),
    ...Array.from(document.querySelectorAll("[data-slot=button], a"))
      .filter(
        (button) =>
          button.clientWidth > 1 && button.scrollWidth > button.clientWidth
      )
      .map((button) => `the text of a button: ${button.textContent}`),
  ])
