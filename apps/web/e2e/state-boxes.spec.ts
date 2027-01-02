import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { examplePages } from "./helpers/example-pages"
import { accountMenu, openAs } from "./helpers/sign-in"
import { readBoxes } from "./helpers/state-boxes"
import type { StateBox } from "./helpers/state-boxes"

const css = readFileSync(
  new URL("./helpers/x-ray.css", import.meta.url),
  "utf8"
)

const LIMIT = 1.5
const corner = 16
const side = 24

const gapsOf = ({ box, surface }: StateBox) => ({
  top: box.top - surface.top,
  right: surface.right - box.right,
  bottom: surface.bottom - box.bottom,
  left: box.left - surface.left,
})

const overlapping = (boxes: StateBox[]) =>
  boxes.flatMap((one, index) =>
    boxes.flatMap((other, place) => {
      if (place <= index || one.holds.includes(place)) return []
      const wide =
        Math.min(one.box.right, other.box.right) -
        Math.max(one.box.left, other.box.left)
      const high =
        Math.min(one.box.bottom, other.box.bottom) -
        Math.max(one.box.top, other.box.top)
      return Math.min(wide, high) > LIMIT
        ? [`${one.name} and ${other.name} overlap by ${wide} x ${high}`]
        : []
    })
  )

const outside = (boxes: StateBox[], windowWidth: number) =>
  boxes.flatMap((one) => [
    ...Object.entries(gapsOf(one))
      .filter(([, gap]) => gap < -LIMIT)
      .map(([edge, gap]) => `${one.name} leaves its surface: ${edge} ${gap}`),
    ...(one.box.left < -LIMIT || one.box.right > windowWidth + LIMIT
      ? [`${one.name} leaves the window`]
      : []),
  ])

const inCorners = (boxes: StateBox[]) =>
  boxes.flatMap((one) => {
    const { top, right, bottom, left } = gapsOf(one)
    const across = Math.min(left, right)
    const along = Math.min(top, bottom)
    return one.isIcon && across < corner && along < corner
      ? [{ what: `${one.name} in its corner`, off: across - along }]
      : []
  })

const inTheMiddle = (boxes: StateBox[]) =>
  boxes
    .filter(({ isIcon }) => isIcon)
    .map(({ name, box, content }) => ({
      what: `the two sides of the icon in ${name}`,
      off: content.left - box.left - (box.right - content.right),
    }))

const besideText = (boxes: StateBox[]) =>
  boxes
    .filter(({ isHidden }) => isHidden)
    .flatMap((one) => {
      const { name, content, surface, textColumn = NaN } = one
      const { left, right } = gapsOf(one)
      const inset = textColumn - surface.left
      const what = `${name} and the text of its frame`
      return [
        { gap: left, what, off: content.left - surface.left - inset },
        { gap: right, what, off: surface.right - content.right - inset },
      ].filter(({ gap }) => gap < side && !Number.isNaN(inset))
    })

const overColumns = (boxes: StateBox[]) =>
  boxes.flatMap(({ name, content, isHidden, cellColumn }) =>
    isHidden && cellColumn !== undefined
      ? [{ what: `${name} and its column`, off: content.left - cellColumn }]
      : []
  )

const showBoxes = (page: Page, text: string) =>
  page.evaluate((rules) => {
    const sheet = new CSSStyleSheet()
    sheet.replaceSync(rules)
    document.adoptedStyleSheets = [sheet]
  }, text)

const sizes = [
  { name: "a desktop", width: 1280, height: 720 },
  { name: "a phone", width: 390, height: 844 },
]

for (const { name, ...viewport } of sizes) {
  test(`every control has its room on ${name}`, async ({ page }, info) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: "reduce" })
    const measured = { corners: 0, icons: 0, texts: 0, columns: 0 }

    const look = async (screen: string) => {
      await expect(page.locator("button:disabled")).toHaveCount(0)
      await page.evaluate(() =>
        Promise.allSettled(
          document
            .getAnimations()
            .filter(({ timeline }) => timeline === document.timeline)
            .map(({ finished }) => finished)
        )
      )
      const boxes = await readBoxes(page)
      const corners = inCorners(boxes)
      const icons = inTheMiddle(boxes)
      const texts = besideText(boxes)
      const columns = overColumns(boxes)
      const uneven = [...corners, ...icons, ...texts, ...columns]
        .filter(({ off }) => Math.abs(off) > LIMIT)
        .map(({ what, off }) => `${what}: ${off} apart`)
      expect.soft(boxes.length, `${screen} has controls`).toBeGreaterThan(0)
      expect
        .soft(
          [...overlapping(boxes), ...outside(boxes, viewport.width), ...uneven],
          screen
        )
        .toEqual([])
      measured.corners += corners.length
      measured.icons += icons.length
      measured.texts += texts.length
      measured.columns += columns.length
      await showBoxes(page, css)
      await page.screenshot({ path: info.outputPath(`${screen}.png`) })
      await showBoxes(page, "")
    }
    const visit = async (screen: string, path: string) => {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await look(screen)
    }

    await visit("landing", "/")
    await visit("not found", "/nope")
    await visit("sign-in", "/login")
    await openAs(page, "admin", "/dashboard/probe")
    for (const path of [
      "/",
      "/probe?page=2",
      "/probe?q=nothing",
      "/probe-form",
      "/probe-admin",
      ...examplePages,
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(
        path === "/" ? "overview" : path.replaceAll(/\W+/g, "-"),
        `/dashboard${path}`
      )
    }

    if (viewport.width < 768) {
      await page.getByRole("button", { name: "Show or hide the menu" }).click()
      await expect(page.getByRole("dialog")).toBeInViewport({ ratio: 1 })
      await look("menu")
    }
    await accountMenu(page).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await look("account menu")

    if (examplePages.some((path) => path.startsWith("/projects"))) {
      await page.goto("/dashboard/projects")
      await page.getByRole("button", { name: "New project" }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await look("new project")
    }

    expect(Math.min(...Object.values(measured))).toBeGreaterThan(0)
  })
}
