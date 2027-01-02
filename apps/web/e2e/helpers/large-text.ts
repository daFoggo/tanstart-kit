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
  page.evaluate(() => {
    const dom = {
      nameOf(control: Element) {
        return control.getAttribute("aria-label") ?? control.textContent.trim()
      },
      clippingEdges(element: Element): { left: number; right: number } {
        const parent = element.parentElement
        if (!parent) return { left: 0, right: window.innerWidth }
        const { overflowX } = getComputedStyle(parent)
        if (overflowX === "visible") return dom.clippingEdges(parent)
        if (overflowX === "auto" || overflowX === "scroll")
          return { left: -Infinity, right: Infinity }
        const { left, right } = parent.getBoundingClientRect()
        const outer = dom.clippingEdges(parent)
        return {
          left: Math.max(left, outer.left),
          right: Math.min(right, outer.right),
        }
      },
    }
    const controls = Array.from(
      document.querySelectorAll(
        "a, button, input, textarea, [data-slot=button], [role^=menuitem]"
      )
    ).filter(
      (control) =>
        control.clientWidth > 1 &&
        control.checkVisibility({ visibilityProperty: true })
    )
    return [
      ...(document.documentElement.scrollWidth > window.innerWidth
        ? [`the page: ${document.documentElement.scrollWidth}`]
        : []),
      ...controls
        .filter(
          (control) =>
            !control.matches("input, textarea") &&
            control.scrollWidth > control.clientWidth
        )
        .map((control) => `the text of ${dom.nameOf(control)}`),
      ...controls
        .filter((control) => {
          const box = control.getBoundingClientRect()
          const edges = dom.clippingEdges(control)
          return box.left < edges.left - 1 || box.right > edges.right + 1
        })
        .map((control) => `cut off: ${dom.nameOf(control)}`),
    ]
  })
