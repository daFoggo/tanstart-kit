import type { Page } from "@playwright/test"

export const readBoxes = (page: Page) =>
  page.evaluate(() => {
    const dom = {
      isSeen(color: string) {
        return !/^transparent$|[,/] 0\)$/.test(color)
      },
      draws(element: Element) {
        const style = getComputedStyle(element)
        return (
          dom.isSeen(style.backgroundColor) ||
          (parseFloat(style.borderTopWidth) > 0 &&
            dom.isSeen(style.borderTopColor)) ||
          (style.boxShadow.match(/\w+\([^)]*\)/g) ?? []).some((color) =>
            dom.isSeen(color)
          )
        )
      },
      surfaceOf(element: Element): Element {
        const parent = element.parentElement
        if (!parent) return document.documentElement
        return dom.draws(parent) ||
          getComputedStyle(parent).overflowX !== "visible"
          ? parent
          : dom.surfaceOf(parent)
      },
      partsOf(element: Element): { box: DOMRect; isIcon: boolean }[] {
        return [...element.childNodes]
          .flatMap((node) => {
            if (node instanceof Element) {
              const box = node.getBoundingClientRect()
              const isIcon = node.matches("svg")
              if (isIcon || dom.draws(node)) return [{ box, isIcon }]
              const isForReadersOnly =
                box.width <= 1 && getComputedStyle(node).overflowX === "hidden"
              return isForReadersOnly ? [] : dom.partsOf(node)
            }
            const range = document.createRange()
            range.selectNode(node)
            return [...range.getClientRects()].map((box) => ({
              box,
              isIcon: false,
            }))
          })
          .filter(({ box }) => box.width > 1)
      },
      contentOf(element: Element) {
        const parts = dom.partsOf(element)
        return {
          left: Math.min(...parts.map(({ box }) => box.left)),
          right: Math.max(...parts.map(({ box }) => box.right)),
        }
      },
      boxOf(element: Element) {
        const { top, right, bottom, left } = element.getBoundingClientRect()
        return { top, right, bottom, left }
      },
      cellUnder(control: Element) {
        const head = control.closest("th")
        const row = head?.closest("table")?.querySelector("tbody tr")
        return head && row?.children.item(head.cellIndex)
      },
    }

    const layer =
      [...document.querySelectorAll("[role=dialog], [role=menu]")].at(-1) ??
      document.body
    const controls = [
      ...layer.querySelectorAll(
        "a, button, input, select, textarea, summary, [role^=menuitem], [role=option], [role=tab]"
      ),
    ].filter((control) => {
      const { width, height } = control.getBoundingClientRect()
      return (
        width > 1 &&
        height > 1 &&
        control.checkVisibility({ visibilityProperty: true }) &&
        control.getAttribute("data-slot") !== "sidebar-rail"
      )
    })

    return controls.map((control) => {
      const surface = dom.surfaceOf(control)
      const label = surface.matches("[data-slot=frame]")
        ? surface.querySelector(
            "[data-slot=frame-title], [data-slot=frame-status]"
          )
        : undefined
      const cell = dom.cellUnder(control)
      const parts = dom.partsOf(control)
      return {
        name: `${control.getAttribute("data-slot") ?? control.tagName} "${(control.getAttribute("aria-label") ?? control.textContent).trim()}"`,
        box: dom.boxOf(control),
        content: dom.contentOf(control),
        surface: dom.boxOf(surface),
        isIcon: parts.length > 0 && parts.every(({ isIcon }) => isIcon),
        isHidden: !dom.draws(control),
        holds: controls.flatMap((other, index) =>
          control.contains(other) ? [index] : []
        ),
        textColumn: label ? dom.contentOf(label).left : undefined,
        cellColumn: cell ? dom.contentOf(cell).left : undefined,
      }
    })
  })

export type StateBox = Awaited<ReturnType<typeof readBoxes>>[number]
