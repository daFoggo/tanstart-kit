type Details = { code?: string; fields?: string[]; requestId?: string }

export class ApiError extends Error {
  override name = "ApiError"
  readonly status: number
  readonly code: string | undefined
  readonly fields: string[]
  readonly requestId: string | undefined
  constructor(
    status: number,
    { code, fields = [], requestId, cause }: Details & ErrorOptions = {}
  ) {
    super(`Request failed: ${status}${code ? ` ${code}` : ""}`, { cause })
    this.status = status
    this.code = code
    this.fields = fields
    this.requestId = requestId
  }
}

export const answeredByUs = { "X-Answered-By": "app" }

export class ConnectionError extends ApiError {
  override name = "ConnectionError"
  readonly wasOffline: boolean
  constructor(
    status: number,
    { wasOffline = false, cause }: { wasOffline?: boolean } & ErrorOptions = {}
  ) {
    super(status, { cause })
    this.wasOffline = wasOffline
  }
}

export const readRequestId = (error: unknown) =>
  error instanceof Error &&
  "requestId" in error &&
  typeof error.requestId === "string"
    ? error.requestId
    : undefined

export const isRejectedInput = (error: Error) =>
  error.name === "Error" && /^\[\s*\{/.test(error.message)
