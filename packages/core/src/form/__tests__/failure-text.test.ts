import { expect, test } from "vite-plus/test"

import { ApiError, ConnectionError } from "../../errors/api-error"
import { failureText, isUnanswered } from "../failure-text"

const texts = {
  offline: "offline",
  forbidden: "forbidden",
  unanswered: "unanswered",
  fallback: "fallback",
}

test.each([
  ["a lost answer", new ConnectionError(0), "unanswered"],
  ["a proxy that failed", new ConnectionError(500), "unanswered"],
  ["a proxy without an answer", new ConnectionError(502), "unanswered"],
  ["a proxy that gave up", new ConnectionError(524), "unanswered"],
  ["a proxy that refused", new ConnectionError(413), "fallback"],
  ["a backend that did not answer", new ApiError(503), "unanswered"],
  ["a timeout", new ApiError(504), "unanswered"],
  ["too many requests", new ApiError(429), "fallback"],
  ["no connection", new ConnectionError(0, { wasOffline: true }), "offline"],
  ["a refusal", new ApiError(403), "forbidden"],
  ["a failure the backend reported", new ApiError(500), "fallback"],
  ["a bug", new Error("broken"), "fallback"],
])("%s", (_, error, text) => {
  expect(failureText(error, texts)).toBe(text)
  expect(isUnanswered(error)).toBe(text === "unanswered")
})
