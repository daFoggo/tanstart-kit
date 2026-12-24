import { expect, test } from "vite-plus/test"
import { z } from "zod/mini"

import "../form"

const messageFor = (schema: z.ZodMiniType, value: unknown) =>
  schema.safeParse(value).error?.issues[0]?.message

test("text limits speak about characters", () => {
  const schema = z.string().check(z.minLength(1), z.maxLength(3))
  expect(messageFor(schema, "")).toBe("Fill in this field")
  expect(messageFor(schema, "long")).toBe("Use at most 3 characters")
})

test("limits of other values do not", () => {
  const schema = z.number().check(z.minimum(1), z.maximum(3))
  expect(messageFor(schema, 0)).toBe("Check this value")
  expect(messageFor(schema, 4)).toBe("Check this value")
  const list = z.array(z.string()).check(z.minLength(1))
  expect(messageFor(list, [])).toBe("Check this value")
})
