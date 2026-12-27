import { expect, test } from "vite-plus/test"
import { z } from "zod/mini"

import { ApiError } from "@workspace/core/errors/api-error"
import { fieldErrors } from "../form"

const messageFor = (schema: z.ZodMiniType, value: unknown) =>
  schema.safeParse(value).error?.issues[0]?.message

test("text limits speak about characters", () => {
  const schema = z.string().check(z.minLength(1), z.maxLength(3))
  expect(messageFor(schema, "")).toBe("Fill in this field")
  expect(messageFor(schema, "long")).toBe("Use at most 3 characters")
})

test("limits of other values do not", () => {
  const schema = z.number().check(z.minimum(1), z.maximum(3))
  expect(messageFor(schema, 0)).toBe(
    "This value is not accepted. Try another one."
  )
  expect(messageFor(schema, 4)).toBe(
    "This value is not accepted. Try another one."
  )
  const list = z.array(z.string()).check(z.minLength(1))
  expect(messageFor(list, [])).toBe(
    "This value is not accepted. Try another one."
  )
})

const texts = { name: { name_taken: "In use", 409: "Exists" }, owner: {} }

test.each([
  ["a code", new ApiError(409, { code: "name_taken" }), { name: "In use" }],
  ["a status without a code", new ApiError(409), { name: "Exists" }],
  [
    "named fields",
    new ApiError(422, { code: "validation_error", fields: ["name", "owner"] }),
    {
      name: "This value is not accepted. Try another one.",
      owner: "This value is not accepted. Try another one.",
    },
  ],
])("%s becomes a message at the field", (_case, error, messages) => {
  expect(fieldErrors(error, texts)).toEqual(
    Object.fromEntries(
      Object.entries(messages).map(([name, message]) => [name, { message }])
    )
  )
})

test("a field that the backend does not name is not at fault", () => {
  const error = new ApiError(422, { code: "invalid", fields: ["name"] })
  const both = { name: { invalid: "Letters" }, owner: { 422: "Pick one" } }
  expect(fieldErrors(error, both)).toEqual({ name: { message: "Letters" } })
})

test.each([
  ["another failure", new ApiError(503)],
  ["a field that the form does not have", new ApiError(422, { fields: ["x"] })],
  ["an error from elsewhere", new Error("409")],
])("%s is not a field error", (_case, error) => {
  expect(fieldErrors(error, texts)).toBeUndefined()
})
