import { z } from "zod/mini"

/** `GET /users/me`. Example shape: match it to your backend, which may name these fields differently. */
export const profileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.nullable(z.string()),
})
