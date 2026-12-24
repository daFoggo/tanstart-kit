import { createSerializationAdapter } from "@tanstack/react-router"

export class ForbiddenError extends Error {
  override name = "ForbiddenError"
  readonly status = 403
  constructor() {
    super("Forbidden")
  }
}

// why: without it the browser gets a plain Error and shows "Try again"
export const forbiddenAdapter = createSerializationAdapter({
  key: "forbidden",
  test: (value): value is ForbiddenError => value instanceof ForbiddenError,
  toSerializable: () => null,
  fromSerializable: () => new ForbiddenError(),
})
