import { readFileSync, readdirSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const css = readFileSync(
  new URL("../styles/globals.css", import.meta.url),
  "utf8"
)
const components = new URL("../components/", import.meta.url)

type Color = { l: number; c: number; h: number; alpha: number }

const blocks = [...css.matchAll(/(?:^|\n)\s*(?:@variant dark|:root) \{/g)].map(
  ({ index }) => css.slice(index, css.indexOf("\n  }", index) + 1 || undefined)
)

function tokens(marker: string) {
  const block = blocks.find((text) => text.includes(marker)) ?? ""
  return new Map(
    [
      ...block.matchAll(
        /--([\w-]+): oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+)%)?\)/g
      ),
    ].map(([, name = "", l, c, h, alpha = "100"]) => [
      name,
      { l: Number(l), c: Number(c), h: Number(h), alpha: Number(alpha) / 100 },
    ])
  )
}

const themes = {
  light: tokens("--background: oklch(0.99"),
  dark: tokens("--background: oklch(0.17"),
}

function rgb({ l, c, h }: Color) {
  const angle = (h * Math.PI) / 180
  const a = c * Math.cos(angle)
  const b = c * Math.sin(angle)
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
    -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
    -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
  ].map((value) => Math.min(1, Math.max(0, value)))
}

const encode = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
const decode = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4

function blend(front: Color, back: Color) {
  const under = rgb(back)
  return rgb(front).map((value, index) =>
    decode(
      encode(value) * front.alpha +
        encode(under[index] ?? 0) * (1 - front.alpha)
    )
  )
}

function ratio(one: number[], two: number[]) {
  const [high = 0, low = 0] = [one, two]
    .map(([r = 0, g = 0, b = 0]) => 0.2126 * r + 0.7152 * g + 0.0722 * b)
    .toSorted((a, b) => b - a)
  return (high + 0.05) / (low + 0.05)
}

const contrast = (front: Color, back: Color) =>
  ratio(blend(front, back), rgb(back))

const text = [
  ["foreground", "background"],
  ["foreground", "muted"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "sidebar"],
  ["muted-foreground", "sidebar-accent"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-accent-foreground", "sidebar-accent"],
] as const
const surfaces = [
  "background",
  "card",
  "popover",
  "muted",
  "secondary",
  "accent",
  "sidebar",
] as const

const redTints = readdirSync(components).flatMap((file) =>
  [
    ...readFileSync(new URL(file, components), "utf8").matchAll(
      /[^\s"]*bg-destructive\/(\d+)/g
    ),
  ].map(([name, percent]) => ({
    file,
    name,
    isDark: name.startsWith("dark:"),
    alpha: Number(percent) / 100,
  }))
)

const handle = /after:bg-([\w-]+)(?:\/(\d+))?/.exec(
  readFileSync(new URL("drawer.tsx", components), "utf8")
)

for (const [theme, colors] of Object.entries(themes)) {
  const color = (name: string) => {
    const found = colors.get(name)
    if (!found) throw new Error(`No --${name} in ${theme}`)
    return found
  }

  test.each(text)(`${theme}: %s reads on %s`, (front, back) => {
    expect(contrast(color(front), color(back))).toBeGreaterThanOrEqual(4.5)
  })

  test.each(surfaces)(`${theme}: the focus ring shows on %s`, (back) => {
    expect(contrast(color("ring"), color(back))).toBeGreaterThanOrEqual(3)
  })

  test(`${theme}: no two surfaces look the same`, () => {
    const names = ["background", "card", "muted", "secondary", "accent"]
    for (const [index, one] of names.entries()) {
      for (const two of names.slice(index + 1)) {
        const [a, b] = [color(one), color(two)]
        const distance = Math.hypot(a.l - b.l, a.c - b.c)
        expect(distance, `${one} and ${two}`).toBeGreaterThan(0.008)
      }
    }
  })

  test(`${theme}: red text reads on its own tint`, () => {
    const red = color("destructive")
    const weak = redTints
      .filter(({ isDark }) => isDark === (theme === "dark"))
      .flatMap(({ file, name, alpha }) =>
        ["background", "card", "popover", "frame"]
          .filter(
            (back) =>
              ratio(rgb(red), blend({ ...red, alpha }, color(back))) < 4.5
          )
          .map((back) => `${file}: ${name} on ${back}`)
      )
    expect(weak).toEqual([])
  })

  test(`${theme}: the handle of a drawer shows on it`, () => {
    const [, name = "", percent = "100"] = handle ?? []
    const front = { ...color(name), alpha: Number(percent) / 100 }
    expect(contrast(front, color("popover"))).toBeGreaterThanOrEqual(3)
  })

  test(`${theme}: a hovered button keeps its text readable`, () => {
    const primary = color("primary")
    const hovered = { ...primary, l: primary.l * 0.9, c: primary.c * 0.9 }
    expect(
      contrast(color("primary-foreground"), hovered)
    ).toBeGreaterThanOrEqual(4.5)
  })
}

test("the red tints of both themes are found", () => {
  expect(new Set(redTints.map(({ isDark }) => isDark)).size).toBe(2)
})

test("more contrast gives every border 3:1", () => {
  const block = css.slice(css.indexOf("@media (prefers-contrast: more)"))
  for (const name of ["border", "input", "sidebar-border"]) {
    const found = [
      ...block.matchAll(
        new RegExp(` --${name}: oklch\\(([01]) 0 0 / (\\d+)%\\)`, "g")
      ),
    ].map(([, l, alpha]) => ({
      l: Number(l),
      c: 0,
      h: 0,
      alpha: Number(alpha) / 100,
    }))
    expect(found).toHaveLength(2)
    for (const [index, theme] of [themes.light, themes.dark].entries()) {
      for (const under of ["background", "card", "sidebar"]) {
        const [front, back] = [found[index], theme.get(under)]
        if (!front || !back) throw new Error(`No --${name} or --${under}`)
        expect(contrast(front, back)).toBeGreaterThanOrEqual(3)
      }
    }
  }
})

test("a focus ring has an outline for forced colors", () => {
  const missing = readdirSync(components).flatMap((file) =>
    (readFileSync(new URL(file, components), "utf8").match(/"[^"\n]*"/g) ?? [])
      .filter((classes) => /[\s"]focus-visible:ring-(?!0)/.test(classes))
      .filter((classes) => !classes.includes("focus-visible:outline-hidden"))
      .map(() => file)
  )
  expect(missing).toEqual([])
})

test("a card stands out from its frame in both themes", () => {
  for (const theme of Object.values(themes)) {
    expect(theme.get("card")?.l).toBeGreaterThan(theme.get("frame")?.l ?? 1)
    expect(theme.get("sidebar")).toEqual(theme.get("background"))
  }
})

test("no component draws a faint focus ring or animates everything", () => {
  const faint = readdirSync(components).filter((file) =>
    /ring-(?:ring|destructive)\/\d|transition-all/.test(
      readFileSync(new URL(file, components), "utf8")
    )
  )
  expect(faint).toEqual([])
})
