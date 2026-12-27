import { notFound } from "@tanstack/react-router"
import { z } from "zod/mini"

import { ApiError } from "../errors/api-error"
import { env } from "../env.server"
import { requestIdHeader, writeLine } from "./log.server"

const identifierSchema = z.string().check(z.regex(/^[\w.-]{1,64}$/))
const problemSchema = z.object({
  code: z.catch(z.optional(identifierSchema), undefined),
  errors: z.catch(z.array(z.object({ field: z.string() })), []),
  detail: z.catch(
    z.array(z.object({ loc: z.array(z.union([z.string(), z.number()])) })),
    []
  ),
})

function describeProblem(body: unknown) {
  const { data } = problemSchema.safeParse(body)
  if (!data) return {}
  const paths = [
    ...data.errors.map(({ field }) => field),
    ...data.detail.map(({ loc }) => loc.join(".")),
  ]
  return {
    code: data.code,
    fields: paths
      .map((path) => path.replace(/^(body|query|path)\./, ""))
      .filter((path) => identifierSchema.safeParse(path).success),
  }
}

export async function api<T extends z.ZodMiniType>(
  session: { accessToken: string } | null,
  path: `/${string}`,
  schema: T,
  init: { method?: string; json?: unknown } = {}
): Promise<z.output<T>> {
  if (!env.API_BASE_URL) {
    throw new Error("Set API_BASE_URL")
  }
  const { method = "GET" } = init
  const call = { method, path: path.replace(/\?.*/s, "") }
  let response: Response
  let text: string
  try {
    response = await fetch(env.API_BASE_URL + path, {
      method,
      headers: {
        ...requestIdHeader(),
        ...(session && { Authorization: `Bearer ${session.accessToken}` }),
        ...(init.json !== undefined && { "Content-Type": "application/json" }),
      },
      body: JSON.stringify(init.json),
      signal: AbortSignal.timeout(10_000),
    })
    text = await response.text()
  } catch (error) {
    throw new ApiError(503, {
      cause: error,
      backend: { ...call, answer: "no answer" },
    })
  }
  const backend = { ...call, answer: response.status }

  let body: unknown
  try {
    body = text === "" ? undefined : JSON.parse(text)
  } catch (error) {
    if (response.ok) throw new ApiError(502, { cause: error, backend })
  }
  if (response.status === 404 && method === "GET") {
    writeLine({ kind: "backend", path: call.path, status: 404 })
    throw notFound()
  }
  if (!response.ok) {
    throw new ApiError(response.status, { ...describeProblem(body), backend })
  }
  const result = schema.safeParse(body)
  if (!result.success) {
    throw new ApiError(502, { cause: result.error, backend })
  }
  return result.data
}
