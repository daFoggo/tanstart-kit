import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

const httpUrl = z.url({ protocol: /^https?$/ })

export const env = createEnv({
  server: {
    APP_URL: httpUrl.check(
      z.refine((value) => {
        const { protocol, hostname } = new URL(value)
        return protocol === "https:" || hostname === "localhost"
      }, "must use https, except on localhost")
    ),
    API_BASE_URL: z.optional(
      httpUrl.check(z.overwrite((value) => value.replace(/\/+$/, "")))
    ),
    REDIS_URL: z.optional(z.url({ protocol: /^rediss?$/ })),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})
