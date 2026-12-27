import { createEnv } from "@t3-oss/env-core"
import { z } from "zod/mini"

export const env = createEnv({
  clientPrefix: "VITE_",
  client: { VITE_APP_TITLE: z._default(z.string(), "TanStack Start Starter") },
  runtimeEnv: import.meta.env,
  emptyStringAsUndefined: true,
})
