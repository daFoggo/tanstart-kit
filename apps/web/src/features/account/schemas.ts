import { z } from "zod/mini"

export const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.nullable(z.string()),
})
