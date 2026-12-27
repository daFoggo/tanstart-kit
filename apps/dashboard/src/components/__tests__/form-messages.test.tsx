import { ApiError, ConnectionError } from "@workspace/core/errors/api-error"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vite-plus/test"
import { z } from "zod/mini"

import { m } from "@/paraglide/messages"
import { fieldErrors } from "../form"
import { FormError } from "../form-error"

const messageFor = (schema: z.ZodMiniType, value: unknown) =>
  schema.safeParse(value).error?.issues[0]?.message

test("each rule of a field has its own message", () => {
  const text = z.string().check(z.minLength(1), z.maxLength(3))
  expect(messageFor(text, "")).toBe(m.form_required())
  expect(messageFor(text, "long")).toBe(m.form_too_long({ max: 3 }))
  expect(messageFor(z.email(), "lan")).toBe(m.form_email())
  expect(messageFor(z.url(), "lan")).toBe(m.form_invalid())
  const refused = new ApiError(422, { fields: ["name"] })
  expect(fieldErrors(refused, { name: {} })).toEqual({
    name: { message: m.form_invalid() },
  })
})

const offline = new ConnectionError(0, { wasOffline: true })

test.each([
  ["no access", new ApiError(403), m.form_forbidden()],
  ["no connection", offline, m.form_offline()],
  ["no answer", new ApiError(503), m.form_unanswered()],
  ["another failure", new ApiError(500), "Failed."],
])("%s has its own message", (_case, error, text) => {
  const html = renderToStaticMarkup(
    <FormError error={error} fallback="Failed." />
  )
  expect(html).toContain(`>${text}<`)
})

test("a form can have its own text for no answer", () => {
  const html = renderToStaticMarkup(
    <FormError
      error={new ApiError(503)}
      fallback="Failed."
      unanswered="Look."
    />
  )
  expect(html).toContain(">Look.<")
})
