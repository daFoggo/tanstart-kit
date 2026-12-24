import { createSerializationAdapter } from "@tanstack/react-router"

type Details = { code?: string; fields?: string[] }

// why: it reaches the browser and the log, so it never holds the backend's own words
export class ApiError extends Error {
  override name = "ApiError"
  readonly status: number
  readonly code: string | undefined
  readonly fields: string[]
  constructor(
    status: number,
    { code, fields = [], cause }: Details & ErrorOptions = {}
  ) {
    super(`Request failed: ${status}${code ? ` ${code}` : ""}`, { cause })
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// why: without it the browser gets a plain Error that has only the message
export const apiErrorAdapter = createSerializationAdapter({
  key: "api-error",
  test: (value): value is ApiError => value instanceof ApiError,
  toSerializable: ({ status, code, fields }) => ({ status, code, fields }),
  fromSerializable: ({ status, code, fields }) =>
    new ApiError(status, { code, fields }),
})
