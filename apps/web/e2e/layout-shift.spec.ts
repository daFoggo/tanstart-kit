import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { examplePages } from "./helpers/example-pages"
import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

declare global {
  interface PerformanceEntry {
    value?: number
    sources?: { previousRect: DOMRect; currentRect: DOMRect }[]
  }
}

const DOWN_LIMIT_PX = 4
const SIDE_LIMIT_PX = 16
const SCORE_LIMIT = 0.001

const isStill = (moves: { down: number; side: number; score: number }) =>
  moves.down <= DOWN_LIMIT_PX &&
  moves.side <= SIDE_LIMIT_PX &&
  moves.score <= SCORE_LIMIT

const rememberPlaces = async () => {
  for (let frames = 0; frames < 2;) {
    // oxlint-disable-next-line no-await-in-loop -- one frame after the other
    await new Promise(requestAnimationFrame)
    if (document.readyState !== "loading") frames += 1
  }
  const places = new Map<Element, { name: string; from: DOMRect }>()
  for (const element of document.body.querySelectorAll("*")) {
    const from = element.getBoundingClientRect()
    const name = `${element.tagName} ${element.getAttribute("data-slot") ?? ""} ${element.textContent.slice(0, 30)}`
    if (from.width > 0 && from.top < innerHeight)
      places.set(element, { name, from })
  }
  return { since: performance.now(), places }
}

const movesSince = async ({
  since,
  places,
}: Awaited<ReturnType<typeof rememberPlaces>>) => {
  const onTheWay = { down: 0, side: 0 }
  let score = 0
  new PerformanceObserver((list) => {
    for (const { startTime, value = 0, sources = [] } of list.getEntries()) {
      if (startTime < since) continue
      score += value
      const furthest = (axis: "x" | "y") =>
        Math.max(
          0,
          ...sources.map(({ previousRect, currentRect }) =>
            Math.abs(currentRect[axis] - previousRect[axis])
          )
        )
      onTheWay.down += furthest("y")
      onTheWay.side += furthest("x")
    }
  }).observe({ type: "layout-shift", buffered: true })
  await document.fonts.ready
  await new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve))
  })
  const moved = [...places].flatMap(([element, { name, from }]) => {
    const to = element.getBoundingClientRect()
    return to.width === 0
      ? []
      : {
          name,
          down: Math.abs(to.y - from.y),
          side: Math.abs(to.x - from.x),
        }
  })
  return {
    score,
    down: Math.max(onTheWay.down, ...moved.map(({ down }) => down)),
    side: Math.max(onTheWay.side, ...moved.map(({ side }) => side)),
    furthest: moved
      .toSorted((a, b) => b.down + b.side - a.down - a.side)
      .slice(0, 3),
    replaced: [...places].flatMap(([element, { name }]) =>
      element.isConnected ? [] : name
    ),
  }
}

for (const { width, prefix } of [
  { width: 390, prefix: "/vi" },
  { width: 1440, prefix: "" },
]) {
  test(`nothing moves when fonts and scripts come late at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    const visit = async (path: string) => {
      const release = await holdRequests(page, "**/*.{js,woff2}")
      await page.goto(path, { waitUntil: "commit" })
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      const before = await page.evaluateHandle(rememberPlaces)
      release()
      await page.waitForLoadState("networkidle")
      await expect(page.locator("button:disabled")).toHaveCount(0)
      const moves = await page.evaluate(movesSince, before)
      const report = `${path} ${JSON.stringify(moves, null, 2)}`
      expect.soft(isStill(moves), report).toBe(true)
      expect.soft(moves.replaced, path).toEqual([])
    }
    const home = `/dashboard${prefix}`
    await visit(`${prefix}/`)
    await visit(`${prefix}/login`)
    await openAs(page, "admin", `${home}/probe`)
    for (const path of ["/", "/probe", "/probe-form", ...examplePages]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(home + path)
    }
    await visit(`${prefix}/`)
  })
}

async function movesOf(page: Page, change: () => Promise<void>) {
  await page.setContent(
    `${'<p style="height: 100px; width: 600px">Large</p>'.repeat(5)}<b style="display: block; width: 40px">Small</b>`
  )
  const before = await page.evaluateHandle(rememberPlaces)
  await change()
  const { down, side } = await page.evaluate(movesSince, before)
  return { down: Math.round(down), side: Math.round(side) }
}

const pushDownTo = async (steps: number[]) => {
  for (const step of steps) {
    document.body.style.paddingTop = `${step}px`
    // oxlint-disable-next-line no-await-in-loop -- each step has to be painted
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve))
    })
  }
}

test("a small thing that jumps counts beside five large ones that drift", async ({
  page,
}) => {
  const moves = await movesOf(page, () =>
    page.evaluate(() => {
      for (const large of document.querySelectorAll("p"))
        large.style.marginLeft = "10px"
      const small = document.querySelector("b")
      if (small) small.style.marginTop = "116px"
    })
  )
  expect(moves).toEqual({ down: 100, side: 10 })
})

test("small jumps add up, and so does one there and back", async ({ page }) => {
  const steps = Array.from({ length: 10 }, (_, step) => (step + 1) * 4)
  const inSteps = await movesOf(page, () => page.evaluate(pushDownTo, steps))
  expect(inSteps.down).toBe(40)
  const andBack = await movesOf(page, () => page.evaluate(pushDownTo, [40, 0]))
  expect(andBack.down).toBe(80)
})

test("an element that is replaced is named", async ({ page }) => {
  await page.setContent("<p>Same text</p>")
  const before = await page.evaluateHandle(rememberPlaces)
  await page.evaluate(() => {
    const old = document.querySelector("p")
    old?.replaceWith(old.cloneNode(true))
  })
  const { replaced } = await page.evaluate(movesSince, before)
  expect(replaced).toEqual(["P  Same text"])
})

for (const { name, width, style, move } of [
  {
    name: "12 px to the side",
    width: 1440,
    style: "width: 1000px",
    move: "margin-left: 12px",
  },
  {
    name: "4 px down",
    width: 390,
    style: "width: 350px",
    move: "margin-top: 4px",
  },
]) {
  test(`a large block that moves ${name} counts`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.setContent(
      `<p>Text</p><div style="float: left; height: 300px; ${style}">Large</div>`
    )
    const before = await page.evaluateHandle(rememberPlaces)
    await page.locator("div").evaluate((block, [property = "", value = ""]) => {
      block.style.setProperty(property, value)
    }, move.split(": "))
    const moves = await page.evaluate(movesSince, before)
    expect(isStill({ ...moves, score: 0 })).toBe(true)
    expect(isStill(moves)).toBe(false)
  })
}
