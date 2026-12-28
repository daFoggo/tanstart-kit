import { globSync, readFileSync } from "node:fs"
import { matchesGlob } from "node:path"

import { RuleTester } from "vite-plus/lint/plugins-dev"
import { describe, expect, it, test } from "vite-plus/test"

import {
  componentsOnly,
  confirmAfterAnswer,
  layoutOnly,
  noOwnText,
} from "../lint-markup"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
})
const raw = [{ messageId: "raw" }]
const look = [{ messageId: "look" }]

tester.run("components-only", componentsOnly, {
  valid: [
    "const a = <div><Card /></div>",
    "const a = <html><head /><body /></html>",
    "const a = <title>{text}</title>",
    "const a = <noscript><Alert /></noscript>",
    "const a = <ButtonLink render={<Link to='/' />} />",
    "const a = <form.Form />",
    "const a = createElement(Card)",
    "const a = createElement('div')",
  ],
  invalid: [
    { code: "const a = <p>{text}</p>", errors: raw },
    { code: "const a = <h1 />", errors: raw },
    { code: "const a = <noscript><p /></noscript>", errors: raw },
    { code: "const a = <span />", errors: raw },
    { code: "const a = <svg><path /></svg>", errors: [...raw, ...raw] },
    { code: "const a = <blockquote />", errors: raw },
    { code: "const a = <my-element />", errors: raw },
    { code: "const a = <CardTitle render={<h2 />} />", errors: raw },
    { code: "const a = createElement('p')", errors: raw },
    { code: "const a = React.createElement('p')", errors: raw },
    {
      code: "const a = <button />",
      errors: [{ messageId: "raw", data: { tag: "button", use: "Button" } }],
    },
  ],
})

const text = [{ messageId: "text" }]
tester.run("no-own-text", noOwnText, {
  valid: [
    "const a = <Button>{children ?? label}</Button>",
    "const a = <Button aria-label={copied ? copiedLabel : label} />",
    "const a = <span>{open ? <Icon /> : '…'}</span>",
    "const a = <div className={cn('flex')} data-side={side ?? 'left'} />",
    "function A({ size = 'default', label, title = '' }) {}",
  ],
  invalid: [
    { code: "const a = <Button>{children ?? 'Next'}</Button>", errors: text },
    {
      code: "const a = <b>{copied ? 'Copied' : 'Copy'}</b>",
      errors: [...text, ...text],
    },
    {
      code: "const a = <Button aria-label={copied ? 'Copied' : label} />",
      errors: text,
    },
    { code: "const a = <b title={`Page ${page}`} />", errors: text },
    {
      code: "const a = <b aria-roledescription={item ? 'slide' : name} />",
      errors: text,
    },
    { code: "function A({ label = 'Sidebar' }) {}", errors: text },
    { code: "function A({ closeLabel = 'Close' }) {}", errors: text },
    { code: "function A({ title: t, text = 'Next' }) {}", errors: text },
  ],
})

const saved = "toast.add({ type: 'success', title: m.saved() })"
tester.run("confirm-after-answer", confirmAfterAnswer, {
  valid: [
    `useAppForm({ onSubmit: async () => { await save.mutateAsync(); ${saved} } })`,
    `useAppForm({ validators: { onSubmitAsync: async () => { await send(); ${saved} } }, onSubmit: close })`,
    `useAppForm({ validators: { onSubmitAsync: send }, onSubmit: () => { toast.add({ title }) } })`,
    `save.mutate(value, { onSuccess: () => { ${saved} } })`,
    `useAppForm({ validators: { onSubmitAsync: check }, onSubmit: () => { save.mutate(v, { onSuccess: () => { ${saved} } }) } })`,
  ],
  invalid: [
    {
      code: `useAppForm({ validators: { onSubmitAsync: send }, onSubmit: () => { ${saved} } })`,
      errors: [{ messageId: "early" }],
    },
    {
      code: `useAppForm({ validators: { onSubmitAsync: send }, onSubmit() { if (done) { ${saved} } } })`,
      errors: [{ messageId: "early" }],
    },
  ],
})

tester.run("layout-only", layoutOnly, {
  valid: [
    "const a = <div />",
    "const a = <div className='flex flex-col gap-4 sm:flex-row' />",
    "const a = <div className='absolute top-4 right-4 z-10' />",
    "const a = <div className='mx-auto w-full max-w-2xl px-4 pt-20 -mt-2' />",
    "const a = <div className='grid grid-cols-2 items-center min-w-0' />",
    "const a = <div className={'hidden sm:block'} />",
    "const a = <div className={`flex gap-2`} />",
    "const a = <html className={theme} />",
    "const a = <Link to='/' />",
    "const a = <div className={open ? 'flex' : 'hidden'} />",
    "const a = <div className='-translate-x-1/2 scroll-mt-4' />",
    "const a = <div className='group-data-[a=b]/side:hidden' />",
    "const a = <Card className='border' />",
  ],
  invalid: [
    { code: "const a = <div className='border' />", errors: look },
    { code: "const a = <div className='inset-ring-2' />", errors: look },
    { code: "const a = <div className='inset-shadow-sm' />", errors: look },
    {
      code: "const a = <div className={open ? 'flex' : 'border'} />",
      errors: look,
    },
    {
      code: "const a = <div {...{ className: 'border' }} />",
      errors: [{ messageId: "dynamic" }],
    },
    {
      code: "const a = <div dangerouslySetInnerHTML={{ __html }} />",
      errors: [{ messageId: "dynamic" }],
    },
    {
      code: "const a = <Link activeProps={{ className: 'font-bold' }} />",
      errors: [{ messageId: "dynamic" }],
    },
    { code: "const a = <div className='flex rounded-lg' />", errors: look },
    { code: "const a = <div className='sm:bg-muted' />", errors: look },
    { code: "const a = <div className='text-sm' />", errors: look },
    { code: "const a = <div className='font-medium' />", errors: look },
    { code: "const a = <div className='shadow-sm' />", errors: look },
    { code: "const a = <div className='opacity-60' />", errors: look },
    { code: "const a = <div className='divide-y' />", errors: look },
    { code: "const a = <div className='gap-2 [color:red]' />", errors: look },
    { code: "const a = <div className='[&_p]:mt-2' />", errors: look },
    { code: "const a = <div className='flex!' />", errors: look },
    { code: "const a = <body className='bg-muted' />", errors: look },
    { code: "const a = <Link className='underline' to='/' />", errors: look },
    {
      code: "const a = <Link className={buttonVariants()} to='/' />",
      errors: [{ messageId: "dynamic" }],
    },
    {
      code: "const a = <div className={cn('flex')} />",
      errors: [{ messageId: "dynamic" }],
    },
    {
      code: "const a = <div className={`flex ${look}`} />",
      errors: [{ messageId: "dynamic" }],
    },
    {
      code: "const a = <div style={{ color }} />",
      errors: [{ messageId: "style" }],
    },
  ],
})

const waives = (source: string) =>
  [...source.matchAll(/(?:oxlint|eslint)-disable(?:-next-line|-line)?(.*)/g)]
    .map(([, rest = ""]) => rest.split(/ -- |\*\//)[0]?.trim())
    .some((rules) => !rules || rules.includes("markup/"))

test.each([
  ["// oxlint-disable-next-line markup/layout-only -- because", true],
  ["{/* eslint-disable outtrue/a, markup/components-only -- because */}", true],
  ["/* oxlint-disable */", true],
  ["// oxlint-disable-next-line -- because", true],
  ["// oxlint-disable-next-line outtrue/no-raw-values -- because", false],
])("%s", (source, expected) => {
  expect(waives(source)).toBe(expected)
})

test("no app file waives these rules", () => {
  const root = new URL("../../", import.meta.url)
  const files = globSync("apps/*/src/**/*.tsx", {
    cwd: root,
    exclude: ["**/kc.gen.tsx"],
  })
  expect(files.length).toBeGreaterThan(0)
  expect(
    files.filter((file) => waives(readFileSync(new URL(file, root), "utf8")))
  ).toEqual([])
})

test("the rules are on for every app and the shared code", async () => {
  const { default: config } = await import("../../vite.config")
  const on = config.lint?.overrides?.find(
    ({ rules }) => rules?.["markup/components-only"] === "error"
  )
  expect(on?.rules?.["markup/layout-only"]).toBe("error")
  const isOn = (file: string) =>
    [on?.files, on?.excludeFiles].map((globs) =>
      globs?.some((glob) => matchesGlob(file, glob))
    )
  for (const place of ["apps/web", "apps/a-third-app", "packages/core"])
    expect(isOn(`${place}/src/a.tsx`)).toEqual([true, false])
  expect(isOn("apps/keycloak-theme/src/a.tsx")).toEqual([true, true])
})
