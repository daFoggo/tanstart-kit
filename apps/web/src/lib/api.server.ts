import { z } from "zod/mini"

import { env } from "@/env.server"

/** `message` can reach the browser, so it holds the backend's words for a 4xx only. */
export class ApiError extends Error {
  override name = "ApiError"
  readonly status: number
  constructor(status: number, message: string, options?: ErrorOptions) {
    super(message, options)
    this.status = status
  }
}

const problemSchema = z.object({ detail: z.string() })

/** Calls the backend as the signed-in user and validates what it returns. */
export async function api<T extends z.ZodMiniType>(
  session: { accessToken: string },
  path: `/${string}`,
  schema: T,
  init: { method?: string; json?: unknown } = {}
): Promise<z.output<T>> {
  let response: Response
  let text: string
  try {
    response = await fetch(env.API_BASE_URL + path, {
      method: init.method,
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        ...(init.json !== undefined && { "Content-Type": "application/json" }),
      },
      body: JSON.stringify(init.json),
      signal: AbortSignal.timeout(10_000), // covers the body too
    })
    text = await response.text()
  } catch (error) {
    throw new ApiError(503, "The service is unavailable", { cause: error })
  }

  let body: unknown
  try {
    body = text === "" ? undefined : JSON.parse(text)
  } catch (error) {
    if (response.ok) {
      throw new ApiError(502, "Unexpected response", { cause: error })
    }
  }
  if (!response.ok) {
    const problem = problemSchema.safeParse(body)
    throw new ApiError(
      response.status,
      response.status < 500 && problem.success
        ? problem.data.detail
        : "The request failed"
    )
  }
  const result = schema.safeParse(body)
  if (!result.success) {
    throw new ApiError(502, "Unexpected response", { cause: result.error })
  }
  return result.data
}
