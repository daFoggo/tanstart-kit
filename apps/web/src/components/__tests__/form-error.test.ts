import { expect, test } from "vite-plus/test"

import { ApiError, ConnectionError } from "@workspace/core/errors/api-error"
import { writeErrorText } from "../form-error"

const unanswered =
  "The service did not answer, so this may already be saved. Check before you try again. Your text is still here."

test.each([
  ["no access", new ApiError(403), "Your account cannot do this."],
  [
    "no connection from the start",
    new ConnectionError(0, { wasOffline: true }),
    "Not sent. Check your internet connection, then try again.",
  ],
  ["a connection lost after sending", new ConnectionError(0), unanswered],
  ["a proxy without an answer", new ConnectionError(502), unanswered],
  ["a proxy that gave up", new ConnectionError(524), unanswered],
  ["a proxy that refused", new ConnectionError(413), "Could not save."],
  ["a backend that did not answer", new ApiError(503), unanswered],
  ["a timeout", new ApiError(504), unanswered],
  ["too many requests", new ApiError(429), "Could not save."],
  ["a failure of the backend", new ApiError(500), "Could not save."],
  ["a crash in the browser", new Error("boom"), "Could not save."],
])("%s", (_case, error, text) => {
  expect(writeErrorText(error, "Could not save.")).toBe(text)
})

test("a form that saves nothing has its own text for no answer", () => {
  const text = writeErrorText(new ConnectionError(0), "Failed.", "Failed.")
  expect(text).toBe("Failed.")
})
