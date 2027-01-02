import { globSync, readFileSync } from "node:fs"
import { matchesGlob } from "node:path"

import { RuleTester } from "vite-plus/lint/plugins-dev"
import { describe, expect, it, test } from "vite-plus/test"

import {
  componentsOnly,
  confirmAfterAnswer,
  mergeVariants,
  noOwnText,
  noReload,
  waitForWrite,
} from "../lint-markup"

RuleTester.describe = describe
RuleTester.it = it

const tester = new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
})
const raw = [{ messageId: "raw" }]

tester.run("components-only", componentsOnly, {
  valid: [
    "const a = <div><Card /></div>",
    "const a = <section><h2>{title}</h2><p>{text}</p></section>",
    "const a = <ul><li><span /></li></ul>",
    "const a = <svg><path /></svg>",
    "const a = <CardTitle render={<a />} />",
    "const a = <form.Form />",
    "const a = createElement(Card)",
    "const a = createElement('p')",
  ],
  invalid: [
    { code: "const a = <form />", errors: raw },
    { code: "const a = <img alt='' />", errors: raw },
    { code: "const a = <main />", errors: raw },
    { code: "const a = <CardTitle render={<label />} />", errors: raw },
    { code: "const a = createElement('input')", errors: raw },
    { code: "const a = React.createElement('table')", errors: raw },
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

tester.run("merge-variants", mergeVariants, {
  valid: [
    "const a = <a className={buttonVariants()} />",
    "const a = <a className={cn(buttonVariants({ variant: 'outline' }), 'h-auto')} />",
  ],
  invalid: [
    {
      code: "const a = <a className={buttonVariants({ variant: 'outline' })} />",
      errors: [{ messageId: "bare" }],
    },
  ],
})

const reload = [{ messageId: "reload" }]
tester.run("no-reload", noReload, {
  valid: [
    "const a = <a href={localizeHref('/tasks')} />",
    "const a = <a href={`/auth/start?${query}`} />",
    "const a = <a href='/auth/start' />",
    "const a = <a href='https://example.test/' />",
    "const a = <a href='//example.test/' />",
    "const a = <a href='#content' />",
    "const a = <a href='/guide.pdf' download />",
    "const a = <Link to='/tasks' />",
  ],
  invalid: [
    { code: "const a = <a href='/tasks' />", errors: reload },
    { code: "const a = <a href={'/'} />", errors: reload },
    { code: "const a = <a href={`/tasks/${id}`} />", errors: reload },
    {
      code: "const a = <Button render={<a href='/users' />} />",
      errors: reload,
    },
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

tester.run("wait-for-write", waitForWrite, {
  valid: [
    "useAppForm({ onSubmit: () => save.mutateAsync(value).catch(() => undefined) })",
    "useAppForm({ onSubmit: async () => { await save.mutateAsync(value); close() } })",
    "useAppForm({ onSubmit: () => { return mutateAsync(value).catch(() => undefined) } })",
    "useAppForm({ validators: { onSubmitAsync: () => save.mutateAsync(value) } })",
    "const a = <Button onClick={() => { signOut.mutate() }} />",
  ],
  invalid: [
    "useAppForm({ onSubmit: () => { save.mutate(value) } })",
    "useAppForm({ onSubmit: () => save.mutate(value, { onSuccess }) })",
    "useAppForm({ onSubmit() { if (ready) save.mutate(value) } })",
    "useAppForm({ onSubmit: () => { mutate(value) } })",
    "useAppForm({ onSubmit: () => { save.mutateAsync(value).catch(() => undefined) } })",
    "useAppForm({ onSubmit: () => { void mutateAsync(value) } })",
  ].map((code) => ({ code, errors: [{ messageId: "early" }] })),
})

const waives = (source: string) =>
  [...source.matchAll(/(?:oxlint|eslint)-disable(?:-next-line|-line)?(.*)/g)]
    .map(([, rest = ""]) => rest.split(/ -- |\*\//)[0]?.trim())
    .some((rules) => !rules || rules.includes("markup/"))

test.each([
  ["// oxlint-disable-next-line markup/components-only -- because", true],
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
  expect(on?.rules?.["react/no-danger"]).toBe("error")
  const isOn = (file: string) =>
    [on?.files, on?.excludeFiles].map((globs) =>
      globs?.some((glob) => matchesGlob(file, glob))
    )
  for (const place of ["apps/web", "apps/a-third-app", "packages/core"])
    expect(isOn(`${place}/src/a.tsx`)).toEqual([true, false])
  expect(isOn("apps/keycloak-theme/src/a.tsx")).toEqual([true, true])
})
