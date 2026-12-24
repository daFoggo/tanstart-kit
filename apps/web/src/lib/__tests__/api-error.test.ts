import { expect, test } from "vite-plus/test"

import { ApiError, apiErrorAdapter } from "../api-error"

test("the browser gets the same error, without its cause", () => {
  const error = new ApiError(422, {
    code: "validation_error",
    fields: ["name"],
    cause: new Error("secret"),
  })
  const sent: unknown = JSON.parse(
    JSON.stringify(apiErrorAdapter.toSerializable(error))
  )
  expect(JSON.stringify(sent)).not.toContain("secret")
  // @ts-expect-error -- the value went over the wire
  const received = apiErrorAdapter.fromSerializable(sent)
  expect(received).toBeInstanceOf(ApiError)
  expect(received).toMatchObject({
    status: 422,
    code: "validation_error",
    fields: ["name"],
  })
})
