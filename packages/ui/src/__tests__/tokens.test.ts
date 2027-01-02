import { readFileSync, readdirSync } from "node:fs"

import { expect, test } from "vite-plus/test"

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8")
const css = read("../styles/globals.css")
const components = readdirSync(new URL("../components/", import.meta.url))
  .map((file) => read(`../components/${file}`))
  .join("\n")

type Color = { l: number; c: number; h: number; alpha: number }
type Rgb = [number, number, number]

const tokensIn = (block: string) =>
  new Map(
    [
      ...block.matchAll(
        /--([\w-]+): oklch\(([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+)%)?\)/g
      ),
    ].map(([, name = "", l, c, h, alpha = "100"]): [string, Color] => [
      name,
      { l: Number(l), c: Number(c), h: Number(h), alpha: Number(alpha) / 100 },
    ])
  )

const [normal = "", more = ""] = css.split("@media (prefers-contrast: more)")
const halves = (part: string) => part.split("@variant dark {").map(tokensIn)
const [light, dark] = halves(normal)
const [lightMore, darkMore] = halves(more)

const encode = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
const decode = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4

const seen = (v: number) => encode(Math.min(1, Math.max(0, v)))

function rgb({ l, c, h }: Color): Rgb {
  const angle = (h * Math.PI) / 180
  const a = c * Math.cos(angle)
  const b = c * Math.sin(angle)
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    seen(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    seen(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    seen(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
  ]
}

const luminance = ([r, g, b]: Rgb) =>
  0.2126 * decode(r) + 0.7152 * decode(g) + 0.0722 * decode(b)

function ratio(one: Rgb, two: Rgb) {
  const [a, b] = [luminance(one), luminance(two)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

// shortcut: layers mix in sRGB as the browser does for alpha; write "card+muted/50" for bg-muted/50 on a card, change it if a component mixes in another space
function paint(
  theme: Map<string, Color> | undefined,
  layers: string,
  under: Rgb = [0, 0, 0]
) {
  let result = under
  for (const layer of layers.split("+")) {
    const [name = "", percent = "100"] = layer.split("/")
    const color = theme?.get(name)
    if (!color) throw new Error(`No --${name}`)
    const alpha = (color.alpha * Number(percent)) / 100
    const [r, g, b] = rgb(color)
    const over = (front: number, back: number) =>
      front * alpha + back * (1 - alpha)
    result = [over(r, result[0]), over(g, result[1]), over(b, result[2])]
  }
  return result
}

const contrast = (
  theme: Map<string, Color> | undefined,
  front: string,
  back: string
) => {
  const under = paint(theme, back)
  return ratio(paint(theme, front, under), under)
}

const redTints = [
  ...new Set(
    [...components.matchAll(/([^\s"]*)bg-destructive\/(\d+)/g)].map(
      ([, variants = "", percent = ""]) =>
        `${variants.includes("dark:") ? "dark" : "light"} ${percent}`
    )
  ),
]

const text = [
  ["foreground", "background"],
  ["foreground", "background+muted/50"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["muted-foreground", "card+muted/50"],
  ["muted-foreground", "popover"],
  ["muted-foreground", "muted"],
  ["muted-foreground", "sidebar"],
  ["muted-foreground", "sidebar-accent"],
  ["primary-foreground", "primary"],
  ["primary-foreground", "background+primary/80"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
  ["destructive/90", "card"],
  ["sidebar-foreground", "sidebar"],
  ["sidebar-foreground/70", "sidebar"],
  ["sidebar-accent-foreground", "sidebar-accent"],
]
const rings = [
  ["ring", "background"],
  ["ring", "card"],
  ["ring", "popover"],
  ["ring", "muted"],
  ["sidebar-ring", "sidebar"],
  ["sidebar-ring", "sidebar-accent"],
]

test.each([
  { name: "light", theme: light },
  { name: "dark", theme: dark },
])("$name: text has 4.5:1 and a focus ring 3:1", ({ name, theme }) => {
  const tints = redTints
    .map((tint) => tint.split(" "))
    .filter(([where]) => where === name)
  expect(tints.length).toBeGreaterThan(0)
  const onTints = tints.flatMap(([, percent]) =>
    ["background", "card", "popover"].map((back) => [
      "destructive",
      `${back}+destructive/${percent}`,
    ])
  )
  const weak = (pairs: string[][], least: number) =>
    pairs
      .map(([front = "", back = ""]) => ({
        pair: `${front} on ${back}`,
        ratio: contrast(theme, front, back),
      }))
      .filter((found) => found.ratio < least)
  expect([...weak([...text, ...onTints], 4.5), ...weak(rings, 3)]).toEqual([])
})

test("more contrast gives every border 3:1", () => {
  for (const [theme, stronger] of [
    [light, lightMore],
    [dark, darkMore],
  ]) {
    const both = new Map([...(theme ?? []), ...(stronger ?? [])])
    for (const name of ["border", "input", "sidebar-border"]) {
      expect(stronger?.has(name)).toBe(true)
      for (const back of ["background", "card", "sidebar"])
        expect(contrast(both, name, back)).toBeGreaterThanOrEqual(3)
    }
  }
})
